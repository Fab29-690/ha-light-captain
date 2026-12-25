"""The studio inside the running controller: who gets the lamp, when it comes back, and what never happens."""
import asyncio
from datetime import timedelta
from types import SimpleNamespace as NS

from fake_home import COLOR, DIM, PLUG, TIME, WHITE, Context, Home, area, lc, light, zone
from custom_components.light_captain import simulator, studio_api as api, studio_config as cfg
from custom_components.light_captain.studio import Env

FLAT = {"light.sofa": ("living", WHITE), "light.shelf": ("living", COLOR), "light.hall": ("hall", DIM), "light.plug": ("hall", PLUG)}


def item(target, level, **k):
    return dict(target=target, level=level, **k)


def scene(name, *items, **k):
    return dict(id=name.lower(), name=name, steps=[dict(items=list(items))], **{"fade": 0, **k})


def curve(name, level, kelvin, **k):
    return dict(id=name.lower(), name=name, points=[dict(anchor="time", value=0, level=level, kelvin=kelvin)], **k)


def assign(key, profile, target, **k):
    return dict(id=key, profile=profile, target=target, active=True, **k)


async def untouched():
    """Without studio settings nothing is watched, computed or sent."""
    home = Home(FLAT, [zone("Flur", ["light.hall"], presence="binary_sensor.p", auto=True)], sensors={"binary_sensor.p": "off"})
    assert home.studio.empty and home.studio.cancel is None
    home.sensor("binary_sensor.p", "on")
    await home.tick(1)
    assert home.calls == [("light", "turn_on", dict(entity_id="light.hall", brightness_pct=80, transition=0))] or home.level("light.hall") == 80
    count = len(home.calls)
    await home.tick(600, 10)
    assert len(home.calls) == count and "studio" not in home.entry.options and not home.studio.data["log"]
    home.sensor("binary_sensor.p", "off")
    await home.tick(1); await home.tick(31)
    assert home.level("light.hall") == 0


async def scenes_and_priorities():
    zones = [zone("Wohnen", ["light.sofa", "light.shelf"], presence="binary_sensor.p", auto=True)]
    home = Home(FLAT, zones, dict(scenes=[scene("Film", item(light("light.sofa"), 10, kelvin=2200), item(light("light.shelf"), 0), restore=True),
                                          scene("Hell", item(area("living"), 100), end=dict(mode="manual")),
                                          scene("Kurz", item(light("light.hall"), 40), end=dict(mode="time", minutes=1), restore=True)]),
                sensors={"binary_sensor.p": "on"})
    await home.tick(1)
    assert home.level("light.sofa") == home.level("light.shelf") == 80
    home.studio.start_scene("film", TIME.tick)
    await home.tick(1)
    assert (home.level("light.sofa"), home.kelvin("light.sofa"), home.level("light.shelf")) == (10, 2200, 0)
    count = len(home.calls)
    await home.tick(300, 10)
    assert len(home.calls) == count, "a standing scene sends nothing"
    # A person changes one lamp: only that lamp leaves the scene
    home.hand("light.shelf", 55)
    await home.tick(30, 10)
    assert home.level("light.shelf") == 55 and home.level("light.sofa") == 10
    home.studio.stop_scene("film", TIME.tick)
    await home.tick(1)
    assert home.level("light.shelf") == 55, "the manual value is newer than the stored state"
    assert home.level("light.sofa") == 80
    # Temporary scene on a lamp without automation: exact old state returns
    home.hand("light.hall", 70)
    home.studio.start_scene("kurz", TIME.tick)
    await home.tick(1)
    assert home.level("light.hall") == 40
    await home.tick(70, 10)
    assert home.level("light.hall") == 70
    # A new scene replaces the old one for good
    home.studio.start_scene("film", TIME.tick); await home.tick(1)
    home.studio.start_scene("hell", TIME.tick); await home.tick(1)
    assert home.level("light.shelf") == home.level("light.sofa") == 100 and list(home.studio.jobs) == ["scene:hell"]
    # Room gets empty while the scene holds the lamps: after the scene they go off
    home.sensor("binary_sensor.p", "off"); await home.tick(60, 10)
    assert home.level("light.sofa") == 100


async def manual_and_adaptive():
    home = Home(FLAT, [], dict(profiles=[curve("Tag", 60, 4000), curve("Abend", 20, 2300)],
                               assignments=[assign("a", "tag", dict(type="home", id="")), assign("b", "abend", light("light.shelf"))],
                               release=dict(mode="time", minutes=30)))
    await home.tick(1)
    assert not home.calls, "profiles never switch anything on"
    home.hand("light.sofa", 100); home.hand("light.shelf", 100); home.hand("light.hall", 100); home.hand("light.plug", 100)
    await home.tick(1)
    assert (home.level("light.sofa"), home.kelvin("light.sofa")) == (60, 4000) and home.level("light.shelf") == 20 and home.level("light.hall") == 60
    # Changing the colour by hand keeps the colour, brightness stays automatic
    home.hand("light.sofa", color_temp_kelvin=6000)
    assert home.studio.overrides["light.sofa"]["holds"] == {"color"}
    home.configure(profiles=[curve("Tag", 30, 3000), curve("Abend", 20, 2300)])
    await home.tick(400, 10)
    assert home.level("light.sofa") == 30 and home.kelvin("light.sofa") == 6000 and home.level("light.hall") == 30
    await home.tick(1500, 10)
    assert home.kelvin("light.sofa") == 3000 and not home.studio.overrides
    # Off by hand stays off
    home.hand("light.sofa", 0)
    await home.tick(1200, 10)
    assert home.level("light.sofa") == 0
    # Brightness or colour can be separate
    home.configure(assignments=[assign("a", "tag", dict(type="home", id=""), brightness=False)])
    home.hand("light.sofa", 90); await home.tick(2)
    assert home.level("light.sofa") == 90 and home.kelvin("light.sofa") == 3000


async def adaptive_steps():
    """Small steps only, at most once per interval, also when a scene releases the lamp."""
    ramp = dict(id="r", name="r", smooth=False, points=[dict(anchor="time", value=v, level=l, kelvin=k) for v, l, k in ((0, 10, 2200), (720, 90, 5000))])
    home = Home(FLAT, [], dict(profiles=[ramp], assignments=[assign("a", "r", light("light.sofa"))], adaptive=dict(interval=5, minLevel=2, minKelvin=60)))
    home.at(6)
    home.hand("light.sofa", 5); await home.tick(1)
    count, seen = len(home.calls), []
    for _ in range(360):
        await home.tick(10)
        seen.append(home.level("light.sofa"))
    assert 3 <= len(home.calls)-count <= 13 and seen == sorted(seen) and max(b-a for a, b in zip(seen, seen[1:])) <= 5
    # Different abilities in one group
    home = Home(FLAT, [], dict(profiles=[curve("Rot", 50, 2000, colored=True)], assignments=[assign("a", "rot", dict(type="home", id=""))]))
    for eid in FLAT:
        home.hand(eid, None if eid == "light.plug" else 80)
    await home.tick(1)
    assert home.kelvin("light.sofa") == 2200 and home.level("light.plug") == 100 and home.level("light.hall") == 50


async def zones_with_studio():
    """Weighted presence, profile, daylight and release strategy inside a zone."""
    base = zone("Büro", ["light.sofa"], presence="binary_sensor.p", auto=True, delay=10)
    home = Home(FLAT, [base], dict(zones={"Büro": dict(presence=dict(active=True, hold=60, warnSeconds=20, warnLevel=10), release=dict(mode="leave"))},
                                   profiles=[curve("Tag", 50, 3500)], assignments=[assign("a", "tag", area("living"))]), sensors={"binary_sensor.p": "off"})
    await home.tick(1)
    home.sensor("binary_sensor.p", "on"); await home.tick(1)
    assert home.level("light.sofa") == 40 and home.kelvin("light.sofa") == 3500, "profile scales the zone brightness"
    home.sensor("binary_sensor.p", "off"); await home.tick(50, 10)
    assert home.level("light.sofa") == 40, "the studio follow-up replaces the simple one"
    await home.tick(20, 10)
    assert home.level("light.sofa") == 10, "warning before switching off"
    home.sensor("binary_sensor.p", "on"); await home.tick(1)
    assert home.level("light.sofa") == 40, "movement brings the light back"
    home.hand("light.sofa", 90); await home.tick(7200, 60)
    assert home.level("light.sofa") == 90, "the pause has no time limit here"
    home.sensor("binary_sensor.p", "off"); await home.tick(1)
    assert not home.c.runtime[0]["pause"], "leaving the room ends the pause"
    home.hand("light.sofa", 0); await home.tick(1)
    home.sensor("binary_sensor.p", "on"); await home.tick(1)
    assert home.level("light.sofa") == 0, "switched off while empty: the pause waits for the next leaving"
    home.sensor("binary_sensor.p", "off"); await home.tick(1); await home.tick(100, 10)
    home.sensor("binary_sensor.p", "on"); await home.tick(1)
    assert home.level("light.sofa") == 40
    home.sensor("binary_sensor.p", "unavailable"); await home.tick(900, 10)
    assert home.level("light.sofa") == 40, "a lost sensor never switches off"


async def daylight():
    """A closed loop with a real room: sensor sees daylight plus lamp."""
    share, outside = 400, [0]
    base = zone("Büro", ["light.sofa"], presence="binary_sensor.p", auto=True, level=100)
    home = Home(FLAT, [base], dict(zones={"Büro": dict(lux=dict(active=True, target=300, band=25, step=10, interval=20, off=True, contribution=400,
                                   sensors=[dict(entity="sensor.a", weight=100)]))}), sensors={"binary_sensor.p": "on", "sensor.a": 0})
    async def run(seconds):
        for _ in range(seconds//10):
            home.sensor("sensor.a", outside[0]+share*home.level("light.sofa")/100)
            await home.tick(10)
        return outside[0]+share*home.level("light.sofa")/100
    assert abs(await run(600)-300) <= 30
    assert 70 <= home.level("light.sofa") <= 80
    for outside[0] in (100, 200, 150, 40):
        value = await run(900)
        assert abs(value-300) <= 30, (outside, value)
    count = len(home.calls)
    await run(1800)
    assert len(home.calls) == count, "a settled room gets no commands"
    outside[0] = 420
    await run(900)
    assert home.level("light.sofa") == 0, "enough daylight switches off"
    outside[0] = 250
    count = len(home.calls)
    await run(100)
    outside[0] = 60
    await run(900)
    assert home.level("light.sofa") >= 50 and len(home.calls)-count < 12


async def special():
    fns = [dict(id="wake", name="Wecker", type="wake", run="live", targets=[light("light.sofa")], time="06:30", days=[], minutes=30, stay=10),
           dict(id="tv", name="Kino", type="tv", run="live", players=["media_player.tv"], targets=[light("light.shelf")], level=15, off=[light("light.hall")], dark=False),
           dict(id="path", name="Weg", type="path", run="live", sensors=["binary_sensor.bed"], steps=[dict(target=light("light.hall"), delay=0), dict(target=light("light.sofa"), delay=5)], hold=30),
           dict(id="bell", name="Klingel", type="notify", run="live", entity="binary_sensor.bell", targets=[light("light.shelf")], color="#0000ff", level=70, pulses=2, seconds=4),
           dict(id="alarm", name="Alarm", type="alarm", run="live", approved=True, triggers=[dict(entity="binary_sensor.alarm", state="on")], targets=[area("living")], level=100, minutes=5),
           dict(id="clean", name="Putzen", type="cleaning", run="trial", targets=[area("hall")]),
           dict(id="eco", name="Sparen", type="eco", run="live", targets=[dict(type="home", id="")], max=30)]
    home = Home(FLAT, [zone("Flur", ["light.hall"], presence="binary_sensor.p", auto=True)], dict(functions=fns),
                sensors={"media_player.tv": "idle", "binary_sensor.bed": "off", "binary_sensor.bell": "off", "binary_sensor.alarm": "off", "binary_sensor.p": "off"})
    # Wake-up light
    home.at(5, 58); await home.tick(1); await home.tick(200, 10)
    assert 0 < home.level("light.sofa") < 10
    await home.tick(1800, 10)
    assert home.level("light.sofa") == 80 and home.kelvin("light.sofa") == 4000
    assert ("light_captain_wake", dict(id="wake", name="Wecker", phase="full")) in home.events
    await home.tick(700, 10)
    assert home.level("light.sofa") == 0
    TIME.wall += timedelta(days=1); home.at(5, 59, day=TIME.wall.day); await home.tick(1); await home.tick(300, 10)
    home.hand("light.sofa", 0); await home.tick(600, 10)
    assert home.level("light.sofa") == 0, "switching off ends the wake-up light"
    # Cinema: dims, switches off, returns
    home.at(20); home.hand("light.shelf", 90, color_temp_kelvin=3000); home.hand("light.hall", 50); await home.tick(1)
    home.sensor("media_player.tv", "playing"); await home.tick(1)
    assert (home.level("light.shelf"), home.level("light.hall")) == (15, 0)
    # Doorbell shows over cinema, then cinema continues
    home.sensor("binary_sensor.bell", "on"); await home.tick(1)
    assert home.states["light.shelf"].attributes["rgb_color"] == (0, 0, 255) and home.level("light.shelf") == 70
    levels = []
    for _ in range(25):
        await home.tick(1); levels.append(home.level("light.shelf"))
    assert home.level("light.shelf") == 15 and sum(a != b for a, b in zip(levels, levels[1:])) <= 4
    home.sensor("media_player.tv", "idle"); await home.tick(20, 5)
    assert (home.level("light.shelf"), home.level("light.hall")) == (90, 50) and home.kelvin("light.shelf") == 3000
    # Alarm beats a manual setting and ends by itself
    home.sensor("binary_sensor.alarm", "on"); await home.tick(1)
    assert home.level("light.shelf") == home.level("light.sofa") == 100
    home.hand("light.shelf", 0); await home.tick(30, 10)
    assert home.level("light.shelf") == 100, "alarm light repeats its command"
    await home.tick(320, 10)
    assert home.level("light.sofa") == 0 and home.studio.memory["alarm"]["spent"]
    # Night path, ceiling order and end
    home.hand("light.hall", 0); home.hand("light.shelf", 0); home.at(2); await home.tick(1)
    home.sensor("binary_sensor.bed", "on"); await home.tick(1)
    assert home.level("light.hall") == 5 and home.level("light.sofa") == 0
    await home.tick(6, 1)
    assert home.level("light.sofa") == 5
    home.sensor("binary_sensor.bed", "off"); await home.tick(40, 5)
    assert home.level("light.hall") == home.level("light.sofa") == 0
    # Saving limits automation only
    home.c.runtime[0]["pause"] = 0
    home.studio.set_state("eco", True); home.sensor("binary_sensor.p", "on"); await home.tick(1)
    assert home.level("light.hall") == 30
    home.studio.set_state("eco", False); await home.tick(1)
    assert home.level("light.hall") == 80
    # Trial never sends
    count = len(home.calls)
    home.studio.run_function("clean", True, TIME.tick); await home.tick(20, 10)
    assert len(home.calls) == count and home.studio.env.trials["clean"]


async def triggers():
    """Sleep and cleaning light start by hand or by a chosen trigger, a switch as well as a button."""
    sofa, hall, shelf = (light("light."+n) for n in ("sofa", "hall", "shelf"))
    fns = [dict(id="night", name="Einschlafen", type="sleep", run="live", targets=[sofa], entity="input_boolean.sleep", minutes=10, level=40),
           dict(id="clean", name="Putzen", type="cleaning", run="live", targets=[hall], entity="input_boolean.clean", endWith=True, level=100, minutes=60),
           dict(id="remote", name="Taster", type="sleep", run="live", targets=[shelf], entity="event.remote", state="long_press", endWith=True, minutes=10, level=50),
           dict(id="bell", name="Klingel", type="notify", run="live", targets=[light("light.plug")], entity="event.bell", quiet=False, pulses=1, seconds=2, pause=5)]
    kinds = dict(event_types=["initial_press", "long_press"])
    home = Home(FLAT, [], dict(functions=fns), sensors={"input_boolean.sleep": "on", "input_boolean.clean": "off", "input_button.go": "unknown"})
    home.sensor("event.remote", "unknown", **kinds); home.sensor("event.bell", "2026-01-01T10:00:00", event_types=["ring"], event_type="ring")
    running = lambda key: "start" in home.studio.memory.get(key, {})
    await home.tick(1)
    assert not home.calls and not running("night"), "a trigger that is already on at the start does not count"
    home.sensor("input_boolean.sleep", "off"); await home.tick(1)
    # A light somebody has set before is taken over, exactly as with a start by hand
    home.hand("light.sofa", 80); home.hand("light.sofa", 90); await home.tick(1)
    assert "light.sofa" in home.studio.overrides
    home.sensor("input_boolean.sleep", "on"); await home.tick(1)
    assert running("night") and home.level("light.sofa") == 40 and not home.studio.overrides
    assert any(r["name"] == "Einschlafen" and r["text"] == "Gestartet" for r in home.studio.data["log"])
    home.sensor("input_boolean.sleep", "unavailable"); await home.tick(300, 10)
    home.sensor("input_boolean.sleep", "off"); await home.tick(1)
    assert running("night") and 15 < home.level("light.sofa") < 25, "without the option the end of the trigger changes nothing"
    await home.tick(320, 10)
    assert not running("night") and home.level("light.sofa") == 0
    # Cleaning ends with its switch and restores the light
    home.hand("light.hall", 30); await home.tick(1)
    home.sensor("input_boolean.clean", "on"); await home.tick(1)
    assert home.level("light.hall") == 100
    home.sensor("input_boolean.clean", "unavailable"); await home.tick(30, 10)
    assert home.level("light.hall") == 100, "a lost switch does not end it"
    home.sensor("input_boolean.clean", "off"); await home.tick(1)
    assert home.level("light.hall") == 30 and not running("clean")
    # Started by hand while the switch is off: it stays until its time is over
    home.studio.run_function("clean", True, TIME.tick); await home.tick(30, 10)
    assert home.level("light.hall") == 100
    home.studio.run_function("clean", False, TIME.tick); await home.tick(1)
    # Buttons: only the chosen press counts, also the very first one and one followed by another before the next look
    home.sensor("event.remote", "2026-01-01T20:00:00", event_type="initial_press", **kinds); await home.tick(1)
    assert not running("remote")
    home.sensor("event.remote", "2026-01-01T20:00:01", event_type="long_press", **kinds)
    home.sensor("event.remote", "2026-01-01T20:00:02", event_type="initial_press", **kinds); await home.tick(1)
    assert running("remote") and home.level("light.shelf") == 50
    await home.tick(700, 10)
    assert not running("remote") and home.level("light.shelf") == 0
    home.sensor("event.remote", "unavailable", **kinds); home.sensor("event.remote", "2026-01-01T20:00:01", event_type="long_press", **kinds); await home.tick(1)
    assert not running("remote"), "a returning device is no press"
    for press, state in (("event.remote", "*"), ("event.remote", "on"), ("input_button.go", "on")):
        home.sensor("event.remote", "unknown", **kinds); home.sensor("input_button.go", "unknown"); home.studio.memory.clear()
        home.configure(functions=[dict(fns[2], entity=press, state=state)]); await home.tick(1)
        home.sensor(press, "2026-01-02T20:00:00", event_type="initial_press", **kinds); await home.tick(1)
        assert running("remote"), (press, state)
        home.studio.run_function("remote", False, TIME.tick); await home.tick(1)
    # The light signal understands buttons too. Off means off, a trial sends nothing.
    home.configure(functions=[dict(fns[3], run="off"), dict(fns[0], run="trial")]); home.sensor("input_boolean.sleep", "off"); await home.tick(1)
    count = len(home.calls)
    home.sensor("event.bell", "2026-01-01T10:00:01", event_types=["ring"], event_type="ring"); home.sensor("input_boolean.sleep", "on"); await home.tick(1)
    assert len(home.calls) == count and home.studio.env.trials["night"] and "bell" not in home.studio.memory
    home.configure(functions=[fns[3]]); await home.tick(1)
    home.sensor("event.bell", "2026-01-01T10:00:02", event_types=["ring"], event_type="ring"); await home.tick(1)
    assert running("bell") and home.level("light.plug")
    # A button nobody has pressed yet is no fault, and the simulator can press it
    home.sensor("event.remote", "unknown", **kinds); home.configure(functions=fns)
    from custom_components.light_captain import health
    assert "event.remote" not in [r.get("entity") for r in health.faults(home.studio, TIME.wall)]
    for assume, key in ((("event.remote", "pressed"), "remote"), (("input_boolean.sleep", "on"), "night"), (("input_boolean.clean", "on"), "clean")):
        result = await home.ws(api.simulate_studio, assume=dict([assume]), home=True, house=[], scene="", function="", offline=[], manual=[], dark=True, time="21:00")
        assert next(f for f in result["functions"] if f["id"] == key)["active"], key


async def rooms_and_house():
    rooms = [dict(name=n, sensors=["binary_sensor."+n], targets=[light(e)]) for n, e in (("a", "light.sofa"), ("b", "light.hall"), ("c", "light.shelf"))]
    fns = [dict(id="walk", name="Mit", type="follow", run="live", rooms=rooms, links=[[0, 1]], dark=False, leave=15, start="23:00", end="23:01"),
           dict(id="away", name="Urlaub", type="replay", run="live", targets=[light("light.sofa")], jitter=0, level=60)]
    home = Home(FLAT, [], dict(functions=fns, house=dict(residents=["person.a"]), home={"leave": dict(active=True, off=[dict(type="home", id="")], states=dict(sleep=False), **{"except": [light("light.plug")]})}),
                sensors={"binary_sensor.a": "off", "binary_sensor.b": "off", "binary_sensor.c": "off", "person.a": "home"})
    home.at(18); await home.tick(1)
    home.sensor("binary_sensor.a", "on"); await home.tick(5)
    assert home.level("light.sofa") == 60
    home.sensor("binary_sensor.b", "on"); await home.tick(2); home.sensor("binary_sensor.a", "off"); await home.tick(20, 5)
    assert (home.level("light.sofa"), home.level("light.hall")) == (0, 60)
    home.sensor("binary_sensor.b", "off"); await home.tick(60, 10)
    assert home.level("light.hall") == 60, "nobody seen elsewhere, so the light stays"
    await home.tick(300, 10)
    assert home.level("light.hall") == 0
    # Recording: person switches in the evening, a week later the lamp follows alone
    for _ in range(3):
        home.at(19, 30); home.hand("light.sofa", 70); await home.tick(1)
        home.at(22, 0); home.hand("light.sofa", 0); await home.tick(1)
        TIME.wall += timedelta(days=1)
    assert len(home.studio.data["replay"]["light.sofa"]) == 3
    home.sensor("person.a", "not_home"); home.studio.set_state("vacation", True)
    home.at(12); await home.tick(1); assert home.level("light.sofa") == 0
    home.at(20, 30); await home.tick(1); assert home.level("light.sofa") == 60
    home.at(23, 30); await home.tick(1); assert home.level("light.sofa") == 0
    assert len(home.studio.data["replay"]["light.sofa"]) == 3, "playback does not record itself"
    home.at(20, 30); await home.tick(1); home.sensor("person.a", "home"); await home.tick(1)
    assert home.level("light.sofa") == 0, "somebody is at home"
    # Whole-home action with an exception, and refusal while not released
    for eid in FLAT:
        home.hand(eid, 100)
    assert await home.ws(api.run_studio, action="home", key="leave", active=True, area="") == 3
    await home.tick(1)
    assert [home.level(e) for e in FLAT] == [0, 0, 0, 100]
    assert (await home.ws(api.run_studio, action="home", key="all_off", active=True, area=""))[0] == "error"


async def robustness():
    home = Home(FLAT, [zone("Flur", ["light.hall"], presence="binary_sensor.p", auto=True)], dict(scenes=[scene("Alle", item(dict(type="home", id=""), 50), restore=True)]), sensors={"binary_sensor.p": "off"})
    home.broken.add("light.shelf"); home.dead.add("light.sofa")
    home.studio.start_scene("alle", TIME.tick); await home.tick(1)
    assert home.level("light.hall") == 50, "one faulty lamp never stops the others"
    await home.tick(400, 10)
    counts = home.studio.data["lamps"]
    assert sum(counts["light.shelf"]["days"][TIME.wall.date().isoformat()].values()) >= 2
    assert counts["light.sofa"]["days"][TIME.wall.date().isoformat()]["silent"] == 2, "a silent lamp is asked twice more, then left alone"
    assert sum(1 for _, _, d in home.calls if "light.shelf" in str(d["entity_id"])) <= 9
    # Restart: nothing that switches lamps survives
    saved = home.studio.data
    home.c.closed = True
    options = home.entry.options
    again = Home(FLAT, options["zones"], options["studio"], sensors={"binary_sensor.p": "on"})
    again.studio.restore(saved); again.hand("light.sofa", 33); await again.tick(60, 10)
    assert again.level("light.sofa") == 33 and not again.studio.jobs and again.level("light.hall") == 80
    # Lamp disappears and returns
    again.states["light.sofa"].state = "unavailable"; await again.tick(20, 10)
    again.studio.start_scene("alle", TIME.tick); await again.tick(1)
    assert again.level("light.shelf") == 50
    del again.states["light.shelf"]; again.studio.forget_places(); await again.tick(20, 10)


async def last_changed():
    """The explanation names who changed the lamp, also after a later report of the device itself."""
    ask = lambda home, eid="light.sofa": api.explain(home.studio, eid)["origin"]
    for studio in (None, dict(scenes=[scene("Lesen", item(light("light.sofa"), 30))])):
        home = Home(FLAT, [zone("Wohnen", ["light.sofa"], presence="binary_sensor.p", auto=True, delay=10)], studio, sensors={"binary_sensor.p": "off"})
        if not studio:
            # As in Home Assistant: an empty studio does not listen to lamps.
            home.studio.light_changed = lambda event: None
        await home.tick(1)
        assert ask(home) is None, "nothing is claimed before the first change"
        home.sensor("binary_sensor.p", "on"); await home.tick(1)
        assert home.level("light.sofa") and ask(home) == "Light Captain", "automation of the zone"
        home.lamp("light.sofa", linkquality=80)
        assert ask(home) == "Light Captain", "a report of the device changes nothing"
        await home.tick(60, 10); home.lamp("light.sofa", linkquality=90)
        assert ask(home) == "Light Captain", "also later"
        home.sensor("binary_sensor.p", "off"); await home.tick(20, 10)
        assert not home.level("light.sofa") and ask(home) == "Light Captain", "switched off by the zone"
        await home.tick(60, 10); home.lamp("light.sofa", "on", brightness=120)
        assert ask(home) == "Schalter, App oder Gerät"
        home.hand("light.sofa", 80)
        assert ask(home) == "Bedienung in Home Assistant"
        home.lamp("light.sofa", "on", Context(parent_id="other"), brightness=20)
        assert ask(home) == "andere Automation"
        home.lamp("light.sofa", "unavailable"); home.lamp("light.sofa", "on")
        assert ask(home) is None, "nobody knows what happened meanwhile"
        home.lamp("light.hall", "on", brightness=90)
        assert ask(home, "light.hall") == "Schalter, App oder Gerät", "a lamp Light Captain does not use"


async def panel():
    """Every panel command, including wrong input and an outdated page."""
    home = Home(FLAT, [zone("Büro", ["light.sofa"], presence="binary_sensor.p", lux="sensor.a", auto=True)], sensors={"binary_sensor.p": "off", "sensor.a": 40}, floors=dict(living="eg", hall="og"))
    await home.tick(1)
    page = await home.ws(api.get_studio, view="full")
    assert page["config"]["scenes"] == [] and page["lights"]["light.shelf"]["color"] and len(page["templates"]) == 8 and len(page["library"]) == 13
    film = cfg.SCENE(scene("Film", item(light("light.sofa"), 10)))
    saved = await home.ws(api.save_studio, revision=page["revision"], changes=dict(scenes=[film]))
    assert (await home.ws(api.save_studio, revision=page["revision"], changes=dict(scenes=[])))[1] == "stale"
    assert (await home.ws(api.save_studio, revision=saved["revision"], changes=dict(priorities=dict(manual=100))))[1] == "invalid"
    assert (await home.ws(api.save_studio, revision=saved["revision"], changes=dict(functions=[dict(id="x", name="x", type="tv", players=["media_player.t"], scene="nix")])))[1] == "invalid"
    assert home.entry.options["studio"]["scenes"] == [film] and home.entry.options["zones"][0]["name"] == "Büro"
    # Preview on real lamps returns to the old state
    home.hand("light.shelf", 77); await home.tick(1)
    draft = cfg.SCENE(scene("Neu", item(light("light.shelf"), 20)))
    assert (await home.ws(api.preview_studio, scene=draft, step=0, lights=[], minute=0, seconds=10))["lights"] == ["light.shelf"]
    await home.tick(1); assert home.level("light.shelf") == 20
    await home.tick(12, 4); assert home.level("light.shelf") == 77
    got = await home.ws(api.capture_studio, lights=["light.shelf", "light.sofa", "light.gone"])
    assert [i["level"] for i in got["items"]] == [77, 0] and got["missing"] == ["light.gone"]
    # Backup: preview first, functions come in switched off
    backup = dict(home.studio.config, functions=[dict(id="c", name="c", type="cleaning", run="live", targets=[light("light.other")])], palettes=[dict(id="p", name="p", colors=["#112233"])])
    preview = await home.ws(api.import_studio, revision=home.studio.revision, data=backup, merge=False, apply=False)
    assert {c["section"] for c in preview["changes"]} == {"functions", "palettes"} and preview["unknown"] == ["light.other"] and not home.studio.config["palettes"]
    await home.ws(api.import_studio, revision=home.studio.revision, data=backup, sections=["functions"], merge=True, apply=True)
    assert home.studio.config["functions"][0]["run"] == "off" and not home.studio.config["palettes"]
    assert (await home.ws(api.import_studio, revision=home.studio.revision, data=dict(version=7), merge=False, apply=False))[0] == "error"
    day = await home.ws(api.curve_studio, profile=cfg.PROFILE(curve("x", 40, 3000)), date="2026-06-21")
    assert len(day["rows"]) == 97 and day["sunrise"] < 360
    built = await home.ws(api.draft_studio, template="hall", values=dict(zone="Büro"))
    assert built["changes"]["zones"]["Büro"]["presence"]["active"] and "Büro" not in home.studio.config["zones"]
    assert (await home.ws(api.draft_studio, template="hall", values={}))[0] == "error"
    assert (await home.ws(api.run_studio, action="scene_start", key="nix", active=True, area=""))[0] == "error"
    home.sensor("binary_sensor.p", "on"); await home.tick(1)
    why = await home.ws(api.explain_studio, entity_id="light.sofa")
    assert why["zone"]["name"] == "Büro" and why["winners"]["power"]["cls"] == "presence" and why["zone"]["lux"] == 40
    assert (await home.ws(api.explain_studio, entity_id="light.gone"))["state"] is None
    health = await home.ws(api.check_studio)
    assert all(set(f) >= {"code", "level", "lights"} for f in health["findings"]+health["advice"])
    # Calibration measures the lamp share and gives the light back
    real = asyncio.sleep
    async def wait(_):
        await home.tick(1)
        home.sensor("sensor.a", 40+3*home.level("light.sofa"))
    api.asyncio.sleep = wait
    try:
        measured = await home.ws(api.calibrate_studio, zone="Büro", settle=5)
    finally:
        api.asyncio.sleep = real
    assert measured["contribution"] == 300
    await home.tick(1); assert home.level("light.sofa") == 80


async def services():
    from homeassistant.exceptions import ServiceValidationError
    home = Home(FLAT, [], dict(scenes=[scene("Film", item(light("light.sofa"), 10), restore=True)], functions=[dict(id="c", name="Putzen", type="cleaning", run="live", targets=[area("hall")])],
                               activities=[dict(id="read", name="Lesen", area="living", scene="film", minutes=5)]))
    call = lambda service, **data: api.handle(home.hass, NS(service=service, data=data, context=Context(user_id="u")))
    await call("activate_scene", scene="Film"); await home.tick(1); assert home.level("light.sofa") == 10
    await call("stop_scene", scene=""); await home.tick(1); assert home.level("light.sofa") == 0
    await call("start_function", function="Putzen"); await home.tick(1); assert home.level("light.hall") == 100
    await call("stop_function", function="c"); await home.tick(1); assert home.level("light.hall") == 0
    await call("set_house_state", state="guest", active=True, hours=1); await home.tick(1); assert "guest" in home.studio.env.house
    await call("set_activity", area="living", activity="Lesen"); await home.tick(1); assert home.level("light.sofa") == 10
    await call("set_activity", area="living", activity=""); await home.tick(1); assert home.level("light.sofa") == 0
    for service, data in (("activate_scene", dict(scene="nix")), ("home_action", dict(action="leave")), ("start_function", dict(function="nix"))):
        try:
            await call(service, **data)
        except ServiceValidationError:
            continue
        raise AssertionError(service)


async def shortcuts():
    """Own quick actions: every effect, and refusals that say why."""
    own = [dict(id="read", name="Lesen", targets=[area("living")], **{"except": [light("light.shelf")]}, level=30, kelvin=3000),
           dict(id="dark", name="Dunkel", do="off", targets=[dict(type="home", id="")]),
           dict(id="film", name="Filmstart", kind="scene", scene="film"), dict(id="clean", name="Putzlicht", kind="function", function="c"),
           dict(id="sleep", name="Schlafen", kind="state", state="sleep"), dict(id="awake", name="Wach", kind="state", state="sleep", do="off"),
           dict(id="script", name="Skript", kind="entity", entity="script.film"), dict(id="bell", name="Taster", kind="entity", entity="input_button.bell"),
           dict(id="gone", name="Weg", kind="entity", entity="script.gone")]
    home = Home(FLAT, [zone("Wohnen", ["light.sofa"], presence="binary_sensor.p", auto=True)],
                dict(shortcuts=own, scenes=[scene("Film", item(light("light.sofa"), 10), restore=True)], house=dict(sleep="input_boolean.sleep"),
                     functions=[dict(id="c", name="Putzen", type="cleaning", run="live", targets=[area("hall")])]),
                sensors={"binary_sensor.p": "off", "script.film": "off", "input_button.bell": "unknown", "input_boolean.sleep": "off"})
    press = lambda key: home.ws(api.run_studio, action="shortcut", key=key, active=True, area="")
    active = lambda: api.runtime(home.studio)["shortcuts"]
    await home.tick(1)
    assert await press("read") is True and home.level("light.sofa") == 30 and home.kelvin("light.sofa") == 3000 and home.level("light.shelf") == 0
    await home.tick(1); assert home.level("light.sofa") == 30 and home.c.runtime[0]["pause"] > TIME.tick, "the zone steps back as after any manual change"
    await press("read"); assert home.level("light.sofa") == 0
    await press("film"); await home.tick(1); assert home.level("light.sofa") == 10 and active() == ["film"]
    await press("film"); await home.tick(1); assert home.level("light.sofa") == 0 and active() == []
    await press("clean"); await home.tick(1); assert home.level("light.hall") == 100 and active() == ["clean"]
    await press("clean"); await home.tick(1); assert home.level("light.hall") == 0
    home.hand("light.shelf", 50); home.hand("light.hall", 50)
    await press("dark"); assert not any(home.level(e) for e in FLAT)
    await press("sleep"); await home.tick(1); assert "sleep" in home.studio.env.house and active() == ["sleep"]
    await press("sleep"); await home.tick(1); assert "sleep" not in home.studio.env.house
    await press("awake"); assert "sleep" not in home.studio.data["house"]
    home.sensor("input_boolean.sleep", "on"); await home.tick(1)
    assert (await press("awake"))[1] == "refused" and "endet dort" in (await press("sleep"))[2] and "sleep" not in home.studio.data["house"]
    await press("script"); assert home.calls[-1] == ("script", "turn_on", {"entity_id": "script.film"})
    await press("bell"); assert home.calls[-1] == ("input_button", "press", {"entity_id": "input_button.bell"})
    assert (await press("gone"))[1] == "refused" and (await press("nix"))[1] == "refused"
    for eid in ("light.sofa",):
        home.put(eid, "unavailable")
    assert (await press("read"))[1] == "refused"
    save = lambda **changes: home.ws(api.save_studio, revision=home.studio.revision, changes=changes)
    assert "Filmstart" in (await save(scenes=[]))[2] and "Putzlicht" in (await save(functions=[]))[2], "a used scene or function cannot disappear unnoticed"
    for broken in (dict(kind="scene"), dict(kind="light"), dict(kind="entity", entity="lock.door"), dict(kind="entity", entity="light.sofa"), dict(kind="state", state="away"),
                   dict(targets=[light("")]), dict(icon='x" onload="'), dict(targets=[area("living")], do="blink")):
        assert (await save(shortcuts=[dict(id="x", name="X", **broken)]))[1] == "invalid", broken
    assert (await save(quick=dict(order=["own:read", "own:read"])))[1] == "invalid"
    await save(quick=dict(order=["own:film", "rooms:on"], hidden=["rooms:off"]))
    assert home.studio.config["quick"] == dict(order=["own:film", "rooms:on"], hidden=["rooms:off"]) and len(home.studio.config["shortcuts"]) == len(own)


async def simulation():
    """The simulator runs the live rules, sends nothing and leaves no trace."""
    fns = [dict(id="wake", name="Wecker", type="wake", run="trial", targets=[light("light.shelf")], time="06:30", days=[], minutes=30),
           dict(id="tv", name="Kino", type="tv", run="live", players=["media_player.tv"], targets=[light("light.sofa")], level=12, dark=False)]
    home = Home(FLAT, [zone("Wohnen", ["light.sofa"], presence="binary_sensor.p", auto=True)],
                dict(functions=fns, scenes=[scene("Film", item(light("light.sofa"), 10))], profiles=[curve("Tag", 50, 3000)], assignments=[assign("a", "tag", area("living"))]),
                sensors={"binary_sensor.p": "off", "media_player.tv": "idle"})
    await home.tick(1)
    before = repr((home.studio.memory, home.studio.jobs, home.studio.data, home.studio.zone_memory, {e: vars(s) for e, s in home.states.items()}))
    run = lambda **k: simulator.run(home.studio, Env, TIME.wall, TIME.tick, **k)
    lamp = lambda found, eid: next((x for x in found["lights"] if x["id"] == eid), None)
    found = run(assume={"binary_sensor.p": "on"})
    assert lamp(found, "light.sofa")["wanted"]["level"] == 40 and lamp(found, "light.sofa")["call"]["service"] == "turn_on"
    found = run(assume={"binary_sensor.p": "on", "media_player.tv": "playing"})
    assert lamp(found, "light.sofa")["by"] == "Kino" and any(r["why"] == "priority" for r in lamp(found, "light.sofa")["rejected"])
    assert lamp(run(scene="film"), "light.sofa")["wanted"]["level"] == 10
    assert lamp(run(assume={"binary_sensor.p": "on"}, offline=["light.sofa"]), "light.sofa") is None
    assert run(elevation=-20)["dark"] and not run(elevation=30)["dark"]
    found = simulator.run(home.studio, Env, TIME.wall.replace(hour=6, minute=20), TIME.tick, function="wake", home=True)
    assert lamp(found, "light.shelf")["by"] == "Wecker"
    assert not home.calls and before == repr((home.studio.memory, home.studio.jobs, home.studio.data, home.studio.zone_memory, {e: vars(s) for e, s in home.states.items()}))
    # Same inputs, same result as in real operation
    home.sensor("binary_sensor.p", "on"); home.sensor("media_player.tv", "playing"); await home.tick(1)
    assert home.level("light.sofa") == 12


async def large():
    """500 lamps in 50 rooms on 5 floors."""
    from time import perf_counter
    lamps = {f"light.l{i}": (f"room{i//10}", (WHITE, COLOR, DIM, PLUG)[i % 4]) for i in range(500)}
    zones = [zone(f"Zone {i}", [f"light.l{i*10+k}" for k in range(5)], presence=f"binary_sensor.m{i}", auto=True) for i in range(50)]
    home = Home(lamps, zones, dict(profiles=[curve("Tag", 50, 3000)], assignments=[assign("a", "tag", dict(type="home", id="")), assign("b", "tag", dict(type="floor", id="f1"))],
                                   buildings=[dict(id="haus", name="Haus", floors=["f1", "f2"])], scenes=[scene("Alles", item(dict(type="building", id="haus"), 30))],
                                   functions=[dict(id="eco", name="eco", type="eco", run="live", targets=[dict(type="home", id="")], max=40)]),
                floors={f"room{i}": f"f{i//10}" for i in range(50)}, sensors={f"binary_sensor.m{i}": "on" for i in range(50)})
    await home.tick(1)
    assert home.level("light.l0") == 40
    home.studio.start_scene("alles", TIME.tick)
    count = len(home.calls); await home.tick(1)
    assert home.level("light.l150") == 30 and home.level("light.l499") == 0 and len(home.calls)-count <= 12, "equal commands are joined"
    start = perf_counter()
    for _ in range(5):
        await home.tick(10)
    spent = (perf_counter()-start)/5
    print(f"500 lamps: {spent*1000:.0f} ms per evaluation")
    assert spent < 2.5


async def household_services():
    """The actions follow the release for the household. Automations have no user and keep running."""
    from homeassistant.exceptions import ServiceValidationError, Unauthorized, UnknownUser
    home = Home(FLAT, [], dict(
        scenes=[scene("Film", item(light("light.sofa"), 10), expose=True), scene("Geheim", item(light("light.sofa"), 20)), scene("Flurlicht", item(light("light.hall"), 30), expose=True)],
        functions=[dict(id="c", name="Putzen", type="cleaning", run="live", targets=[area("hall")])],
        activities=[dict(id="read", name="Lesen", area="living", scene="film", minutes=5), dict(id="cross", name="Quer", area="living", scene="flurlicht", minutes=5)],
        home=dict(all_off=dict(active=True, off=[dict(type="home", id="")]))))
    def person(*lamps):
        return NS(is_admin=False, permissions=NS(check_entity=lambda e, policy: policy == "control" and (not lamps or e in lamps)))
    home.users.update(person=person(), sofa=person("light.sofa"), gone=None)
    async def call(user, service, **data):
        try:
            await api.handle(home.hass, NS(service=service, data=data, context=Context(user_id=user)))
        except (ServiceValidationError, Unauthorized, UnknownUser) as err:
            return type(err).__name__
        return "ok"
    every = (("activate_scene", dict(scene="Film")), ("stop_scene", dict(scene="")), ("start_function", dict(function="Putzen")), ("stop_function", dict(function="Putzen")),
             ("set_house_state", dict(state="guest", active=True)), ("set_house_state", dict(state="guest", active=False)), ("set_activity", dict(area="living", activity="Lesen")),
             ("set_activity", dict(area="living", activity="")), ("home_action", dict(action="all_off")), ("release_override", dict(light="")))
    assert {s for s, _ in every} == set(api.SERVICES)
    for service, data in every:
        assert await call("person", service, **data) == "Unauthorized", service
        assert await call("gone", service, **data) == "UnknownUser", service
    assert not home.studio.jobs and not home.studio.data["house"] and not home.studio.data["activities"] and not home.calls
    for user in (None, "admin"):
        for service, data in every:
            assert await call(user, service, **data) == "ok", (user, service)
    home.entry.options["household"] = True
    for service, data in every:
        assert await call("person", service, **data) == "ok", service
    # As on the page: only offered scenes, and nothing beyond the lamps of this user
    assert await call("person", "activate_scene", scene="Geheim") == "ServiceValidationError" and await call(None, "activate_scene", scene="Geheim") == "ok"
    assert await call("sofa", "stop_scene", scene="") == "ok" and await call("sofa", "activate_scene", scene="film") == "ok"
    assert await call("sofa", "release_override", light="light.sofa") == "ok"
    assert await call(None, "activate_scene", scene="Flurlicht") == "ok"
    before = (set(home.studio.jobs), dict(home.studio.data["house"]), dict(home.studio.data["activities"]))
    for service, data in (("activate_scene", dict(scene="Flurlicht")), ("stop_scene", dict(scene="")), ("stop_scene", dict(scene="Flurlicht")), ("start_function", dict(function="c")), ("stop_function", dict(function="c")),
                          ("set_house_state", dict(state="sleep", active=True)), ("home_action", dict(action="all_off")), ("set_activity", dict(area="living", activity="Quer")), ("release_override", dict(light="light.hall"))):
        assert await call("sofa", service, **data) == "ServiceValidationError", service
    assert before == (set(home.studio.jobs), dict(home.studio.data["house"]), dict(home.studio.data["activities"]))
    home.entry.options["household"] = False
    assert await call("person", "activate_scene", scene="Film") == "Unauthorized"


TESTS = (untouched, scenes_and_priorities, manual_and_adaptive, adaptive_steps, zones_with_studio, daylight, special, triggers, rooms_and_house, robustness, last_changed, panel, services, household_services, shortcuts, simulation, large)


async def main():
    failed = []
    for test in TESTS:
        try:
            await test()
        except Exception as err:
            import traceback
            frame = [f for f in traceback.extract_tb(err.__traceback__)][-1]
            here = [f for f in traceback.extract_tb(err.__traceback__) if f.filename.endswith("test_studio.py")][-1]
            failed.append(f"{test.__name__}:{here.lineno} {type(err).__name__} {err} [{frame.filename.split('/')[-1]}:{frame.lineno}]")
    if failed:
        raise AssertionError("\n"+"\n".join(failed))
    print("Studio tests passed")


asyncio.run(main())
