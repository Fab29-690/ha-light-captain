"""Regression tests for the 0.3 features. Does not connect to a real HA."""
import asyncio
import json
from datetime import datetime, timedelta
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock
from test_controller import lc
from custom_components.light_captain import insights, modes, profiles

start = datetime(2026,1,1,10)
z = lc.ZONE(dict(name="Test",lights=["light.sofa"],presence="binary_sensor.p",
        lux="sensor.l",away="",cover="",climate="",scenes=[],share=True,auto=True,
        price=35,power="sensor.w",level=80,low=5,night=True,threshold=150,delay=20,
        solar=True,learn=True,mode="input_select.mode",vacation="switch.vacation",
        heatTarget="West",sync=True,mapping={m:m for m in modes.MODES[:-1]}))
db = {}
devices = {"light.sofa":NS(state="on"),"sensor.w":NS(state="360",attributes={"unit_of_measurement":"W"}),
           "binary_sensor.p":NS(state="off")}
for day in range(405):
    now = start+timedelta(days=day)
    for clock in (10,20,90):
        insights.collect(db,z,now,clock,devices.get,profiles.sample)
db = json.loads(json.dumps(db))
days = db[insights.key(z)]["days"]
assert len(days)==400
report = insights.report(db,z,now)
assert report["kwh"]==.001 and report["seconds"]==10
assert abs(report["cost"]-.00035)<1e-8
assert sum(r["days"] for r in report["months"].values())==400
assert len(report["months"])>=13
assert report["forecast"]==dict(days=0,source="kwh",week_kwh=None)
today=now.date()
data={(today-timedelta(days=i)).isoformat():dict(energy_source=z["power"],kwh_seconds=86400,kwh=v)
      for i,v in enumerate([99,1,1,1,1,1,1,15],start=0)}
assert insights.forecast(data,z,today)["week_kwh"]==7
data[(today-timedelta(days=1)).isoformat()]["kwh_seconds"]=3600
assert insights.forecast(data,z,today)["week_kwh"] is None
assert insights.forecast(data,dict(z,power="sensor.replaced"),today)["days"]==0
assert insights.forecast(data,dict(z,power=""),today) is None
def group(*ids):
    return NS(state="on",attributes={"entity_id":list(ids)})
groups=dict(devices,**{"light.group":group("light.sub"),"light.sub":group("light.sofa"),
                       "light.cycle":group("light.cycle")})
assert insights.members(["light.group"],groups.get)=={"light.sofa"}
assert insights.members(["light.cycle"],groups.get) is None
assert insights.members(["light.sofa","light.group"],groups.get) is None
owner=dict(z,lights=["light.group"],power="sensor.group")
duplicate=dict(z,lights=["light.other"])
aggregate={insights.key(a):{"days":{today.isoformat():dict(energy_source=a["power"],kwh_seconds=60,kwh=1,cost=.35)}}
           for a in (z,owner,duplicate)}
total=insights.today_energy(aggregate,[z,owner,duplicate],groups.get,today)
assert total==dict(kwh=1,cost=.35,sources=1,missing=0,overlap=1,duplicates=1,derived=1)
assert insights.today_energy({},[],groups.get,today)["kwh"] is None
counter=dict(z,energy="sensor.energy")
counter_data={insights.key(counter):{"days":{today.isoformat():dict(energy_source=counter["energy"],
              counter_kwh_seconds=60,counter_kwh=.1,kwh=2,cost=.5,missing_price=True)}}}
total=insights.today_energy(counter_data,[counter],groups.get,today)
assert total["kwh"]==.1 and total["cost"] is None and not total["derived"]
for i in range(2):
    insights.observe(db,z,start+timedelta(days=i),250)
assert insights.adapt(db,z,start,30,3000,None)[0]==30
insights.observe(db,z,start+timedelta(days=2),240)
assert insights.adapt(db,z,start,30,3000,None)[0]==45
assert insights.adapt(db,z,start,75,3000,None)[0]==80
for i in range(20):
    insights.observe(db,z,start+timedelta(days=i),100)
assert insights.report(db,z,start)["samples"]==14
sun=NS(state="below_horizon",attributes={"elevation":-10})
assert insights.adapt({},z,start,80,4000,sun)[0]==52
sun.attributes["elevation"]="unknown"
assert insights.adapt({},z,start,80,4000,sun)==(80,4000,"")
modes.validate([z])
try:
    modes.validate([z,dict(z,mode="input_select.other")])
except ValueError:
    pass
else:
    raise AssertionError("Conflicting selectors")

async def main():
    registry=NS(async_get=lambda eid:NS(platform="shutter_captain",unique_id="abc_vacation"))
    call=AsyncMock()
    source=NS(state="Urlaub")
    devices.update({"input_select.mode":source,"switch.vacation":NS(state="off")})
    hass=NS(states=devices,services=NS(async_call=call))
    cache={}
    for _ in range(2):
        await modes.sync(hass,[z,z],cache,registry)
    assert call.await_count==2
    assert call.await_args_list[0].args[1]=="turn_on"
    assert call.await_args.args[2]==dict(zone=["West"],profile="Urlaub")
    source.state="Manuell"
    await modes.sync(hass,[z],cache,registry)
    assert call.await_count==2
    source.state="Normal"
    devices["switch.vacation"].state="on"
    await modes.sync(hass,[z],cache,registry)
    assert call.await_count==4 and call.await_args_list[2].args[1]=="turn_off"
    registry.async_get=lambda eid:None
    assert "prüfen" in await modes.sync(hass,[z],{},registry)
    assert call.await_count==4
    print("Archive, learning, solar and mode tests passed")

if __name__=="__main__":
    asyncio.run(main())
