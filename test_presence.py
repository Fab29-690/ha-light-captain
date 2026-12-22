"""Synthetic event sources, a small home and a multi-zone building. No HA connection."""
import asyncio
from datetime import datetime
import json
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

import voluptuous as vol

from test_controller import lc


def state(value, **attrs):
    return NS(state=value, attributes=attrs)


async def test():
    resident, tracker = "person.p7", "device_tracker.mobile_a"
    contact, room = "binary_sensor.entry", "binary_sensor.radar_x"
    lux, hold, guard = "sensor.photometer", "input_boolean.delay", "automation.legacy"
    lamps = ["light.path_%s" % n for n in range(5)]
    base = lc.ZONE(dict(name="Landing", lights=lamps, presence="", lux=lux,
        away="", cover="", climate="", scenes=[], share=True, auto=False,
        level=80, low=8, night=False, delay=15, threshold=100, holdOff=hold, guard=[guard]))
    z = lc.ZONE(dict(base, auto=True, residents=[resident,tracker], firstArrival=True,
                     guideSensors=[contact], guideSeconds=20, arrivalSeconds=45))
    assert not lc.presence.enabled(base)
    assert lc.presence.status(base, {}, {}.get, 0) is None
    lc.presence.validate(z)
    for change in (dict(residents=["light.lamp"]), dict(guideStart="24:00"),
                   dict(guideSeconds=0), dict(guideSensors=[contact,contact]),
                   dict(arrivalLevel=101)):
        try:
            lc.ZONE(dict(z, **change))
        except vol.Invalid:
            continue
        raise AssertionError(change)
    for change in (dict(presence=contact), dict(schedule=True), dict(fade=21),
                   dict(arrivalProfiles={"person.departed":{"level":30,"seconds":60}}),
                   dict(residents=[contact]), dict(extra=[room])):
        try:
            lc.presence.validate(dict(z,**change))
        except ValueError:
            continue
        raise AssertionError(change)

    states = {resident:state("not_home"), tracker:state("not_home"), room:state("off"),
              contact:state("off"), hold:state("off"), guard:state("off"),
              lux:state("14",unit_of_measurement="lx")}
    call=AsyncMock()
    hass=NS(states=states,services=NS(async_call=call),config=NS(components=set()),
            config_entries=NS(async_update_entry=lambda e, options: setattr(e,"options",options)))
    entry=NS(options={"zones":[]})
    c=lc.Controller(hass,entry)
    hass.data={lc.DOMAIN:c}
    conn=Mock()
    assert not c.trigger_index
    lc.save(hass,conn,dict(id=1,zones=[z],revision=c.revision))
    conn.send_result.assert_called_once()
    assert set(c.trigger_index)=={resident,tracker,contact}
    c.schedule=Mock()

    def setup(zone=z):
        entry.options={"zones":[]}
        c.configure()
        entry.options={"zones":[zone]}
        c.configure()
        for i,e in enumerate(lamps):
            states[e]=state("off",supported_color_modes=["brightness" if i else "onoff"])
        states[resident]=state("not_home")
        states[tracker]=state("not_home")
        states[contact]=state("off")
        states[room]=state("off")
        call.reset_mock()
        return c.runtime[0]

    def event(eid, value, t, **attrs):
        old=states.get(eid)
        states[eid]=state(value,**attrs)
        with patch.object(lc,"monotonic",return_value=t):
            c.inputs_changed(NS(data=dict(entity_id=eid,old_state=old,new_state=states[eid])))

    async def tick(t,hour=23):
        with patch.object(lc,"monotonic",return_value=t):
            await c.process(c.zones[0],c.runtime[0],datetime(2026,1,1,hour),t)
        for action in call.await_args_list:
            states[action.args[2]["entity_id"]].state = "on" if action.args[1]=="turn_on" else "off"
        call.reset_mock()
        return r.get("reason")

    r=setup()
    # Configuration preview assumes an edge, without queuing a real trigger.
    lc.preview(hass,conn,dict(id=1,zone=z,time="23:00",comfort_event="guide"))
    assert conn.send_result.call_args.args[1]["level"]==12
    assert "edges" not in r and "pulse" not in r
    call.assert_not_called()
    states[resident]=state("home")
    c.configure()
    assert await tick(1)=="Warte auf Auslöser" and not r.get("owned")
    for value, attrs in [("unknown",{}),("home",{}),("not_home",{}),("home",{"restored":True}),
                         ("unavailable",{}),("home",{})]:
        event(resident,value,2,**attrs)
        await tick(2)
        assert not r.get("owned")
    event(tracker,"home",3)
    await tick(3)
    assert not r.get("owned")  # Someone else is already home.
    event(resident,"not_home",4)
    event(tracker,"not_home",4)
    assert lc.presence.building(z,states.get)=="away"
    event(resident,"unknown",5)
    event(tracker,"home",5)
    await tick(5)
    assert not r.get("owned")
    event(tracker,"not_home",6)
    event(resident,"not_home",6)
    event(tracker,"home",7)
    event(contact,"on",7)
    await c.process(z,r,datetime(2026,1,1,23),7)
    assert call.await_count==5 and r["reason"]=="Heimkehr"
    assert call.await_args_list[0].args[2]=={"entity_id":lamps[0]}
    assert call.await_args_list[1].args[2]["brightness_pct"]==65
    c.schedule.assert_called_with(45)
    assert lc.presence.status(z,r,states.get,10)["remaining"]==42
    assert lc.engine.detail(z,r,states.get)["presence"] is None
    lc.connect(hass,conn,dict(id=2))
    public=json.dumps(conn.send_result.call_args.args[1])
    assert not any(key in public for key in (resident,tracker,contact,"Heimkehr","residents","building"))
    assert not any(key in json.dumps(c.stats) for key in (resident,tracker,contact))
    await tick(8)
    c.configure()
    event(contact,"off",10)
    event(contact,"on",11)
    assert await tick(11)=="Heimkehr" and r["pulse"]["until"]==52
    states[hold]=state("unavailable")
    assert await tick(52)=="Ausschalten gesperrt" and r["owned"]
    states[hold]=state("off")
    assert await tick(53)=="Heimkehr beendet" and not r["owned"] and "pulse" not in r
    assert all(states[e].state=="off" for e in lamps)

    r=setup()
    event(contact,"on",60)
    await tick(60,6)
    assert not r.get("owned")
    await tick(61,22)
    assert not r.get("owned")  # No late start from an old contact.
    event(contact,"off",62)
    event(contact,"on",63)
    assert await tick(63,22)=="Orientierungslicht"
    assert r["pulse"]["until"]==83
    states[lux].state="200"  # The light itself is illuminating the sensor.
    event(contact,"off",65)
    event(contact,"on",70)
    assert await tick(70,0)=="Orientierungslicht" and r["pulse"]["until"]==90
    await tick(89,0)
    assert r["owned"]
    await tick(90,0)
    assert not r["owned"]
    event(contact,"off",91)
    event(contact,"on",92)
    assert await tick(92)=="Genug Tageslicht" and not r["owned"]
    states[lux].state="2"
    await tick(93)
    assert not r["owned"]

    for key, value in [(guard,"on"),(lux,"unknown"),(lamps[0],"on"),(lamps[1],"unavailable")]:
        r=setup()
        original=states[key].state
        states[key].state=value
        event(resident,"home",100)
        await tick(100)
        assert not r.get("owned") and "pulse" not in r
        states[key].state=original
        await tick(101)
        assert not r.get("owned")
    r=setup()
    event(resident,"home",110)
    await tick(116)
    assert not r.get("owned")
    # A paused zone and a temporary rule must not replay old edges.
    r["suspended"]={"mode":"manual"}
    event(contact,"on",117)
    await tick(117)
    r["suspended"]=None
    await tick(118)
    assert not r.get("owned")
    block=dict(name="Quiet",priority=80,start="22:00",end="06:00",days=[],
               join="all",action="block",level=15,kelvin=0,conditions=[])
    r=setup(dict(z,rules=[block]))
    event(resident,"home",118)
    assert await tick(118)=="Regel sperrt Komfortlicht" and not r.get("owned")
    await tick(119,7)
    assert not r.get("owned")
    r=setup(dict(z,night=True))
    event(contact,"on",120)
    await tick(120)
    assert r["level"]==8
    # External takeover must remove both ownership and the delayed off.
    old=state("on",brightness=20)
    new=state("on",brightness=140)
    new.entity_id=lamps[1]
    new.context=NS(id="outside",user_id=None)
    c.changed(NS(data=dict(old_state=old,new_state=new)))
    assert not r["owned"] and "pulse" not in r
    await tick(150)
    assert all(states[e].state=="on" for e in lamps)

    r=setup(dict(z,presence=room))
    states[room].attributes={"device_class":"occupancy","restored":True}
    states[contact].attributes={"device_class":"door"}
    assert lc.engine.inputs(c.zones[0],states.get)[0] is None
    assert lc.presence.status(c.zones[0],r,states.get,155)["signals"]=={"occupancy":None,"contact":"off"}
    event(contact,"on",155,device_class="door")
    assert await tick(155)=="Präsenz unbekannt" and not r.get("owned")
    states[room].attributes.pop("restored")
    await tick(156)
    assert not r.get("owned")
    event(contact,"off",157)
    event(contact,"on",160)
    await tick(160)
    assert r["level"]==12
    states[room].state="unavailable"
    assert await tick(181)=="Präsenz unbekannt" and r["owned"]
    states[room].state="on"
    await tick(182)
    assert "pulse" not in r and r["level"]==80 and r["owned"]
    states[room].state="off"
    assert await tick(185)=="Nachlauf"
    await tick(200)
    assert not r["owned"]

    r=setup(dict(z,auto=True,protectionMode="live",panicEnabled=True))
    r["panic"]=True
    event(contact,"on",201)
    assert await tick(201)=="Zusatzlicht aktiv"
    assert "pulse" not in r and "edges" not in r and not r["owned"]
    r["panic"]=False
    await tick(202)
    assert all(states[e].state=="on" for e in lamps)

    r=setup()
    event(contact,"on",205)
    await tick(205)
    def interrupt(*args, **kwargs):
        states[hold].state="on"
    call.side_effect=interrupt
    await tick(225)
    assert len(r["owned"])==4
    assert await tick(226)=="Ausschalten gesperrt"
    call.side_effect=None
    states[hold].state="off"
    await tick(227)
    assert not r["owned"]

    r=setup()
    event(contact,"on",228)
    await tick(228)
    restarted=lc.Controller(hass,entry)
    await restarted.process(restarted.zones[0],restarted.runtime[0],datetime(2026,1,1,23),249)
    call.assert_not_called()
    assert not restarted.runtime[0].get("owned") and "pulse" not in restarted.runtime[0]
    assert all(states[e].state=="on" for e in lamps)

    r=setup(dict(z,residents=["input_boolean.at_home"],firstArrival=False,guideSensors=[]))
    states["input_boolean.at_home"]=state("off")
    event("input_boolean.at_home","on",250)
    assert await tick(250)=="Heimkehr" and r["level"]==65

    custom=lc.ZONE(dict(z,arrivalProfiles={resident:dict(level=37,seconds=77)}))
    r=setup(custom)
    lc.preview(hass,conn,dict(id=3,zone=custom,comfort_event="arrival",arrival_source=resident))
    result=conn.send_result.call_args.args[1]
    assert result["level"]==37 and result["duration"]==77
    lc.preview(hass,conn,dict(id=4,zone=custom,comfort_event="arrival",arrival_source="person.other"))
    assert conn.send_error.call_args.args[1]=="source"
    call.assert_not_called()
    event(resident,"home",251)
    await tick(251)
    assert r["level"]==37 and r["pulse"]["until"]==328
    assert resident not in json.dumps(r["pulse"])
    r=setup(custom)
    event(tracker,"home",251)
    await tick(251)
    assert r["level"]==65 and r["pulse"]["until"]==296
    r=setup(dict(custom,night=True))
    event(resident,"home",251)
    await tick(251)
    assert r["level"]==8 and r["pulse"]["until"]==328

    r=setup(dict(z,auto=False,trial=True))
    event(resident,"home",210)
    await tick(210)
    assert r["level"]==65 and all(states[e].state=="off" for e in lamps)
    await tick(255)
    assert not r.get("owned")
    r=setup(dict(z,auto=False,trial=False))
    assert not c.trigger_index
    event(resident,"home",260)
    await tick(260)
    assert not r.get("owned")

    # Shared trigger across five synthetic floors. No occupancy is invented.
    building=[dict(z,name=f"F{i//50}-Z{i}",lights=[f"light.f{i}_a",f"light.f{i}_b"])
              for i in range(250)]
    for zone in building:
        states.update({e:state("off") for e in zone["lights"]})
    entry.options={"zones":building}
    c.configure()
    event(resident,"not_home",300)
    event(resident,"home",301)
    with patch.object(lc,"monotonic",return_value=301):
        await c.tick(None)
        await c.tick(None)
    assert call.await_count==500
    assert all(r["level"]==65 for r in c.runtime)
    with patch.object(lc,"monotonic",return_value=346):
        await c.tick(None)
    assert call.await_count==1000 and not any(r.get("owned") for r in c.runtime)
    print("Arrival, path lighting, privacy, room handover and 500 synthetic lights passed")


if __name__=="__main__":
    asyncio.run(test())
