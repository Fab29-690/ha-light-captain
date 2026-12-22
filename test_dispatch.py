"""Synthetic bus and monotonic clock. No external HA commands or wall-clock sleeps."""
import asyncio
from datetime import datetime
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

import voluptuous as vol

from test_controller import lc


NOW=datetime(2026,1,5,12)
TIMING=dict(wait=5,duration=10,cycles=2,gap=3)
BUS=dict(kind="external",type="example_signal",key="button",value="main")
CONNECT=dict(kind="connect",source="example_captain",capability="room.occupancy",area="demo")
SCENE=dict(kind="scene",entity="scene.evening")
PRESET=dict(kind="preset",zone="Gallery",preset="Welcome")


def rule(**overrides):
    return dict(dict(name="Signal",priority=50,action="level",level=45,kelvin=0,
                     start="00:00",end="00:00",days=[],conditions=[],join="all",
                     event=BUS,timing=TIMING),**overrides)


def zone(name,lights,rules,trial=False,**options):
    return lc.ZONE(dict(name=name,lights=lights,rules=rules,trial=trial,auto=not trial,schedule=True,
        presence="",lux="",cover="",climate="",away="",scenes=[],share=False,
        night=False,level=80,low=5,threshold=100,delay=0,**options))


def make(zones):
    calls=AsyncMock()
    states={eid:NS(state="off",attributes={"supported_color_modes":["brightness"]})
            for z in zones for eid in z["lights"]}
    def apply(domain,service,data,**kwargs):
        assert domain=="light" and service in ("turn_on","turn_off")
        states[data["entity_id"]].state=service[5:]
    calls.side_effect=apply
    listeners={}
    def listen(key,fn):
        assert key not in listeners
        listeners[key]=fn
        return lambda:listeners.pop(key)
    hass=NS(states=states,bus=NS(async_listen=listen),services=NS(async_call=calls),
            config=NS(components=set()),config_entries=NS(async_update_entry=lambda e,options:setattr(e,"options",options)))
    c=lc.Controller(hass,NS(options=dict(zones=zones)))
    hass.data={lc.DOMAIN:c}
    c.schedule=Mock()
    return c,listeners,calls


def fire(bus,key="example_signal",**data):
    bus[key](NS(event_type=key,data=data))


def validate():
    for bad in (dict(timing=dict(TIMING,duration=0)), dict(timing=dict(TIMING,cycles=13)),
                dict(timing=dict(TIMING,wait=-1)),dict(timing=dict(TIMING,gap=0)),
                dict(timing=dict(TIMING,duration=66000)),dict(timing=dict(TIMING,cycles=True)),
                dict(event=dict(BUS,type="state_changed")),dict(event=dict(BUS,type=lc.dispatch.CONNECT)),
                dict(event=dict(BUS,type="*")),dict(event=dict(kind="external",type="abc",key="a")),
                dict(event=dict(CONNECT,source="light_captain")),dict(event=dict(SCENE,entity="switch.demo")),
                dict(targets=["Room","Room"]),dict(event=dict(BUS,extra="not allowed"))):
        try:
            zone("Lab",["light.a"],[rule(**bad)])
        except vol.Invalid:
            continue
        raise AssertionError(bad)
    for invalid in [rule(targets=["Lab"]),rule(targets=["Unknown"]),rule(event=PRESET)]:
        try:
            lc.dispatch.links([zone("Lab",["light.a"],[invalid])])
        except ValueError:
            continue
        raise AssertionError(invalid)
    target=zone("Spare",["light.b"],[],waitLinked=True)
    assert lc.dispatch.has_schedule(target)
    assert not lc.dispatch.has_schedule(dict(target,waitLinked=False))
    plain=rule(targets=["Spare"])
    del plain["timing"],plain["event"]
    assert not lc.dispatch.has_schedule(dict(target,rules=[plain]))
    try:
        lc.dispatch.links([zone("Lab",["light.a"],[plain]),target])
    except ValueError:
        pass
    else:
        raise AssertionError("A linked schedule must have a bound")
    runtime={}
    lc.dispatch.simulate(runtime,[rule(event=dict(kind="external",type=BUS["type"])),
        rule(event=dict(BUS,value="secondary"))],BUS,30,7)
    assert runtime["rule_starts"]=={0:23}


async def test(clock):
    validate()
    base=zone("North",["light.alpha","light.beta"],[rule(targets=["South","Trial"])])
    lower=rule(name="Other",priority=10,start="17:00",end="21:00")
    other=zone("South",["light.gamma","light.delta"],[lower])
    preview=zone("Trial",["light.epsilon"],[rule()],True)
    c,bus,calls=make([base,other,preview])
    assert len(bus)==1 and len(c.runtime[1]["incoming"])==1 and not c.runtime[2].get("incoming")
    async def tick(t):
        clock.return_value=t
        for z,r in zip(c.zones,c.runtime):
            await c.process(z,r,NOW,t)
    await tick(99)
    fire(bus,button="other")
    await tick(100)
    calls.assert_not_awaited()
    fire(bus,button="main",private="not_retained")
    await tick(104)
    assert c.runtime[0]["rule_next"]==105 and "not_retained" not in repr(c.runtime)
    calls.assert_not_awaited()
    await tick(105)
    assert calls.await_count==4 and c.runtime[2]["level"]==45
    assert {a.args[2]["entity_id"] for a in calls.await_args_list}==set(base["lights"]+other["lights"])
    await tick(106)
    assert calls.await_count==4
    await tick(115)
    assert calls.await_count==8 and calls.await_args.args[1]=="turn_off"
    await tick(118)
    assert calls.await_count==12
    log=c.stats[lc.insights.key(base)]["log"]
    assert log[0]["rulePhases"]==[dict(name="Signal",phase="match",cycle=2,cycles=2)]
    assert "private" not in repr(log) and "example_signal" not in repr(log)
    await tick(128)
    assert calls.await_count==16 and not c.runtime[0].get("rule_starts")
    await tick(135)
    assert calls.await_count==16
    before=repr(c.runtime),repr(c.stats)
    conn=Mock()
    lc.preview(c.hass,conn,dict(id=4,zone=base,test_event=0,elapsed=6))
    result=conn.send_result.call_args.args[1]
    assert result["level"]==45 and result["rules"]["statuses"]==["match"]
    linked,passive=result["rules"]["targets"]
    assert linked["active"] and linked["level"]==45 and not passive["active"]
    lc.preview(c.hass,conn,dict(id=4,zone=base,test_event=0,elapsed=16))
    assert conn.send_result.call_args.args[1]["rules"]["statuses"]==["gap"]
    assert before==(repr(c.runtime),repr(c.stats)) and calls.await_count==16
    fire(bus,button="main")
    await tick(136)
    fire(bus,button="main")
    c.runtime[1]["suspended"]={"mode":"manual"}
    lc.preview(c.hass,conn,dict(id=4,zone=base,test_event=0,elapsed=6))
    assert conn.send_result.call_args.args[1]["rules"]["targets"][0]["warnings"]
    await tick(140)
    assert calls.await_count==16
    await tick(141)
    assert calls.await_count==18 and not c.runtime[1].get("rule_starts")
    c.configure()
    assert len(bus)==1
    c.cancel_listeners()
    assert not bus
    fresh,_,_=make([base,other,preview])
    assert not any(r.get("rule_starts") for r in fresh.runtime)

    scene=dict(name="Welcome",fade=0,items=[dict(id="light.hall",level=20,kelvin=0,color="")])
    origin=zone("Gallery",["light.hall"],[rule()],presets=[scene])
    dst=zone("Study",["light.office"],[rule(event=ev) for ev in (SCENE,PRESET,CONNECT)])
    c,bus,calls=make([origin,dst])
    r=c.runtime[1]
    def change(old,new,restored=False):
        c.inputs_changed(NS(data=dict(entity_id=SCENE["entity"],
            old_state=NS(state=old) if old else None,new_state=NS(state=new,attributes={"restored":restored}))))
    stamp="2026-01-05T12:00:00+00:00"
    change(None,stamp)
    change(stamp,stamp)
    change("unknown",stamp,True)
    change("2026-01-05T12:05:00+00:00",stamp)
    change(stamp,"unavailable")
    assert not r.get("rule_starts")
    change("unknown",stamp)
    assert set(r["rule_starts"])=={0}
    clock.return_value=150
    data=dict(schema_version="3.0",source="example_captain",area_ids=["demo"],changed_capabilities=["room.occupancy"])
    for bad in (dict(source="light_captain"),dict(schema_version="1.0"),dict(area_ids=["other"]),
                dict(changed_capabilities=["lighting.state"]),dict(changed_capabilities="room.occupancy")):
        fire(bus,lc.dispatch.CONNECT,**{**data,**bad})
    assert set(r["rule_starts"])=={0}
    fire(bus,lc.dispatch.CONNECT,**data)
    assert r["rule_starts"][2]==150
    conn.user.id="operator"
    await lc.run(c.hass,conn,dict(id=6,zone="Gallery",preset="Welcome",confirmed=[],remote=False))
    assert r["rule_starts"][1]==150 and calls.await_count==1
    lc.dispatch.clear(r)
    calls.side_effect=RuntimeError("test")
    await lc.run(c.hass,conn,dict(id=7,zone="Gallery",preset="Welcome",confirmed=[],remote=False))
    assert not r.get("rule_starts")
    r["pause"]=160
    fire(bus,lc.dispatch.CONNECT,**data)
    assert not r.get("rule_starts")
    c.zones[1].update(protectionMode="live",panicEnabled=True)
    r.update(pause=0,panic=True)
    fire(bus,lc.dispatch.CONNECT,**data)
    assert not r.get("rule_starts")
    c.cancel_listeners()

    # State triggers must become false before the next finite sequence can start.
    bounded=rule(when=dict(entity="binary_sensor.signal",op="=",attr="",value="on"))
    del bounded["event"]
    z=zone("Test",["light.sim"],[bounded],True)
    c,_,_=make([z])
    signal=c.hass.states["binary_sensor.signal"]=NS(state="on",attributes={})
    for t,expected in [(1,"waiting"),(6,"match"),(16,"gap"),(19,"match"),(29,"finished"),(100,"finished")]:
        statuses=[None]
        lc.engine.evaluate(z,c.runtime[0],{},c.hass.states.get,NOW,t,statuses)
        assert statuses==[expected],statuses
    signal.state="off"
    lc.engine.evaluate(z,c.runtime[0],{},c.hass.states.get,NOW,101,statuses)
    signal.state="on"
    lc.engine.evaluate(z,c.runtime[0],{},c.hass.states.get,NOW,102,statuses)
    assert statuses==["waiting"]

    # One explicit source linked to 249 trial zones, five floors, no cascade.
    names=[f"Floor {i//50} Area {i}" for i in range(250)]
    zones=[zone(name,[f"light.left_{i}",f"light.right_{i}"],
                [rule(targets=names[1:])] if not i else [lower],True) for i,name in enumerate(names)]
    c,bus,calls=make(zones)
    assert len(bus)==1
    await tick(200)
    fire(bus,button="main")
    await tick(206)
    assert all(r["level"]==45 for r in c.runtime)
    calls.assert_not_awaited()
    await tick(9999)
    assert not any(r.get("rule_starts") for r in c.runtime)
    print("Scene, event and Connect inputs, delays, repeats, links and 500 simulated lights passed")


if __name__=="__main__":
    with patch.object(lc,"monotonic",return_value=0) as clock:
        asyncio.run(test(clock))
