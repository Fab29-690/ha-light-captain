"""Read-only public Captain Connect adapter. All calls run on the HA event loop."""
import asyncio
from datetime import datetime, timezone
from inspect import isawaitable
import re
from homeassistant.core import callback
from homeassistant.helpers.event import async_track_state_change_event
from uuid import uuid4

from . import captain_contract, captain_exchange, connect31, engine, modes, virtual

VERSION = "3.0"
PLUGIN = "light_captain"
EVENT = "captain_connect_updated"
KNOWN = ("heating_captain", "shutter_captain", "fab3d", PLUGIN)
CAPS = {"lighting.state":"state", "lighting.brightness":"%", "lighting.temperature":"K",
        "room.occupancy":"boolean", "room.illuminance":"lx", "energy.power":"W",
        "energy.consumption":"kWh", "building.mode":"state", "lighting.target":"%",
        "lighting.rgb":"RGB"}
# Readings a room page can show. Named fields come from providers that group observations.
LIVE = {("room.temperature",""):"temperature", ("room.temperature","temperature"):"temperature",
        ("room.humidity",""):"humidity", ("room.climate","humidity"):"humidity",
        ("heating.target",""):"target", ("heating.target","reported"):"target",
        ("heating.demand",""):"heating", ("heating.demand","heating_active"):"heating",
        ("window.state",""):"window", ("window.state","opened"):"window",
        ("shutter.state",""):"cover", ("shutter.state","state"):"cover", ("shutter.state","position"):"shutter"}
FIRST = ("heating_captain", "shutter_captain", "fab3d")
UNITS = {"energy.power":{"W":1,"kW":1000}, "energy.consumption":{"Wh":.001,"kWh":1,"MWh":1000},
         "room.illuminance":{"lx":1,"lux":1}}


def utc():
    return datetime.now(timezone.utc)


def timestamp(value):
    return value.astimezone(timezone.utc).isoformat()


def parse_time(value):
    date=datetime.fromisoformat(value)
    if date.tzinfo is None:
        raise ValueError("timezone missing")
    return date


def sources(z):
    for eid in z["lights"]:
        yield eid,"lighting.state",None
    for eid in [z["presence"],*z["extra"]]:
        if eid:
            yield eid,"room.occupancy",None
    for key,cap in (("lux","room.illuminance"),("secondLux","room.illuminance"),
                    ("mode","building.mode"),("power","energy.power"),("energy","energy.consumption")):
        if z.get(key):
            yield z[key],cap,None


class CaptainConnect:
    def __init__(self,controller,registries,version):
        self.controller=controller
        self.hass=controller.hass
        self.entities,self.devices,self.areas,self.floors=registries
        self.version=version
        self.active=True
        self.pending=None
        self.last={}
        self.sent=None
        self.seen={}
        self.unsubscribe=None
        self.correlation=None
        self.exchange=None

    @staticmethod
    def now():
        return utc()

    def refresh_sources(self):
        if self.unsubscribe:
            self.unsubscribe()
            self.unsubscribe=None
        ids={e for z in self.controller.zones if z.get("shareV3") for e,_,_ in sources(z)}
        if ids and self.active:
            self.unsubscribe=async_track_state_change_event(self.hass,sorted(ids),self.schedule)
        self.schedule()

    def identity(self,eid):
        entity=self.entities.async_get(eid)
        device=self.devices.async_get(entity.device_id) if entity and entity.device_id else None
        return dict(entity_id=eid,entity_registry_id=entity.id if entity else None,
                    device_id=device.id if device else None,
                    area_id=(entity.area_id if entity else None) or (device.area_id if device else None))

    def measure(self,eid,cap,attr,now):
        state=self.hass.states.get(eid)
        value=None
        quality="unavailable"
        when=getattr(state,"last_reported",None) or getattr(state,"last_updated",None)
        if state and state.state not in ("unknown","unavailable") and when and when.tzinfo:
            raw=state.attributes.get(attr) if attr else state.state
            if cap in UNITS:
                factor=UNITS[cap].get(state.attributes.get("unit_of_measurement"))
                n=engine.numeric(raw)
                if factor and n is not None and n>=0:
                    value=engine.numeric(n*factor)
            elif cap=="room.occupancy" and raw in ("on","off"):
                value=raw=="on"
            elif cap=="lighting.state" and raw in ("on","off"):
                value=raw
            elif cap=="building.mode" and raw in modes.MODES:
                value=raw
            elif attr=="rgb_color":
                if isinstance(raw,(list,tuple)) and len(raw)==3 and all(type(v) is int and 0<=v<=255 for v in raw):
                    value="#%02x%02x%02x"%tuple(raw)
            elif attr:
                n=engine.numeric(raw)
                if n is not None and attr=="brightness" and 0<=n<=255:
                    value=round(n*100/255)
                elif n is not None and attr=="color_temp_kelvin" and 0<n<=10000:
                    value=n
            if value is not None:
                age=(now-when).total_seconds()
                quality="ok" if -60<=age<=3600 else "stale"
                if quality!="ok":
                    value=None
        return dict(**self.identity(eid),capability=cap,value=value,unit=CAPS[cap],
                    source=eid,kind="calculated" if attr=="brightness" else "measured",
                    measured_at=timestamp(when) if when and when.tzinfo else None,quality=quality)

    def shared_zones(self,area_id=None,issues=None):
        """Released zones with a unique area. Virtual lights always stay local."""
        issues=[] if issues is None else issues
        c=self.controller
        for z,r in zip(c.zones,c.runtime) if self.active else ():
            if not z.get("shareV3") or virtual.includes(z["lights"],self.hass.states.get,self.entities):
                continue
            areas={self.identity(e)["area_id"] for e in z["lights"]}
            key=z.get("localArea") or (next(iter(areas)) if len(areas)==1 else None)
            if area_id is not None and key!=area_id:
                continue
            area=self.areas.async_get_area(key) if key else None
            if not area:
                issues.append("unknown_area")
                continue
            floor=area.floor_id if area.floor_id and self.floors.async_get_floor(area.floor_id) else None
            if area.floor_id and not floor:
                issues.append("unknown_floor")
            yield z,r,key,floor

    def get_snapshot_v31(self,area_id=None):
        return connect31.snapshot(self,area_id)

    def get_lighting(self,area_id=None):
        """Optional addition for partners: light zones, profile, automation and released scenes of shared rooms."""
        return connect31.lighting(self,area_id)

    def own_snapshot(self):
        """None keeps the comparison off until a zone is released."""
        return connect31.snapshot(self) if self.active and connect31.shared(self.controller) else None

    def get_snapshot(self,area_id=None):
        now=utc()
        rooms={}
        issues=[]
        c=self.controller
        for z,r,key,floor in self.shared_zones(area_id,issues):
            room=rooms.setdefault(key,dict(area_id=key,floor_id=floor,values=[],conflicts=[]))
            for eid,cap,attr in sources(z):
                item=self.measure(eid,cap,attr,now)
                if item["area_id"]!=key and (item["area_id"] or cap=="lighting.state"):
                    room["conflicts"].append(eid)
                room["values"].append(item)
                if cap!="lighting.state":
                    continue
                lamp=self.hass.states.get(eid)
                if lamp and lamp.state=="on" and lamp.attributes.get("color_mode") in ("rgb","rgbw","rgbww","hs","xy"):
                    room["values"].append(self.measure(eid,"lighting.rgb","rgb_color",now))
                for field,name in (("brightness","lighting.brightness"),("color_temp_kelvin","lighting.temperature")):
                    if lamp and field in lamp.attributes:
                        room["values"].append(self.measure(eid,name,field,now))
                if (z["trial"] or z["auto"]) and r.get("level") is not None and not r.get("paused") and not r.get("scene") and r.get("requested_at"):
                    fresh=-60<=(now-parse_time(r["requested_at"])).total_seconds()<=3600
                    room["values"].append(dict(item,capability="lighting.target",kind="requested",
                        value=r["level"] if fresh else None,unit="%",source=PLUGIN,
                        measured_at=r["requested_at"],quality="ok" if fresh else "stale",
                        simulated=z["trial"]))
        for room in rooms.values():
            room["values"]=list({(v["entity_id"],v["capability"]):v for v in room["values"]}.values())
            room["conflicts"]=sorted(set(room["conflicts"]))
            # Native Suite consumers use grouped measurements. Preserve the existing
            # flat data with local conflicts and simulation flags for earlier clients.
            grouped=room["capabilities"]={}
            for v in room["values"]:
                if v.get("simulated"):
                    continue
                if v["capability"] in ("lighting.brightness","lighting.temperature") and v["quality"]=="unavailable":
                    # Off lights often retain null attribute keys. Their state remains available.
                    lamp=self.hass.states.get(v["entity_id"])
                    if lamp and lamp.state=="off":
                        continue
                ref=dict(plugin_id=PLUGIN,config_entry_id=c.entry.entry_id,entity_id=v["entity_id"],device_id=v["device_id"])
                if v["entity_registry_id"]:
                    ref["entity_registry_id"]=v["entity_registry_id"]
                item={k:v[k] for k in ("value","unit","kind","quality","measured_at")}
                grouped.setdefault(v["capability"],[]).append(dict(item,source=ref))
        return dict(schema_version=VERSION,plugin_id=PLUGIN,config_entry_id=c.entry.entry_id,
                    generated_at=timestamp(now),rooms=list(rooms.values()),issues=sorted(set(issues)))

    def get_manifest(self):
        snap=self.get_snapshot()
        caps={v["capability"] for room in snap["rooms"] for v in room["values"]}
        return dict(plugin_id=PLUGIN,plugin_version=self.version,connect_version=VERSION,
                    config_entry_id=self.controller.entry.entry_id,capabilities=sorted(caps),
                    status="connected" if caps else "restricted" if snap["issues"] else
                           "permission_required" if self.active else "not_loaded")

    @callback
    def schedule(self,event=None):
        if self.active and self.pending is None:
            self.correlation=getattr(getattr(event,"context",None),"id",None)
            self.pending=self.hass.loop.call_later(.75,self.publish)

    def publish(self):
        self.pending=None
        current={}
        for room in self.get_snapshot()["rooms"]:
            for v in room["values"]:
                key=(room["area_id"],v["capability"],v["entity_id"])
                current[key]=(room["floor_id"],v["area_id"],v["device_id"],v["entity_registry_id"],
                              v["quality"],v["value"],v.get("simulated"))
        changes=[k for k in current.keys()|self.last.keys() if current.get(k)!=self.last.get(k)]
        self.last=current
        if changes:
            self.sent=timestamp(utc())
            self.hass.bus.async_fire(EVENT,dict(schema_version=VERSION,source=PLUGIN,timestamp=self.sent,
                area_ids=sorted({k[0] for k in changes}),changed_capabilities=sorted({k[1] for k in changes}),
                correlation_id=self.correlation or uuid4().hex))

    def close(self):
        if self.exchange:
            self.exchange.close()
        if self.unsubscribe:
            self.unsubscribe()
            self.unsubscribe=None
        if self.pending:
            self.pending.cancel()
        self.active=False
        self.publish()

    async def room_values(self):
        """One value per area and kind. Providers that fail or share nothing are left out."""
        rooms={}
        entries=[e for e in self.hass.config_entries.async_entries()
                 if e.domain!=PLUGIN and (e.domain in KNOWN or e.domain.endswith("_captain"))]
        entries.sort(key=lambda e:FIRST.index(e.domain) if e.domain in FIRST else len(FIRST))
        for entry in entries:
            if getattr(entry.state,"value",entry.state)!="loaded":
                continue
            try:
                adapter=getattr(getattr(entry,"runtime_data",None),"captain_connect",None)
                if not adapter:
                    continue
                async with asyncio.timeout(2):
                    found=await partner_rooms(adapter,entry.domain)
            except Exception:
                continue
            for area,values in found.items():
                if self.areas.async_get_area(area) is None:
                    continue
                room=rooms.setdefault(area,{})
                for key,value in values.items():
                    # Two Captains often read the same sensor. The first provider speaks for the room.
                    room.setdefault(key,dict(value,source=entry.domain))
        return rooms

    async def diagnostics(self,installed):
        entries=self.hass.config_entries.async_entries()
        results=[]
        found=set()
        for entry in entries:
            domain=entry.domain
            native=getattr(entry.state,"value",entry.state)=="loaded"
            try:
                adapter=getattr(getattr(entry,"runtime_data",None),"captain_connect",None) if native else None
            except Exception:
                if domain in KNOWN or domain.endswith("_captain"):
                    found.add(domain)
                    results.append(summary(domain,installed,"error"))
                continue
            if domain not in KNOWN and not adapter and not domain.endswith("_captain"):
                continue
            found.add(domain)
            row=summary(domain,installed,"limited" if native else "not_loaded")
            row["config_entry_id"]=entry.entry_id
            if adapter:
                try:
                    if domain in captain_contract.PLUGINS and captain_exchange.supported(adapter):
                        manifest=adapter.get_manifest()
                        row["plugin_version"]=identifier(manifest["plugin_version"])
                        connect31.describe(self,entry,row)
                    else:
                        async with asyncio.timeout(2):
                            await inspect_partner(adapter,row)
                    unknown=sum(self.areas.async_get_area(r["area_id"]) is None for r in row["rooms"])
                    if unknown:
                        row.update(status="limited",issues=row.get("issues",0)+unknown)
                    if row["status"] in ("connected","permission_required"):
                        self.seen[entry.entry_id]=timestamp(utc())
                except PermissionError:
                    row.update(status="permission_required",error="permission")
                except TimeoutError:
                    row.update(status="error",error="timeout")
                except Exception:
                    row.update(status="error",error="invalid_response")
            row["last_seen"]=self.seen.get(entry.entry_id)
            results.append(row)
        for domain in sorted((set(KNOWN)|{d for d in installed if d.endswith("_captain")})-found):
            results.append(summary(domain,installed,"not_loaded" if domain in installed else "not_installed"))
        return results


def summary(domain,installed,status):
    version=getattr(installed.get(domain),"version",None)
    return dict(plugin_id=domain,plugin_version=str(version) if version else None,
                status=status,capabilities=[],rooms=[],devices=0)


async def resolve(result):
    return await result if isawaitable(result) else result


def live_value(key,item):
    """Return a checked (value, unit) or None. Old, missing and odd readings are not shown."""
    if not isinstance(item,dict) or item.get("quality")!="ok":
        return None
    when=item.get("measured_at") or item.get("observed_at")
    if when and not -60<=(utc()-parse_time(when)).total_seconds()<=3600:
        return None
    value,unit=item.get("value"),item.get("unit")
    if key in ("heating","window"):
        value={"on":True,"open":True,"off":False,"closed":False}.get(value,value) if isinstance(value,str) else value
        return (value,None) if type(value) is bool else None
    if key=="cover":
        return (value,None) if value in ("open","closed","opening","closing") else None
    if type(value) not in (int,float) or engine.numeric(value) is None:
        return None
    if key in ("temperature","target"):
        return (value,unit) if unit in ("°C","°F","K") else None
    return (value,"%") if unit=="%" and 0<=value<=100 else None


async def partner_rooms(adapter,domain):
    manifest=await resolve(adapter.get_manifest())
    if (manifest["plugin_id"]!=domain or manifest["connect_version"]!=VERSION
            or manifest["status"] in ("permission_required","Freigabe erforderlich")):
        return {}
    snapshot=await resolve(adapter.get_snapshot(area_id=None))
    if snapshot["schema_version"]!=VERSION or snapshot["plugin_id"]!=domain:
        return {}
    if not -60<=(utc()-parse_time(snapshot["generated_at"])).total_seconds()<=300:
        return {}
    result={}
    for room in snapshot["rooms"]:
        found={}
        for cap,items in room.get("capabilities",{}).items():
            for item in items:
                fields={"":item} if "value" in item else item
                for field,reading in fields.items():
                    key=LIVE.get((cap,field))
                    checked=live_value(key,reading) if key else None
                    if checked:
                        found.setdefault(key,[]).append(checked)
        values={}
        for key,rows in found.items():
            unit=rows[0][1]
            same=[v for v,u in rows if u==unit]
            if key in ("heating","window"):
                values[key]=dict(value=any(same),unit=None,count=sum(same))
            elif key=="cover":
                values[key]=dict(value=same[0] if len(set(same))==1 else "partly",unit=None)
            else:
                values[key]=dict(value=round(sum(same)/len(same),1),unit=unit)
        if values:
            result[identifier(room["area_id"])]=values
    return result


def identifier(value):
    if not isinstance(value,str) or not re.fullmatch(r"[\w.:-]{1,128}",value):
        raise ValueError
    return value


def shutter_values(cap,item,ref):
    """Shutter Captain 4.6 groups individual readings under a registry reference."""
    eid=identifier(ref["entity_id"])
    if cap=="shutter.state":
        if not eid.startswith("cover."):
            raise ValueError
        fields=("state","position")
    elif cap=="room.temperature":
        fields=("temperature",)
    else:
        raise ValueError
    for field in fields:
        reading=item[field]
        unit=reading["unit"]
        if reading["quality"]=="ok":
            value=reading["value"]
            if field=="state":
                if unit not in (None,"state") or value not in ("open","closed","opening","closing"):
                    raise ValueError
                unit="state"
            elif field=="position":
                if unit!="%" or type(value) not in (float,int) or not 0<=value<=100:
                    raise ValueError
            elif unit not in ("°C","°F","K") or engine.numeric(value) is None:
                raise ValueError
        yield dict(reading,capability=cap,source=eid,device_id=ref.get("device_id"),
                   unit=unit,measured_at=reading.get("observed_at"))


def partner_values(room,plugin,entry_id,shutter_native=False):
    if "values" in room:
        if not isinstance(room["values"],list):
            raise ValueError
        yield from room["values"]
        return
    for cap,items in room["capabilities"].items():
        if not isinstance(items,list):
            raise ValueError
        for item in items:
            ref=item["source"]
            if shutter_native and "plugin_id" not in ref and "config_entry_id" not in ref:
                yield from shutter_values(cap,item,ref)
                continue
            if ref["plugin_id"]!=plugin or (entry_id and entry_id!=ref["config_entry_id"]):
                raise ValueError
            yield dict(item,capability=cap,source=ref.get("entity_id") or plugin,device_id=ref.get("device_id"))


async def inspect_partner(adapter,row):
    manifest=await resolve(adapter.get_manifest())
    plugin=identifier(manifest["plugin_id"])
    row["plugin_id"]=plugin
    row["plugin_version"]=identifier(manifest["plugin_version"])
    row["connect_version"]=version=identifier(manifest["connect_version"])
    if version!=VERSION:
        row["status"]="limited" if version.split(".")[0] in ("1","2") else "incompatible"
        return
    caps=manifest["capabilities"]
    if not isinstance(caps,list):
        raise ValueError
    row["capabilities"]=sorted({identifier(v) for v in caps})
    if manifest["status"] in ("permission_required","Freigabe erforderlich"):
        row["status"]="permission_required"
        return
    if manifest["status"] not in ("connected","ok","ready","available","loaded","Verbunden","restricted"):
        raise ValueError
    if manifest.get("config_entry_id",row.get("config_entry_id"))!=row.get("config_entry_id"):
        raise ValueError
    reader=adapter.get_snapshot
    if plugin=="heating_captain":
        reader=getattr(adapter,"get_snapshot_flat",reader)
    snapshot=await resolve(reader(area_id=None))
    if snapshot["schema_version"]!=VERSION or snapshot["plugin_id"]!=plugin:
        raise ValueError
    age=(utc()-parse_time(snapshot["generated_at"])).total_seconds()
    if not -60<=age<=300:
        row.update(status="error",error="stale")
        return
    rooms=snapshot["rooms"]
    if not isinstance(rooms,list):
        raise ValueError
    devices=set()
    mapped=[]
    # This provider declares ownership once for the envelope, not per reading.
    shutter_native=(plugin=="shutter_captain" and bool(row.get("config_entry_id"))
                    and manifest.get("config_entry_id")==snapshot.get("config_entry_id")==row["config_entry_id"])
    for room in rooms:
        key=identifier(room["area_id"])
        items=partner_values(room,plugin,row.get("config_entry_id"),shutter_native)
        missing=0
        for value in items:
            if identifier(value["capability"]) not in caps:
                raise ValueError
            identifier(value["source"])
            if value["kind"] not in ("measured","calculated","estimated","requested"):
                raise ValueError
            if value["quality"] not in ("ok","unavailable","stale","unknown"):
                raise ValueError
            if value["quality"]=="ok":
                activity=(value["capability"]=="heating.demand" and type(value["value"]) is bool)
                if value["value"] is None or (not value.get("unit") and not activity):
                    raise ValueError
                if value["capability"] in CAPS and value["unit"]!=CAPS[value["capability"]]:
                    raise ValueError
                stamp=value["measured_at"]
                if not stamp and value["kind"]=="calculated":
                    stamp=snapshot["generated_at"]
                age=(utc()-parse_time(stamp)).total_seconds()
                if not -60<=age<=3600:
                    missing+=1
            else:
                missing+=1
            if value.get("device_id"):
                devices.add(identifier(value["device_id"]))
        mapped.append(dict(area_id=key,conflicts=len(room.get("conflicts",[])),missing=missing))
    limited=manifest["status"]=="restricted" or snapshot.get("issues")
    row.update(status="limited" if limited else "connected" if rooms else "permission_required",rooms=mapped,
               devices=len(devices),issues=len(snapshot.get("issues",[])))
