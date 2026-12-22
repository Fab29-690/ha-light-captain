"""Light-only playback, using a synthetic home and a controlled clock."""
import asyncio
from datetime import datetime
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch

from test_controller import lc


def scene(name,level,temp):
    return dict(name=name,fade=5,items=[
        dict(id="light.north",level=level,kelvin=temp,color=""),
        dict(id="light.south",level=level,kelvin=temp,color="")])


async def test():
    plan=dict(name="Morning",cycles=2,gap=15,steps=[
        dict(after=0,preset="Warm"),dict(after=60,preset="Bright")])
    z=lc.ZONE(dict(name="Studio",lights=["light.north","light.south"],presence="",lux="",
        away="",cover="",climate="",scenes=[],share=False,auto=False,level=70,low=5,
        night=False,threshold=100,delay=30,guard=["automation.block"],
        presets=[scene("Warm",5,2100),scene("Bright",80,4300)],timelines=[plan]))
    lc.timeline.validate(z)
    for invalid in (
        dict(plan,steps=[dict(after=0,preset="Missing"),plan["steps"][1]]),
        dict(plan,steps=[plan["steps"][0],dict(after=4,preset="Warm")]),
        dict(plan,gap=2),
        dict(plan,gap=86400),
    ):
        try:
            lc.timeline.validate(dict(z,timelines=[invalid]))
        except ValueError:
            continue
        raise AssertionError("Invalid timeline accepted")
    try:
        lc.timeline.validate(dict(z,presets=[dict(z["presets"][0],privacy=True),z["presets"][1]]))
    except ValueError:
        pass
    else:
        raise AssertionError("Partner action accepted")

    states={id_:NS(state="off",attributes={"supported_color_modes":modes,"supported_features":32})
        for id_,modes in [("light.north",["color_temp"]),("light.south",["onoff"]),("automation.block",[])]}
    call=AsyncMock()
    hass=NS(states=states,services=NS(async_call=call))
    c=lc.Controller(hass,NS(options={"zones":[z]}))
    hass.data={lc.DOMAIN:c}
    connection=Mock()
    connection.user.id="operator"
    r=c.runtime[0]
    def command(action,t,job=None,success=True):
        connection.reset_mock()
        with patch.object(lc,"monotonic",return_value=t):
            lc.timeline_command(hass,connection,dict(id=1,revision=c.revision,zone=z["name"],
                name=plan["name"],action=action,job=job))
        assert connection.send_result.called==success
        assert connection.send_error.called!=success
        return r.get("timeline",{}).get("id")
    async def tick(t):
        await c.process(z,r,datetime(2026,1,1,8),t)

    await tick(0)
    call.assert_not_called()
    job=command("start",1)
    command("start",1,success=False)
    await tick(1)
    assert call.await_count==2
    assert call.await_args_list[0].args[2]["color_temp_kelvin"]==2100
    assert "color_temp_kelvin" not in call.await_args_list[1].args[2]
    command("pause",11,job)
    assert lc.timeline.status(r,90)["remaining"]==50
    await tick(105)
    assert call.await_count==2
    command("resume",110,job)
    await tick(159)
    assert call.await_count==2
    await tick(160)
    assert call.await_count==4
    await tick(175)
    assert call.await_count==6
    await tick(235)
    assert call.await_count==8 and "timeline" not in r
    command("stop",240,job,False)
    new=command("start",250)
    command("stop",251,job,False)
    command("stop",251,new)
    await tick(300)
    assert call.await_count==8

    command("start",310)
    states["automation.block"].state="unavailable"
    await tick(311)
    assert "timeline" not in r and call.await_count==8
    states["automation.block"].state="off"
    command("start",320)
    old=states["light.north"]
    event=NS(data=dict(old_state=old,new_state=NS(entity_id="light.north",state="on",
        context=NS(user_id="operator",id="external"),attributes={})))
    c.changed(event)
    assert "timeline" not in r
    await tick(330)
    assert call.await_count==8
    command("start",350)
    assert "timeline" not in lc.Controller(hass,c.entry).runtime[0]
    call.side_effect=lambda *a,**kw:c.changed(event)
    await tick(350)
    assert call.await_count==9 and "timeline" not in r
    states["light.south"].state="unavailable"
    command("start",390,success=False)
    assert call.await_count==9
    states["light.south"].state="on"
    call.side_effect=None
    command("start",400)
    await tick(400)
    assert call.await_count==11
    # A user scene replaces the sequence, including any queued repetitions.
    await lc.run(hass,connection,dict(id=2,zone=z["name"],preset="Bright",remote=False,confirmed=[]))
    assert "timeline" not in r and call.await_count==13
    await tick(600)
    assert call.await_count==13
    c.zones[0]["trial"]=True
    command("start",610,success=False)
    c.zones[0]["trial"]=False
    r["suspended"]={"mode":"manual"}
    command("start",620,success=False)
    r["suspended"]=None
    command("start",630)
    call.side_effect=RuntimeError("test")
    try:
        await tick(630)
    except RuntimeError:
        pass
    else:
        raise AssertionError("A service failure must reach the controller")
    assert "timeline" not in r and call.await_count==14
    await tick(720)
    assert call.await_count==14


if __name__=="__main__":
    asyncio.run(test())
    print("Scene timeline: start, timing, manual takeover, pause, repeat and cancellation passed")
