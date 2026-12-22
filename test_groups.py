"""Exercise manual collections using a synthetic registry and mocked HA services."""
import asyncio
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

import voluptuous as vol

from test_controller import lc


async def test():
    lamps=["light.fixture_%s" % n for n in range(5)]
    def lamp(mode):
        return NS(state="off",attributes={"supported_color_modes":[mode]})
    def group(*ids):
        return NS(state="off",attributes={"entity_id":list(ids)})
    states={e:lamp("brightness" if i%2 else "onoff") for i,e in enumerate(lamps)}
    states["light.pair"]=group(*lamps[:2])
    states["light.top"]=group("light.pair",lamps[2])
    states["light.bad"]=group("light.loop")
    states["light.loop"]=group("light.bad")
    states["light.mixed"]=group("switch.foreign")
    states[lamps[4]].state="unavailable"
    states[lamps[0]].state="on"
    call=AsyncMock()
    hass=NS(states=states,services=NS(async_call=call),config=NS(components=set()),
            config_entries=NS(async_update_entry=lambda e, options: setattr(e,"options",options)))
    entry=NS(options={"roomImages":{},"zones":[]})
    c=lc.Controller(hass,entry)
    hass.data={lc.DOMAIN:c}
    conn=Mock()
    conn.user.id="operator"
    def read():
        lc.read(hass,conn,dict(id=1,view="overview"))
        return conn.send_result.call_args.args[1]
    def save(items,revision=None):
        msg=dict(id=2,lightGroups=lc.groups.SCHEMA(items),groupRevision=revision or read()["groupRevision"])
        conn.reset_mock()
        lc.save_groups(hass,conn,msg)
    assert read()["lightGroups"]==[]
    first=read()["groupRevision"]
    for eid in ("light.bad","light.mixed"):
        save([dict(name="Invalid",lights=[eid])])
        conn.send_error.assert_called_once()
    for ids in ([],["sensor.no"],[lamps[0],lamps[0]]):
        try:
            save([dict(name="Test",lights=ids)])
        except vol.Invalid:
            continue
        raise AssertionError(ids)
    items=[dict(name="Across rooms",lights=["light.top","light.pair",*lamps],favorite=True)]
    save(items+[dict(name=" ACROSS ROOMS ",lights=lamps)])
    conn.send_error.assert_called_once()
    save(items)
    conn.send_result.assert_called_once()
    call.assert_not_called()
    assert entry.options["roomImages"]=={} and entry.options["lightGroups"]==items
    save([],first)
    conn.send_error.assert_called_once()
    assert entry.options["lightGroups"]==items
    z=lc.ZONE(dict(name="Hall",lights=["light.pair"],presence="binary_sensor.m",lux="",
        away="",cover="",climate="",scenes=[],share=True,auto=True,level=80,low=8,
        night=False,delay=15,threshold=100))
    other=dict(z,name="Studio",lights=[lamps[3]],protectionMode="live",panicEnabled=True)
    conn.reset_mock()
    lc.save(hass,conn,dict(id=3,zones=[z,dict(other,lights=[lamps[0]])],revision=c.revision,confirm_protection=True))
    conn.send_error.assert_called_once()
    lc.save(hass,conn,dict(id=3,zones=[z,other],revision=c.revision,confirm_protection=True))
    assert len(c.zones)==2
    normal,locked=c.runtime
    def request(action):
        data=read()
        return dict(id=4,name=items[0]["name"],action=action,revision=c.revision,
                    groupRevision=data["groupRevision"],token=data["groupDetails"][0]["token"])
    async def run(msg,success=True):
        conn.reset_mock()
        await lc.run_group(hass,conn,msg)
        assert conn.send_result.called==success
        assert conn.send_error.called!=success

    old=request("on")
    locked["panic"]=True
    await run(old,False)
    call.assert_not_called()
    detail=read()["groupDetails"][0]
    assert (detail["total"],detail["online"],detail["on"],detail["dim"])==(5,3,1,1)
    assert detail["blocked"]==1 and detail["offline"]==1 and detail["repeated"]>0
    on=request("on")
    normal.update(owned=z["lights"],pulse={"kind":"guide","until":50},timeline={"id":"job"})
    await run(on,False)
    call.assert_not_called()
    assert "timeline" in normal
    detail=lc.groups.describe(c)[0]
    assert detail["sequences"]==detail["dimSequences"]==detail["zones"]==detail["dimZones"]==1
    await run(dict(on,token=detail["token"]))
    assert call.await_count==1 and call.await_args.args==("light","turn_on",{"entity_id":lamps[:3]})
    assert not normal["owned"] and "timeline" not in normal and "pulse" not in normal
    assert normal["paused"] and not locked.get("paused")
    await run(dict(request("dim"),level=32))
    assert call.await_args.args[2]==dict(entity_id=[lamps[1]],brightness_pct=32)
    await run(request("off"))
    assert call.await_args.args==("light","turn_off",{"entity_id":lamps[:3]})
    await run(request("dim"),False)
    stale=request("off")
    states["light.top"].attributes["entity_id"].append("light.additional")
    await run(stale,False)
    states["light.top"]=group("light.top")
    assert read()["groupDetails"][0]["invalid"]
    await run(stale,False)
    assert call.await_count==3
    states["light.top"]=group(lamps[2])
    lc.connect(hass,conn,dict(id=5))
    assert "Across rooms" not in str(conn.send_result.call_args.args[1])
    save([])
    assert read()["lightGroups"]==[] and len(c.zones)==2
    assert len(states)>5 and call.await_count==3

    all_lamps=["light.unit_%03d" % i for i in range(500)]
    states.update({e:lamp("brightness") for e in all_lamps})
    floors=["light.floor_%s" % n for n in range(5)]
    for i,e in enumerate(floors):
        states[e]=group(*all_lamps[i*100:i*100+100])
    items=[dict(name="Building",lights=[*floors,*all_lamps])]
    save(items)
    before=c.runtime
    save([dict(items[0],favorite=True)])
    assert c.runtime is before
    c=lc.Controller(hass,entry)
    hass.data[lc.DOMAIN]=c
    assert read()["lightGroups"][0]["favorite"]
    call.reset_mock()
    await run(request("on"))
    call.assert_awaited_once()
    assert call.await_args.args[2]["entity_id"]==all_lamps
    call.side_effect=RuntimeError()
    await run(request("off"),False)
    assert not c.busy
    print("Manual groups, nested membership, conflicts, protections and 500 unique targets passed")


if __name__=="__main__":
    asyncio.run(test())
