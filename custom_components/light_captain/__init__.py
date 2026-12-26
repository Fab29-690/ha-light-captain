"""Local Light Captain panel and zone automation."""
from datetime import timedelta
from hashlib import sha256
import json
import logging
from pathlib import Path
from time import monotonic
from types import SimpleNamespace

import voluptuous as vol
from homeassistant.components import frontend, panel_custom, websocket_api as ws
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import Context, callback
from homeassistant.helpers.event import async_track_time_interval, async_track_state_change_event
from homeassistant.util import dt

from . import insights, modes, engine, timeline, protection, presence, groups, watch, fixtures, virtual, builder, dispatch, connect31, lamps, studio_config, house_light, room_switch
from .ownership import Ownership
from .studio import Studio
from .partners import Partners
from . import studio_api
from .captain_exchange import Exchange
from .connect_v3 import CaptainConnect, timestamp, utc
from .logic import decide
from .profiles import command, plan, quarter, sample

DOMAIN = "light_captain"
URL = "light-captain"
VIEW = "householdView"
PAGES = ("simple", "overview")
PLATFORMS = ["light", "scene", "sensor", "switch"]
LOG = logging.getLogger(__name__)


def entity(prefix, optional=True):
    return vol.Match("^(" + prefix + r"\.[a-z0-9_]+" + ("|" if optional else "") + ")$")


def number(low, high):
    return vol.All(int, vol.Range(min=low, max=high))


ZONE = vol.Schema({vol.Required(k): v for k, v in {
    "name": vol.All(str, vol.Length(min=1, max=80)),
    "lights": vol.All([entity("light", False)], vol.Length(min=1)),
    "presence": entity("binary_sensor"), "lux": entity("sensor"),
    "away": entity("(?:input_boolean|binary_sensor|switch)"),
    "cover": entity("cover"), "climate": entity("climate"),
    "scenes": [entity("scene", False)], "share": bool, "auto": bool,
    "level": number(1, 100), "low": number(1, 100), "night": bool,
    "threshold": number(1, 100000), "delay": number(0, 3600),
}.items()} | engine.FIELDS | presence.FIELDS | {
    vol.Optional("shareV3",default=False):bool,
    vol.Optional("waitLinked",default=False):bool,
    vol.Optional("localArea",default=""):vol.All(str,vol.Length(max=128)),
    **{vol.Optional(k, default=False): bool for k in ("simulate","adaptive","control")},
    **{vol.Optional(k, default=""): entity("sensor") for k in ("shade","power","energy")},
    vol.Optional("mode", default=""): entity("(?:input_select|select)"),
    vol.Optional("heating", default=""): entity("switch"),
    vol.Optional("shadeLux", default=0): number(0,100000),
    **{vol.Optional(k, default=False): bool for k in ("solar","learn","sync")},
    vol.Optional("vacation",default=""): entity("switch"),
    vol.Optional("heatTarget",default=""): vol.All(str,vol.Length(max=80)),
    vol.Optional("mapping",default=dict): {vol.In(modes.MODES[:-1]): vol.All(str,vol.Length(max=80))},
    vol.Optional("price", default=0): number(0,1000),
    vol.Optional("pauseMinutes", default=60): number(1,1440),
    vol.Optional("timelines", default=list): timeline.SCHEMA,
    vol.Optional("protectionMode", default="off"): vol.In(["off", "preview", "live"]),
    vol.Optional("smokeSensor", default=""): entity("binary_sensor"),
    vol.Optional("alarmPanel", default=""): entity("alarm_control_panel"),
    vol.Optional("panicEnabled", default=False): bool,
    vol.Optional("warnAfterMinutes", default=0): number(0,10080),
    vol.Optional("presets", default=list): [{
        vol.Required("name"): vol.All(str, vol.Length(min=1,max=60)),
        vol.Optional("privacy", default=False): bool,
        vol.Optional("heatZone", default=""): vol.All(str, vol.Length(max=80)),
        vol.Optional("profile", default=""): vol.All(str, vol.Length(max=80)),
        vol.Required("fade"): number(0,60),
        vol.Required("items"): vol.All([vol.All({
            vol.Required("id"): entity("light",False),
            vol.Required("level"): number(0,100),
            vol.Required("kelvin"): number(0,10000),
            vol.Required("color"): vol.Match(r"^(#[a-fA-F0-9]{6})?$"),
            vol.Optional("effect"): vol.All(str,vol.Length(min=1,max=128)),
        },fixtures.valid_item)],vol.Length(min=1)),
    }],
})


def modes_config(zones):
    return [{k:z[k] for k in ("mode","heatTarget","vacation","mapping")} for z in zones if z["sync"]]


class Controller:
    def __init__(self, hass, entry):
        self.hass = hass
        self.entry = entry
        self.busy = False
        self.stats = {}
        self.store = None
        self.registry = None
        self.add_virtual = None
        self.next_save = 0
        self.synced = {}
        self.sync_status = "Bereit"
        self.cancel = None
        self.cancel_inputs = None
        self.event_listeners = []
        self.timer = None
        self.closed = False
        self.captain_connect=None
        self.devices=None
        self.partners=None
        self.recent={}
        self.lamp_clock={}
        self.studio=None
        # Entities of the zones: (refresh after saving, publish after a run) per platform.
        self.views=[]
        self.zone_index={}
        self.configure()
        self.studio=Studio(self)
        self.ownership=Ownership(self)

    clock=staticmethod(lambda: monotonic())
    now=staticmethod(lambda: dt.now())
    utc=staticmethod(utc)
    zone_inputs=staticmethod(engine.inputs)

    def remember(self,eid,state,data,clock):
        """Keep the last own command, so reports during a fade are not mistaken for a person."""
        self.recent[eid]=dict(at=clock,fade=data.get("transition",0),on=data["on"],
                              level=data.get("brightness_pct"),kelvin=data.get("color_temp_kelvin"),
                              **{"from":lamps.read(state) or {}})

    def echo(self,eid,state,clock):
        return lamps.echo(self.recent.get(eid),state,clock)

    def cancel_listeners(self):
        for cancel in self.event_listeners:
            cancel()
        self.event_listeners.clear()
        if self.cancel:
            self.cancel()
        if self.cancel_inputs:
            self.cancel_inputs()
        if self.timer:
            self.timer.cancel()
            self.timer = None

    def configure(self):
        self.cancel_listeners()
        previous = {tuple(sorted(z["lights"])): r for z, r in
                    zip(getattr(self, "zones", []), getattr(self, "runtime", [])) if z["auto"] or z["trial"] or r.get("timeline")}
        old = getattr(self,"zones",[])
        episodes = {(z["protectionMode"], protection.scope(z)): r
                    for z, r in zip(old, getattr(self, "runtime", [])) if z["protectionMode"] != "off"}
        self.zones = [ZONE(dict(z)) for z in self.entry.options.get("zones", [])]
        self.revision = sha256(json.dumps(self.zones,sort_keys=True).encode()).hexdigest()[:16]
        if modes_config(old) != modes_config(self.zones):
            self.synced.clear()
        self.runtime = []
        self.light_index = {}
        self.trigger_index = {}
        self.event_index = {}
        incoming=dispatch.links(self.zones)
        for z in self.zones:
            prev=previous.get(tuple(sorted(z["lights"])),{})
            if not any(o==z for o in old):
                timeline.stop(z,prev,monotonic(),"Folge nach Änderung beendet")
                prev={k:prev[k] for k in ("owned","late","gone","missed","context","pause","vacated","simulation","pulse") if k in prev} if z["auto"] and any(o["auto"] and sorted(o["lights"])==sorted(z["lights"]) for o in old) else {}
                if not presence.enabled(z) and prev.pop("pulse",None):
                    prev["owned"]=False
            prev["suspended"]=self.entry.options.get("holds",{}).get(insights.key(z)) if z["auto"] or z["trial"] else None
            episode = episodes.get((z["protectionMode"], protection.scope(z)), {})
            for key in ("panic", "incident"):
                if key in episode:
                    prev[key] = episode[key]
            shared=incoming[z["name"]]
            if prev.get("incoming",[])!=shared:
                dispatch.clear(prev)
            if shared:
                prev["incoming"]=shared
            else:
                prev.pop("incoming",None)
            self.runtime.append(prev)
            if z["auto"] or z["trial"]:
                for i,rule in enumerate(z["rules"]+shared):
                    if "event" in rule and not rule.get("disabled"):
                        key=dispatch.channel(rule["event"])
                        self.event_index.setdefault(key,[]).append((z,prev,i,rule))
                for eid in (*z["residents"], *z["guideSensors"]):
                    self.trigger_index.setdefault(eid,[]).append((z,prev))
            for eid in z["lights"]:
                self.light_index[eid]=(z,prev)
        lights = [e for z in self.zones for e in z["lights"]]
        self.cancel = async_track_state_change_event(self.hass, lights, self.changed) if lights else None
        watched = {eid for z in self.zones if z["auto"] or z["trial"] or z["timelines"]
                   for eid in (z["presence"],*z["extra"],z["alternateSwitch"],z["alternatePresence"],
                               z["holdOff"],z["mode"],z["away"],z["heating"],*z["guard"]) if eid}
        watched.update(self.trigger_index)
        for kind,name in self.event_index:
            if kind=="bus":
                self.event_listeners.append(self.hass.bus.async_listen(name,self.bus_event))
            elif kind=="scene":
                watched.add(name)
        self.rule_inputs = {c["entity"] for z in self.zones if z["auto"] or z["trial"]
                            for rule in z["rules"] if not rule.get("disabled") for c in builder.leaves(rule)}
        watched.update(self.rule_inputs)
        watched.update(e for z in self.zones if z["protectionMode"] == "live"
                       for e in (z["smokeSensor"], z["alarmPanel"], *z["guard"]) if e)
        self.cancel_inputs = (async_track_state_change_event(self.hass, sorted(watched), self.inputs_changed)
                              if watched else None)
        if self.captain_connect:
            self.captain_connect.refresh_sources()
        if self.studio:
            self.studio.configure()
        if any(r.get("timeline") or r.get("pulse") or r.get("rule_starts") for r in self.runtime) or any(z["protectionMode"]=="live" for z in self.zones):
            self.schedule(0)
        for refresh,_ in self.views:
            refresh()

    def room(self,z):
        """The room that all lamps of a zone share, otherwise None."""
        areas={self.studio.area(eid) for eid in z["lights"]}
        return areas.pop() if len(areas)==1 else None

    def publish(self):
        if not self.closed:
            for _,publish in self.views:
                publish()

    @callback
    def bus_event(self,event):
        self.rule_event("bus",event.event_type,event.data)

    @callback
    def rule_event(self,kind,key,data):
        if self.closed:
            return
        clock,now,get=monotonic(),dt.now(),self.hass.states.get
        for z,r,index,rule in self.event_index.get((kind,key),()):
            if (r.get("timeline") or r.get("suspended") or clock<r.get("pause",0)
                    or protection.blocks(z,r,get) or not z["trial"] and protection.guarded(z,get)):
                continue
            if not dispatch.accepts(rule["event"],data):
                continue
            if builder.status(rule,now,lambda c:engine.matches(c,get,engine.optional_lock(z,rule)))!="match":
                continue
            r.setdefault("rule_starts",{})[index]=clock
            self.schedule(0)

    @callback
    def inputs_changed(self,event):
        old,new = event.data.get("old_state"),event.data.get("new_state")
        eid=event.data.get("entity_id")
        if ("scene",eid) in self.event_index and dispatch.scene_changed(old,new):
            self.rule_event("scene",eid,{})
        if old and new and old.state == new.state and event.data.get("entity_id") in self.rule_inputs:
            self.schedule(0)
        if not old or not new or old.state != new.state:
            eid=event.data.get("entity_id")
            for z,r in self.trigger_index.get(eid,()):
                if not z["trial"] and (protection.guarded(z,self.hass.states.get)
                                       or protection.blocks(z,r,self.hass.states.get)):
                    continue
                presence.observe(z,r,eid,old,new,self.hass.states.get,monotonic())
            self.schedule(0)

    def schedule(self,delay):
        loop = getattr(self.hass,"loop",None)
        if self.closed or loop is None:
            return
        if self.timer:
            if self.timer.when() <= loop.time()+delay:
                return
            self.timer.cancel()
        self.timer = loop.call_later(delay,self.wake)

    @callback
    def wake(self):
        self.timer = None
        if not self.closed:
            if self.busy:
                self.schedule(.2)
            else:
                self.hass.async_create_task(self.tick(None))

    @callback
    def changed(self, event):
        old, new = (event.data[k] for k in ("old_state", "new_state"))
        if self.studio:
            self.studio.changed_by(event.data.get("entity_id"),old,new,monotonic())
        if not old or not new or old.state not in ("on", "off") or new.state not in ("on","off"):
            pair=self.light_index.get(event.data.get("entity_id"))
            if pair:
                timeline.stop(*pair,monotonic(),"Folge gestoppt · Leuchte nicht erreichbar")
            self.schedule(0)
            return
        if old.state == new.state and all(old.attributes.get(k) == new.attributes.get(k)
                                          for k in ("brightness", "color_temp_kelvin", "rgb_color", "effect")):
            return
        if new.entity_id in self.light_index:
            z,r=self.light_index[new.entity_id]
            if new.context.id != r.get("context") and not self.own(new):
                if self.ownership.settling(z,old,new):
                    return
                if z["auto"] and not z["trial"] and old.state=="on" and self.deserted(new):
                    self.vacate(z,r)
                    return
                r.pop("vacated",None)
                dispatch.clear(r)
                if not z["trial"] or new.context.user_id:
                    presence.discard(r)
                timeline.stop(z,r,monotonic(),"Folge gestoppt · externer Eingriff")
                if new.context.user_id and z["learn"]:
                    engine.observation(self.stats,z,dt.now(),new,old)
                if (new.context.user_id and new.state == old.state == "on"
                        and new.attributes.get("brightness") != old.attributes.get("brightness")):
                    insights.observe(self.stats,z,dt.now(),new.attributes.get("brightness"))
                if z["trial"]:
                    if new.context.user_id:
                        r.update(owned=False,late=None,level=None,hold="Manuell",pause=monotonic()+60*z["pauseMinutes"])
                    return
                r.update(owned=False, late=None, level=None, simulation=False, hold="Manuell",pause=monotonic()+60*z["pauseMinutes"],
                         reason="Manuelle Pause")
                if self.studio and not self.studio.empty:
                    self.studio.zone_paused(z,r,monotonic())
                self.publish()

    def deserted(self,new):
        """A lamp went dark while nobody is home. The last person left, nobody wants to take over."""
        home=self.hass.states.get("zone.home")
        return bool(new.state=="off" and not new.context.user_id and home and home.state=="0")

    def vacate(self,z,r):
        """Everybody left and something switched the light off. The next one to come home finds the automation ready."""
        dispatch.clear(r)
        presence.discard(r)
        timeline.stop(z,r,monotonic(),"Folge gestoppt · externer Eingriff")
        # The sensor may still see the last person at the door. That must not bring the light back.
        r.update(owned=False,late=None,level=None,simulation=False,vacated=monotonic()+60*z["pauseMinutes"])
        if not r.get("release"):
            # Only the pause after an alarm outlasts this.
            r["pause"]=min(r.get("pause",0),r.get("calm",0))
        self.publish()

    def away(self,z,r,clock):
        """True until the room was empty once, somebody is home again or the usual pause is over."""
        if "vacated" not in r:
            return False
        home=self.hass.states.get("zone.home")
        if clock>=r["vacated"] or not home or home.state!="0" or engine.inputs(z,self.hass.states.get)[0]=="off":
            r.pop("vacated")
            return False
        return True

    def own(self,state):
        """Commands of the studio and reports that belong to a running fade."""
        return bool(self.studio and self.studio.mine(state.context)) or self.echo(state.entity_id,state,monotonic())

    async def send(self, item, fade, ctx, previous=None, *, supplemental=False):
        pair = self.light_index.get(item["id"])
        if not supplemental and pair and protection.blocks(*pair, self.hass.states.get):
            self.schedule(0)
            raise ValueError("Zusatzlicht aktiv")
        s = self.hass.states.get(item["id"])
        if not s or s.state not in ("on","off"):
            raise ValueError(f'{item["id"]} nicht verfügbar')
        limits=self.studio.config["lights"].get(item["id"]) if self.studio else None
        if limits and item["level"]:
            item=dict(item,level=max(limits["min"],min(limits["max"],item["level"])))
            if item.get("kelvin"):
                item["kelvin"]=max(limits["warm"],min(limits["cool"] or 10000,item["kelvin"]))
        data = command(s.attributes, item["level"], item.get("kelvin"), item.get("color"), fade)
        if item.get("effect"):
            fixtures.check_effects([item],self.hass.states.get)
            data["effect"]=item["effect"]
        if previous and item["level"] and s.state=="on":
            if previous.get("level")==item["level"]:
                data.pop("brightness_pct",None)
            if previous.get("kelvin")==item.get("kelvin"):
                data.pop("color_temp_kelvin",None)
            if not data.keys()-{"transition"}:
                return
        self.remember(item["id"],s,dict(data,on=bool(item["level"])),monotonic())
        await self.hass.services.async_call("light", "turn_on" if item["level"] else "turn_off",
            {"entity_id": item["id"], **data}, blocking=True, context=ctx)

    async def tick(self, now):
        if self.busy or self.closed:
            return
        self.busy = True
        try:
            pending = []
            self.ownership.settle(monotonic())
            if self.studio:
                self.studio.begin(monotonic())
                await house_light.switched(self)
            for z, r in zip(self.zones, self.runtime):
                if protection.blocks(z, r, self.hass.states.get):
                    await self.process_safe(z, r)
                else:
                    pending.append((z, r))
            self.sync_status = await modes.sync(self.hass,[z for z,r in pending if not z["trial"]
                and not protection.blocks(z,r,self.hass.states.get)],self.synced,self.registry,connect31.followers(self))
            if self.store and monotonic() >= self.next_save:
                self.store.async_delay_save(lambda: self.stats, 5)
                self.next_save = monotonic()+300
            for z,r in pending:
                await self.process_safe(z,r)
            if self.studio:
                await house_light.tidy(self)
                self.studio.measure(dt.now(),monotonic())
                await self.studio.apply()
                self.studio.save_later(monotonic())
            self.ownership.keep(monotonic())
        finally:
            if self.captain_connect:
                self.captain_connect.schedule()
            self.busy = False
        self.publish()

    async def process_safe(self,z,r):
        try:
            await self.process(z,r,dt.now(),monotonic())
        except Exception:
            LOG.exception("Zone %s",z["name"])
            r.update(reason="Fehler · Pause 60 s",pause=monotonic()+60)

    async def process(self,z,r,local,clock):
        r["attributes"]={}
        r["suppressed"]=[]
        get=self.hass.states.get
        studio=self.studio if self.studio and self.studio.env and not self.studio.empty else None
        r.pop("tuned",None)
        if studio:
            studio.zone_release(z,r,studio.env)
            tuned=studio.tune(z,r,studio.env)
            if tuned is not z:
                z=r["tuned"]=tuned
        protected = await protection.apply(self,z,r,clock)
        model=fixtures.energy_zone(z,self.entry.options.get("lightProfiles",{}))
        insights.collect(self.stats,model,local,clock,get,sample)
        engine.energy(self.stats,model,get,local,clock,r)
        engine.availability(self.stats,z,r,get,local,clock)
        engine.sample_daylight(z,r,get,clock)
        if protected:
            dispatch.clear(r)
            presence.discard(r)
            engine.record(self.stats,z,r,get,local,"Zusatzlicht" if "incident" in r else "Pause")
            return
        if r.get("timeline"):
            dispatch.clear(r)
            presence.discard(r)
            before=r["timeline"]["completed"]
            await timeline.advance(self,z,r,clock)
            if not r.get("timeline") or r["timeline"]["completed"]!=before:
                engine.record(self.stats,z,r,get,local,"Szenenfolge")
            return
        if not (z["trial"] or z["auto"]) or not (z["presence"] or z["schedule"] or presence.enabled(z)):
            return
        hold=r.get("suspended")
        if hold and ((hold["mode"]=="timed" and utc().timestamp()>=hold["until"]) or
                     (hold["mode"]=="day" and local.date().isoformat()!=hold["date"]) or
                     (hold["mode"]=="vacant" and engine.inputs(z,get)[0]=="off")):
            set_hold(self,z,r,None)
        r["paused"]=bool(r.get("suspended")) or clock<r.get("pause",0)
        r["request"]=False
        if r["paused"]:
            dispatch.clear(r)
            r.pop("edges",None)
            r["priority"]="Automatik pausiert" if r.get("suspended") else r.get("hold","Manuell")
            r["reason"]=r["priority"]+" · Pause"
            if z["trial"]:
                engine.comparison(self.stats,z,r,get,local,clock)
            engine.record(self.stats,z,r,get,local,"Pause")
            return
        if not z["trial"] and protection.guarded(z,get):
            dispatch.clear(r)
            presence.discard(r)
            r.update(reason="Bestehende Automatik aktiv oder unbekannt",owned=False,late=None,level=None,priority="Konfliktschutz")
            engine.record(self.stats,z,r,get,local,"Konflikt")
            return
        if self.away(z,r,clock):
            dispatch.clear(r)
            presence.discard(r)
            r.update(reason="Alle unterwegs",priority="Automatik")
            engine.record(self.stats,z,r,get,local,"Alle unterwegs")
            return
        # A stored difference stops only what uses the shutter. The zone itself keeps running.
        joint=not ((z["daylightRequest"] or z["shade"]) and connect31.paused(self,z))
        back=[] if z["trial"] else self.returned(z,r,studio)
        if back:
            # Asked as if the zone still held the lamp: off if nobody is there, otherwise the usual light.
            r["owned"]=back
            r.pop("slot",None)
        level,kelvin,r["reason"]=engine.evaluate(z if joint else {**z,"shade":""},r,self.stats,get,local,clock)
        if studio:
            level,kelvin,r["reason"]=studio.finish(z,r,level,kelvin,r["reason"],studio.env)
        if back and level!=0:
            r["owned"]=False
        house=z.get("house")
        kick=r.pop("kick",False) and house
        if kick and not (r.get("owned") and r.get("house")==house["key"]):
            # The mode was just chosen. Rules that only keep the light from coming on do not count now.
            level,kelvin,r["reason"],r["priority"]=house["level"],house["kelvin"],house["reason"],"Hausmodus"
            r["chosen"]=None if house["off"] else house
        chosen=r.pop("chosen",None)
        if level is None or not level or r.get("dimmed"):
            chosen=None
        if "rule_next" in r:
            self.schedule(max(.01,r["rule_next"]-monotonic()))
        if r["reason"] in ("Nachlauf","Einschaltverzögerung"):
            delay=z["delay"] if r["reason"]=="Nachlauf" else z["onDelay"]
            self.schedule(max(.01,delay-(clock-r["since"])))
        targets=r.get("owned") or z["lights"]
        if kick:
            targets=[e for e in z["lights"] if level or engine.state(get,e)!="off"]
        elif level and r.get("owned") and not r.get("dimmed"):
            # Lamps that another mode kept dark come back.
            targets=z["lights"] if chosen else sorted({*r["owned"],*(r.get("withheld") or ())})
        missing=[e for e in targets if engine.state(get,e) not in ("on","off")]
        if missing:
            r["attributes"]={}
            r["priority"]="Verfügbarkeit"
            r["reason"]="Leuchte nicht erreichbar"
            if z["trial"] or not r.get("owned"):
                level=None
                if not z["trial"]:
                    r.update(level=None,simulation=False)
                    if r.get("late"):
                        r["reason"]+=" · Ausschalten wird nachgeholt"
            else:
                # The zone keeps its lamp, so that the light still goes off after a short loss of connection.
                r["gone"]=missing
                targets=[e for e in targets if e not in missing]
                if level==0:
                    r.update(owned=targets,late=sorted({*(r.get("late") or ()),*missing}),gone=None,missed=None)
                    r["reason"]+=" · Ausschalten wird nachgeholt"
                elif level:
                    r["missed"]=sorted({*(r.get("missed") or ()),*missing})
        again=[e for e in r.get("missed") or () if e in (r.get("owned") or ()) and engine.state(get,e)=="on"]
        fresh=level is not None
        if again:
            r["missed"]=[e for e in r["missed"] if e not in again] or None
            if level is None and r.get("scene"):
                # Only the scene knows the values of this lamp.
                r.pop("house",None)
                self.schedule(0)
            elif level is None and r.get("level"):
                # The light changed while this lamp was away.
                level,kelvin,targets=r["level"],r.get("kelvin"),again
        if level and not kick and not z["trial"] and not r.get("owned") and any(
                engine.state(get,e)!="off" for e in targets if e not in back and not (studio and studio.taken(e))):
            r["reason"]="Licht bereits belegt"
            r["attributes"]={}
            level=None
        if level and chosen and chosen["scene"]:
            refused=""
            if not z["trial"]:
                r["context"]=None
                refused=await house_light.play(self,r,chosen,self.slot(z,local),z["fade"],bool(kick))
            if refused:
                r["reason"],r["attributes"],level=refused,{},None
        action="Halten"
        if level is not None:
            action="Szene" if level and chosen and chosen["scene"] else f"{level} %" if level else "Aus"
            mode=engine.state(get,z["mode"]) if z["mode"] else "Normal"
            if joint and level and connect31.wants_daylight(z,r,get):
                r["request"]=True
                if not z["trial"] and not r.get("owned"):
                    self.hass.bus.async_fire("light_captain_daylight_request",{"zone":z["name"],"cover":z["cover"]})
            plain=not chosen and not r.get("lamps") and not r.get("scene")
            if level and fresh:
                r.update(house=chosen["key"] if chosen else None,scene=bool(chosen and chosen["scene"]),
                         lamps=chosen["lights"] if chosen and not chosen["scene"] else None,
                         withheld=sorted(set(z["lights"])-set(chosen["lights"])) if chosen and not chosen["scene"] else None)
            if not z["trial"] and not (level and r.get("scene")):
                if level:
                    r["late"]=None
                ctx=Context()
                r["context"]=ctx.id
                for eid in list(targets):
                    if level and (r.get("rule_progress") or r.get("incoming")) and (
                            protection.guarded(z,get) or monotonic()>=r.get("rule_next",float("inf"))):
                        self.schedule(0)
                        return
                    if protection.blocks(z,r,get):
                        self.schedule(0)
                        return
                    if r.get("pulse") and not self.comfort_allowed(z,level):
                        self.schedule(0)
                        return
                    if monotonic()<r.get("pause",0):
                        return
                    lit=level if eid not in (r.get("withheld") or ()) else 0
                    if level and not lit and eid not in (r.get("owned") or ()) and not (kick and engine.state(get,eid)=="on"):
                        continue
                    item=studio.arbitrate(z,r,eid,lit,kelvin if lit else 0) if studio else {"id":eid,"level":level,"kelvin":kelvin}
                    if item is None:
                        # A scene or special function holds this lamp. Remember an empty room, change nothing.
                        if not lit and studio.taken(eid):
                            r["owned"]=sorted(set(r.get("owned") or ())-{eid})
                        continue
                    await self.send(item,z["fade"],ctx,
                                    previous=r if plain and eid in (r.get("owned") or ()) and eid not in again and not (studio and eid in studio.index) else None)
                    if monotonic()<r.get("pause",0):
                        return
                    current=set(r.get("owned") or [])
                    (current.add if lit else current.discard)(eid)
                    r["owned"]=sorted(current)
            elif z["trial"]:
                r["owned"]=list(z["lights"]) if level else []
            if level!=r.get("level") or "last_adjust" not in r:
                r["last_adjust"]=clock
            r.update(level=level,kelvin=kelvin,requested_at=timestamp(utc()),
                     simulation=bool(level and mode=="Urlaub"),
                     slot=self.slot(z,local))
        if r.get("pulse"):
            if not r.get("owned"):
                r.pop("pulse")
            elif r["pulse"]["until"]>clock:
                self.schedule(r["pulse"]["until"]-clock)
        if z["trial"]:
            engine.comparison(self.stats,z,r,get,local,clock)
        engine.record(self.stats,z,r,get,local,action)

    def slot(self,z,local):
        mode=engine.state(self.hass.states.get,z["mode"]) if z["mode"] else "Normal"
        return local.date(),local.hour,quarter(z,local),"Normal" if mode in engine.EXTRA else mode

    def returned(self,z,r,studio):
        """Lamps that are reachable again and still have to be switched off. A person or a scene has priority."""
        state=lambda e: engine.state(self.hass.states.get,e)
        gone,held=set(r.get("gone") or ()),set(r.get("owned") or ())
        if lost:={e for e in gone if state(e)=="off"}&held:
            # Came back dark, for example after a power cut. The zone decides anew, as for any dark lamp.
            r["owned"]=sorted(held-lost)
        r["gone"]=sorted(e for e in gone if state(e) not in ("on","off")) or None
        r["late"]=[e for e in r.get("late") or () if state(e)!="off" and not (studio and studio.taken(e))] or None
        return [] if r.get("owned") else [e for e in r["late"] or () if state(e)=="on"]

    def comfort_allowed(self,z,level):
        """A previous service call may have yielded while a guard changed."""
        get=self.hass.states.get
        if protection.guarded(z,get):
            return False
        if level:
            return True
        if z["holdOff"] and presence.signal(z["holdOff"],get(z["holdOff"]))!="off":
            return False
        return not z["presence"] or engine.inputs(z,get)[0]=="off"


@ws.websocket_command({vol.Required("type"): "light_captain/get",
                       vol.Optional("daylight_zone"):str,
                       vol.Optional("view", default="full"): vol.In(["full","overview","analysis","diagnostics","journal"])})
@ws.require_admin
@callback
def read(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not c:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    view=msg.get("view","full")
    from . import handover
    now=dt.now()
    current=utc()
    profiles=c.entry.options.get("lightProfiles",{})
    models=[fixtures.energy_zone(z,profiles) for z in c.zones]
    connection.send_result(msg["id"], {"zones": c.zones, **virtual.inventory(c),
        "lightProfiles":profiles,"profileRevision":groups.revision(profiles),
        "lightGroups":c.entry.options.get("lightGroups",[]),
        "groupRevision":groups.revision(c.entry.options.get("lightGroups",[])),
        "groupDetails":groups.describe(c),
        "daylight": next((engine.daylight_series(r,monotonic()) for z,r in zip(c.zones,c.runtime)
                          if z["name"]==msg.get("daylight_zone")),[]) if "daylight_zone" in msg else [],
        "roomImages": c.entry.options.get("roomImages", {}),
        "overview": c.entry.options.get("overview"),
        "roomViews": c.entry.options.get("roomViews", {}),
        "setup": c.entry.options.get("setup"), "household": household_enabled(c), "householdView": household_view(c),
        "energyToday": insights.today_energy(c.stats,models,hass.states.get,now.date()),
        "sync_status": c.sync_status, "version":"1.9.0","revision":c.revision,
        "details": [dict(engine.detail(r.get("tuned",z),r,hass.states.get),timeline=timeline.status(r,monotonic()),
                         motion=room_switch.view(z,r,hass.states.get),
                         ruleProgress=dispatch.progress(r,monotonic()),
                         incoming=[rule["name"] for rule in r.get("incoming",[])],
                         protection=protection.status(z,r,hass.states.get),
                         comfort=presence.status(z,r,hass.states.get,monotonic()),
                         long_running=protection.long_running(z,hass.states.get,current),
                         filtered_lux=r.get("filtered_lux"),
                         timeline_result=r.get("timeline_result"),
                         watch=watch.view(c,z,r),
                         suspended=(r.get("suspended") or {}).get("mode"),
                         remaining=max(0,round(r.get("pause",0)-monotonic()),
                                       round((r.get("suspended") or {}).get("until",0)-utc().timestamp())))
                    for z,r in zip(c.zones,c.runtime)],
        "learned": [engine.learned(c.stats,z,now) for z in c.zones] if view in ("full","diagnostics") else [],
        "journal": sorted([dict(item,zone=z["name"]) for z in c.zones
                    for item in c.stats.get(insights.key(z),{}).get("log",[])[:40]],
                    key=lambda item:item["time"],reverse=True)[:300] if view in ("full","journal") else [],
        "stats": [dict(insights.report(c.stats,z,now,view=="diagnostics"),
                       model=engine.model_status(z,profiles,hass.states.get)) for z in models]
                 if view in ("full","analysis","diagnostics") else [],
        "handover": handover.view(c),
        "status": [r.get("reason", "Bereit") for r in c.runtime],
        "captains": [d for d in ("fab3d", "shutter_captain", "heating_captain")
                     if d in hass.config.components]})


@ws.websocket_command({vol.Required("type"): "light_captain/connect"})
@ws.require_admin
@callback
def connect(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    connection.send_result(msg["id"], {"version": 1, "zones": [
        {**{k: z[k] for k in ("name", "lights", "scenes", "lux", "presence", "control")},
         "telemetry": public_detail(z,r,hass.states.get),
         "preview": {p["name"]:[{k:item[k] for k in ("id","level","color","kelvin")} for item in p["items"]]
                     for p in z["presets"] if z["control"]},
         "mode": (s.state if z["mode"] and (s := hass.states.get(z["mode"])) else ""),
         "effects": {p["name"]: effects(z,p) for p in z["presets"] if z["control"]},
         "presets": [p["name"] for p in z["presets"]],
         "status": "Automatik" if r.get("priority")=="Komfort" else
                   "Regel" if r.get("priority") in ("Regel","Zeitprogramm") else
                   "Szene" if r.get("timeline") else r.get("reason","Bereit")}
        for z, r in (zip(c.zones, c.runtime) if c else [])
        if z["share"] and not virtual.includes(z["lights"],hass.states.get,getattr(c,"registry",None))]})


def public_detail(z,r,get):
    """Keep local rule names and suppression history out of the legacy feed."""
    data=engine.detail(z,r,get)
    if data["priority"]=="Komfort":
        data.update(priority="Automatik",attributes={})
    data.pop("conflicts",None)
    data.pop("suppressed",None)
    categories={"Zeitprogramm","Präsenz","Konstantlicht","Tagesprofil","Nachtlicht","Zone",None}
    data["attributes"]={key:source if source in categories else "Regel"
                        for key,source in data["attributes"].items()}
    return data


@ws.websocket_command({vol.Required("type"): "light_captain/preview",
                       vol.Optional("test_event"):dispatch.seconds(0,49),
                       vol.Optional("elapsed"):dispatch.seconds(0,86400),
                       vol.Optional("assume"): vol.All({engine.ENTITY: vol.All(str,vol.Length(min=1,max=120))},
                                                       vol.Length(max=32)),
                       vol.Optional("comfort_event"):vol.In(["arrival","guide"]),
                       vol.Optional("arrival_source"):presence.RESIDENT,
                       vol.Required("zone"): ZONE, vol.Optional("time"): engine.CLOCK,
                       vol.Optional("weekday"): number(0,6)})
@ws.require_admin
@callback
def preview(hass,connection,msg):
    """Evaluate an unsaved draft with current measurements, without ownership or writes."""
    c=hass.data.get(DOMAIN)
    if not c:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    z=msg["zone"]
    now=dt.now()
    if "weekday" in msg:
        now+=timedelta(days=(msg["weekday"]-now.weekday())%7)
    if "time" in msg:
        h,m=map(int,msg["time"].split(":"))
        now=now.replace(hour=h,minute=m,second=0,microsecond=0)
    get=hass.states.get
    if assumptions:=msg.get("assume"):
        allowed={z["presence"],z["lux"],z["mode"],*z["extra"]}
        allowed.update(leaf["entity"] for rule in z["rules"] for leaf in builder.leaves(rule) if not leaf["attr"])
        if not assumptions.keys() <= allowed:
            return connection.send_error(msg["id"],"assume","Testwert gehört nicht zum Entwurf")
        simulated={eid:SimpleNamespace(state=value,entity_id=eid,
                    attributes={k:v for k,v in getattr(get(eid),"attributes",{}).items() if k!="restored"})
                   for eid,value in assumptions.items()}
        get=lambda eid: simulated.get(eid) or hass.states.get(eid)
    r={}
    clock=monotonic()
    if kind:=msg.get("comfort_event"):
        if not z["residents" if kind=="arrival" else "guideSensors"]:
            return connection.send_error(msg["id"],"source","Zuerst einen passenden Auslöser auswählen")
        try:
            presence.validate(z)
        except ValueError as err:
            return connection.send_error(msg["id"],"comfort",str(err))
        r["edges"]={kind:(clock,None)}
        if source:=msg.get("arrival_source"):
            if kind!="arrival" or source not in z["residents"]:
                return connection.send_error(msg["id"],"source","Unbekanntes Heimkehrprofil")
            r["assumed_arrival"]=source
    event=None
    if "test_event" in msg:
        index=msg["test_event"]
        if index>=len(z["rules"]) or not (event:=z["rules"][index].get("event")):
            return connection.send_error(msg["id"],"event","Ereignisregel auswählen")
    elapsed=msg.get("elapsed",0)
    zones=[z if other["name"]==z["name"] else other for other in getattr(c,"zones",[])]
    if not any(other is z for other in zones):
        zones.append(z)
    try:
        incoming=dispatch.links(zones)
    except ValueError as err:
        return connection.send_error(msg["id"],"link",str(err))
    r["incoming"]=incoming[z["name"]]
    effective=z["rules"]+r["incoming"]
    dispatch.simulate(r,effective,event,clock,elapsed)
    statuses=[None]*len(effective)
    # The test shows what the chosen mode does here, own values included.
    house=house_light.resolve(c.studio,z,get) if getattr(c,"studio",None) else None
    level,kelvin,reason=engine.evaluate({**z,"house":house} if house else z,r,c.stats,get,now,clock,statuses)
    report=builder.report(effective,statuses)
    report.update(incoming=[rule["name"] for rule in r["incoming"]],progress=dispatch.progress(r,clock),targets=[])
    selected={name for rule in z["rules"] if not rule.get("disabled") for name in rule.get("targets",())}
    running={zone["name"]:run for zone,run in zip(getattr(c,"zones",[]),getattr(c,"runtime",[]))}
    for other in zones:
        if other["name"] not in selected:
            continue
        received=incoming[other["name"]]
        if not any(item["origin"]==z["name"] for item in received):
            report["targets"].append(dict(name=other["name"],active=False))
            continue
        target={"incoming":received}
        rules=other["rules"]+received
        dispatch.simulate(target,rules,event,clock,elapsed)
        checks=[None]*len(rules)
        value,temp,note=engine.evaluate(other,target,c.stats,get,now,clock,checks)
        overlaps=builder.report(rules,checks,origin=z["name"])
        live=running.get(other["name"],{})
        warnings=[]
        if live.get("timeline") or live.get("suspended") or clock<live.get("pause",0):
            warnings.append("Pause oder Szenenfolge aktiv")
        if protection.blocks(other,live,hass.states.get):
            warnings.append("Zusatzlicht aktiv")
        if protection.guarded(other,hass.states.get):
            warnings.append("Andere Automatik aktiv oder unbekannt")
        if any(engine.state(hass.states.get,e) not in ("on","off") for e in other["lights"]):
            warnings.append("Leuchte nicht erreichbar")
        report["targets"].append(dict(name=other["name"],active=True,level=value,kelvin=temp,
            reason=note,warnings=warnings,total=overlaps["total"],conflicts=[
                dict(first=rules[p["first"]]["name"],second=rules[p["second"]]["name"],
                     preferred=rules[p["preferred"]]["name"],active=p["active"])
                for p in overlaps["conflicts"][:3]]))
    info=engine.detail(z,r,get)
    issues=[]
    if info["offline"]:
        issues.append("Leuchte nicht erreichbar")
    if info["conflicts"]:
        issues.append("Andere Automatik aktiv oder unbekannt")
    if info["actual"]:
        issues.append("Licht bereits eingeschaltet")
    if info["testFallback"]:
        issues.append("Optionale Sperre nicht erreichbar, sie wird übersprungen")
    if not z["schedule"] and not z["presence"] and not presence.enabled(z):
        issues.append("Präsenzsensor oder Zeitprogramm fehlt")
    connection.send_result(msg["id"],dict(time=now.isoformat(timespec="minutes"),
        rules=report,assumed=len(msg.get("assume",{})),
        duration=round(r["pulse"]["until"]-clock) if r.get("pulse") else None,
        level=level,kelvin=kelvin,reason=reason,priority=r["priority"],issues=issues,
        attributes=info["attributes"],suppressed=info["suppressed"],
        raw_lux=engine.inputs(dict(z,luxFactor=1),get)[1]))


IMAGE_CHOICE = vol.Schema({
    vol.Required("image"): vol.Any("", "off", vol.All(str, vol.Match(r"^(?:std:[a-z]{2,24}|[A-Za-z0-9_-]{8,128})\Z"))),
    vol.Required("x"): number(0,100), vol.Required("y"): number(0,100),
    vol.Required("zoom"): number(100,250), vol.Required("shade"): number(0,70),
    vol.Required("overlay"): number(0,60),
})


# "later" keeps the assistant from opening by itself. "trial" names the zones it left in simulation.
SETUP = vol.Schema({
    vol.Required("state"): vol.In(["later","trial","done"]),
    vol.Optional("zones", default=list): vol.All([vol.All(str, vol.Length(min=1, max=80))], vol.Length(max=2000), vol.Unique()),
})


@ws.websocket_command({vol.Required("type"): "light_captain/save",
                       vol.Optional("setup"): SETUP,
                       vol.Optional("lightProfiles"):fixtures.PROFILES,vol.Optional("profileRevision"):str,
                       vol.Optional("lightGroups"):groups.SCHEMA,vol.Optional("groupRevision"):str,
                       vol.Optional("confirm_protection",default=False):bool,
                       vol.Optional("roomImages"): vol.All({vol.All(str,vol.Length(min=1,max=128)): IMAGE_CHOICE},vol.Length(max=2000)),
                       vol.Optional("revision"):str,
                       vol.Required("zones"): [ZONE]})
@ws.require_admin
@callback
def save(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    zones = msg["zones"]
    if c and "revision" in msg and msg["revision"]!=c.revision:
        return connection.send_error(msg["id"],"stale","Zonen wurden zwischenzeitlich geändert. Bitte neu laden.")
    ids = [e for z in zones for e in z["lights"]]
    if not c or c.busy or len(ids) != len(set(ids)) or any(z["auto"] and not (z["presence"] or z["schedule"] or presence.enabled(z)) for z in zones):
        return connection.send_error(msg["id"], "invalid", "Doppelte Leuchte, fehlende Präsenz oder Steuerung beschäftigt")
    if len({z["name"].strip().casefold() for z in zones}) != len(zones):
        return connection.send_error(msg["id"], "name", "Zonennamen müssen eindeutig sein")
    approved = {protection.scope(z) for z in c.zones if z["protectionMode"]=="live"}
    try:
        dispatch.links(zones)
    except ValueError as err:
        return connection.send_error(msg["id"],"link",str(err))
    for z in zones:
        if (z["share"] or z["shareV3"]) and virtual.includes(z["lights"],hass.states.get,c.registry):
            return connection.send_error(msg["id"],"virtual","Zonen mit virtuellen Leuchten bleiben lokal. Connect-Freigaben ausschalten.")
        if z["protectionMode"]!="off" and not (z["panicEnabled"] or z["smokeSensor"] or z["alarmPanel"]):
            return connection.send_error(msg["id"], "source", "Auslöser für Zusatzlicht auswählen")
        if z["protectionMode"]=="live":
            if z["trial"]:
                return connection.send_error(msg["id"], "trial", "Im Simulationsbetrieb nur Vorschau möglich")
            if protection.scope(z) not in approved:
                if not msg.get("confirm_protection") or msg.get("revision")!=c.revision:
                    return connection.send_error(msg["id"], "confirm", "Zusatzlicht ausdrücklich bestätigen")
                if protection.signals(z,{},hass.states.get)[1]:
                    return connection.send_error(msg["id"], "source", "Rauchmelder oder Alarmanlage prüfen")
        if z["schedule"] and (z["presence"] or z["extra"] or z["simulate"] or not dispatch.has_schedule(z)):
            return connection.send_error(msg["id"], "schedule", "Zeitprogramm benötigt eine zeitlich oder durch Bedingungen begrenzte Startregel ohne Präsenz- und Urlaubssimulation · "+z["name"])
        sleep = [z["alternateSwitch"],z["alternatePresence"],z["alternateLux"]]
        if ((any(sleep) and not all(sleep+[z["presence"],z["lux"]]))
                or (z["secondLux"] and not z["lux"]) or z["holdOff"] in z["lights"]):
            return connection.send_error(msg["id"], "invalid", "Sensoren oder Ausschaltsperre prüfen · "+z["name"])
        if ((z["trial"] and (z["auto"] or z["sync"] or not (z["presence"] or z["schedule"] or presence.enabled(z))))
                or (z["offLux"] and z["offLux"]<=max(z["threshold"],z["shadeLux"],z["targetLux"]))
                or (z["targetLux"] and (not z["lux"] or z["band"]>=z["targetLux"] or z["minDim"]>z["level"]))
                or z["warm"]>z["cool"]
                or z["standby"]>z["watts"]):
            return connection.send_error(msg["id"], "invalid", "Simulation, Sensoren, Luxgrenzen oder Leistung prüfen · "+z["name"])
        if any((p["privacy"] and not z["cover"]) or
               bool(p["heatZone"].strip()) != bool(p["profile"].strip())
               for p in z["presets"]):
            return connection.send_error(msg["id"], "target", "Rollladen oder Heizzone und Profil fehlen")
        if (len({p["name"] for p in z["presets"]}) != len(z["presets"])
                or any(item["id"] not in z["lights"] for p in z["presets"] for item in p["items"])):
            return connection.send_error(msg["id"], "preset", "Szenennamen oder Lichtzuordnung prüfen")
    try:
        if sorted(ids)!=sorted(e for z in c.zones for e in z["lights"]):
            groups.expand(ids,hass.states.get,strict=True)
        modes.validate(zones)
        for z in zones:
            presence.validate(z)
            timeline.validate(z)
    except ValueError as err:
        return connection.send_error(msg["id"], "mode", str(err))
    options={**c.entry.options,"zones":zones}
    if "lightProfiles" in msg:
        if groups.revision(options.get("lightProfiles",{}))!=msg.get("profileRevision"):
            return connection.send_error(msg["id"],"stale","Geräteprofile neu laden")
        options["lightProfiles"]=msg["lightProfiles"]
    if "lightGroups" in msg:
        if groups.revision(options.get("lightGroups",[]))!=msg.get("groupRevision"):
            return connection.send_error(msg["id"],"stale","Gruppen neu laden")
        try:
            groups.validate(msg["lightGroups"],hass.states.get)
        except ValueError as err:
            return connection.send_error(msg["id"],"group",str(err))
        options["lightGroups"]=msg["lightGroups"]
    if "holds" in options:
        options["holds"]=room_switch.carry(zones,c.zones,options["holds"])
    if "roomImages" in msg:
        if any(c.areas.async_get_area(area) is None for area in msg["roomImages"]):
            return connection.send_error(msg["id"], "unknown_area", "Unbekannter Bereich in der Bildsicherung")
        options["roomImages"]=msg["roomImages"]
    if "setup" in msg:
        options["setup"]=msg["setup"]
    if options.get(studio_config.KEY):
        options[studio_config.KEY]=studio_config.rename(options[studio_config.KEY],c.zones,zones)
    hass.config_entries.async_update_entry(c.entry, options=options)
    c.configure()
    connection.send_result(msg["id"], True)




@ws.websocket_command({vol.Required("type"): "light_captain/virtual_light",
                       vol.Required("revision"): str, vol.Optional("create"): virtual.CREATE,
                       vol.Optional("remove"): str, vol.Optional("entity_id"): fixtures.LIGHT,
                       vol.Optional("confirmed", default=False): bool})
@ws.require_admin
@callback
def virtual_light(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not c or c.busy or not c.add_virtual:
        return connection.send_error(msg["id"], "busy", "Leuchtenverwaltung nicht bereit")
    try:
        virtual.update(c, msg)
    except (ValueError, vol.Invalid) as err:
        return connection.send_error(msg["id"], "virtual", str(err))
    connection.send_result(msg["id"], True)


@ws.websocket_command({vol.Required("type"):"light_captain/light_profile",
                       vol.Required("entity_id"):fixtures.LIGHT,
                       vol.Required("previous"):vol.Any(None,fixtures.PROFILE),
                       vol.Required("profile"):vol.Any(None,fixtures.PROFILE)})
@ws.require_admin
@callback
def set_light_profile(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    if not c or c.closed:
        return connection.send_error(msg["id"],"unloaded","Nicht geladen")
    profiles=dict(c.entry.options.get("lightProfiles",{}))
    eid=msg["entity_id"]
    if profiles.get(eid)!=msg["previous"]:
        return connection.send_error(msg["id"],"stale","Geräteprofil geändert. Bitte neu laden.")
    if msg["profile"] and any(msg["profile"].values()):
        profiles[eid]=msg["profile"]
    else:
        profiles.pop(eid,None)
    hass.config_entries.async_update_entry(c.entry,options={**c.entry.options,"lightProfiles":profiles})
    connection.send_result(msg["id"],True)


@ws.websocket_command({vol.Required("type"):"light_captain/groups",
                       vol.Optional("lightProfiles"):fixtures.PROFILES,vol.Optional("profileRevision"):str,
                       vol.Required("groupRevision"):str,vol.Required("lightGroups"):groups.SCHEMA})
@ws.require_admin
@callback
def save_groups(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    if not c or c.closed or c.busy:
        return connection.send_error(msg["id"],"busy","Bitte erneut versuchen")
    previous=c.entry.options.get("lightGroups",[])
    if groups.revision(previous)!=msg["groupRevision"]:
        return connection.send_error(msg["id"],"stale","Gruppen wurden geändert. Bitte neu laden.")
    try:
        groups.validate(msg["lightGroups"],hass.states.get,previous)
    except ValueError as err:
        return connection.send_error(msg["id"],"group",str(err))
    options={**c.entry.options,"lightGroups":msg["lightGroups"]}
    if "lightProfiles" in msg:
        if groups.revision(options.get("lightProfiles",{}))!=msg.get("profileRevision"):
            return connection.send_error(msg["id"],"stale","Geräteprofile neu laden")
        options["lightProfiles"]=msg["lightProfiles"]
    hass.config_entries.async_update_entry(c.entry,options=options)
    connection.send_result(msg["id"],True)


@ws.websocket_command({vol.Required("type"):"light_captain/group_run",
                       vol.Required("revision"):str,vol.Required("groupRevision"):str,
                       vol.Required("name"):str,vol.Required("token"):str,
                       vol.Required("action"):vol.In(["on","off","dim"]),
                       vol.Optional("level"):number(1,100)})
@ws.require_admin
@ws.async_response
async def run_group(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    if not c or c.closed or c.busy:
        return connection.send_error(msg["id"],"busy","Bitte erneut versuchen")
    items=c.entry.options.get("lightGroups",[])
    item=next((g for g in items if g["name"]==msg["name"]),None)
    if not item or groups.revision(items)!=msg["groupRevision"] or c.revision!=msg["revision"]:
        return connection.send_error(msg["id"],"stale","Gruppen oder Zonen geändert. Bitte neu laden.")
    try:
        index=groups.zones_index(c)
        info,targets,dim=groups.plan(item,hass.states.get,index)
    except ValueError as err:
        return connection.send_error(msg["id"],"group",str(err))
    if info["token"]!=msg["token"]:
        return connection.send_error(msg["id"],"stale","Verfügbare Ziele geändert. Bitte neu laden.")
    action=msg["action"]
    if action=="dim":
        if "level" not in msg:
            return connection.send_error(msg["id"],"level","Helligkeit fehlt")
        targets=dim
    if not targets:
        return connection.send_error(msg["id"],"empty","Keine freigegebenen Ziele")
    ctx=Context(user_id=connection.user.id)
    clock=monotonic()
    for i in groups.affected(targets,index):
        z,r=c.zones[i],c.runtime[i]
        timeline.stop(z,r,clock,"Manuelle Gruppe")
        dispatch.clear(r)
        presence.discard(r)
        r.update(owned=False,late=None,level=None,kelvin=None,simulation=False,context=ctx.id,
                 priority="Manuell",reason="Manuelle Gruppe",hold="Manuell",paused=z["auto"] or z["trial"],
                 pause=clock+60*z["pauseMinutes"],attributes={},suppressed=[])
    data={"entity_id":targets}
    if action=="dim":
        data["brightness_pct"]=msg["level"]
    c.busy=True
    try:
        await hass.services.async_call("light","turn_off" if action=="off" else "turn_on",
                                       data,blocking=True,context=ctx)
    except Exception:
        return connection.send_error(msg["id"],"failed","Gruppenbefehl eventuell teilweise ausgeführt")
    finally:
        c.busy=False
        c.schedule(0)
    connection.send_result(msg["id"],{"sent":len(targets)})


@ws.websocket_command({vol.Required("type"): "light_captain/room_image",
                       vol.Required("area_id"): vol.All(str, vol.Length(min=1, max=128)),
                       vol.Required("previous"): vol.Any(None, IMAGE_CHOICE),
                       vol.Required("image"): vol.Any(None, IMAGE_CHOICE)})
@ws.require_admin
@callback
def room_image(hass, connection, msg):
    """Keep local appearance separate from automation and shared zone data."""
    c = hass.data.get(DOMAIN)
    if not c:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    area = msg["area_id"]
    if c.areas.async_get_area(area) is None:
        return connection.send_error(msg["id"], "unknown_area", "Bereich nicht mehr vorhanden")
    images = dict(c.entry.options.get("roomImages", {}))
    if images.get(area) != msg["previous"]:
        return connection.send_error(msg["id"], "conflict", "Raumbild wurde inzwischen geändert")
    if msg["image"]:
        images[area] = msg["image"]
    else:
        images.pop(area, None)
    hass.config_entries.async_update_entry(c.entry, options={**c.entry.options, "roomImages": images})
    connection.send_result(msg["id"], images)


@ws.websocket_command({vol.Required("type"): "light_captain/setup",
                       vol.Required("setup"): SETUP})
@ws.require_admin
@callback
def save_setup(hass, connection, msg):
    """Remember how far the setup assistant got. Never touches zones or devices."""
    c = hass.data.get(DOMAIN)
    if not c:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    hass.config_entries.async_update_entry(c.entry, options={**c.entry.options, "setup": msg["setup"]})
    connection.send_result(msg["id"], msg["setup"])


AREAS = vol.All([vol.All(str, vol.Length(min=1, max=128))], vol.Length(max=2000), vol.Unique())
OVERVIEW = vol.Schema({
    vol.Required("widgets"): vol.All([vol.In(["metrics","rooms","actions","notices","favorites"])], vol.Unique()),
    vol.Required("kpis"): vol.All([vol.In(["on","rooms","auto","trial","offline","power","energy","presence"])], vol.Unique()),
    vol.Required("order"): AREAS,
    vol.Required("hidden"): AREAS,
    vol.Optional("unassigned", default=False): bool,
    # Tile size per area ("" holds lights without a room) and width per section.
    vol.Optional("sizes"): vol.All({vol.All(str, vol.Length(max=128)): vol.In(["s","m","l","xl"])}, vol.Length(max=2000)),
    vol.Optional("widths"): {vol.In(["metrics","rooms","actions","notices","favorites"]): vol.In(["third","half","wide","full"])},
})


@ws.websocket_command({vol.Required("type"): "light_captain/overview",
                       vol.Required("previous"): vol.Any(None, OVERVIEW),
                       vol.Required("overview"): vol.Any(None, OVERVIEW)})
@ws.require_admin
@callback
def save_overview(hass, connection, msg):
    """Store which rooms and tiles the start page shows. Never touches zones or devices."""
    c = hass.data.get(DOMAIN)
    if not c:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    if c.entry.options.get("overview") != msg["previous"]:
        return connection.send_error(msg["id"], "conflict", "Übersicht wurde inzwischen geändert. Bitte neu laden.")
    options = {k: v for k, v in c.entry.options.items() if k != "overview"}
    overview = None
    if msg["overview"]:
        # Areas deleted in Home Assistant must not pile up in the stored layout.
        overview = {**msg["overview"], **{k: [a for a in msg["overview"][k] if c.areas.async_get_area(a) is not None]
                                          for k in ("order", "hidden")}}
        if "sizes" in overview:
            overview["sizes"] = {a: s for a, s in overview["sizes"].items() if not a or c.areas.async_get_area(a) is not None}
        options["overview"] = overview
    hass.config_entries.async_update_entry(c.entry, options=options)
    connection.send_result(msg["id"], overview)


# Hidden keys name a light, a scene, "preset:<zone>/<scene>" or "value:<reading>".
ROOM_VIEW = vol.Schema({
    vol.Required("hidden"): vol.All([vol.All(str, vol.Length(min=1, max=300))], vol.Length(max=2000), vol.Unique()),
    vol.Required("scenes"): vol.All([entity("scene", False)], vol.Length(max=500), vol.Unique()),
})


@ws.websocket_command({vol.Required("type"): "light_captain/room_view",
                       vol.Required("area_id"): vol.All(str, vol.Length(max=128)),
                       vol.Required("previous"): vol.Any(None, ROOM_VIEW),
                       vol.Required("view"): vol.Any(None, ROOM_VIEW)})
@ws.require_admin
@callback
def save_room_view(hass, connection, msg):
    """Store what one room page shows. An empty area holds the lights without a room."""
    c = hass.data.get(DOMAIN)
    if not c:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    area, stored = msg["area_id"], c.entry.options.get("roomViews", {})
    if area and c.areas.async_get_area(area) is None:
        return connection.send_error(msg["id"], "unknown_area", "Bereich nicht gefunden")
    if stored.get(area) != msg["previous"]:
        return connection.send_error(msg["id"], "conflict", "Raum wurde inzwischen geändert. Bitte neu laden.")
    views = {k: v for k, v in stored.items() if k != area and (not k or c.areas.async_get_area(k) is not None)}
    if msg["view"] and any(msg["view"].values()):
        views[area] = msg["view"]
    options = {k: v for k, v in c.entry.options.items() if k != "roomViews"}
    if views:
        options["roomViews"] = views
    hass.config_entries.async_update_entry(c.entry, options=options)
    connection.send_result(msg["id"], views.get(area))


def effects(z,p):
    labels = []
    if p["privacy"]:
        labels.append("Sichtschutz · "+z["cover"])
    if p["heatZone"].strip() and p["profile"].strip():
        labels.append("Heizung · "+p["heatZone"]+" → "+p["profile"])
    labels.extend("Effekt · "+item["id"]+" → "+item["effect"] for item in p["items"] if item.get("effect"))
    return labels


async def play(c, z, r, p, user, actions=()):
    """Start a scene of a zone. The automation waits, exactly as after a change by hand."""
    if protection.blocks(z,r,c.hass.states.get):
        raise ValueError("Zusatzlicht aktiv")
    c.busy = True
    ctx = Context(user_id=user)
    timeline.stop(z,r,monotonic(),"Neue Szene")
    dispatch.clear(r)
    presence.discard(r)
    r.update(context=ctx.id, owned=False, late=None, level=None, simulation=False, hold="Szene · "+p["name"],reason="Szene · "+p["name"],
             pause=monotonic()+60*z["pauseMinutes"])
    try:
        for item in p["items"]:
            await c.send(item, p["fade"], ctx)
        for domain, service, data in actions:
            if protection.blocks(z,r,c.hass.states.get):
                raise ValueError("Zusatzlicht aktiv")
            await c.hass.services.async_call(domain, service, data, blocking=True, context=ctx)
        c.rule_event("preset",(z["name"],p["name"]),{})
    except Exception as err:
        raise ValueError("Szene eventuell teilweise ausgeführt · "+str(err)) from err
    finally:
        c.busy = False
    c.publish()


@ws.websocket_command({vol.Required("type"): "light_captain/run",
                       vol.Required("zone"): str, vol.Required("preset"): str,
                       vol.Optional("confirmed", default=list): [str],
                       vol.Optional("remote", default=False): bool})
@ws.require_admin
@ws.async_response
async def run(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not c or c.busy:
        return connection.send_error(msg["id"], "busy", "Bitte erneut versuchen")
    for z, r in zip(c.zones, c.runtime):
        if z["name"] != msg["zone"] or (msg["remote"] and
                (not z["share"] or not z["control"] or virtual.includes(z["lights"],hass.states.get,c.registry))):
            continue
        if protection.blocks(z,r,hass.states.get):
            return connection.send_error(msg["id"], "active", "Zusatzlicht aktiv")
        for p in z["presets"]:
            if p["name"] != msg["preset"]:
                continue
            if effects(z,p) != msg["confirmed"]:
                return connection.send_error(msg["id"], "confirm", "Zusatzaktionen erneut bestätigen")
            try:
                fixtures.check_effects(p["items"],hass.states.get)
            except ValueError as err:
                return connection.send_error(msg["id"],"effect",str(err))
            actions = []
            if p["privacy"]:
                actions.append(("shutter_captain", "privacy",
                                {"entity_id": [z["cover"]], "override_lockout": False}))
            if p["heatZone"].strip() and p["profile"].strip():
                actions.append(("heating_captain", "set_profile",
                                {"zone": [p["heatZone"].strip()], "profile": p["profile"].strip()}))
            if any(not hass.services.has_service(d,s) for d,s,_ in actions):
                return connection.send_error(msg["id"], "unavailable", "Captain-Dienst fehlt")
            try:
                await play(c, z, r, p, connection.user.id, actions)
                connection.send_result(msg["id"], True)
            except Exception as err:
                connection.send_error(msg["id"], "failed", str(err))
            return
    connection.send_error(msg["id"], "missing", "Szene nicht freigegeben oder entfernt")


@ws.websocket_command({vol.Required("type"):"light_captain/panic",vol.Required("active"):bool,
                       vol.Required("revision"):str,vol.Required("zone"):str})
@ws.require_admin
@callback
def panic(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    if not c or c.closed or c.revision!=msg["revision"]:
        return connection.send_error(msg["id"],"stale","Bitte neu laden")
    for z,r in zip(c.zones,c.runtime):
        if z["name"]==msg["zone"] and z["panicEnabled"] and z["protectionMode"]!="off":
            r["panic"]=msg["active"]
            if z["protectionMode"]=="live":
                c.schedule(0)
            return connection.send_result(msg["id"],True)
    connection.send_error(msg["id"],"disabled","Paniklicht nicht freigegeben")


@ws.websocket_command({vol.Required("type"):"light_captain/timeline",
                       vol.Required("revision"):str,vol.Required("zone"):str,
                       vol.Required("action"):vol.In(["start","pause","resume","stop"]),
                       vol.Optional("name"):str,vol.Optional("job"):str})
@ws.require_admin
@callback
def timeline_command(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    if not c or c.closed or c.revision!=msg["revision"]:
        return connection.send_error(msg["id"],"stale","Bitte neu laden")
    if c.busy and msg["action"]!="stop":
        return connection.send_error(msg["id"],"busy","Bitte erneut versuchen")
    for z,r in zip(c.zones,c.runtime):
        if z["name"]!=msg["zone"]:
            continue
        clock=monotonic()
        if msg["action"] in ("start","resume") and protection.blocks(z,r,hass.states.get):
            return connection.send_error(msg["id"],"active","Zusatzlicht aktiv")
        try:
            if msg["action"]=="start":
                plan=next((p for p in z["timelines"] if p["name"]==msg.get("name")),None)
                if plan is None:
                    raise ValueError("Szenenfolge fehlt")
                timeline.start(z,r,plan,Context(user_id=connection.user.id),hass.states.get,clock)
                dispatch.clear(r)
                presence.discard(r)
            else:
                timeline.control(z,r,msg["action"],msg.get("job"),clock,hass.states.get)
        except ValueError as err:
            return connection.send_error(msg["id"],"timeline",str(err))
        c.schedule(0)
        return connection.send_result(msg["id"],timeline.status(r,clock))
    connection.send_error(msg["id"],"missing","Zone fehlt")


def set_hold(c,z,r,hold):
    holds=dict(c.entry.options.get("holds",{}))
    key=insights.key(z)
    if hold:
        dispatch.clear(r)
        timeline.stop(z,r,monotonic(),"Automatikpause")
        holds[key]=hold
    else:
        holds.pop(key,None)
    c.hass.config_entries.async_update_entry(c.entry, options={**c.entry.options,"holds":holds})
    r["suspended"]=hold
    r["paused"]=bool(hold) or monotonic()<r.get("pause",0)


def hold_of(z,mode):
    hold={"mode":mode}
    if mode=="timed":
        hold["until"]=utc().timestamp()+60*z["pauseMinutes"]
    if mode=="day":
        hold["date"]=dt.now().date().isoformat()
    return hold


@ws.websocket_command({vol.Required("type"):"light_captain/hold",vol.Required("zone"):str,
                       vol.Required("revision"):str,
                       vol.Required("mode"):vol.In(["timed","day","vacant","manual","resume"])})
@ws.require_admin
@callback
def hold_zone(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    if not c or c.busy or c.revision!=msg["revision"]:
        return connection.send_error(msg["id"],"stale","Bitte neu laden und erneut versuchen")
    mode=msg["mode"]
    for z,r in zip(c.zones,c.runtime):
        if z["name"]!=msg["zone"] or not (z["auto"] or z["trial"]):
            continue
        if mode=="vacant" and (z["schedule"] or engine.inputs(z,hass.states.get)[0]!="on"):
            return connection.send_error(msg["id"],"presence","Keine aktive Raumpräsenz")
        set_hold(c,z,r,None if mode=="resume" else hold_of(z,mode))
        c.schedule(0)
        return connection.send_result(msg["id"],True)
    connection.send_error(msg["id"],"missing","Keine aktive Zone")


@ws.websocket_command({vol.Required("type"):"light_captain/reset_learning",vol.Required("zone"):str})
@ws.require_admin
@callback
def reset_learning(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    for z in c.zones if c else []:
        if z["name"]==msg["zone"]:
            rec=c.stats.get(insights.key(z),{})
            for k in ("learn","colors","weekend","weekday"):
                rec.pop(k,None)
            c.store.async_delay_save(lambda:c.stats,1)
            return connection.send_result(msg["id"],True)
    connection.send_error(msg["id"],"missing","Zone fehlt")


@ws.websocket_command({vol.Required("type"):"light_captain/connect_v3",
                       vol.Optional("area_id"):str,vol.Optional("diagnostics",default=False):bool})
@ws.require_admin
@ws.async_response
async def connect_v3_ws(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    if not c or not c.captain_connect:
        return connection.send_error(msg["id"],"unloaded","Light Captain")
    adapter=c.captain_connect
    if msg["diagnostics"]:
        from homeassistant.loader import async_get_custom_components
        result=await adapter.diagnostics(await async_get_custom_components(hass))
    else:
        result=adapter.get_snapshot(msg.get("area_id"))
    connection.send_result(msg["id"],result)


@ws.websocket_command({vol.Required("type"):"light_captain/connect_deviations",
                       vol.Optional("signature"):vol.All(str,vol.Length(max=64)),
                       vol.Optional("accepted",default=True):bool})
@ws.require_admin
@callback
def connect_deviations(hass,connection,msg):
    c=hass.data.get(DOMAIN)
    exchange=getattr(c.captain_connect,"exchange",None) if c else None
    if not exchange:
        return connection.send_error(msg["id"],"unloaded","Light Captain")
    if "signature" in msg:
        try:
            exchange.accept(msg["signature"],msg["accepted"])
        except ValueError:
            return connection.send_error(msg["id"],"missing","Die Abweichung besteht nicht mehr. Bitte neu laden.")
        hass.config_entries.async_update_entry(c.entry,options={**c.entry.options,"connectAccepted":exchange.accepted})
    connection.send_result(msg["id"],exchange.deviations)


@ws.websocket_command({vol.Required("type"):"light_captain/connect_follow",
                       vol.Inclusive("on","follow"):bool,vol.Inclusive("map","follow"):{str:str}})
@ws.require_admin
@callback
def connect_follow(hass,connection,msg):
    """Show or change whether Light Captain adopts the house mode of 3D Captain by itself."""
    c=hass.data.get(DOMAIN)
    follower=getattr(getattr(c.captain_connect,"exchange",None),"follower",None) if c else None
    if not follower:
        return connection.send_error(msg["id"],"unloaded","Light Captain")
    if "on" in msg:
        try:
            follower.configure(msg["on"],msg["map"])
        except ValueError as err:
            return connection.send_error(msg["id"],"invalid",str(err))
    connection.send_result(msg["id"],dict(follower.state(),actions=list(modes.MODES[:-1]),
        zones=sum(bool(z["mode"]) for z in c.zones),shared=connect31.shared(c)))


@ws.websocket_command({vol.Required("type"):"light_captain/room_values"})
@ws.require_admin
@ws.async_response
async def room_values(hass,connection,msg):
    """Shared readings of the other Captains per area, for display only."""
    c=hass.data.get(DOMAIN)
    if not c or not c.captain_connect:
        return connection.send_error(msg["id"],"unloaded","Light Captain")
    connection.send_result(msg["id"],await c.captain_connect.room_values())


async def async_setup(hass, config):
    folder=Path(__file__).parent
    await hass.http.async_register_static_paths([
        StaticPathConfig("/light_captain/panel.js", str(folder/"panel.js"), False),
        StaticPathConfig("/light_captain/rooms", str(folder/"rooms"), True),
        StaticPathConfig("/light_captain/household.js", str(folder/"frontend"/"household.js"), False),
        StaticPathConfig("/light_captain/handover.js", str(folder/"frontend"/"handover.js"), False),
        StaticPathConfig("/light_captain/studio.js", str(folder/"frontend"/"studio.js"), False),
        StaticPathConfig("/light_captain/captain-deviations.js", str(folder/"frontend"/"captain-deviations.js"), False)])
    for command in (read, connect, save, run, reset_learning, preview, connect_v3_ws, connect_deviations, connect_follow, room_image, hold_zone, timeline_command, panic, save_groups, run_group, set_light_profile, virtual_light, save_overview, save_room_view, save_setup, room_values, watch.quiet):
        ws.async_register_command(hass, command)
    studio_api.register(hass)
    from . import household
    from . import handover
    for command in (*household.COMMANDS, *handover.COMMANDS, *room_switch.COMMANDS):
        ws.async_register_command(hass, command)
    return True


def household_enabled(c):
    return c.entry.options.get("household") is True


def household_view(c):
    """What the release covers. One from before the overview existed stays on the plain page until somebody decides."""
    stored = c.entry.options.get(VIEW) or {}
    page = stored.get("page")
    if page not in PAGES:
        page = "simple" if household_enabled(c) else "overview"
    return dict(page=page, analysis=page == "overview" and stored.get("analysis") is True)


async def register_panel(hass, household, replace=False):
    """Everybody sees the entry only after the release for the household. The panel shows them the plain view."""
    if replace:
        frontend.async_remove_panel(hass, URL)
    await panel_custom.async_register_panel(hass, webcomponent_name="light-captain-panel",
        frontend_url_path=URL, module_url="/light_captain/panel.js?v=1.9.0",
        sidebar_title="Light Captain", sidebar_icon="mdi:lightbulb-group", require_admin=not household)


async def async_setup_entry(hass, entry):
    from homeassistant.helpers.storage import Store
    from homeassistant.helpers import entity_registry,device_registry,area_registry,floor_registry
    store = Store(hass, 1, DOMAIN+"."+entry.entry_id)
    stats = await store.async_load() or {}
    for record in stats.values():
        for row in record.get("days",{}).values():
            row.pop("last",None)
    await register_panel(hass, entry.options.get("household") is True)
    c = hass.data[DOMAIN] = Controller(hass, entry)
    c.store = store
    c.stats = stats
    c.registry = entity_registry.async_get(hass)
    c.areas = area_registry.async_get(hass)
    c.devices = device_registry.async_get(hass)
    studio_store = Store(hass, 1, DOMAIN+".studio."+entry.entry_id)
    c.studio.restore(await studio_store.async_load())
    c.studio.store = studio_store
    owned_store = Store(hass, 1, DOMAIN+".owned."+entry.entry_id)
    c.ownership.restore(await owned_store.async_load())
    c.ownership.store = owned_store
    entry.runtime_data=c
    try:
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    except BaseException:
        c.closed = True
        c.cancel_listeners()
        c.studio.close()
        hass.data.pop(DOMAIN, None)
        frontend.async_remove_panel(hass, URL)
        raise
    registries=(c.registry,device_registry.async_get(hass),c.areas,floor_registry.async_get(hass))
    adapter=c.captain_connect=CaptainConnect(c,registries,"1.9.0")
    adapter.exchange=Exchange(hass,DOMAIN,entry.entry_id,adapter.own_snapshot,registries,"homeassistant://"+URL,
                              accepted=entry.options.get("connectAccepted",()))
    adapter.exchange.follower=connect31.follower(c,c.studio.data["follow"],c.studio.keep_follow)
    for name in ("entity_registry_updated","device_registry_updated","area_registry_updated","floor_registry_updated"):
        entry.async_on_unload(hass.bus.async_listen(name,c.captain_connect.schedule))
        entry.async_on_unload(hass.bus.async_listen(name,c.studio.forget_places))
    c.partners=Partners(c)
    c.partners.start()
    # Rooms are known only now, and lamps of other integrations may still arrive while Home Assistant starts.
    c.studio.configure()
    if not getattr(hass,"is_running",True):
        entry.async_on_unload(hass.bus.async_listen("homeassistant_started",c.studio.forget_places))
    c.captain_connect.refresh_sources()
    adapter.exchange.start()
    entry.async_on_unload(hass.bus.async_listen("homeassistant_stop",c.ownership.stopping))
    entry.async_on_unload(async_track_time_interval(hass, c.tick, timedelta(seconds=10)))
    return True


async def async_unload_entry(hass, entry):
    c = hass.data[DOMAIN]
    if c.busy:
        return False
    c.busy = True
    try:
        if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
            return False
    finally:
        c.busy = False
    c.add_virtual = None
    if c.ownership.store:
        await c.ownership.store.async_save(c.ownership.data())
    hass.data.pop(DOMAIN)
    c.closed = True
    c.captain_connect.close()
    c.cancel_listeners()
    if c.partners:
        c.partners.close()
    c.studio.close()
    await c.store.async_save(c.stats)
    if c.studio.store:
        await c.studio.store.async_save(c.studio.data)
    frontend.async_remove_panel(hass, URL)
    return True


async def async_remove_entry(hass, entry):
    from homeassistant.helpers.storage import Store
    await Store(hass, 1, DOMAIN+"."+entry.entry_id).async_remove()
    await Store(hass, 1, DOMAIN+".studio."+entry.entry_id).async_remove()
    await Store(hass, 1, DOMAIN+".owned."+entry.entry_id).async_remove()
    from . import handover
    await handover.restore(hass, entry)
