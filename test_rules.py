"""Verify rule boundaries, simulated decisions, guards and energy accounting."""
import asyncio
from datetime import datetime, timedelta
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

import voluptuous as vol

from test_controller import lc


async def test():
    now = datetime(2026, 12, 14, 12)
    states = {e: NS(state=s, attributes={}) for e, s in {
        "light.sofa": "off", "binary_sensor.p": "off", "binary_sensor.q": "on",
        "sensor.l": "10", "automation.old": "on", "sensor.rate": "0.35"
    }.items()}
    states["sensor.rate"].attributes["unit_of_measurement"] = "EUR/kWh"
    condition = dict(entity="binary_sensor.q", attr="", op="=", value="on")
    rule = dict(name="Evening", priority=90, start="22:00", end="06:00",
                days=[0], join="any", action="level", level=12, kelvin=2400,
                conditions=[condition, dict(condition, entity="binary_sensor.missing")])
    z = lc.ZONE(dict(name="Sofa", lights=["light.sofa"], presence="binary_sensor.p",
        lux="sensor.l", away="", cover="", climate="", scenes=[], share=True,
        auto=False, trial=True, night=True, level=80, low=5, threshold=150, delay=20,
        rules=[dict(rule, priority=10, action="block"), rule], extra=["binary_sensor.q"],
        guard=["automation.old"], onDelay=5, offLux=300, targetLux=160,
        watts=10, standby=1, tariff="sensor.rate"))
    at = lambda h: lc.engine.rule_at(z["rules"], states.get, now+timedelta(hours=h))
    assert not at(9) and at(10)["level"] == 12 and at(17)["action"] == "level"
    assert not at(18) and not at(34)
    states["binary_sensor.q"].state = "off"
    assert at(10)["action"] == "block"
    states["binary_sensor.q"].state = "on"
    call = AsyncMock()
    c = lc.Controller(NS(states=states, services=NS(async_call=call)), NS(options={"zones":[z]}))
    r = {}
    async def tick(t):
        await c.process(z, r, now+timedelta(seconds=t), 1000+t)
    await tick(0)
    assert not r.get("owned")
    await tick(5)
    assert r["level"] == 80
    row = c.stats[lc.insights.key(z)]["days"]["2026-12-14"]
    assert abs(row["estimated"] - 5/3600000) < 1e-10
    assert abs(row["estimated_cost"] - row["estimated"]*.35) < 1e-10
    assert row["comparison"] == {"both_off":5}
    await tick(15)
    states["light.sofa"].state = "on"
    await tick(25)
    states["sensor.l"].state = "250"
    await tick(36)
    assert r["level"] == 72
    totals = lc.insights.report(c.stats,z,now)["comparison_week"]
    assert totals == {"both_off":5,"virtual_only":20,"both_on":11}
    assert not lc.insights.report(c.stats,z,now+timedelta(days=7))["comparison_week"]
    states["sensor.l"].state = "310"
    await tick(40)
    await tick(70)
    await tick(99)
    assert r["owned"]
    await tick(100)
    assert not r["owned"]
    states["sensor.l"].state = "10"
    await tick(101)
    assert not r["owned"]
    await tick(221)
    assert r["owned"]
    assert sum(row["comparison"].values()) == 101
    await tick(230)
    states["sensor.l"].state = "310"
    await tick(240)
    await tick(310)
    assert r["owned"], "An offline interval must not count as sustained brightness"
    states["sensor.l"].state = "unavailable"
    await tick(330)
    states["sensor.l"].state = "310"
    await tick(350)
    await tick(375)
    assert r["owned"] and row["comparison"]["excluded"] == 20
    call.assert_not_called()
    z.update(auto=True, trial=False)
    r.clear()
    await tick(380)
    assert "Automatik" in r["reason"]
    states.pop("automation.old")
    await tick(390)
    call.assert_not_called()
    assert c.stats[lc.insights.key(z)]["log"][0]["conflicts"] == ["automation.old"]


async def independent_controls():
    def rule(name,action,rank=50,**extra):
        return dict(dict(name=name,action=action,priority=rank,level=31,kelvin=3600,
                         start="00:00",end="00:00",conditions=[],days=[],join="all"),**extra)
    dim=rule("Private dim","brightness")
    temperature=rule("Private colour","temperature",60)
    lower=rule("Private alternate","brightness",50,level=99)
    z=lc.ZONE(dict(name="Group",lights=["light.cct","light.simple"],presence="binary_sensor.occupied",
        lux="sensor.reading",away="",cover="",climate="",scenes=[],share=True,auto=True,night=False,
        adaptive=True,level=80,low=5,threshold=150,delay=0,targetLux=300,band=10,maxStep=3,
        rules=[temperature,dim,lower]))
    try:
        lc.ZONE(dict(z,rules=[dict(temperature,kelvin=0)]))
    except vol.Invalid:
        pass
    else:
        raise AssertionError("Invalid temperature accepted")
    states={"light.cct":NS(state="off",attributes={"supported_color_modes":["color_temp"]}),
            "light.simple":NS(state="off",attributes={"supported_color_modes":["onoff"]}),
            "sensor.reading":NS(state="60",attributes={"unit_of_measurement":"lx"}),
            "binary_sensor.occupied":NS(state="on",attributes={})}
    service=AsyncMock()
    hass=NS(states=states,services=NS(async_call=service))
    c=lc.Controller(hass,NS(options={"zones":[z]}))
    hass.data={lc.DOMAIN:c}
    runtime=c.runtime[0]
    now=datetime(2026,1,6,12)
    async def tick(seconds):
        await c.process(z,runtime,now+timedelta(seconds=seconds),100+seconds)
    await tick(0)
    assert runtime["level"]==31 and runtime["kelvin"]==3600
    assert runtime["attributes"]=={"power":"Präsenz","brightness":dim["name"],"kelvin":temperature["name"]}
    assert ["brightness",lower["name"],"tie"] in runtime["suppressed"]
    assert service.await_count==2
    assert service.await_args_list[1].args[2]=={"entity_id":"light.simple"}
    for light in z["lights"]:
        states[light].state="on"
    await tick(1)
    assert service.await_count==2
    connection=Mock()
    lc.connect(hass,connection,{"id":3})
    assert "Private" not in str(connection.send_result.call_args)
    z["rules"]=[dict(temperature,kelvin=2700)]
    await tick(5)
    # A new colour must not reset the brightness to the profile or its timer.
    assert runtime["level"]==31 and runtime["last_adjust"]==100
    assert service.await_count==3
    assert service.await_args.args[2]=={"entity_id":"light.cct","color_temp_kelvin":2700}
    await tick(31)
    assert service.await_count==4 and service.await_args.args[2]=={"entity_id":"light.cct","brightness_pct":34}
    assert runtime["attributes"]["brightness"]=="Konstantlicht"
    assert runtime["attributes"]["kelvin"]==temperature["name"]
    assert c.stats[lc.insights.key(z)]["log"][0]["attributes"]==runtime["attributes"]
    missing=dict(temperature,conditions=[dict(entity="binary_sensor.absent",op="=",attr="",value="on")])
    def check(rules,**changes):
        run={}
        decision=lc.engine.evaluate(dict(z,rules=rules,**changes),run,{},states.get,now,100)
        return decision,run
    decision,trace=check([missing,dim])
    assert decision[0]==31 and decision[1]!=3600
    assert ["kelvin",temperature["name"],"missing"] in trace["suppressed"]
    assert check([dim,temperature],schedule=True,presence="")[0][0] is None
    assert check([rule("Start","allow"),dim,temperature],schedule=True,presence="")[0][:2]==(31,3600)
    assert check([rule("Block","block",1),dim])[0][0] is None
    assert check([rule("Scene","level",1,level=42,kelvin=2900),temperature])[0][:2]==(42,2900)
    assert check([dict(dim,priority=10)])[1]["attributes"]["brightness"]=="Konstantlicht"
    assert check([temperature],cool=3200)[0][1]==3200
    protected=dict(z,offLux=450,holdOff="switch.lock")
    states["sensor.reading"].state="500"
    for lock in ("on","unavailable"):
        states["switch.lock"]=NS(state=lock,attributes={})
        control=dict(owned=z["lights"],bright=5,bright_sample=70)
        assert lc.engine.evaluate(protected,control,{},states.get,now,80)[0] is None
    states["switch.lock"].state="off"
    assert lc.engine.evaluate(protected,control,{},states.get,now,90)[0]==0
    states["sensor.reading"].state="60"
    states["binary_sensor.occupied"].state="off"
    assert check([dim,temperature])[0][0] is None
    await tick(32)
    assert service.await_args.args[1]=="turn_off"


if __name__ == "__main__":
    asyncio.run(test())
    asyncio.run(independent_controls())
    print("Rule and simulation tests passed")
