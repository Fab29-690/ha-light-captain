"""Captain Connect 3.1: released values, joint pause, unchanged own automation."""
import asyncio
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock, patch
from test_controller import lc
from custom_components.light_captain import captain_contract as contract, connect31, connect_v3 as api

LAMP, COVER = "light.demo", "cover.demo"
zone = lc.ZONE(dict(name="Demo", lights=[LAMP], presence="binary_sensor.demo", lux="sensor.lux", away="",
    cover=COVER, climate="climate.demo", scenes=[], share=False, auto=True, level=80, low=5, night=False,
    threshold=100, delay=30, shade="sensor.shade", shadeLux=300, daylightRequest=True, mode="input_select.house",
    power="sensor.power"))


def state(value, **attributes):
    return NS(state=value, attributes=attributes, last_updated=api.utc())


states = {LAMP: state("off", supported_color_modes=["brightness"]), "binary_sensor.demo": state("on"),
          "sensor.lux": state("50", unit_of_measurement="lx"), "sensor.power": state("0.5", unit_of_measurement="kW"),
          "sensor.shade": state("down"), "sun.sun": state("above_horizon"), "input_select.house": state("Normal")}
registry = Mock()
registry.async_get.side_effect = lambda eid: NS(id="reg_" + eid.replace(".", "_"), area_id="room", device_id=None)
registry.async_get_area.side_effect = lambda key: NS(floor_id="ground") if key in ("room", "other") else None


def fields(snapshot):
    values, issues, _ = contract.read(snapshot, "light_captain", "entry")
    assert not issues
    return {(v["field"], v["source"]["entity_id"]): v for v in values}


async def test():
    hass = NS(states=states, services=NS(async_call=AsyncMock(), has_service=lambda *a: True), bus=Mock())
    entry = NS(entry_id="entry", options={"zones": [zone]})
    c = lc.Controller(hass, entry)
    adapter = c.captain_connect = api.CaptainConnect(c, [registry] * 4, "1.9.0")
    adapter.schedule = Mock()
    # Nothing leaves the plugin and nothing is compared before a zone is released.
    assert adapter.own_snapshot() is None and adapter.get_snapshot_v31()["rooms"] == []
    c.zones[0]["shareV3"] = True
    await c.tick(None)
    states[LAMP] = state("on", brightness=204, supported_color_modes=["brightness"])
    found = fields(adapter.own_snapshot())
    values = {k: v["value"] for k, v in found.items()}
    assert values == {("lighting.state", LAMP): "on", ("lighting.brightness", LAMP): 80, ("device.area", LAMP): "room",
        ("room.occupancy", "binary_sensor.demo"): True, ("room.illuminance", "sensor.lux"): 50,
        ("energy.power", "sensor.power"): 500, ("building.vacation", "input_select.house"): False,
        ("device.area", COVER): "room", ("shutter.recommendation", COVER): "open"}
    assert found["shutter.recommendation", COVER]["kind"] == "requested"
    assert adapter.get_snapshot_v31("other")["rooms"] == []
    # A simulated zone never asks another plugin for anything.
    c.zones[0].update(auto=False, trial=True)
    assert ("shutter.recommendation", COVER) not in fields(adapter.own_snapshot())
    c.zones[0].update(auto=True, trial=False)
    states["input_select.house"] = state("Urlaub")
    now = fields(adapter.own_snapshot())
    assert now["building.vacation", "input_select.house"]["value"] is True and ("shutter.recommendation", COVER) not in now
    states["input_select.house"] = state("Normal")

    # A difference stops the daylight request and the shutter dependent limit, but never the lights.
    for blocked in (False, True):
        states[LAMP] = state("off", supported_color_modes=["brightness"])
        c.runtime[0].clear()
        hass.bus.reset_mock()
        hass.services.async_call.reset_mock()
        adapter.exchange = NS(accepted=[], paused=lambda *ids: ["device.area"] if blocked else [])
        with patch.object(lc.engine, "evaluate", wraps=lc.engine.evaluate) as evaluate:
            await c.tick(None)
        assert hass.services.async_call.await_count == 1
        assert evaluate.call_args.args[0]["shade"] == ("" if blocked else "sensor.shade")
        requests = [x for x in hass.bus.async_fire.call_args_list if x.args[0] == "light_captain_daylight_request"]
        assert len(requests) == (not blocked)

    # The administrator command stores a confirmation without touching other options.
    def accept(signature, accepted):
        if signature != "known":
            raise ValueError
        adapter.exchange.accepted = [signature] if accepted else []

    adapter.exchange = NS(accept=accept, accepted=[], deviations=["item"])
    hass.data = {lc.DOMAIN: c}
    hass.config_entries = Mock()
    connection = Mock()
    lc.connect_deviations(hass, connection, dict(id=1))
    hass.config_entries.async_update_entry.assert_not_called()
    lc.connect_deviations(hass, connection, dict(id=2, signature="known", accepted=True))
    options = hass.config_entries.async_update_entry.call_args.kwargs["options"]
    assert options == {"zones": [zone], "connectAccepted": ["known"]}
    lc.connect_deviations(hass, connection, dict(id=3, signature="gone", accepted=True))
    assert connection.send_error.call_args.args[1] == "missing"
    print("Connect 3.1 grants, values, pause and confirmation passed")


if __name__ == "__main__":
    asyncio.run(test())
