"""Installation and compatibility checks using only synthetic device states."""
import asyncio
from datetime import datetime
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

from test_controller import lc
from distribution import check_content


def device(state, **attributes):
    return NS(state=state, attributes=attributes)


async def test():
    states = {}
    call = AsyncMock()
    hass = NS(states=states, services=NS(async_call=call), config=NS(components=set()))
    entry = NS(options={})
    controller = lc.Controller(hass, entry)
    hass.data = {lc.DOMAIN: controller}
    conn = Mock()
    await controller.tick(None)
    lc.read(hass, conn, {"id": 1})
    result = conn.send_result.call_args.args[1]
    assert result["zones"] == result["captains"] == result["journal"] == []
    call.assert_not_called()
    base = dict(name="Studio", lights=["light.alpha"], presence="", lux="", away="",
                cover="", climate="", scenes=[], share=False, auto=False,
                level=64, low=5, night=False, threshold=20, delay=5)
    states["light.alpha"] = device("off",supported_color_modes=["onoff"])
    entry.options = {"zones":[base]}
    controller.configure()
    await controller.tick(None)
    lc.connect(hass,conn,{"id":2})
    assert not conn.send_result.call_args.args[1]["zones"]
    call.assert_not_called()
    assert lc.command(states["light.alpha"].attributes,90,3000,"#000000",2)=={}

    states.update({"binary_sensor.a":device("on"), "sensor.b":device("50"),
                   "sensor.c":device("6"), "input_boolean.alt":device("off"),
                   "binary_sensor.d":device("off"), "sensor.e":device("3"),
                   "switch.keep":device("off"), "media_player.f":device("unavailable"),
                   "sensor.g":device("2500",unit_of_measurement="Wh")})
    condition = dict(entity="media_player.f", attr="", op="=", value="on")
    rule = dict(name="Pause",priority=10,start="00:00",end="00:00",days=[],
                join="all", action="block",level=10,kelvin=0,conditions=[condition])
    zone = lc.ZONE(dict(base,trial=True,presence="binary_sensor.a",lux="sensor.b",
                   secondLux="sensor.c",alternateSwitch="input_boolean.alt",
                   alternatePresence="binary_sensor.d",alternateLux="sensor.e",
                   rules=[rule],trialOptional="media_player.f",holdOff="switch.keep",
                   energy="sensor.g"))
    now = datetime(2026,1,1,12)
    runtime = {}
    async def sample(t):
        await controller.process(zone,runtime,now,t)
    await sample(0)
    assert runtime["level"] == 64
    states["sensor.g"].state="2600"
    states["input_boolean.alt"].state="on"
    states["switch.keep"].state="on"
    await sample(3)
    assert runtime["reason"]=="Ausschalten gesperrt"
    states["sensor.g"].state="0"
    states["switch.keep"].state="off"
    await sample(7)
    assert runtime["owned"]
    await sample(8)
    assert not runtime["owned"]
    row=lc.insights.report(controller.stats,zone,now)
    assert abs(row["counter_kwh"]-.1)<1e-8 and row["counter_resets"]==1
    assert row["counter_kwh"]==row["periods"]["2026"]["counter_kwh"]
    states["binary_sensor.d"].state="on"
    await sample(10)
    assert runtime["owned"]
    runtime.clear()
    zone.update(trial=False,auto=True)
    await sample(11)
    # A television that is off reports nothing. Live operation skips this one lock as well.
    assert "Daten fehlen" not in runtime["reason"] and "Gesperrt" not in runtime["reason"], runtime["reason"]
    call.assert_called_once()
    assert lc.engine.detail(zone,runtime,states.get)["testFallback"]
    call.reset_mock()
    runtime.clear()
    zone.update(trialOptional="")
    await sample(11)
    assert "Daten fehlen" in runtime["reason"]
    zone.update(trialOptional="media_player.f")
    zone.update(trial=True,auto=False)
    states["media_player.f"].state="unknown"
    await sample(12)
    assert "Daten fehlen" in runtime["reason"]
    states["media_player.f"].state="on"
    await sample(13)
    assert "Gesperrt" in runtime["reason"]
    call.assert_not_called()
    hass.loop = asyncio.get_running_loop()
    controller.schedule(10)
    original = controller.timer
    controller.inputs_changed(NS(data=dict(old_state=device("off"),new_state=device("on"))))
    assert original.cancelled()
    controller.cancel_listeners()
    assert controller.timer is None

    for synthetic in ("192."+"168.0.1", "C:"+"\\Users\\example", "Bearer "+"a"*30):
        try:
            check_content("example.txt",synthetic.encode())
        except ValueError:
            continue
        raise AssertionError("Private example was not detected")
    print("Portable installation, sensors, guard, timer, energy and privacy checks passed")


if __name__=="__main__":
    asyncio.run(test())
