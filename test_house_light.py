"""What a house mode does with the light in each room, with a synthetic home."""
import asyncio

from fake_home import COLOR, DIM, WHITE, Context, Home, TIME, area, lc, light, zone
from custom_components.light_captain import house_light, studio_api, studio_config

MODE = "input_select.mode"
SCENE = "scene.living_cinema"
RULE = dict(name="Tag", priority=200, start="00:00", end="00:00", days=[], join="all", action="level", level=100, kelvin=6000, conditions=[])
LAMPS = {"light.sofa": ("living", COLOR), "light.floor": ("living", WHITE), "light.table": ("living", WHITE), "light.play": ("living", COLOR),
         "light.hall": ("hall", WHITE), "light.desk": ("office", DIM)}


def home(modes=None, mode="Normal", rules=(), **studio):
    zones = [zone("Sofa", ["light.sofa", "light.floor"], auto=True, presence="binary_sensor.sofa", mode=MODE, rules=list(rules)),
             zone("Tisch", ["light.table"], auto=True, presence="binary_sensor.table", mode=MODE),
             zone("Play", ["light.play"], trial=True, presence="binary_sensor.sofa", mode=MODE),
             zone("Flur", ["light.hall"], auto=True, presence="binary_sensor.hall", mode=MODE, night=True),
             zone("Büro", ["light.desk"])]
    result = Home(LAMPS, zones, {"modes": modes, **studio} if modes is not None else None,
                  sensors={"binary_sensor.sofa": "off", "binary_sensor.table": "off", "binary_sensor.hall": "off"})
    result.put(MODE, mode, options=list(lc.modes.MODES))
    result.put(SCENE, "unknown", friendly_name="Wohnzimmer Kino")
    result.cinema = {"light.sofa": 30, "light.table": 10, "light.play": 60}
    serve = result.serve

    def scenes(domain, service, data, context):
        serve(domain, service, data, context)
        if domain == "scene":
            # The bridge reports each lamp with a context of its own.
            for eid, level in result.cinema.items():
                result.lamp(eid, "on", brightness=round(level*2.55), color_mode="rgb", rgb_color=(255, 90, 30))
    result.serve = scenes
    return result


def choose(h, mode):
    h.sensor(MODE, mode, options=list(lc.modes.MODES))


def room(**values):
    return studio_config.MODE_ROOM(values)


def levels(h):
    return {e.split(".")[1]: h.level(e) for e in LAMPS if h.level(e)}


async def built_in():
    """Without own values everything stays as before."""
    for modes in (None, {}, {"Gäste": {"*": room(level=40)}}):
        h = home(modes)
        await h.tick()
        choose(h, "Filmabend")
        h.sensor("binary_sensor.sofa", "on")
        await h.tick()
        assert levels(h) == {"sofa": 15, "floor": 15} and h.kelvin("light.sofa") == 2400
    h = home({}, "Filmabend", [RULE])
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert levels(h) == {"sofa": 100, "floor": 100}


async def values():
    modes = {"Filmabend": {"*": room(level=25, kelvin=3000), "living": room(level=12, color="#ff8000", lights=["light.sofa"])}}
    h = home(modes, rules=[RULE])
    await h.tick()
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert levels(h) == {"sofa": 100, "floor": 100}
    # The light the automation holds follows the mode at once. A lamp that was not chosen goes off.
    choose(h, "Filmabend")
    await h.tick()
    assert levels(h) == {"sofa": 12} and h.states["light.sofa"].attributes["rgb_color"] == (255, 128, 0)
    sent = len(h.calls)
    await h.tick(3600, 10)
    assert len(h.calls) == sent, "a steady room needs no commands"
    # Everybody else uses the values for all rooms.
    h.sensor("binary_sensor.hall", "on")
    await h.tick()
    assert h.level("light.hall") == 25 and h.kelvin("light.hall") == 3000
    # The table has no chosen lamp, so it stays dark.
    h.sensor("binary_sensor.table", "on")
    await h.tick()
    assert "table" not in levels(h)
    # Back to normal: the dark lamp returns and gets its values.
    choose(h, "Normal")
    await h.tick()
    assert levels(h) == {"sofa": 100, "floor": 100, "table": 80, "hall": 80} and h.kelvin("light.sofa") == 6000
    h.sensor("binary_sensor.sofa", "off")
    await h.tick(60, 10)
    assert "sofa" not in levels(h) and "floor" not in levels(h)


async def rules():
    """A fixed rule beats the values for all rooms, own values of a room beat the rule. A lock always counts."""
    h = home({"Filmabend": {"*": room(level=25)}}, "Filmabend", [RULE])
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert levels(h) == {"sofa": 100, "floor": 100}
    h.configure(modes={"Filmabend": {"living": room(level=25)}})
    await h.tick()
    assert levels(h) == {"sofa": 25, "floor": 25}
    lock = dict(RULE, name="Sperre", priority=300, action="block")
    h = home({"Filmabend": {"living": room(level=25)}}, "Filmabend", [RULE, lock])
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert not levels(h) and "Gesperrt" in h.c.runtime[0]["reason"]


async def night_and_off():
    h = home({"Nacht": {"*": room(level=3, kelvin=2000), "living": room(kind="off")}})
    await h.tick()
    h.sensor("binary_sensor.sofa", "on")
    h.sensor("binary_sensor.hall", "on")
    await h.tick()
    choose(h, "Nacht")
    await h.tick()
    assert levels(h) == {"hall": 3} and h.kelvin("light.hall") == 2200
    assert h.c.runtime[0]["reason"] == "Nacht · Licht bleibt aus"
    await h.tick(60, 10)
    assert levels(h) == {"hall": 3}
    choose(h, "Normal")
    await h.tick()
    assert levels(h) == {"sofa": 80, "floor": 80, "hall": 80}


async def own_scene():
    scene = dict(id="film", name="Film", steps=[dict(items=[dict(target=light("light.sofa"), level=20, color="#0000ff"), dict(target=light("light.table"), level=5, kelvin=2700)])])
    h = home({"Filmabend": {"living": room(kind="scene", scene="film")}}, "Filmabend", scenes=[scene])
    h.sensor("binary_sensor.sofa", "on")
    h.sensor("binary_sensor.table", "on")
    await h.tick()
    assert levels(h) == {"sofa": 20, "table": 5} and h.kelvin("light.table") == 2700
    # A scene in use cannot be deleted without a word.
    found = await h.ws(studio_api.save_studio, revision=h.studio.revision, changes=dict(scenes=[]))
    assert found == ("error", "invalid", "Verwendete Szene fehlt · Filmabend")
    # A special function takes one lamp and gives it back with the values of the mode.
    h.configure(functions=[dict(id="c", name="Putzen", type="cleaning", run="live", targets=[light("light.sofa")], minutes=1)])
    await h.ws(studio_api.run_studio, action="function_start", key="c", active=True, area="")
    await h.tick()
    assert h.level("light.sofa") == 100
    await h.tick(90, 10)
    assert h.level("light.sofa") == 20 and h.states["light.sofa"].attributes["rgb_color"] == (0, 0, 255)


async def bridge_scene():
    modes = {"Filmabend": {"living": room(kind="scene", scene=SCENE)}}
    h = home(modes, "Filmabend")
    await h.tick()
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    started = lambda: [d for domain, _, d in h.calls if domain == "scene"]
    assert started() == [{"entity_id": SCENE}] and levels(h) == {"sofa": 30, "table": 10, "play": 60}
    sofa, table = h.c.runtime[:2]
    assert not sofa.get("pause") and sofa["reason"] == "Filmabend · Wohnzimmer Kino", "the scene is no manual change"
    assert lc.engine.detail(h.c.zones[0], sofa, h.states.get)["target"] is None
    # One start is enough, also when the second zone notices somebody.
    h.sensor("binary_sensor.table", "on")
    await h.tick(1200, 10)
    assert len(started()) == 1
    # The room keeps the scene until its last zone is empty.
    h.sensor("binary_sensor.sofa", "off")
    await h.tick(300, 10)
    assert levels(h) == {"sofa": 30, "table": 10, "play": 60}
    h.sensor("binary_sensor.table", "off")
    await h.tick(60, 10)
    assert not levels(h), "the lamp without automation goes off as well"
    # Back to normal: only lamps with an automation stay.
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert len(started()) == 2
    choose(h, "Normal")
    await h.tick()
    assert h.level("light.sofa") == h.level("light.floor") == 80
    await h.tick(60, 10)
    assert levels(h) == {"sofa": 80, "floor": 80}, levels(h)
    # A person who changes a lamp takes over.
    choose(h, "Filmabend")
    await h.tick()
    await h.tick(30, 10)
    h.hand("light.sofa", 70)
    await h.tick(20, 10)
    assert h.level("light.sofa") == 70 and h.c.runtime[0]["pause"] > TIME.tick


async def bridge_scene_limits():
    modes = {"Filmabend": {"*": room(level=33), "living": room(kind="scene", scene=SCENE)}}
    # Light that somebody switched on by hand stays.
    h = home(modes, "Filmabend")
    h.hand("light.play", 50)
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert levels(h) == {"play": 50} and h.c.runtime[0]["reason"] == "Licht bereits belegt"
    h.hand("light.play", 0)
    await h.tick()
    assert "sofa" in levels(h)
    # Without the scene the room uses the values for all rooms.
    h = home(modes, "Filmabend")
    h.put(SCENE, "unavailable")
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert levels(h) == {"sofa": 33, "floor": 33}
    # The warning before switching off dims, somebody who moves gets the scene again.
    h = home(modes, "Filmabend", zones={"Sofa": dict(presence=dict(active=True, hold=60, warnSeconds=30, warnLevel=5))})
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    h.sensor("binary_sensor.sofa", "off")
    await h.tick(70, 5)
    assert h.level("light.sofa") == 5, levels(h)
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert h.level("light.sofa") == 30


async def at_once():
    lock = dict(RULE, name="TV", priority=300, action="block")
    modes = {"Filmabend": {"living": room(kind="scene", scene=SCENE, now=True), "hall": room(level=9, now=True), "office": room(level=44, now=True)},
             "Reinigung": {"living": room(level=100), "hall": room(kind="off", now=True)}}
    h = home(modes, "Filmabend", [lock])
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert not levels(h), "a start of Home Assistant is no choice"
    choose(h, "Normal")
    await h.tick()
    choose(h, "Filmabend")
    await h.tick()
    # The lock does not count for the choice itself. The empty hall waits.
    assert levels(h) == {"sofa": 30, "table": 10, "play": 60, "desk": 44}, levels(h)
    await h.tick(300, 10)
    assert h.level("light.sofa") == 30
    h.sensor("binary_sensor.sofa", "off")
    await h.tick(60, 10)
    assert "sofa" not in levels(h) and "play" not in levels(h)
    h.sensor("binary_sensor.hall", "on")
    await h.tick()
    assert h.level("light.hall") == 9
    h.hand("light.hall", 60)
    choose(h, "Reinigung")
    await h.tick()
    assert "hall" not in levels(h), "the choice ends a pause"
    # Nothing happens at once where nobody asked for it.
    assert "sofa" not in levels(h)


async def room_without_automation():
    modes = {"Gäste": {"office": room(level=44, now=True), "hall": room(level=20)}}
    h = home(modes)
    await h.tick()
    choose(h, "Gäste")
    await h.tick()
    assert levels(h) == {"desk": 44}


async def bridge_groups():
    """A bridge offers a room as a lamp of its own. It must not switch lamps that stay dark."""
    lights = ["light.sofa", "light.play", "light.group"]
    h = home({"Gäste": {"living": room(level=40, lights=lights, now=True), "office": room(level=20, lights=["light.desk", "light.study"], now=True)}})
    h.areas.update({"light.group": "living", "light.study": "office", "light.lamp": "office"})
    h.put("light.group", "off", **COLOR, entity_id={"light.sofa", "light.play"})
    h.put("light.lamp", "off", **DIM)
    h.put("light.study", "off", **DIM, entity_id={"light.desk", "light.lamp"})
    h.sensor("binary_sensor.sofa", "on")
    await h.tick()
    assert not {"light.group", "light.study"} & set(h.studio.lights()), "a group next to its lamps is no lamp of its own"
    h.calls.clear()
    choose(h, "Gäste")
    await h.tick()
    sent = {e for c in h.calls for e in ([c[2]["entity_id"]] if isinstance(c[2]["entity_id"], str) else c[2]["entity_id"])}
    assert not sent & {"light.group", "light.study"}, sent
    assert h.level("light.sofa") == 40 and h.level("light.lamp") == 20 and "floor" not in levels(h)
    # Only the group was chosen: its lamps are meant.
    get = h.states.get
    assert set(house_light.wanted(h.studio, room(level=30, lights=["light.group"]), ["light.sofa", "light.floor"], get)) == {"light.sofa"}


async def settings():
    h = home({})
    save = lambda modes: h.ws(studio_api.save_studio, revision=h.studio.revision, changes=dict(modes=modes))
    assert "revision" in await save({"Filmabend": {"*": dict(level=20, kelvin=2200), "living": dict(kind="scene", scene=SCENE, now=True)}})
    assert h.studio.config["modes"]["Filmabend"]["living"] == room(kind="scene", scene=SCENE, now=True)
    for wrong in ({"Urlaub": {"*": dict(level=20)}}, {"Filmabend": {"*": dict(kind="scene", scene=SCENE)}}, {"Filmabend": {"*": dict(level=5, now=True)}},
                  {"Filmabend": {"living": dict(kind="scene")}}, {"Filmabend": {"living": dict(level=0)}}, {"Filmabend": {"living": dict(kind="scene", scene="weg")}}):
        assert (await save(wrong))[:2] == ("error", "invalid"), wrong
    # Backups carry the section, an unusable entry does not take the others with it.
    result = await h.ws(studio_api.import_studio, revision=h.studio.revision, data=dict(version=1, modes={"Gäste": {"*": dict(level=60)}}), merge=True, apply=True)
    assert result["changes"][0]["added"] == ["Gäste"] and set(h.studio.config["modes"]) == {"Filmabend", "Gäste"}
    found = await h.ws(studio_api.simulate_studio, assume={"binary_sensor.sofa": "on", MODE: "Gäste"}, activities={}, scene="", function="", offline=[], manual=[], dark=True)
    assert {l["id"]: l["wanted"]["level"] for l in found["lights"]} == {"light.sofa": 60, "light.floor": 60, "light.play": 60}
    assert not [c for c in h.calls if c[0] != "light"]


async def main():
    for test in (built_in, values, rules, night_and_off, own_scene, bridge_scene, bridge_scene_limits, at_once, room_without_automation, bridge_groups, settings):
        await test()
        print("ok", test.__name__)
    print("House light tests passed")


asyncio.run(main())
