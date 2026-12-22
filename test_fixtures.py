"""Local light preferences, energy overrides and device-advertised scene effects."""
import asyncio
from datetime import datetime
import json
from math import isclose
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock,Mock

import voluptuous as vol

from test_controller import lc


async def test():
    ids=["light.fixture_%s" % n for n in range(5)]
    a,b=ids[:2]
    base=lc.ZONE(dict(name="Gallery",lights=[a,b],presence="",lux="",away="",cover="",climate="",
                      scenes=[],share=True,control=True,auto=False,level=77,low=7,
                      night=False,threshold=90,delay=15))
    states={e:NS(state="off",attributes={"supported_color_modes":["brightness"]}) for e in ids}
    states[a].state="on"
    states[a].attributes["brightness"]=128
    entry=NS(options={"zones":[base],"roomImages":{},"lightGroups":[]})
    call=AsyncMock()
    hass=NS(states=states,config=NS(components=set()),
            config_entries=NS(async_update_entry=lambda e, options: setattr(e,"options",options)),
            services=NS(async_call=call,has_service=lambda *a:True))
    c=lc.Controller(hass,entry)
    hass.data={lc.DOMAIN:c}
    conn=Mock()
    conn.user.id="operator"
    def read():
        lc.read(hass,conn,dict(id=1,view="overview"))
        return conn.send_result.call_args.args[1]
    def change(eid, old, new, success=True):
        conn.reset_mock()
        lc.set_light_profile(hass,conn,dict(id=2,entity_id=eid,previous=old,profile=new))
        assert conn.send_result.called==success
        assert conn.send_error.called!=success

    assert not read()["lightProfiles"]
    for invalid in [dict(icon="foreign"),dict(watts=-1),dict(watts=float("nan")),
                    dict(watts=float("inf")),dict(watts=1,standby=2),dict(alias="x"*81)]:
        try:
            lc.fixtures.PROFILE(invalid)
        except vol.Invalid:
            continue
        raise AssertionError(invalid)
    try:
        lc.fixtures.PROFILES({"switch.other":dict(watts=1)})
    except vol.Invalid:
        pass
    else:
        raise AssertionError("Wrong domain accepted")

    one=lc.fixtures.PROFILE(dict(alias="Pendant",favorite=True,icon="pendant",watts=11,standby=1))
    two=lc.fixtures.PROFILE(dict(watts=6,standby=.5))
    before=c.runtime
    change(a,None,one)
    change(a,None,None,False)
    assert c.runtime is before and read()["lightProfiles"][a]==one
    assert "friendly_name" not in states[a].attributes
    assert not lc.fixtures.energy_zone(base,{a:one}).get("lightRatings")
    assert lc.engine.model_status(base,{a:one},states.get)==dict(missing=1,individual=1,watts=None)
    now=datetime(2026,1,1,12)
    await c.process(base,c.runtime[0],now,0)
    await c.process(base,c.runtime[0],now,1)
    assert read()["energyToday"]["kwh"] is None
    zone_default=dict(base,watts=7,standby=.3)
    mixed=lc.fixtures.energy_zone(zone_default,{a:one})
    assert mixed["lightRatings"]=={a:(11,1),b:(7,.3)}
    assert "lightRatings" not in lc.fixtures.energy_zone(dict(base,power="sensor.draw"),{a:one,b:two})
    assert "lightRatings" not in lc.fixtures.energy_zone(dict(base,energy="sensor.total"),{a:one,b:two})
    change(b,None,two)
    model=lc.fixtures.energy_zone(base,entry.options["lightProfiles"])
    assert "lightRatings" not in base
    assert lc.insights.source(model)[0]=="estimated"
    assert isclose(lc.engine.estimate(model,states.get),1+10*128/255+.5)
    states[a].attributes["restored"]=True
    assert lc.engine.estimate(model,states.get) is None
    states[a].attributes.pop("restored")
    states[b].attributes["entity_id"]=[a]
    assert lc.engine.estimate(model,states.get) is None
    states[b].attributes.pop("entity_id")
    await c.process(base,c.runtime[0],now,0)
    await c.process(base,c.runtime[0],now,10)
    expected=(1+10*128/255+.5)*10/3600000
    assert isclose(read()["energyToday"]["kwh"],expected)
    lc.read(hass,conn,dict(id=11,view="analysis"))
    assert conn.send_result.call_args.args[1]["stats"][0]["model"]["individual"]==2
    change(a,one,dict(one,alias="Other"))
    await c.process(base,c.runtime[0],now,20)
    assert isclose(read()["energyToday"]["kwh"],2*expected)
    states[b].state="unavailable"
    await c.process(base,c.runtime[0],now,21)
    states[b].state="off"
    await c.process(base,c.runtime[0],now,22)
    assert isclose(read()["energyToday"]["kwh"],2*expected)
    change(b,two,dict(two,watts=8))
    await c.process(base,c.runtime[0],now,30)
    assert read()["energyToday"]["kwh"] is None
    lc.connect(hass,conn,dict(id=3))
    assert "Other" not in json.dumps(conn.send_result.call_args.args[1])
    assert "Other" not in json.dumps(c.stats)
    call.assert_not_called()
    original=entry.options["lightProfiles"]
    conn.reset_mock()
    lc.save(hass,conn,dict(id=4,zones=[base],revision=c.revision,lightProfiles={},profileRevision="old"))
    conn.send_error.assert_called_once()
    assert entry.options["lightProfiles"]==original
    change(b,dict(two,watts=8),None)
    assert b not in read()["lightProfiles"]
    change(a,dict(one,alias="Other"),None)
    assert not read()["lightProfiles"]
    lc.save(hass,conn,dict(id=5,zones=[base],revision=c.revision,lightProfiles=original,
                           profileRevision=read()["profileRevision"]))
    assert read()["lightProfiles"]==original
    assert not c.zones[0].get("lightRatings")
    call.assert_not_called()

    first=dict(id=a,level=30,color="",kelvin=0)
    effect=dict(first,id=b,effect="Aurora")
    preset=dict(name="Wave",fade=0,items=[first,effect])
    plan=dict(name="Loop",cycles=1,gap=5,steps=[dict(after=0,preset="Wave"),dict(after=10,preset="Wave")])
    for change_item in (dict(level=0),dict(color="#fff000"),dict(kelvin=3200),dict(effect="")):
        try:
            lc.ZONE(dict(base,presets=[dict(preset,items=[dict(effect,**change_item)])]))
        except vol.Invalid:
            continue
        raise AssertionError(change_item)
    z=lc.ZONE(dict(base,presets=[preset],timelines=[plan]))
    entry.options["zones"]=[z]
    c.configure()
    msg=dict(id=6,zone=z["name"],preset="Wave",confirmed=[],remote=False)
    conn.reset_mock()
    await lc.run(hass,conn,msg)
    assert conn.send_error.call_args.args[1]=="confirm"
    msg["confirmed"]=lc.effects(z,z["presets"][0])
    assert msg["confirmed"]==["Effekt · "+b+" → Aurora"]
    await lc.run(hass,conn,msg)
    assert conn.send_error.call_args.args[1]=="effect"
    call.assert_not_called()
    assert not c.runtime[0].get("pause")
    states[b].attributes["effect_list"]=["Aurora","Static"]
    await lc.run(hass,conn,msg)
    assert call.await_count==2
    assert call.await_args.args[2]==dict(entity_id=b,brightness_pct=30,effect="Aurora")
    lc.connect(hass,conn,dict(id=7))
    public=conn.send_result.call_args.args[1]["zones"][0]
    assert "effect" not in public["preview"]["Wave"][1]
    assert public["effects"]["Wave"]==msg["confirmed"]
    r=c.runtime[0]
    call.reset_mock()
    lc.timeline.start(z,r,plan,lc.Context(),states.get,100)
    await c.process(z,r,now,100)
    assert call.await_count==2 and call.await_args.args[2]["effect"]=="Aurora"
    states[b].attributes["effect_list"]=["Static"]
    await c.process(z,r,now,110)
    assert "timeline" not in r and call.await_count==2
    print("Light profiles, conflict detection, individual energy estimates and effects passed")


if __name__=="__main__":
    asyncio.run(test())
