"""Everybody leaves and an automation switches the lights off. That is no manual operation: coming back just works."""
import asyncio

import fake_home as f

P, Q = "binary_sensor.p", "binary_sensor.q"
LAMPS = {"light.a": ("hall", f.DIM), "light.b": ("hall", f.DIM), "light.c": ("bath", f.DIM)}


def hall(**extra):
    return f.zone("Hall", ["light.a", "light.b"], **{**dict(presence=P, auto=True, delay=0), **extra})


async def lit(people="1", **extra):
    home = f.Home(LAMPS, [hall(**extra), f.zone("Bath", ["light.c"], presence=Q, auto=True, delay=0)], sensors={P: "off", Q: "off"})
    home.put("zone.home", people)
    await home.tick(10)
    home.sensor(P, "on")
    await home.tick(10, 10)
    assert on(home) == ["light.a", "light.b"]
    return home


def on(home):
    return [e for e in LAMPS if home.states[e].state == "on"]


def leaving(home, context=None):
    """The automation "Leaving Home": nobody home any more, all lights off."""
    home.put("zone.home", "0")
    context = context or f.Context(parent_id="zone")
    for eid in on(home):
        home.lamp(eid, "off", context)


async def test():
    # The hall: the sensor still sees the last person at the door for three minutes
    home = await lit()
    r = home.c.runtime[0]
    leaving(home)
    await home.tick(180, 10)
    assert not on(home), "the light must not come back on behind the last person"
    assert r["reason"] == "Alle unterwegs" and not r["paused"] and home.c.clock() >= r.get("pause", 0)
    home.sensor(P, "off")
    await home.tick(50, 10)
    assert "vacated" not in r and r["reason"] == "Raum frei"
    home.sensor(P, "on")
    await home.tick(0)
    assert on(home) == ["light.a", "light.b"], "coming back switches the light on at once"
    home.sensor(P, "off")
    await home.tick(10, 10)
    assert not on(home), "and off again"

    # A room that was empty already is ready at once
    home = await lit()
    home.lamp("light.c", "on", f.Context())
    assert home.c.runtime[1]["hold"] == "Manuell"
    leaving(home)
    home.put("zone.home", "1")
    home.sensor(Q, "on")
    await home.tick(0)
    assert "light.c" in on(home), "leaving also ends an earlier manual pause"

    # Somebody is home before the sensor ever went off
    home = await lit()
    leaving(home)
    await home.tick(20, 10)
    assert not on(home)
    home.put("zone.home", "1")
    await home.tick(10, 10)
    assert on(home) == ["light.a", "light.b"]

    # A sensor that hangs keeps the light off no longer than a manual pause
    home = await lit(pauseMinutes=5)
    leaving(home)
    await home.tick(290, 10)
    assert not on(home)
    await home.tick(20, 10)
    assert on(home) == ["light.a", "light.b"]

    # Still a manual operation: somebody is home, a person used Home Assistant, no zone.home, or the light was switched on
    async def paused(people, context, state="off"):
        home = await lit()
        await home.tick(20, 10)
        home.put("zone.home", people) if people else home.states.pop("zone.home")
        if state == "on":
            home.lamp("light.a", "on", context, brightness=20)
        else:
            home.lamp("light.a", "off", context)
        await home.tick(10, 10)
        r = home.c.runtime[0]
        return r["paused"] and r["hold"] == "Manuell" and "vacated" not in r
    assert await paused("1", f.Context(parent_id="x"))
    assert await paused("0", f.Context(user_id="person"))
    assert await paused(None, f.Context(parent_id="x"))
    assert await paused("0", f.Context(parent_id="x"), "on")

    # A person who switches the light on from afar while the room waits takes over
    home = await lit()
    leaving(home)
    home.hand("light.a", 40)
    await home.tick(10, 10)
    assert home.c.runtime[0]["paused"] and "vacated" not in home.c.runtime[0] and home.level("light.a") == 40

    # A pause with its own rule for the return stays as the person chose it
    home = await lit()
    home.configure(zones={"Hall": dict(release=dict(mode="manual", minutes=60))})
    home.hand("light.a", 40)
    assert home.c.runtime[0]["release"]["mode"] == "manual"
    leaving(home)
    home.sensor(P, "off")
    await home.tick(10, 10)
    home.put("zone.home", "1")
    home.sensor(P, "on")
    await home.tick(10, 10)
    assert not on(home)

    # The pause after an alarm stays
    home = await lit()
    r = home.c.runtime[0]
    r["pause"] = r["calm"] = home.c.clock()+600
    leaving(home)
    assert r["pause"] == r["calm"] > home.c.clock()
    r["pause"] = 0
    home.lamp("light.a", "on", f.Context(parent_id="zone"))
    r["pause"] = 0
    leaving(home)
    assert not r["pause"], "a pause somebody ended before does not come back"

    # A trial is not touched
    home = f.Home(LAMPS, [hall(auto=False, trial=True)], sensors={P: "on"})
    home.put("zone.home", "0")
    home.put("light.a", "on", **f.DIM)
    home.lamp("light.a", "off", f.Context(parent_id="x"))
    await home.tick(10, 10)
    assert "vacated" not in home.c.runtime[0]


asyncio.run(test())
print("leaving ok")
