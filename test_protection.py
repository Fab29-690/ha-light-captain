"""Synthetic tests of supplementary light arbitration, with no network or hardware."""
import asyncio
from datetime import timedelta
import json
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

from test_controller import lc


async def test():
    smoke, alarm = "binary_sensor.a17", "alarm_control_panel.b52"
    ids = ["light.lamp_" + str(i) for i in range(5)]
    guard = "automation.other"
    zone = lc.ZONE(dict(name="Gallery", lights=ids, presence="", lux="", away="", cover="",
                        climate="", scenes=[], share=True, auto=False, level=70, low=5,
                        night=False, threshold=100, delay=30, guard=[guard],
                        presets=[dict(name="Dim", fade=0, items=[
                            dict(id=e, level=25, color="", kelvin=0) for e in ids])],
                        timelines=[dict(name="Test", cycles=1, gap=1, steps=[
                            dict(preset="Dim", after=0), dict(preset="Dim", after=60)])]))
    states = {e: NS(state="off", attributes={"supported_color_modes": ["brightness"]}) for e in ids}
    states[ids[1]].attributes["supported_color_modes"] = ["onoff"]
    states[guard] = NS(state="off", attributes={})
    states[smoke] = NS(state="on", attributes={"device_class": "smoke"})
    states[alarm] = NS(state="disarmed", attributes={})
    call = AsyncMock()
    entry = NS(options={"zones": [zone]})
    hass = NS(states=states, services=NS(async_call=call), config=NS(components=set()),
              config_entries=NS(async_update_entry=lambda e, options: setattr(e, "options", options)))
    c = lc.Controller(hass, entry)
    hass.data = {lc.DOMAIN: c}
    conn = Mock()
    conn.user.id = "admin"

    def request(**kw):
        conn.reset_mock()
        return dict({"id": 1, "zone": zone["name"], "revision": c.revision}, **kw)

    def status():
        return lc.protection.status(c.zones[0], c.runtime[0], states.get)

    async def tick(t):
        await c.process(c.zones[0], c.runtime[0], lc.dt.now(), t)

    assert status() is None
    now = lc.utc()
    for i, eid in enumerate(ids):
        states[eid].last_changed = now - timedelta(minutes=59+i)
        states[eid].state = "on"
    states[ids[2]].state = "unavailable"
    states[ids[3]].attributes["restored"] = True
    assert not lc.protection.long_running(zone, states.get, now)
    assert lc.protection.long_running(dict(zone, warnAfterMinutes=60), states.get, now) == [
        {"id": ids[4], "minutes": 63}, {"id": ids[1], "minutes": 60}]
    for eid in ids:
        states[eid].state = "off"
        states[eid].attributes.pop("restored", None)
    assert not lc.protection.long_running(dict(zone, warnAfterMinutes=1), states.get, now)
    lc.panic(hass, conn, request(active=True))
    conn.send_error.assert_called_once()
    await c.tick(None)
    options = dict(zone, panicEnabled=True, smokeSensor=smoke, alarmPanel=alarm)
    live = dict(options, protectionMode="live")
    for invalid in [dict(zones=[live]), dict(zones=[live], confirm_protection=True, revision="old"),
                    dict(zones=[dict(zone, protectionMode="live")], confirm_protection=True),
                    dict(zones=[dict(live, trial=True, presence=smoke)], confirm_protection=True)]:
        lc.save(hass, conn, request(**invalid))
        conn.send_error.assert_called_once()
    lc.save(hass, conn, request(zones=[dict(options, protectionMode="preview")]))
    conn.send_result.assert_called_once()
    lc.panic(hass, conn, request(active=True))
    await tick(1)
    assert status()["active"] == ["panic", "smoke"] and not status()["blocked"]
    call.assert_not_called()
    states[smoke].attributes["device_class"] = "motion"
    lc.save(hass, conn, request(zones=[live], confirm_protection=True))
    conn.send_error.assert_called_once()
    states[smoke].attributes["device_class"] = "smoke"
    states[smoke].state = "off"
    lc.save(hass, conn, request(zones=[live], confirm_protection=True))
    conn.send_result.assert_called_once()
    assert not status()["active"]  # Preview panic never arms live operation.
    lc.save(hass, conn, request(zones=[dict(live, lights=ids[:-1])]))
    conn.send_error.assert_called_once()
    lc.panic(hass, conn, request(active=True, revision="obsolete"))
    conn.send_error.assert_called_once()
    states[smoke].state = "on"
    states[smoke].attributes["restored"] = True
    states[alarm].state = "armed_away"
    await tick(2)
    assert status()["unknown"] == ["smoke"] and not status()["blocked"]
    call.assert_not_called()
    states[smoke].attributes.clear()
    await tick(3)
    call.assert_not_called()
    states[smoke].attributes["device_class"] = "smoke"
    states[smoke].state = "off"
    lc.timeline_command(hass, conn, request(action="start", name="Test"))
    conn.send_result.assert_called_once()
    states[alarm].state = "triggered"
    del states[guard]
    await tick(4)
    assert status()["priority"] == 90 and status()["guarded"] and "timeline" not in c.runtime[0]
    call.assert_not_called()
    states[guard] = NS(state="off", attributes={})
    states[ids[3]].state = "unavailable"
    c.runtime[0].update(suspended={"mode":"manual"}, owned=ids)
    call.side_effect = [RuntimeError(), None, None, None]
    await tick(5)
    assert status()["sent"] == 3 and status()["failed"] == 1
    assert call.await_args_list[0].args[2]["brightness_pct"] == 100
    assert call.await_args_list[1].args[2] == {"entity_id": ids[1]}
    call.side_effect = None
    states[smoke].state = "on"
    states[ids[3]].state = "off"
    await tick(6)
    assert status()["priority"] == 100 and call.await_count == 5
    await tick(64)
    assert call.await_count == 5
    await tick(65)
    assert status()["sent"] == 5 and status()["failed"] == 0
    assert not c.runtime[0]["owned"]
    await lc.run(hass, conn, request(remote=False, preset="Dim", confirmed=[]))
    conn.send_error.assert_called_once()
    lc.timeline_command(hass, conn, request(action="start", name="Test"))
    conn.send_error.assert_called_once()
    lc.connect(hass, conn, request())
    payload = json.dumps(conn.send_result.call_args.args[1])
    assert smoke not in payload and alarm not in payload and "incident" not in payload
    lc.read(hass, conn, request(view="overview"))
    overview = json.loads(json.dumps(conn.send_result.call_args.args[1]))
    assert overview["details"][0]["protection"] == status()
    assert overview["details"][0]["protection"]["active"] == ["alarm","smoke"]
    assert "incident" not in json.dumps(c.stats)
    lc.panic(hass, conn, request(active=True))
    lc.save(hass, conn, request(zones=[dict(live, level=35)]))
    conn.send_result.assert_called_once()
    assert "panic" in status()["active"]
    await tick(66)
    lc.panic(hass, conn, request(active=False))
    states[alarm].state = "disarmed"
    states[smoke].state = "unavailable"
    await tick(67)
    assert status()["held"] == ["smoke"] and status()["blocked"]
    states[smoke].state = "off"
    await tick(68)
    assert not status()["blocked"] and not c.runtime[0]["paused"] and not c.runtime[0]["pause"]
    assert call.await_count == 6 and all(item.args[:2] == ("light", "turn_on") for item in call.await_args_list)

    # A reset during a device call must prevent further commands in this episode.
    call.reset_mock()
    call.side_effect = lambda *a, **k: lc.panic(hass, conn, request(active=False))
    lc.panic(hass, conn, request(active=True))
    await c.tick(None)
    await c.tick(None)
    assert call.await_count == 1 and not status()["blocked"]
    # A trigger during a normal scene preempts the remaining items.
    call.reset_mock()
    call.side_effect = lambda *a, **k: setattr(states[alarm], "state", "triggered")
    await lc.run(hass, conn, request(remote=False, preset="Dim", confirmed=[]))
    conn.send_error.assert_called_once()
    assert call.await_count == 1
    call.reset_mock()
    call.side_effect = None
    await c.tick(None)
    assert call.await_count == 5 and status()["sent"] == 5
    restarted = lc.Controller(hass, entry)
    assert "incident" not in restarted.runtime[0] and "panic" not in restarted.runtime[0]
    states[alarm].attributes["restored"] = True
    await restarted.tick(None)
    assert call.await_count == 5
    states[alarm].attributes.clear()
    await restarted.tick(None)
    assert call.await_count == 10

    # Synthetic multi-zone burst without partner integrations.
    entry.options = {"zones": [dict(live, name=str(i), lights=["light.x%s_%s" % (i,n) for n in range(2)])
                               for i in range(250)]}
    for z in entry.options["zones"]:
        states.update({e: NS(state="off", attributes={}) for e in z["lights"]})
    call.reset_mock()
    c.configure()
    await c.tick(None)
    await c.tick(None)
    assert call.await_count == 500
    states[alarm].state = "disarmed"
    await c.tick(None)
    assert call.await_count == 500
    assert all(not lc.protection.blocks(z,r,states.get) for z,r in zip(c.zones,c.runtime))
    entry.options = {"zones": [dict(live, auto=True, presence="binary_sensor.motion")]}
    states["binary_sensor.motion"] = NS(state="on", attributes={})
    c.configure()
    c.runtime[0].update(owned=ids, level=30, pause=90)
    states[alarm].state = "triggered"
    await tick(70)
    assert not c.runtime[0]["owned"] and status()["sent"] == 5
    states[alarm].state = "disarmed"
    await tick(71)
    await tick(80)
    assert c.runtime[0]["paused"] and c.runtime[0]["pause"] >= 71 + 60*zone["pauseMinutes"]
    assert call.await_count == 505
    print("Supplementary lighting, arbitration, opt-in and 500 simulated lamps passed")


if __name__ == "__main__":
    asyncio.run(test())
