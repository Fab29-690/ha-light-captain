"""The automation of a room as one switch: off, on again, helpers of Home Assistant, single zones, lamps that change and Captain Connect."""
import asyncio
from types import SimpleNamespace as NS
from unittest.mock import Mock

import fake_home as f
from custom_components.light_captain import connect31, insights, room_switch as rs, watch

P, Q, HELPER, SLEEP = "binary_sensor.p", "binary_sensor.q", "input_boolean.motion_hall", "input_boolean.sleep"
LAMPS = {"light.a": ("hall", f.DIM), "light.b": ("hall", f.DIM), "light.c": ("bath", f.DIM), "light.d": ("hall", f.DIM)}
leaf = lambda entity, op, value: dict(entity=entity, attr="", op=op, value=value)


def block(*conditions, **more):
    return dict(dict(name="Bewegung aus", priority=100, start="00:00", end="00:00", days=[], join="any", action="block", level=50, kelvin=0, conditions=list(conditions)), **more)


def house(helper="on", rules=None):
    rules = [block(leaf(HELPER, "!=", "on"), leaf(SLEEP, "!=", "off"))] if rules is None else rules
    more = dict(presence=P, auto=True, delay=0, rules=rules)
    return f.Home(LAMPS, [f.zone("Hall door", ["light.a"], **more), f.zone("Hall bath", ["light.b"], **more), f.zone("Bath", ["light.c"], presence=Q, auto=True, delay=0),
                          f.zone("Hall trial", ["light.d"], presence=P, trial=True)], sensors={P: "off", Q: "off", HELPER: helper, SLEEP: "off"})


HALL = ["Hall door", "Hall bath", "Hall trial"]
on = lambda home: [e for e in LAMPS if home.states[e].state == "on"]
views = lambda home: [rs.view(z, r, home.states.get) for z, r in zip(home.c.zones, home.c.runtime)]
holds = lambda home: [(r.get("suspended") or {}).get("mode") for r in home.c.runtime]


async def walk(home):
    """Somebody comes in and stays."""
    home.sensor(P, "off"), home.sensor(Q, "off")
    await home.tick(10, 10)
    home.sensor(P, "on"), home.sensor(Q, "on")
    await home.tick(10, 10)
    return on(home)


async def basics():
    home = house()
    assert views(home) == [dict(on=True, helpers=[])]*3+[None], "a trial has nothing to switch"
    await rs.switch(home.c, HALL, False)
    assert holds(home) == ["manual", "manual", None, None] and [v and v["on"] for v in views(home)] == [False, False, True, None]
    assert await walk(home) == ["light.c"], "only the other room still reacts"
    # By hand everything works, and nothing goes off by itself.
    home.hand("light.a", 40)
    home.sensor(P, "off")
    await home.tick(7200, 60)
    assert home.level("light.a") == 40
    # Everybody leaves and an automation switches the lights off: the room stays switched off.
    home.put("zone.home", "0")
    home.lamp("light.a", "off", f.Context(parent_id="x"))
    home.put("zone.home", "1")
    assert await walk(home) == ["light.c"] and holds(home)[:2] == ["manual"]*2
    # A restart keeps it, because it is stored.
    home.c.configure()
    assert holds(home)[:2] == ["manual"]*2
    await rs.switch(home.c, HALL, True)
    assert holds(home) == [None]*4 and home.entry.options["holds"] == {}
    assert await walk(home) == ["light.a", "light.b", "light.c"], "on again without waiting for the pause after manual control"
    # Light of the automation stays on when the room is switched off, and goes off as usual afterwards.
    await rs.switch(home.c, HALL, False)
    home.sensor(P, "off")
    await home.tick(60, 10)
    assert on(home)[:2] == ["light.a", "light.b"]
    await rs.switch(home.c, HALL, True)
    await home.tick(10, 10)
    assert "light.a" not in on(home) and "light.b" not in on(home)


async def single():
    """A zone somebody paused by itself stays paused when its room goes off and on."""
    home = house()
    await rs.switch(home.c, ["Hall bath"], False, mark=False)
    await rs.switch(home.c, HALL, False)
    await rs.switch(home.c, HALL, True)
    assert holds(home) == [None, "manual", None, None]
    await rs.switch(home.c, ["Hall bath"], True)
    assert holds(home) == [None]*4
    # With every zone paused one by one, the switch of the room still switches on.
    for name in HALL[:2]:
        await rs.switch(home.c, [name], False, mark=False)
    await rs.switch(home.c, HALL, True)
    assert holds(home) == [None]*4
    # A pause that would end by itself becomes "off", otherwise the light came back at midnight.
    z, r = home.c.zones[0], home.c.runtime[0]
    f.lc.set_hold(home.c, z, r, dict(mode="day", date="2026-03-18"))
    assert not rs.view(z, r, home.states.get)["on"] and not rs.off(z, r)
    await rs.switch(home.c, HALL, False)
    assert holds(home)[:2] == ["manual"]*2


async def helper():
    """A helper that a rule uses as a switch for motion counts as the switch of the room."""
    home = house("off")
    assert views(home)[0] == dict(on=False, helpers=[HELPER]) and await walk(home) == ["light.c"]
    try:
        await rs.switch(home.c, HALL, True, may=lambda entities: False)
        raise AssertionError("not released")
    except ValueError:
        pass
    assert not [c for c in home.calls if c[0] == "input_boolean"]
    await rs.switch(home.c, HALL, True)
    assert [c for c in home.calls if c[0] == "input_boolean"] == [("input_boolean", "turn_on", {"entity_id": [HELPER]})]
    home.sensor(HELPER, "on")
    assert views(home)[0]["on"] and await walk(home) == ["light.a", "light.b", "light.c"]
    # A zone paused by itself stays paused, although the room was dark because of the helper.
    home = house("off")
    await rs.switch(home.c, ["Hall bath"], False, mark=False)
    await rs.switch(home.c, HALL, True)
    assert holds(home) == [None, "manual", None, None]
    # Only a helper that alone keeps the light off all day counts. Sleep mode works the other way round.
    found = lambda rule: rs.helpers(dict(rules=[rule]))
    motion = leaf(HELPER, "=", "off")
    assert found(block(motion)) == [HELPER] and found(block(motion, join="all")) == [HELPER]
    for other in (block(motion, leaf(SLEEP, "=", "on"), join="all"), block(motion, end="07:00"), block(motion, days=[1]), block(motion, disabled=True), block(motion, action="level"),
                  block(leaf(SLEEP, "!=", "off")), block(leaf("binary_sensor.x", "!=", "on")), block(dict(join="all", conditions=[motion])),
                  block(leaf(SLEEP, "=", "on"), when=motion), block(motion, **{"except": [leaf(SLEEP, "=", "on")]})):
        assert not found(other), other


async def saving():
    """New lamps or a new name keep the room switched off. Without automation nothing is kept."""
    home = house()
    await rs.switch(home.c, HALL, False)
    stored, old = home.entry.options["holds"], home.c.zones
    zones = [dict(z) for z in old]
    zones[0]["lights"] = ["light.a", "light.d"]
    zones[1]["name"] = "Hall new"
    kept = rs.carry(zones, old, stored)
    assert kept == {insights.key(z): dict(mode="manual", room=True) for z in zones[:2]}
    zones[0]["auto"] = False
    assert list(rs.carry(zones, old, stored)) == [insights.key(zones[1])]
    # Two zones swap their names: each pause stays with its lamps.
    await rs.switch(home.c, ["Hall bath"], True)
    zones = [dict(old[0], name="Hall bath"), dict(old[1], name="Hall door")]
    assert list(rs.carry(zones, old, home.entry.options["holds"])) == [insights.key(old[0])]


async def refused():
    home = house()
    for names in (["Hall trial"], ["Gone"]):
        try:
            await rs.switch(home.c, names, False)
            raise AssertionError(names)
        except ValueError as err:
            assert str(err) == "Keine aktive Zone"
    conn = Mock(user=NS(id="admin"))
    await rs.room_automation(home.hass, conn, dict(id=1, zones=HALL, active=False, alone=False))
    assert conn.send_result.call_args.args == (1, True) and holds(home)[:2] == ["manual"]*2
    await rs.room_automation(home.hass, conn, dict(id=2, zones=["Gone"], active=False, alone=False))
    assert conn.send_error.call_args.args[1] == "refused"


async def partners():
    """Captain Connect: a room that is switched off has no automation, and a person did not take over."""
    home = house()
    adapter = NS(controller=home.c, hass=home.hass, entities=None,
                 shared_zones=lambda area=None: [(z, r, "bath" if z["name"] == "Bath" else "hall", None) for z, r in zip(home.c.zones[:3], home.c.runtime)])
    rooms = lambda: {r["area_id"]: (r["automation"], r["override"]) for r in connect31.lighting(adapter)["rooms"]}
    assert rooms() == dict(hall=("automatic", False), bath=("automatic", False))
    await rs.switch(home.c, HALL, False)
    await home.tick(10, 10)
    assert rooms() == dict(hall=("manual", False), bath=("automatic", False))
    await rs.switch(home.c, ["Hall door"], True)
    assert rooms()["hall"] == ("automatic", False), "one zone still switches"
    f.lc.set_hold(home.c, home.c.zones[0], home.c.runtime[0], dict(mode="day", date="2026-03-18"))
    assert rooms()["hall"] == ("automatic", True), "a pause that ends by itself is an override as before"


async def notice():
    """A room that is switched off needs no hint that a rule keeps its light off."""
    home = house("off")
    now = home.c.now()
    log = []
    for n in range(8):
        at = (now-f.timedelta(hours=30-n)).isoformat()
        log[:0] = [dict(time=at, action="Halten", reason="Gesperrt · Bewegung aus", presence="on"), dict(time=at, action="Halten", reason="Raum frei", presence="off")]
    home.c.stats[insights.key(home.c.zones[0])] = dict(log=log)
    assert watch.view(home.c, home.c.zones[0], home.c.runtime[0])["blocked"]["rule"] == "Bewegung aus"
    await rs.switch(home.c, HALL, False)
    assert "blocked" not in watch.view(home.c, home.c.zones[0], home.c.runtime[0])


async def main():
    for test in (basics, single, helper, saving, refused, partners, notice):
        await test()
    print("room switch ok")


asyncio.run(main())
