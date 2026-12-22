"""Zones as the setup assistant writes them: saving, trial, start and Captain Connect."""
import asyncio
import json
from datetime import datetime
from pathlib import Path
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

from test_controller import lc


def state(value, **attributes):
    return NS(state=value, attributes=attributes, context=NS(id="x", user_id=None))


async def test():
    drafts = json.loads(Path("contracts/setup-zones.json").read_text(encoding="utf-8"))
    states = {
        "light.hall_a": state("off", supported_color_modes=["color_temp"], min_color_temp_kelvin=2200, max_color_temp_kelvin=6500),
        "light.hall_b": state("off", supported_color_modes=["onoff"]),
        "light.living_a": state("off", supported_color_modes=["color_temp"]),
        "light.living_b": state("off", supported_color_modes=["rgb"]),
        "light.store": state("off", supported_color_modes=["onoff"]),
        "binary_sensor.hall_motion": state("on", device_class="motion"),
        "sensor.hall_lux": state("20", device_class="illuminance", unit_of_measurement="lx"),
        "automation.lamps": state("on"), "sun.sun": state("below_horizon"), "zone.home": state("1")}
    entry = NS(options={"extension": True}, entry_id="test")

    def update(entry, options):
        entry.options = options

    hass = NS(states=states, services=NS(async_call=AsyncMock()), bus=NS(async_fire=Mock()),
              config=NS(components=set()), config_entries=NS(async_update_entry=update))
    c = lc.Controller(hass, entry)
    c.stats, c.registry = {}, None
    hass.data = {lc.DOMAIN: c}
    conn = Mock()

    def save(zones, **extra):
        conn.reset_mock()
        lc.save(hass, conn, dict(id=1, revision=c.revision, zones=[lc.ZONE(z) for z in zones], **extra))
        return conn.send_error.call_args

    clock = NS(now=lambda: datetime(2026, 1, 1, 19))
    lc.dt.now = clock.now

    # The trial stores zones and progress together. It evaluates but never switches.
    setup = lc.SETUP(dict(state="trial", zones=[z["name"] for z in drafts if z["trial"]]))
    assert save(drafts, setup=setup) is None
    assert entry.options["setup"] == setup and entry.options["extension"] and len(c.zones) == 3
    await c.tick(None)
    hass.services.async_call.assert_not_called()
    assert c.runtime[0]["level"] and c.runtime[1]["level"], [r.get("reason") for r in c.runtime]
    lc.read(hass, conn, dict(id=2, view="overview"))
    assert conn.send_result.call_args.args[1]["setup"] == setup

    # An outdated panel changes nothing, not even the progress.
    lc.save(hass, conn, dict(id=3, revision="old", zones=[], setup=dict(state="done", zones=[])))
    assert conn.send_error.call_args.args[1] == "stale" and entry.options["setup"] == setup

    # Going live: the hall waits for the existing automation, the manual room stays untouched.
    live = [dict(z, trial=False, auto=z["trial"]) for z in drafts]
    assert save(live, setup=dict(state="done", zones=[])) is None
    await c.tick(None)
    called = {call.args[2]["entity_id"] for call in hass.services.async_call.await_args_list}
    assert called == {"light.living_a", "light.living_b"}, called
    assert "Bestehende Automatik" in c.runtime[0]["reason"]
    states["automation.lamps"] = state("off")
    await c.tick(None)
    called = {call.args[2]["entity_id"] for call in hass.services.async_call.await_args_list}
    assert called == {"light.living_a", "light.living_b", "light.hall_a", "light.hall_b"}

    # Evening light needs sunset and somebody at home, and ends with its window.
    evening = dict(live[1])
    for sun, home, hour, expected in (("below_horizon", "1", 19, True), ("above_horizon", "1", 19, False),
                                      ("below_horizon", "0", 19, False), ("below_horizon", "1", 23, False), ("below_horizon", "1", 3, False)):
        states["sun.sun"], states["zone.home"] = state(sun), state(home)
        level, _, reason = lc.engine.evaluate(lc.ZONE(evening), {}, {}, states.get, datetime(2026, 1, 1, hour), 0)
        assert bool(level) is expected, (sun, home, hour, level, reason)

    # Nothing is shared unless chosen. A shared zone names its area.
    assert not any(z["share"] or z["shareV3"] or z["control"] or z["sync"] for z in c.zones)
    assert not lc.connect31.shared(c)
    assert save([dict(live[0], shareV3=True, localArea="hall"), *live[1:]]) is None
    assert lc.connect31.shared(c) and entry.options["setup"]["state"] == "done"
    print("Setup zones: trial, start, waiting, evening light and sharing passed")


if __name__ == "__main__":
    asyncio.run(test())
