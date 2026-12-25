import asyncio
import json
from pathlib import Path
from types import SimpleNamespace as NS
from unittest.mock import Mock
from test_controller import lc
from datetime import timedelta
from custom_components.light_captain import connect_v3 as api

root=Path("contracts/3.0")
contract=json.loads((root/"contract.json").read_text())
registry=Mock()
registry.async_get.return_value=NS(id="test",area_id="a",device_id=None)
registry.async_get_area.return_value=NS(floor_id=None)
z=lc.ZONE(dict(name="Test",lights=["light.test"],presence="",lux="",away="",cover="",climate="",
               scenes=[],share=True,auto=False,level=80,low=5,night=False,threshold=100,delay=30))
hass=NS(states={"light.test":NS(state="on",attributes={},last_updated=api.utc())},bus=Mock())
c=NS(entry=NS(entry_id="entry"),zones=[z],runtime=[{}],hass=hass)
a=api.CaptainConnect(c,[registry]*4,"1.7.0")
assert not a.get_snapshot()["rooms"]
assert not z["shareV3"] and not z["localArea"]
hass.data={lc.DOMAIN:c}
conn=Mock()
lc.connect(hass,conn,dict(id=1))
assert conn.send_result.call_args.args[1]["version"]==1
assert len(conn.send_result.call_args.args[1]["zones"])==1
z["shareV3"]=True
z.update(residents=["person.test_member"],guideSensors=["binary_sensor.gate"],
         arrivalProfiles={"person.test_member":{"level":42,"seconds":60}})
assert not a.get_snapshot("b")["rooms"]
assert set(contract["manifest"])<=a.get_manifest().keys()
snap=a.get_snapshot("a")
assert not any(k in json.dumps(snap) for k in ("person.test_member","binary_sensor.gate","arrivalProfiles","room.occupancy"))
assert set(contract["snapshot"])<=snap.keys()
assert set(contract["value"])<=snap["rooms"][0]["values"][0].keys()
a.publish()
a.publish()
assert hass.bus.async_fire.call_count==1
event,payload=hass.bus.async_fire.call_args.args
assert event==api.EVENT and set(contract[event])<=payload.keys()
assert "light.test" not in str(payload)
hass.states.clear()
assert a.get_snapshot()["rooms"][0]["values"][0]["value"] is None
fixture=json.loads((root/"fixture.json").read_text())
row={}
example=json.loads((root/"snapshot.json").read_text())
example["generated_at"]=example["rooms"][0]["values"][0]["measured_at"]=api.timestamp(api.utc())
partner=NS(get_manifest=lambda:fixture,get_snapshot=lambda area_id:example)
asyncio.run(api.inspect_partner(partner,row))
assert row["status"]=="connected"
assert row["rooms"][0]["missing"]==0
fixture["connect_version"]="2.0"
asyncio.run(api.inspect_partner(partner,row))
assert row["status"]=="limited"
fixture["connect_version"]="4.0"
asyncio.run(api.inspect_partner(partner,row))
assert row["status"]=="incompatible"
a.close()
assert not a.get_snapshot()["rooms"]


async def compatibility():
    hass.loop=asyncio.get_running_loop()
    b=api.CaptainConnect(c,[registry]*4,"1.7.0")
    registry.async_get.side_effect=lambda eid:NS(id="stable",device_id="dev",area_id=None) if "." in eid else NS(id=eid,area_id="a")
    registry.async_get_area.side_effect=lambda key:NS(floor_id="first") if key in ("a","b") else None
    z.update(localArea="b",power="sensor.power",lux="sensor.lux")
    hass.states.update({"sensor.power":NS(state="0.5",last_updated=api.utc(),attributes={"unit_of_measurement":"kW"}),
                        "sensor.lux":NS(state="55",last_updated=api.utc()-timedelta(days=1),attributes={"unit_of_measurement":"lx"})})
    room=b.get_snapshot("b")["rooms"][0]
    assert room["floor_id"]=="first" and "light.test" in room["conflicts"]
    values={v["capability"]:v for v in room["values"]}
    assert values["energy.power"]["value"]==500 and values["energy.power"]["unit"]=="W"
    assert values["room.illuminance"]["quality"]=="stale" and values["room.illuminance"]["value"] is None
    assert values["lighting.state"]["entity_registry_id"]=="stable"
    assert not b.get_snapshot("a")["rooms"]
    z["localArea"]="removed"
    assert b.get_snapshot()["issues"]==["unknown_area"]
    z["localArea"]="a"
    b.refresh_sources()
    timer=b.pending
    b.schedule()
    assert b.pending is timer
    timer.cancel()
    b.publish()
    z["shareV3"]=False
    b.publish()
    assert hass.bus.async_fire.call_args.args[1]["area_ids"]==["a"]
    assert not b.get_snapshot()["rooms"]
    z["shareV3"]=True
    def entry(domain,adapter):
        return NS(domain=domain,entry_id=c.entry.entry_id if adapter is b else domain,
                  state="loaded",runtime_data=NS(captain_connect=adapter))
    def denied():
        raise PermissionError("must not leave provider")
    async def bad():
        return {"plugin_id":"bad_captain"}
    fixture["connect_version"]="3.0"
    stale=NS(get_manifest=lambda:fixture,get_snapshot=lambda area_id:dict(snap,plugin_id=fixture["plugin_id"],generated_at="2000-01-01T00:00:00Z"))
    entries=[entry("light_captain",b),entry("heating_captain",None),
             entry("blocked_captain",NS(get_manifest=denied)),entry("bad_captain",NS(get_manifest=bad)),
             entry("example_captain",stale)]
    hass.config_entries=NS(async_entries=lambda:entries)
    status={r["plugin_id"]:r for r in await b.diagnostics({"fab3d":NS(version="2.1")})}
    assert status["light_captain"]["status"]=="connected"
    assert status["heating_captain"]["status"]=="limited"
    assert status["fab3d"]["status"]=="not_loaded"
    assert status["shutter_captain"]["status"]=="not_installed"
    assert status["blocked_captain"]["status"]=="permission_required"
    assert status["bad_captain"]["status"]=="error"
    assert status["example_captain"]["error"]=="stale"
    assert "must not leave provider" not in str(status)
    heating=dict(plugin_id="heating_captain",config_entry_id="heating_captain")
    activity=dict(source=heating,kind="measured",unit=None,quality="ok",value=False,
                  measured_at=api.timestamp(api.utc()))
    flat=dict(heating,schema_version="3.0",generated_at=api.timestamp(api.utc()),
              rooms=[dict(area_id="a",capabilities={"heating.demand":[activity]})])
    heat=NS(get_manifest=lambda:dict(heating,plugin_version="1.4.1",connect_version="3.0",
            capabilities=["heating.demand"],status="connected"),get_snapshot=denied,
            get_snapshot_flat=lambda area_id:flat)
    entries[:]=[entry("heating_captain",heat)]
    assert (await b.diagnostics({}))[0]["status"]=="connected"
    heating["config_entry_id"]="wrong"
    assert (await b.diagnostics({}))[0]["status"]=="error"
    shutter=dict(plugin_id="shutter_captain",config_entry_id="shutter_captain")
    stamp=api.timestamp(api.utc())
    state=dict(value="closed",unit=None,quality="ok",kind="measured",observed_at=stamp)
    item=dict(source=dict(entity_id="cover.demo",device_id="motor"),
              state=state,position=dict(state,value=0,unit="%"))
    room=dict(area_id="a",capabilities={"shutter.state":[item]})
    payload=dict(shutter,schema_version="3.0",generated_at=stamp,rooms=[room])
    provider=NS(get_manifest=lambda:dict(shutter,plugin_version="4.6.1",connect_version="3.0",
                capabilities=["shutter.state"],status="connected"),get_snapshot=lambda area_id:payload)
    entries[:]=[entry("shutter_captain",provider)]
    async def report():
        return next(r for r in await b.diagnostics({}) if r["plugin_id"]=="shutter_captain")
    result=await report()
    assert result["status"]=="connected" and result["devices"]==1 and result["rooms"][0]["missing"]==0
    item["position"]["value"]=120
    assert (await report())["status"]=="error"
    item["position"].update(value=None,quality="unavailable")
    assert (await report())["rooms"][0]["missing"]==1
    payload["config_entry_id"]="other"
    assert (await report())["status"]=="error"
    # Room page: named and flat readings, several rooms and sources, only fresh and plausible values
    registry.async_get_area.side_effect=lambda key:NS(floor_id=None) if key in ("a","b") else None
    def live(value,unit=None,**x):
        return dict(value=value,unit=unit,quality="ok",kind="measured",observed_at=api.timestamp(api.utc()),**x)
    def provider(domain,rooms,**x):
        head=dict(plugin_id=domain,config_entry_id=domain)
        snapshot=dict(head,schema_version="3.0",generated_at=api.timestamp(api.utc()),
                      rooms=[dict(area_id=k,capabilities=v) for k,v in rooms.items()])
        return entry(domain,NS(get_manifest=lambda:dict(head,connect_version="3.0",status="connected",**x),
                               get_snapshot=lambda area_id=None:dict(snapshot,**x)))
    old=api.timestamp(api.utc()-timedelta(hours=2))
    warm=provider("heating_captain",{
        "a":{"room.temperature":[dict(source={},temperature=live(20,"°C")),dict(source={},temperature=live(21,"°C"))],
             "room.climate":[dict(humidity=live(48,"%"),outdoor=live(3,"°C"))],
             "heating.target":[dict(reported=live(21.5,"°C"),planned=live(19,"°C"))],
             "heating.demand":[dict(heating_active=live(False),heating=live(True))],
             "window.state":[dict(opened=live(False)),dict(opened=live(True))]},
        "b":{"room.temperature":[dict(temperature=dict(live(19,"°C"),observed_at=old))],
             "room.climate":[dict(humidity=live(140,"%"))],"window.state":[dict(opened=live(1))]},
        "gone":{"room.temperature":[dict(temperature=live(20,"°C"))]}})
    blinds=provider("shutter_captain",{"a":{"shutter.state":[dict(state=live("open"),position=live(40,"%")),
                                                             dict(state=live("closed"),position=live(0,"%"))]}})
    flat3d=provider("fab3d",{"a":{"room.temperature":[live(25,"°C")]},"b":{"room.temperature":[live(18.25,"°C"),dict(live(99,"°C"),quality="stale")]}})
    wrong=provider("other_captain",{"b":{"room.humidity":[live(50,"%")]}},schema_version="2.0")
    entries[:]=[flat3d,entry("light_captain",b),blinds,wrong,entry("bad_captain",NS(get_manifest=denied)),
                entry("empty_captain",None),warm]
    values=await b.room_values()
    assert set(values)=={"a","b"}
    assert values["a"]=={"temperature":dict(value=20.5,unit="°C",source="heating_captain"),
        "humidity":dict(value=48,unit="%",source="heating_captain"),
        "target":dict(value=21.5,unit="°C",source="heating_captain"),
        "heating":dict(value=False,unit=None,count=0,source="heating_captain"),
        "window":dict(value=True,unit=None,count=1,source="heating_captain"),
        "cover":dict(value="partly",unit=None,source="shutter_captain"),
        "shutter":dict(value=20,unit="%",source="shutter_captain")}
    assert values["b"]=={"temperature":dict(value=18.2,unit="°C",source="fab3d")}
    entries.clear()
    assert await b.room_values()=={}
    assert all(r["status"]=="not_installed" for r in await b.diagnostics({}))
    b.close()
    assert not b.active and not b.pending


asyncio.run(compatibility())

for count in (5,500):
    lamps=[f"light.fixture_{i}" for i in range(count)]
    registry.async_get.side_effect=lambda eid:NS(id=eid,device_id=None,area_id=f"area_{int(eid.split('_')[-1])//5}")
    registry.async_get_area.side_effect=lambda key:NS(floor_id=f"floor_{int(key.split('_')[-1])//20}")
    hass.states={eid:NS(state="on",attributes={"brightness":255},last_updated=api.utc()) for eid in lamps}
    c.zones=[dict(z,lights=lamps[i:i+5],localArea="",lux="",power="",trial=True) for i in range(0,count,5)]
    c.runtime=[dict(level=80,requested_at=api.timestamp(api.utc()-timedelta(hours=2))) for _ in c.zones]
    adapter=api.CaptainConnect(c,[registry]*4,"1.7.0")
    rooms=adapter.get_snapshot()["rooms"]
    assert len(rooms)==count//5 and len({r["floor_id"] for r in rooms})==(1 if count==5 else 5)
    assert len(adapter.get_snapshot("area_0")["rooms"])==1
    targets=[v for r in rooms for v in r["values"] if v["kind"]=="requested"]
    assert len(targets)==count and all(v["value"] is None and v["quality"]=="stale" for v in targets)
    adapter.close()
print("Connect tests passed")
