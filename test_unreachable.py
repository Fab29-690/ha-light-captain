"""A lamp with a weak radio link disappears for a moment. The light still has to go off afterwards."""
import asyncio

import fake_home as f

lc = f.lc
LAMPS = {"light.a": ("kitchen", f.DIM), "light.b": ("kitchen", f.DIM)}


def kitchen(lights=("light.a",), **extra):
    return f.zone("Kitchen", list(lights), **{**dict(presence="binary_sensor.p", auto=True, delay=30), **extra})


async def lit(zone=None, sensors={}, **options):
    home = f.Home(LAMPS, [zone or kitchen()], sensors={"binary_sensor.p": "off", **sensors}, **options)
    await home.tick(10)
    home.sensor("binary_sensor.p", "on")
    await home.tick(10)
    assert home.states["light.a"].state == "on"
    home.calls.clear()
    return home


def lost(home, eid="light.a"):
    """Like Home Assistant: an unavailable lamp keeps no brightness."""
    home.kept = home.states[eid]
    home.lamp(eid, "unavailable")


async def back(home, state="on", eid="light.a"):
    home.lamp(eid, state, **({"brightness": home.kept.attributes["brightness"]} if state == "on" else {}))
    await home.tick(1)


def sent(home):
    found = [(s, d["entity_id"]) for _, s, d in home.calls]
    home.calls.clear()
    return found


async def test():
    # Away for a moment while somebody is there. Nothing is switched, and the light goes off later.
    home = await lit()
    for _ in range(3):
        lost(home)
        await home.tick(20, 10)
        assert home.c.runtime[0]["reason"] == "Leuchte nicht erreichbar"
        await back(home)
        await home.tick(10)
    assert not sent(home) and home.states["light.a"].state == "on"
    home.sensor("binary_sensor.p", "off")
    await home.tick(20, 10)
    assert home.states["light.a"].state == "on"
    await home.tick(20, 10)
    assert sent(home) == [("turn_off", "light.a")] and home.states["light.a"].state == "off"

    # Away at the very moment of switching off, for a long time. It goes off as soon as it is back.
    home = await lit()
    lost(home)
    home.sensor("binary_sensor.p", "off")
    await home.tick(600, 10)
    assert not sent(home) and home.c.runtime[0]["reason"].endswith("Ausschalten wird nachgeholt")
    from custom_components.light_captain import zone_entities
    assert zone_entities.words(home.c.runtime[0]["reason"], "en") == "Light not reachable · switches off as soon as it is back"
    assert zone_entities.status(home.c, home.c.zones[0], home.c.runtime[0]) == "fault"
    await back(home)
    assert sent(home) == [("turn_off", "light.a")] and home.states["light.a"].state == "off"
    await home.tick(60, 10)
    assert not sent(home), "only once"

    # Somebody is in the room again: it stays on and still goes off after leaving.
    home = await lit()
    lost(home)
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    home.sensor("binary_sensor.p", "on")
    await home.tick(10)
    await back(home)
    assert home.states["light.a"].state == "on" and "turn_off" not in dict(sent(home))
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    assert home.states["light.a"].state == "off"

    # It came back dark and somebody switched it on by hand. That light belongs to the person.
    home = await lit()
    lost(home)
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    await back(home, "off")
    home.hand("light.a", 50)
    await home.tick(7200, 10)
    assert not sent(home) and home.states["light.a"].state == "on"

    # The same when a person dims it right after the return, or a pause or the old automation takes over.
    home = await lit()
    lost(home)
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    home.lamp("light.a", "on", brightness=200)
    home.hand("light.a", 30)
    await home.tick(60, 10)
    assert not sent(home) and home.states["light.a"].state == "on"
    home = await lit()
    lost(home)
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    lc.set_hold(home.c, home.c.zones[0], home.c.runtime[0], {"mode": "manual"})
    await back(home)
    await home.tick(60, 10)
    assert not sent(home)
    lc.set_hold(home.c, home.c.zones[0], home.c.runtime[0], None)
    await home.tick(10)
    assert sent(home) == [("turn_off", "light.a")]

    # Unknown presence and a switch-off lock never switch off. Once they are clear it is made up for.
    for extra, eid, hold, free in ((dict(), "binary_sensor.p", "unavailable", "off"),
                                   (dict(holdOff="binary_sensor.hold"), "binary_sensor.hold", "on", "off")):
        home = await lit(kitchen(**extra))
        home.sensor("binary_sensor.hold", "off")
        lost(home)
        home.sensor("binary_sensor.p", "off")
        await home.tick(60, 10)
        home.sensor(eid, hold)
        await back(home)
        await home.tick(60, 10)
        assert not sent(home), eid
        home.sensor(eid, free)
        await home.tick(60, 10)
        assert sent(home) == [("turn_off", "light.a")], eid

    # The command itself fails because the lamp is just disappearing. It is repeated.
    home = await lit()
    home.broken.add("light.a")
    home.sensor("binary_sensor.p", "off")
    lc.LOG.disabled = True
    await home.tick(60, 10)
    lc.LOG.disabled = False
    assert home.states["light.a"].state == "on"
    home.broken.clear()
    await home.tick(120, 10)
    assert home.states["light.a"].state == "off"

    # Two lamps: the reachable one goes off at once, the other one later. A new visit lights both.
    home = await lit(kitchen(("light.a", "light.b")))
    lost(home)
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    assert sent(home) == [("turn_off", "light.b")]
    await back(home)
    assert sent(home) == [("turn_off", "light.a")]
    home = await lit(kitchen(("light.a", "light.b")))
    lost(home)
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    home.sensor("binary_sensor.p", "on")
    await home.tick(10)
    await back(home)
    assert home.states["light.a"].state == home.states["light.b"].state == "on"
    assert home.c.runtime[0]["owned"] == ["light.a", "light.b"]

    # A lamp that comes back dark into an occupied room is lit again, as before.
    home = await lit()
    lost(home)
    await home.tick(10)
    await back(home, "off")
    assert home.states["light.a"].state == "on"

    # The light changed while one lamp was away. It gets the current value, the other one nothing.
    rule = dict(name="Evening", action="level", start="00:00", end="00:00", days=[], join="all", priority=50, level=30, kelvin=0,
                conditions=[dict(entity="input_boolean.evening", attr="", op="=", value="on")])
    home = await lit(kitchen(("light.a", "light.b"), rules=[rule]), sensors={"input_boolean.evening": "off"})
    lost(home)
    await home.tick(10)
    home.sensor("input_boolean.evening", "on")
    await home.tick(10)
    assert sent(home) == [("turn_on", "light.b")] and home.level("light.b") == 30
    await back(home)
    assert sent(home) == [("turn_on", "light.a")] and home.level("light.a") == 30

    # A trial still switches nothing.
    home = f.Home(LAMPS, [kitchen(auto=False, trial=True)], sensors={"binary_sensor.p": "on"})
    await home.tick(10)
    home.lamp("light.a", "unavailable")
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    home.lamp("light.a", "on", brightness=100)
    await home.tick(60, 10)
    assert not home.calls

asyncio.run(test())
print("unreachable ok")
