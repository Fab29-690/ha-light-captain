"""Exercise the actual controller with fake HA devices, real Voluptuous schemas."""
import asyncio
from datetime import datetime
import sys
from types import ModuleType, SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock
import voluptuous as vol


def stub(path, **attrs):
    sys.modules[path] = module = ModuleType(path)
    vars(module).update(attrs)
    if "." in path:
        parent, name = path.rsplit(".", 1)
        setattr(sys.modules[parent], name, module)
    return module


def identity(f):
    return f


stub("homeassistant")
stub("homeassistant.components",frontend=None,panel_custom=None)
stub("homeassistant.components.http", StaticPathConfig=None)
stub("homeassistant.components.websocket_api", websocket_command=lambda schema:identity,
     require_admin=identity, async_response=identity)
stub("homeassistant.core", Context=lambda **kw:NS(id="native",**kw),callback=lambda f:setattr(f,"_hass_callback",True) or f)
stub("homeassistant.util",dt=NS(now=lambda:datetime(2026,1,1,12)))
stub("homeassistant.helpers")
stub("homeassistant.helpers.issue_registry")
stub("homeassistant.helpers.event",async_track_state_change_event=lambda *a:Mock(),
     async_track_time_interval=lambda *a:Mock())
from custom_components import light_captain as lc


async def test():
    z=lc.ZONE(dict(name="Wohnzimmer",lights=["light.sofa"],presence="binary_sensor.p",
        lux="sensor.l",away="",cover="cover.front",climate="",scenes=[],share=True,auto=True,
        level=75,low=5,night=True,threshold=150,delay=20))
    assert z["presets"] == [] and not z["control"]
    try:
        lc.ZONE(dict(z,lights=["cover.sofa"]))
    except vol.Invalid:
        pass
    else:
        raise AssertionError("Wrong domain accepted")
    z.update(heating="switch.home",shade="sensor.blind",shadeLux=300,control=True,
        presets=[dict(name="Film",fade=0,items=[dict(id="light.sofa",level=15,color="",kelvin=0)],
                      privacy=True,heatZone="Wohnen",profile="Komfort")])
    states={"light.sofa":NS(state="off",attributes={"supported_color_modes":["brightness"]}),
            "binary_sensor.p":NS(state="on"),"sensor.l":NS(state="200"),
            "sensor.blind":NS(state="sun_protect"),"switch.home":NS(state="on",attributes={"away":True})}
    call=AsyncMock()
    hass=NS(states=states,services=NS(async_call=call,has_service=lambda *a:True))
    c=lc.Controller(hass,NS(options={"zones":[z]}))
    hass.data={lc.DOMAIN:c}
    await c.tick(None)
    assert not call.called
    states["switch.home"].attributes["away"]=False
    await c.tick(None)
    assert call.await_args.args[2]["brightness_pct"]==75
    states["light.sofa"].state="on"
    states["binary_sensor.p"].state="off"
    await c.tick(None)
    assert call.await_count==1
    c.runtime[0]["since"]-=21
    await c.tick(None)
    assert call.await_args.args[1]=="turn_off"
    conn=Mock()
    conn.user.id="user"
    msg=dict(id=1,zone="Wohnzimmer",preset="Film",remote=True,confirmed=[])
    await lc.run(hass,conn,msg)
    assert conn.send_error.call_args.args[1]=="confirm" and call.await_count==2
    msg["confirmed"]=lc.effects(z,z["presets"][0])
    await lc.run(hass,conn,msg)
    assert call.await_count==5
    assert call.await_args.args[2]=={"zone":["Wohnen"],"profile":"Komfort"}
    assert call.await_args_list[-2].args[2]["override_lockout"] is False
    c.zones[0]["control"]=False
    await lc.run(hass,conn,msg)
    assert call.await_count==5 and conn.send_error.call_args.args[1]=="missing"
    print("Controller tests passed")


if __name__=="__main__":
    asyncio.run(test())
