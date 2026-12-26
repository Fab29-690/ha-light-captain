"""Synthetic tests for appearance persistence, Suite data and light profiles."""
import asyncio
from datetime import datetime
from types import SimpleNamespace as NS
from unittest.mock import Mock

import voluptuous as vol
from test_controller import lc
from custom_components.light_captain import connect_v3 as api
from custom_components.light_captain.profiles import daylight


def invalid(schema, value):
    try:
        schema(value)
    except vol.Invalid:
        return
    raise AssertionError("Invalid input accepted")


for choice, valid in (("std:kitchen", True), ("std:", False), ("std:../x", False), ("std:Kitchen", False)):
    try:
        lc.IMAGE_CHOICE(dict(image=choice, x=50, y=50, zoom=100, shade=0, overlay=12))
        assert valid, choice
    except lc.vol.Invalid:
        assert not valid, choice
room = lc.IMAGE_CHOICE(dict(image="fixture_picture", x=12, y=54, zoom=190, shade=5, overlay=40))
for path in ("../escape", "/local/test", "https://invalid.example", "a" * 129):
    invalid(lc.IMAGE_CHOICE, dict(room, image=path))
invalid(lc.IMAGE_CHOICE, dict(room, zoom=99))
invalid(lc.IMAGE_CHOICE, dict(room, shade=90))
entry = NS(options={"extension": True}, entry_id="test_entry")
def update(entry, options):
    entry.options = options

hass = NS(config_entries=NS(async_update_entry=update), states={}, config=NS(components=set()))
controller = lc.Controller(hass, entry)
controller.areas = NS(async_get_area=lambda area: NS(floor_id=None) if area == "studio" else None)
hass.data = {lc.DOMAIN: controller}
conn = Mock()
msg = dict(id=1, area_id="studio", previous=None, image=room)
lc.room_image(hass, conn, msg)
assert entry.options["roomImages"]["studio"] == room
lc.room_image(hass, conn, msg)
assert conn.send_error.call_args.args[1] == "conflict"
lc.room_image(hass, conn, dict(msg, area_id="missing"))
assert conn.send_error.call_args.args[1] == "unknown_area"
# Start page layout. Unknown keys and duplicates are rejected, deleted areas are dropped.
layout = dict(widgets=["rooms","metrics"], kpis=["on"], order=["studio","gone"], hidden=["gone"])
stored = dict(lc.OVERVIEW(layout), order=["studio"], hidden=[])
assert lc.OVERVIEW(layout)["unassigned"] is False
for bad in (dict(widgets=["other"]), dict(kpis=["on","on"]), dict(order=["studio","studio"]),
            dict(hidden=[1]), dict(order=["a"*129]), dict(extra=1)):
    invalid(lc.OVERVIEW, dict(layout, **bad))
invalid(lc.OVERVIEW, {k:v for k,v in layout.items() if k != "kpis"})
for bad in (dict(sizes={"studio":"huge"}), dict(sizes={"a"*129:"s"}), dict(widths={"rooms":"9"}), dict(widths={"other":"full"})):
    invalid(lc.OVERVIEW, dict(layout, **bad))
change = dict(id=8, previous=None, overview=lc.OVERVIEW(layout))
lc.save_overview(hass, conn, change)
assert entry.options["overview"] == stored and conn.send_result.call_args.args[1] == stored
assert entry.options["roomImages"]["studio"] == room and entry.options["extension"]
lc.save_overview(hass, conn, change)
assert conn.send_error.call_args.args[1] == "conflict" and entry.options["overview"] == stored
sized = dict(stored, sizes={"studio":"l", "":"s"}, widths={"rooms":"half"})
lc.save_overview(hass, conn, dict(change, previous=stored, overview=lc.OVERVIEW(dict(sized, sizes={**sized["sizes"], "gone":"s"}))))
assert entry.options["overview"] == sized
lc.save_overview(hass, conn, dict(change, previous=lc.OVERVIEW(sized), overview=None))
assert "overview" not in entry.options and conn.send_result.call_args.args[1] is None
lc.save_overview(hass, conn, change)
# Setup assistant. Its progress never touches zones, other options stay.
progress = lc.SETUP(dict(state="later"))
assert progress == dict(state="later", zones=[])
for bad in (dict(state="other"), dict(state="trial", zones=["Studio","Studio"]), dict(state="trial", zones=[""]), dict(state="done", extra=1), {}):
    invalid(lc.SETUP, bad)
before = dict(entry.options)
lc.save_setup(hass, conn, dict(id=9, setup=progress))
assert entry.options == dict(before, setup=progress) and conn.send_result.call_args.args[1] == progress
# What one room shows. Only the one area changes, views of deleted areas are dropped.
view = dict(hidden=["light.strip","preset:Studio/Evening","value:temperature"], scenes=["scene.calm"])
assert lc.ROOM_VIEW(view) == view
for bad in (dict(hidden=["x","x"]), dict(hidden=[1]), dict(hidden=["x"*301]), dict(hidden=[""]),
            dict(scenes=["light.strip"]), dict(scenes=[""]), dict(extra=1)):
    invalid(lc.ROOM_VIEW, dict(view, **bad))
invalid(lc.ROOM_VIEW, dict(hidden=[]))
entry.options = dict(entry.options, roomViews={"gone":view})
wish = dict(id=9, area_id="studio", previous=None, view=view)
lc.save_room_view(hass, conn, wish)
assert entry.options["roomViews"] == {"studio":view} and conn.send_result.call_args.args[1] == view
assert entry.options["overview"] == stored and entry.options["extension"]
lc.save_room_view(hass, conn, wish)
assert conn.send_error.call_args.args[1] == "conflict"
lc.save_room_view(hass, conn, dict(wish, area_id="missing"))
assert conn.send_error.call_args.args[1] == "unknown_area"
loose = dict(hidden=["light.garden"], scenes=[])
lc.save_room_view(hass, conn, dict(wish, area_id="", view=loose))
assert entry.options["roomViews"] == {"studio":view, "":loose}
lc.save_room_view(hass, conn, dict(wish, area_id="", previous=loose, view=dict(hidden=[], scenes=[])))
assert entry.options["roomViews"] == {"studio":view} and conn.send_result.call_args.args[1] is None
base = lc.ZONE(dict(name="Group", lights=["light.sample"], presence="binary_sensor.one",
    lux="sensor.ambient", away="", cover="", climate="", scenes=[], share=True,
    auto=True, level=100, low=5, night=False, threshold=500, delay=30))
lc.save(hass, conn, dict(id=2, zones=[base]))
assert controller.zones and entry.options["extension"]
controller = lc.Controller(hass, entry)
hass.data[lc.DOMAIN] = controller
lc.read(hass, conn, dict(id=3, view="overview"))
assert conn.send_result.call_args.args[1]["roomImages"] == {"studio":room}
assert conn.send_result.call_args.args[1]["overview"] == stored
assert conn.send_result.call_args.args[1]["roomViews"] == {"studio":view}
controller.hass.states[base["presence"]]=NS(state="on")
def hold(mode):
    lc.hold_zone(hass,conn,dict(zone=base["name"],revision=controller.revision,id=5,mode=mode))
hold("vacant")
controller=lc.Controller(hass,entry)
hass.data[lc.DOMAIN]=controller
assert controller.runtime[0]["suspended"]["mode"]=="vacant"
controller.hass.states[base["presence"]].state="unavailable"
asyncio.run(controller.process(controller.zones[0],controller.runtime[0],datetime(2026,1,1),10))
assert controller.runtime[0]["paused"]
controller.hass.states[base["presence"]].state="off"
asyncio.run(controller.process(controller.zones[0],controller.runtime[0],datetime(2026,1,1),20))
assert not controller.runtime[0]["paused"] and not entry.options["holds"]
hold("timed")
assert controller.runtime[0]["suspended"]["until"]>api.utc().timestamp()
hold("resume")
assert not controller.runtime[0]["paused"]
lc.connect(hass, conn, dict(id=4))
assert "fixture_picture" not in str(conn.send_result.call_args.args)
assert not base["curve"] and not base["requireAll"]
curve = [dict(minute=0,level=10,kelvin=2000),dict(minute=1440,level=90,kelvin=6000)]
invalid(lc.ZONE,dict(base,curve=curve[::-1]))
invalid(lc.ZONE,dict(base,curve=curve+curve))
invalid(lc.ZONE,dict(base,luxFactor=0))
weekend = [dict(p,level=60) for p in curve]
z = lc.ZONE(dict(base, curve=curve, weekendCurve=weekend, adaptive=True, requireAll=True,
                 extra=["binary_sensor.two"], luxFactor=2, targetLux=300))
def state(value, **attrs):
    return NS(state=value,attributes=attrs,last_updated=api.utc())
states = {z["presence"]:state("on"),z["lux"]:state("90", unit_of_measurement="lx")}
assert lc.engine.inputs(z,states.get)==(None,180)
for attrs in ({"unit_of_measurement":"W"},{"device_class":"temperature"},{"restored":True}):
    states[z["lux"]]=state("10",**attrs)
    assert lc.engine.inputs(z,states.get)==(None,None)
states[z["lux"]]=state("90", unit_of_measurement="lx")
states[z["extra"][0]]=state("off")
assert lc.engine.inputs(z,states.get)==("off",180)
assert lc.engine.inputs(dict(z,requireAll=False),states.get)==("on",180)
states[z["extra"][0]]=state("on")
now = datetime(2026,1,5,12)
for day,level in ((5,50),(10,60)):
    assert lc.engine.evaluate(z,{}, {},states.get,now.replace(day=day),1000)[:2]==(level,4000)
for month,day in ((3,29),(10,25)):
    local = now.replace(month=month,day=day,hour=2)
    assert daylight(local,100,curve)==daylight(local.replace(fold=1),100,curve)
for priority, expected in ((40,"Konstantlicht"),(20,"Tagesprofil")):
    runtime=dict(owned=["light.sample"],last_rule=("Normal",None,None,None,None),slot=(now.date(),11,0,"Normal"),level=30,kelvin=3500)
    result=lc.engine.evaluate(dict(z,daylightPriority=priority),runtime,{},states.get,now,1000)
    assert runtime["attributes"]["brightness"]==expected and result[1]==4000
    assert result[0]==(30+z["maxStep"] if priority==40 else 50)

hass.states["light.sample"]=state("on",color_mode="rgb",rgb_color=(255,120,0))
registry=NS(async_get=lambda eid:NS(id="stable",device_id=None,area_id="studio"))
controller.zones[0]["shareV3"]=True
adapter=api.CaptainConnect(controller,(registry,None,NS(async_get_area=lambda area:NS(floor_id=None)),None),"1.9.0")
snapshot=adapter.get_snapshot()
assert "fixture_picture" not in str(snapshot)
grouped=snapshot["rooms"][0]["capabilities"]
assert grouped["lighting.rgb"][0]["value"]=="#ff7800"
assert grouped["lighting.state"][0]["source"]["config_entry_id"]==entry.entry_id
source=dict(plugin_id="fab3d",config_entry_id="map_entry")
item=dict(source=source,value=22,kind="calculated",quality="ok",unit="m²",measured_at=None)
partner=NS(get_manifest=lambda:dict(plugin_id="fab3d",plugin_version="1.0",connect_version="3.0",
    status="connected",capabilities=["room.geometry"]),get_snapshot=lambda area_id:dict(
    plugin_id="fab3d",schema_version="3.0",generated_at=api.timestamp(api.utc()),
    rooms=[dict(area_id="studio",floor_id=None,capabilities={"room.geometry":[item]})]))
row=dict(config_entry_id="map_entry")
asyncio.run(api.inspect_partner(partner,row))
assert row["status"]=="connected" and not row["rooms"][0]["missing"]
print("Photo persistence, grouped data, light curves, sensor combinations and priorities passed")

filtered=dict(z,luxMedian=True,luxFactor=1)
run={}
for t,v in [(0,"100"),(10,"101"),(20,"900")]:
    states[z["lux"]]=state(v,unit_of_measurement="lx")
    lc.engine.sample_daylight(filtered,run,states.get,t)
assert run["filtered_lux"]==101
states[z["lux"]]=state("unavailable")
lc.engine.sample_daylight(filtered,run,states.get,21)
assert run["filtered_lux"] is None and not run["lux_window"]
assert lc.engine.daylight_series(run,21)[-1]["lux"] is None
states[z["lux"]]=state("150")
for t in range(30,6000,30):
    lc.engine.sample_daylight(filtered,run,states.get,t)
assert len(run["lux_history"])==121 and not lc.engine.daylight_series(run,10000)
