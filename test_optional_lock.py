"""A television that is off reports nothing. It must not keep the living room dark."""
import asyncio
from datetime import timedelta

import fake_home as f

lc = f.lc


def leaf(entity, op, value):
    return dict(entity=entity, attr="", op=op, value=value)


def living(optional="media_player.tv", trial=False, **extra):
    """The usual rule: no light by motion while a switch says so or the television runs."""
    rule = dict(name="Motion off or TV", action="block", start="00:00", end="00:00", days=[], join="any", priority=100, level=50, kelvin=0,
                conditions=[leaf("input_boolean.motion", "!=", "on"), leaf("media_player.tv", "=", "on")])
    return f.zone("Living", ["light.a"], presence="binary_sensor.p", auto=not trial, trial=trial, rules=[rule], trialOptional=optional, **extra)


async def enter(tv, zone=None, motion="on", **attrs):
    """Somebody enters the room while the television is in the given state."""
    home = f.Home({"light.a": ("living", f.DIM)}, [zone or living()],
                  sensors={"binary_sensor.p": "off", "input_boolean.motion": motion})
    if tv is not None:
        home.sensor("media_player.tv", tv, **attrs)
    await home.tick(10)
    home.sensor("binary_sensor.p", "on")
    await home.tick(10)
    return home, home.states["light.a"].state, home.c.runtime[0]["reason"]


async def test():
    # Switched off, asleep and unreachable all mean the same here. That includes the state restored after a restart.
    assert (await enter("off"))[1] == "on"
    home, lamp, _ = await enter("unavailable")
    assert lamp == "on"
    assert (await enter("unavailable", restored=True))[1] == "on"
    assert lc.engine.detail(home.c.zones[0], home.c.runtime[0], home.states.get)["testFallback"]

    # The room gets dark again when it is empty, although the television never reported.
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    assert home.states["light.a"].state == "off"

    # Everything else still locks: a running television, the switch, an unclear state and a missing entity.
    for tv, motion in (("on", "on"), ("unavailable", "off"), ("unknown", "on"), (None, "on")):
        home, lamp, reason = await enter(tv, motion=motion)
        assert lamp == "off" and "Gesperrt" in reason, (tv, motion, reason)

    # Without the selection a missing value keeps blocking, as before.
    _, lamp, reason = await enter("unavailable", living(optional=""))
    assert lamp == "off" and "Daten fehlen" in reason

    # The simulation decides like live operation and still switches nothing.
    home, lamp, reason = await enter("unavailable", living(trial=True))
    assert lamp == "off" and home.c.runtime[0]["level"] == 80 and not home.calls

    # Turning the television on locks at once, turning it off releases.
    home, *_ = await enter("unavailable")
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    home.sensor("media_player.tv", "on")
    home.sensor("binary_sensor.p", "on")
    await home.tick(10)
    assert home.states["light.a"].state == "off"
    home.sensor("media_player.tv", "unavailable")
    await home.tick(10)
    assert home.states["light.a"].state == "on"

    # The explanation of a lamp shows the same rule result as the controller used.
    home.configure(version=1)
    from custom_components.light_captain import studio_api
    rules = studio_api.explain(home.studio, "light.a")["zone"]["rules"]
    assert [r["status"] for r in rules] == ["conditions"], rules

asyncio.run(test())
print("optional lock ok")
