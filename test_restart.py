"""Home Assistant restarts while the automation has lights on. Its own light still goes off, anybody else's stays on."""
import asyncio
from datetime import timedelta, timezone
import json

import fake_home as f

lc = f.lc
lc.Controller.utc = staticmethod(lambda: f.TIME.wall.astimezone(timezone.utc))
LAMPS = {"light.a": ("hall", f.DIM), "light.b": ("hall", f.COLOR), "light.c": ("hall", f.DIM)}


class Store:
    """Everything goes through JSON, as on the disk of Home Assistant."""

    def __init__(self, text="null"):
        self.text, self.writes = text, 0

    def async_delay_save(self, data, delay):
        self.text, self.writes = json.dumps(data()), self.writes+1


def hall(lights=("light.a",), **extra):
    return f.zone("Hall", list(lights), **{**dict(presence="binary_sensor.p", auto=True, delay=30), **extra})


def make(zones, sensors, **options):
    home = f.Home(LAMPS, zones, sensors=sensors, **options)
    home.store = home.c.ownership.store = Store()
    return home


async def lit(zone=None, sensors={}, seconds=10, **options):
    home = make([zone or hall()], {"binary_sensor.p": "off", **sensors}, **options)
    await home.tick(10)
    home.sensor("binary_sensor.p", "on")
    await home.tick(seconds, 10)
    assert home.states["light.a"].state == "on"
    return home


def restart(home, away=60, crash=False, zones=None, running=True, gone=(), **states):
    """A new process: same devices, same files, a new clock. states are changes while nobody watched."""
    if not crash:
        home.c.ownership.stopping()
    text = home.store.text
    f.TIME.tick = 50.0
    f.TIME.wall += timedelta(seconds=away)
    new = f.Home(LAMPS, zones or home.entry.options["zones"], studio=home.entry.options.get("studio"))
    for eid, s in home.states.items():
        new.put(eid, s.state, **s.attributes)
    for key, (state, attrs) in states.items():
        eid = "light."+key
        new.put(eid, state, **{**new.states[eid].attributes, **attrs})
    new.kept = {eid: new.states[eid] for eid in gone}
    for eid in gone:
        new.put(eid, "unavailable")
    new.hass.is_running = running
    new.c.ownership.restore(json.loads(text))
    new.store = new.c.ownership.store = Store(text)
    return new


def back(home, eid):
    s = home.kept[eid]
    home.lamp(eid, s.state, **{k: v for k, v in s.attributes.items() if k not in home.states[eid].attributes})


def sent(home):
    found = [(s, d["entity_id"]) for _, s, d in home.calls]
    home.calls.clear()
    return found


async def leave(home, seconds=60):
    home.sensor("binary_sensor.p", "off")
    await home.tick(seconds, 10)
    return sent(home)


OFF = [("turn_off", "light.a")]


async def test():
    # The case from the hall: on by itself, restart, nobody there any more
    home = restart(await lit())
    await home.tick(20, 10)
    assert not sent(home), "recognising a lamp switches nothing"
    r = home.c.runtime[0]
    assert r["owned"] == ["light.a"] and r["level"] == 80 and home.studio.sources["light.a"] == "Light Captain"
    assert await leave(home) == OFF
    assert not json.loads(home.store.text)["zones"], "forgotten as soon as it is off"

    # The room is already empty at the start. The usual delay runs in full.
    home = await lit()
    home.states["binary_sensor.p"].state = "off"
    home = restart(home)
    await home.tick(20, 10)
    assert not sent(home)
    await home.tick(30, 10)
    assert sent(home) == OFF

    # Without a clean end, for example after a power cut of the computer
    home = restart(await lit(seconds=20), crash=True)
    assert await leave(home) == OFF

    # Twice in a row, the second time before anything was checked
    home = restart(await lit(), running=False)
    await home.tick(20, 10)
    home = restart(home)
    assert await leave(home) == OFF

    # Switched on by hand before the restart: stays on
    home = make([hall()], {"binary_sensor.p": "off"})
    await home.tick(10)
    home.hand("light.a", 80)
    home = restart(home)
    assert not await leave(home, 7200) and home.level("light.a") == 80

    # On by itself, then changed by hand before the restart
    home = await lit()
    home.hand("light.a", 40)
    await home.tick(10)
    home = restart(home)
    assert not await leave(home, 7200) and home.level("light.a") == 40

    # The same without a clean end, right after the change
    home = await lit(seconds=20)
    home.hand("light.a", 40)
    home = restart(home, crash=True)
    assert not await leave(home, 7200)

    # Changed while Home Assistant was away: brightness, colour, white tone or effect
    for change in (dict(brightness=120), dict(rgb_color=(255, 0, 0), color_mode="rgb", color_temp_kelvin=None),
                   dict(color_temp_kelvin=5000), dict(effect="Candle")):
        lamp = ["light.b"] if "brightness" not in change else ["light.a"]
        home = make([hall(lamp, adaptive=True)], {"binary_sensor.p": "off"})
        home.sensor("binary_sensor.p", "on")
        await home.tick(10)
        assert home.c.runtime[0]["owned"] == lamp
        home = restart(home, **{lamp[0][6:]: ("on", change)})
        home.sensor("binary_sensor.p", "off")
        await home.tick(7200, 60)
        assert not sent(home) and not home.c.ownership.waiting, change

    # Rounding of the device is no change
    home = restart(await lit(), a=("on", dict(brightness=206)))
    assert await leave(home) == OFF

    # One of two lamps was changed. As in normal operation the whole zone steps back.
    home = restart(await lit(hall(("light.a", "light.c"))), c=("on", dict(brightness=30)))
    assert not await leave(home, 7200)
    home = restart(await lit(hall(("light.a", "light.c"))), c=("off", {}))
    assert not await leave(home, 7200)

    # Off meanwhile: the zone decides anew
    home = restart(await lit(), a=("off", {}))
    await home.tick(10)
    assert sent(home) == [("turn_on", "light.a")]

    # Away for too long, a clock that ran backwards, a changed or stopped zone, a broken file: nobody knows, so it stays on
    assert not await leave(restart(await lit(), away=3600), 7200)
    assert not await leave(restart(await lit(), away=-600), 7200)
    for zone in (hall(auto=False), hall(auto=False, trial=True), hall(("light.a", "light.c"))):
        assert not await leave(restart(await lit(), zones=[zone]), 7200)
    good = json.loads(restart(await lit()).store.text)
    key = next(iter(good["zones"]))
    broken = [None, [], 5, "x", {}, dict(at="x", zones={}), dict(good, zones=[]), dict(good, zones={key: None}), dict(good, zones={key: dict(shown=3, late=[])}),
              *(dict(good, zones={key: dict(good["zones"][key], **bad)}) for bad in (dict(shown={"light.a": 3}), dict(shown={"light.a": {}}), dict(slot=["x"]), dict(slot=[]),
                                                                                    dict(pulse=5), dict(last_rule=5), dict(modifier_key=[1])))]
    lc.ownership.LOG.disabled = True
    for text in broken:
        home = await lit()
        home.store.text = json.dumps(text)
        home = restart(home, crash=True)
        assert not await leave(home, 600) and home.level("light.a") == 80, text
    lc.ownership.LOG.disabled = False

    # Lamps report late. Until then nothing happens, afterwards the light is recognised.
    home = restart(await lit(), running=False, gone=["light.a"])
    await home.tick(60, 10)
    back(home, "light.a")
    await home.tick(10)
    assert not home.c.runtime[0].get("owned"), "not before Home Assistant is up"
    home.hass.is_running = True
    assert await leave(home) == OFF
    home = restart(await lit(), gone=["light.a"])
    await home.tick(200, 10)
    back(home, "light.a")
    assert await leave(home) == OFF

    # One lamp never comes back. The other one still belongs to the zone.
    home = restart(await lit(hall(("light.a", "light.c"))), gone=["light.c"])
    home.sensor("binary_sensor.p", "off")
    await home.tick(290, 10)
    assert not sent(home)
    await home.tick(120, 10)
    assert sent(home) == OFF

    # While the lamp still finds its values nobody has operated it. A person during the start has.
    home = restart(await lit(), running=False, a=("on", dict(brightness=10)))
    await home.tick(10)
    home.lamp("light.a", "on", brightness=204)
    assert not home.c.runtime[0].get("pause")
    home.hass.is_running = True
    assert await leave(home) == OFF
    for act in (lambda h: (h.hand("light.a", 0), h.hand("light.a", 80)), lambda h: (h.lamp("light.a", "off"), h.lamp("light.a", "on", brightness=204)),
                lambda h: (h.hand("light.a", 30), h.hand("light.a", 80))):
        home = restart(await lit(), running=False)
        await home.tick(10)
        act(home)
        home.hass.is_running = True
        assert not await leave(home, 7200)

    # Home Assistant is up and one lamp is still missing. A remote control changes the other one and back again.
    home = restart(await lit(hall(("light.a", "light.c"))), gone=["light.c"])
    await home.tick(10)
    home.lamp("light.a", "on", brightness=80)
    home.lamp("light.a", "on", brightness=204)
    back(home, "light.c")
    assert not await leave(home, 7200)

    # A lamp that could not be switched off before the restart goes off as soon as it is back
    home = await lit()
    kept = home.states["light.a"]
    home.lamp("light.a", "unavailable")
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    home = restart(home)
    home.kept = {"light.a": kept}
    await home.tick(60, 10)
    assert not sent(home)
    back(home, "light.a")
    await home.tick(10)
    assert sent(home) == OFF

    # Daylight control goes on where it was, without a jump
    zone = hall(lux="sensor.l", targetLux=300, band=20, interval=60, threshold=1000)
    home = await lit(zone, {"sensor.l": 500}, 300)
    level = home.level("light.a")
    assert level < 80
    home.sensor("sensor.l", 300)
    home = restart(home)
    await home.tick(120, 10)
    assert not sent(home) and home.level("light.a") == level

    # A rule and the choice for a house mode are known again and not sent once more
    rule = dict(name="Evening", action="level", start="00:00", end="00:00", days=[], join="all", priority=50, level=30, kelvin=0, conditions=[])
    home = restart(await lit(hall(rules=[rule])))
    await home.tick(20, 10)
    assert not sent(home) and home.level("light.a") == 30
    assert await leave(home) == OFF
    modes = {"Gäste": {"hall": dict(kind="values", level=33, kelvin=0, color="", lights=["light.a"], scene="", now=False)}}
    home = await lit(hall(("light.a", "light.c"), mode="input_select.m"), {"input_select.m": "Gäste"}, studio=dict(modes=modes))
    assert home.level("light.a") == 33 and home.level("light.c") == 0
    home = restart(home)
    await home.tick(20, 10)
    assert not sent(home) and home.c.runtime[0]["withheld"] == ["light.c"]
    assert await leave(home) == OFF

    # A scene of Home Assistant that a house mode started. It is not started again and all of its light goes off.
    for hand in (False, True):
        play = {"light.a": 30, "light.c": 60}
        modes = {"Filmabend": {"hall": dict(kind="scene", scene="scene.film", now=False)}}
        zones = [hall(mode="input_select.m"), f.zone("Trial", ["light.c"], trial=True, presence="binary_sensor.p")]
        home = make(zones, {"binary_sensor.p": "off", "input_select.m": "Filmabend", "scene.film": "unknown"}, studio=dict(modes=modes))
        serve = home.serve

        def scene(domain, service, data, context):
            serve(domain, service, data, context)
            for eid, level in play.items() if domain == "scene" else ():
                home.lamp(eid, "on", brightness=round(level*2.55))
        home.serve = scene
        await home.tick(10)
        home.sensor("binary_sensor.p", "on")
        await home.tick(20, 10)
        assert home.level("light.a") == 30 and home.level("light.c") == 60
        home = restart(home, **({"c": ("on", dict(brightness=20))} if hand else {}))
        await home.tick(20, 10)
        assert not sent(home) and home.c.runtime[0]["scene"]
        assert await leave(home) == OFF+[("turn_off", "light.c")]*(not hand)

    # Orientation light without a presence sensor: the remaining time counts on
    zone = hall(presence="", guideSensors=["binary_sensor.p"], guideStart="00:00", guideEnd="00:00", guideSeconds=300)
    home = restart(await lit(zone, seconds=1))
    await home.tick(120, 10)
    assert not sent(home)
    await home.tick(130, 10)
    assert sent(home) == OFF

    # A scene does not continue after a restart. Its lamps are nobody's, the others still belong to the zone.
    scene = dict(id="s", name="S", steps=[dict(items=[dict(target=f.light("light.c"), level=20)])])
    home = await lit(hall(("light.a", "light.c")), studio=dict(scenes=[scene]))
    home.studio.start_scene("s", f.TIME.tick)
    await home.tick(10)
    assert home.level("light.c") == 20
    home = restart(home)
    assert await leave(home, 600) == OFF and home.level("light.c") == 20

    # A light profile leaves the lamp alone until it is clear whose light it is
    studio = dict(profiles=[dict(id="p", name="P", points=[dict(anchor="time", value=0, level=50, kelvin=2700)])],
                  assignments=[dict(id="a", profile="p", target=f.light("light.a"), active=True)])
    home = restart(await lit(studio=studio), running=False)
    await home.tick(60, 10)
    assert not sent(home)
    home.hass.is_running = True
    assert (await leave(home))[-1:] == OFF

    # Few writes: one when the light comes on, one when it goes off, one every five minutes in between
    home = await lit()
    before = home.store.writes
    await home.tick(3600, 10)
    assert home.store.writes-before <= 13
    home.sensor("binary_sensor.p", "off")
    await home.tick(60, 10)
    before = home.store.writes
    await home.tick(3600, 10)
    assert home.store.writes == before

    # A trial and a zone without automation are never stored
    home = make([hall(auto=False, trial=True)], {"binary_sensor.p": "on"})
    await home.tick(20, 10)
    assert home.c.runtime[0]["owned"] and not home.store.writes and not home.c.ownership.rows()


asyncio.run(test())
print("restart ok")
