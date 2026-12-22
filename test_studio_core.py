"""Rules of the lighting studio without Home Assistant: priorities, sun, profiles, sensors, scenes, settings."""
from datetime import date, datetime, timedelta, timezone
from types import SimpleNamespace as NS

import voluptuous as vol
from fake_home import BERLIN
from custom_components.light_captain import arbiter, circadian, lamps, library, releases, scenes, sensing, solar, studio_config as cfg

HOME = (50.0, 8.0)


def refused(call, *args):
    try:
        call(*args)
    except (vol.Invalid, ValueError) as err:
        return str(err)
    raise AssertionError("accepted wrong input")


def ask(key, cls, wanted, **extra):
    return arbiter.request(key, cls, key, {"light.a": wanted}, **extra)


# Priorities: the documented order, properties apart from each other
found = arbiter.resolve("light.a", [ask("zone", "base", dict(on=True, level=80, kelvin=3000)), ask("profile", "adaptive", dict(level=40, kelvin=2500)),
                                    ask("hand", "manual", {}, holds=("brightness",))])
assert {k: v["by"]["key"] for k, v in found["winners"].items()} == dict(power="zone", brightness="hand", color="profile")
assert arbiter.command(found) == dict(on=True, kelvin=2500)
assert any(r["key"] == "profile" and r["property"] == "brightness" and r["why"] == "priority" for r in found["rejected"])
order = ("alarm", "emergency", "manual", "mode", "scene", "night", "resident", "presence", "adaptive", "daylight", "eco", "base")
assert sorted(arbiter.PRIORITIES, key=arbiter.PRIORITIES.get, reverse=True) == list(order)
for high, low in zip(order, order[1:]):
    pair = [ask("low", low, dict(on=True, level=10), since=9), ask("high", high, dict(on=True, level=90))]
    assert arbiter.command(arbiter.resolve("light.a", pair))["level"] == 90
    assert arbiter.resolve("light.a", pair) == arbiter.resolve("light.a", pair[::-1])
# Equal ranks: narrower scope, then newer, then a stable name
same = lambda **k: arbiter.command(arbiter.resolve("light.a", [ask("x", "scene", dict(level=10), **k.get("x", {})), ask("y", "scene", dict(level=20), **k.get("y", {}))]))["level"]
assert same(x=dict(scope="light"), y=dict(scope="area", since=5)) == 10
assert same(x=dict(since=1), y=dict(since=2)) == 20 and same() == 10
assert arbiter.ties([ask("x", "scene", dict(level=10)), ask("y", "scene", dict(level=20))])[0]["lights"] == ["light.a"]
assert not arbiter.ties([ask("x", "scene", dict(level=10)), ask("y", "scene", dict(kelvin=2000))])
# Limits narrow automation only. Expired requests disappear.
eco = ask("eco", "eco", {}, limit=dict(max=30))
assert arbiter.command(arbiter.resolve("light.a", [eco, ask("p", "presence", dict(on=True, level=80))]))["level"] == 30
assert arbiter.command(arbiter.resolve("light.a", [eco, ask("s", "scene", dict(on=True, level=80))]))["level"] == 80
assert arbiter.command(arbiter.resolve("light.a", [ask("s", "scene", dict(level=9), until=5)], 5)) is None
assert arbiter.command(arbiter.resolve("light.a", [ask("off", "mode", dict(on=False)), ask("p", "adaptive", dict(level=50))])) == dict(level=0)
assert "Alarm" in refused(arbiter.check_priorities, dict(manual=100)) and refused(arbiter.check_priorities, dict(alarm=94))
assert arbiter.check_priorities(dict(eco=65)) == dict(eco=65)

# Sun: plausible times, daylight saving, polar regions
winter, summer = (solar.minute(date(2026, m, 21), *HOME, BERLIN, True) for m in (12, 6))
assert 480 < winter < 520 and 300 < summer < 330
before, after = (solar.minute(date(2026, 3, d), *HOME, BERLIN, True) for d in (28, 29))
assert 50 < after-before < 65, "clock change moves sunrise by one hour"
assert solar.minute(date(2026, 6, 21), 78.0, 15.0, timezone.utc, True) is None
assert solar.position(datetime(2026, 6, 21, 11, 28, tzinfo=timezone.utc), *HOME)[0] > 60 > 0 > solar.position(datetime(2026, 6, 21, 23, tzinfo=timezone.utc), *HOME)[0]
assert solar.season(date(2026, 7, 1), 50) == "summer" and solar.season(date(2026, 7, 1), -30) == "winter"

# Profiles: every template, ring over midnight, sun points, smooth and linear
for item in circadian.TEMPLATES:
    profile = cfg.PROFILE({"id": item["key"], **{k: v for k, v in item.items() if k != "key"}})
    levels = [circadian.sample(profile, datetime(2026, 3, 18, tzinfo=BERLIN)+timedelta(minutes=m), HOME) for m in range(0, 1440, 5)]
    assert all(1 <= v["level"] <= 100 and 1500 <= v["kelvin"] <= 7000 for v in levels)
    assert max(abs(a["level"]-b["level"]) for a, b in zip(levels, levels[1:]+levels[:1])) <= 12, item["name"]
line = dict(id="l", name="l", smooth=False, points=[dict(anchor="time", value=v, level=l, kelvin=k, color="") for v, l, k in ((0, 10, 2000), (720, 90, 4000))])
line = cfg.PROFILE(line)
assert circadian.sample(line, datetime(2026, 3, 18, 6), HOME)["level"] == 50 == circadian.sample(line, datetime(2026, 3, 18, 18), HOME)["level"]
assert circadian.sample(dict(line, smooth=True), datetime(2026, 3, 18, 3), HOME)["level"] < circadian.sample(line, datetime(2026, 3, 18, 3), HOME)["level"]
assert "kelvin" not in circadian.sample(dict(line, temperature=False), datetime(2026, 3, 18, 3), HOME)
assert "level" not in circadian.sample(dict(line, brightness=False), datetime(2026, 3, 18, 3), HOME)
sunny = cfg.PROFILE(dict(line, points=[dict(anchor="sunset", value=-30, level=80, kelvin=3000), dict(anchor="setting", value=-6, level=20, kelvin=2200)]))
times = [m for m, _, _ in circadian.timeline(sunny, date(2026, 6, 21), HOME, BERLIN)]
assert 1230 < times[0] < 1275 and times[1] > times[0]+60, times
assert len(circadian.timeline(sunny, date(2026, 6, 21), (78.0, 15.0), timezone.utc)) == 2, "no sunset still gives a usable curve"
for hour in (0, 1, 2, 3):
    assert circadian.sample(line, datetime(2026, 10, 25, hour, 30, tzinfo=BERLIN), HOME)["level"]
refused(cfg.PROFILE, dict(line, points=[dict(anchor="sunrise", value=700, level=1, kelvin=2000)]))
rule = cfg.ASSIGNMENT(dict(id="a", profile="l", target=dict(type="home"), days=[5, 6], seasons=["winter"], state="vacation"))
assert circadian.applies(rule, datetime(2026, 1, 3, 12), 50, {"vacation"}) and not circadian.applies(rule, datetime(2026, 1, 5, 12), 50, {"vacation"})
assert not circadian.applies(rule, datetime(2026, 1, 3, 12), 50, set()) and not circadian.applies(rule, datetime(2026, 7, 4, 12), 50, {"vacation"})

# Presence: any, all, weights, growing follow-up, closed door, warning, broken sensors
world = {}
get = lambda e: world.get(e)
def see(**values):
    world.update({f"binary_sensor.{k}": NS(state=v, attributes={}) for k, v in values.items()})
room = lambda **k: cfg.ZONE_PRESENCE(dict(active=True, hold=60, **k))
noon = datetime(2026, 3, 18, 12)
more = [dict(entity="binary_sensor.b", weight=40), dict(entity="binary_sensor.c", weight=70)]
see(a="off", b="on", c="off")
assert [sensing.raw_presence(room(sensors=more, join=j, score=110), "binary_sensor.a", get)[0] for j in ("any", "all", "weight")] == ["on", "off", "off"]
see(c="on")
assert sensing.raw_presence(room(sensors=more, join="weight", score=110), "binary_sensor.a", get)[0] == "on"
see(b="unavailable")
assert sensing.raw_presence(room(sensors=more), "binary_sensor.a", get)[0] == "on" and sensing.raw_presence(room(sensors=more, missing="pause"), "binary_sensor.a", get)[0] is None
def walk(config, steps):
    memory, clock, seen = {}, 0, []
    for seconds, change in steps:
        clock += seconds
        see(**change)
        seen.append(sensing.presence(config, "binary_sensor.a", get, noon, clock, memory)["phase"])
    return seen
simple = room(warnSeconds=20)
assert walk(simple, [(0, dict(a="on")), (5, dict(a="off")), (59, {}), (2, {}), (20, {})]) == ["occupied", "hold", "hold", "warn", "clear"]
assert walk(room(dynamic=True, maxHold=300), [(0, dict(a="on")), (1800, {}), (1, dict(a="off")), (200, {}), (50, {})]) == ["occupied", "occupied", "hold", "hold", "clear"]
bath = room(door="binary_sensor.door", latchMinutes=60)
assert walk(bath, [(0, dict(door="off", a="off")), (1, dict(a="on")), (5, dict(a="off")), (1800, {}), (1, dict(door="on")), (61, {})])[:4] == ["clear", "occupied", "latched", "latched"]
assert walk(bath, [(0, dict(door="on", a="on")), (3, dict(door="off")), (10, dict(a="off")), (70, {})])[-1] == "clear", "leaving and closing the door does not latch"
assert walk(simple, [(0, dict(a="on")), (5, dict(a="unavailable"))])[-1] == "unknown"
night = room(windows=[dict(start="22:00", end="06:00", hold=10, level=8)])
memory = {}
see(a="on"); sensing.presence(night, "binary_sensor.a", get, noon.replace(hour=2), 0, memory)
see(a="off"); sensing.presence(night, "binary_sensor.a", get, noon.replace(hour=2), 1, memory)
assert sensing.presence(night, "binary_sensor.a", get, noon.replace(hour=2), 12, memory)["phase"] == "clear"

# Daylight: weighted sensors, and a control loop that settles in every room
world.update({"sensor.a": NS(state="100", attributes=dict(unit_of_measurement="lx")), "sensor.b": NS(state="400", attributes={}),
              "sensor.c": NS(state="21", attributes=dict(unit_of_measurement="°C")), "sensor.d": NS(state="unavailable", attributes={})})
lux = cfg.ZONE_LUX(dict(active=True, sensors=[dict(entity="sensor.a", weight=100), dict(entity="sensor.b", weight=50), dict(entity="sensor.c"), dict(entity="sensor.d")]))
assert sensing.lux(lux, [], get)[0] == 200
assert sensing.lux(cfg.ZONE_LUX(dict(sensors=[dict(entity="sensor.d")])), [], get)[0] is None
for calibrated in (0, 1):
    for share in (80, 250, 600, 1500):
        for outside in (0, 120, 290, 900):
            loop = cfg.ZONE_LUX(dict(target=300, band=30, step=10, contribution=share if calibrated else 0))
            level, path = 50, []
            for _ in range(60):
                new = sensing.regulate(loop, level, outside+share*level/100, 300, 30)
                level = level if new is None else new
                path.append(level)
            tail = path[-12:]
            turns = sum((b-a)*(c-b) < 0 for a, b, c in zip(tail, tail[1:], tail[2:]))
            assert turns <= (0 if calibrated or share < 1500 else 12), (calibrated, share, outside, tail)
            value = outside+share*level/100
            assert abs(value-300) <= 45 or level in (loop["min"], loop["max"]), (calibrated, share, outside, value, level)
            assert all(abs(b-a) <= 10 for a, b in zip([50]+path, path))
assert sensing.setpoint(cfg.ZONE_LUX(dict(target=300, night=50, vacant=100)), True, "occupied") == 50
assert sensing.setpoint(cfg.ZONE_LUX(dict(target=300, night=50, vacant=100)), False, "hold") == 100
assert sensing.setpoint(cfg.ZONE_LUX(dict(target=300)), True, "occupied", 500) == 500

# Return to automation
job = releases.arm("leave", 5, 0, presence="on")
assert [releases.due(job, t, presence=p) for t, p in ((1, "on"), (2, None), (3, "off"))] == [False, False, True]
job = releases.arm("enter", 5, 0, presence="on")
assert [releases.due(job, 1, presence=p) for p in ("on", "off", "on")] == [False, False, True]
assert not releases.due(releases.arm("manual", 5, 0), 10**9) and releases.due(releases.arm("time", 5, 0), 300)
job = releases.arm("profile", 5, 0, segment=("p", 1))
assert not releases.due(job, 9, segment=("p", 1)) and not releases.due(job, 9) and releases.due(job, 9, segment=("p", 2))
assert releases.arm("sunset", 5, 100, sun=lambda rising: 50)["until"] == 150

# Scenes: delays, own fades, long ramps, repetition
expand = lambda t: {t["id"]}
entry = lambda eid, level, **k: dict(target=dict(type="light", id=eid), level=level, **k)
scene = cfg.SCENE(dict(id="s", name="s", fade=2, steps=[dict(items=[entry("light.a", 100, fade=100, kelvin=4000), entry("light.b", 50, delay=5)])]))
frames = scenes.compile_scene(scene, expand)
first = scenes.values(scene, frames, 0, {"light.a": dict(level=0, kelvin=2000, color="")})
assert first["light.a"]["level"] == 10 and first["light.a"]["fade"] == 10 and "light.b" not in first
assert scenes.values(scene, frames, 5, {})["light.b"] == dict(on=True, fade=2, level=50)
assert scenes.values(scene, frames, 200, {})["light.a"]["level"] == 100 and scenes.upcoming(scene, frames, 200) is None
loop = cfg.SCENE(dict(id="r", name="r", fade=0, cycles=3, gap=10, steps=[dict(items=[entry("light.a", 80, color="#ff0000")]), dict(after=10, items=[entry("light.a", 20, color="#0000ff")])]))
frames = scenes.compile_scene(loop, expand)
assert [scenes.values(loop, frames, t, {})["light.a"]["level"] for t in (0, 10, 20, 30, 40, 50, 500)] == [80, 20, 80, 20, 80, 20, 20]
fade = scenes.blend(dict(level=80, kelvin=0, color="#ff0000"), dict(level=0, kelvin=0, color=""), .5)
assert fade["level"] == 40 and fade["color"] == "#ff0000"

# Lamps: capabilities, limits, colour-only lamps, needless commands
def lamp(state="off", **attrs):
    return NS(state=state, attributes=attrs)
white = dict(supported_color_modes=["color_temp"], min_color_temp_kelvin=2700, max_color_temp_kelvin=5000)
assert lamps.convert(lamp(**white), dict(on=True, level=50, kelvin=2000)) == ("turn_on", dict(brightness_pct=50, color_temp_kelvin=2700))
assert lamps.convert(lamp(**white), dict(on=True, level=3, color="#ff0000"), dict(min=10, max=90, warm=0, cool=0)) == ("turn_on", dict(brightness_pct=10))
warm = lamps.convert(lamp(supported_color_modes=["hs"]), dict(on=True, level=50, kelvin=2200))[1]["rgb_color"]
assert warm[0] == 255 > warm[1] > warm[2]
assert lamps.convert(lamp(supported_color_modes=["onoff"]), dict(on=True, level=50, kelvin=3000, fade=5)) == ("turn_on", {})
assert lamps.convert(lamp("on", brightness=128, color_temp_kelvin=3000, color_mode="color_temp", **white), dict(on=True, level=50, kelvin=3010)) is None
assert lamps.convert(lamp(), dict(level=0)) is None and lamps.convert(lamp("on"), dict(level=0)) == ("turn_off", {})
assert lamps.convert(lamp(**white), dict(level=40)) is None, "values alone never switch on"
assert lamps.convert(lamp("unavailable"), dict(on=True, level=5)) is None
assert "effect" not in lamps.convert(lamp(**white), dict(on=True, level=5, effect="Party"))[1]
sent = dict(at=0, fade=10, on=True, level=100, kelvin=None, **{"from": dict(level=10)})
report = lambda level, user=None: NS(state="on", attributes=dict(brightness=round(level*2.55)), context=NS(user_id=user))
assert lamps.echo(sent, report(55), 5) and not lamps.echo(sent, report(55, "u"), 5) and not lamps.echo(sent, report(2), 5) and not lamps.echo(sent, report(55), 60)

# Settings: empty start, safe defaults, broken entries, newer versions, references
empty, problems = cfg.load(None)
assert not problems and not empty["scenes"] and not empty["functions"] and not empty["house"]["partners"]
assert all(not cfg.HOME(dict(v))["active"] for v in cfg.HOME_DEFAULT.values())
good = dict(id="ok", name="ok", steps=[dict(items=[entry("light.a", 5)])])
loaded, problems = cfg.load(dict(scenes=[good, dict(id="bad", name="bad")], priorities=dict(manual=100), palettes=[dict(id="p", name="p", colors=["#ffffff"])]))
assert [s["id"] for s in loaded["scenes"]] == ["ok"] and len(problems) == 2 and loaded["palettes"]
assert cfg.load(dict(version=99, scenes=[good]))[1] and not cfg.load(dict(version=99, scenes=[good]))[0]["scenes"]
alarm = dict(id="al", name="al", type="alarm", run="live", triggers=[dict(entity="binary_sensor.x", state="on")], targets=[dict(type="home")])
assert "bestätigen" in refused(cfg.function, alarm) and cfg.function(dict(alarm, approved=True))["run"] == "live"
assert cfg.function(dict(id="g", name="g", type="cleaning", targets=[dict(type="home")]))["run"] == "off"
refused(cfg.function, dict(id="n", name="n", type="notify", targets=[dict(type="home")], event="state_changed"))
assert "Szene" in refused(cfg.check, {**empty, "functions": [cfg.function(dict(id="t", name="t", type="tv", players=["media_player.x"], scene="gone"))]})
flicker = cfg.SCENE(dict(good, cycles=5, gap=1))
assert "zwei Sekunden" in refused(cfg.check, {**empty, "scenes": [flicker]})
stored = dict(zones={"Alt": dict(release=dict(mode="leave")), "Weg": {}}, assignments=[dict(target=dict(type="zone", id="Alt"))])
moved = cfg.rename(stored, [dict(name="Alt", lights=["light.a"]), dict(name="Weg", lights=["light.b"])], [dict(name="Neu", lights=["light.a"])])
assert list(moved["zones"]) == ["Neu"] and moved["assignments"][0]["target"]["id"] == "Neu" and "Alt" in stored["zones"]
assert cfg.slug("Größe & Süd", {"groesse-sued"}) == "groesse-sued-2"

# Templates: each builds valid settings, functions start as a trial
answers = dict(zone="Büro", lights=["light.a", "light.b"], sensors=["binary_sensor.a"], area="flur", players=["media_player.x"], entity="binary_sensor.bell",
               lux="sensor.a", rooms=[dict(area="a", sensors=["binary_sensor.a"]), dict(area="b", sensors=["binary_sensor.b"])])
assert len(library.TEMPLATES) == 13
for item in library.TEMPLATES:
    given = {**answers, **({"area": ["flur"]} if any(f["key"] == "area" and f["kind"] == "areas" for f in item["fields"]) else {})}
    built = cfg.check(cfg.SCHEMA({**empty, **library.build(item["key"], given, empty)}))
    assert all(f["run"] == "trial" for f in built["functions"]), item["key"]
    assert built != empty
    if any(f.get("required") for f in item["fields"]):
        assert "auswählen" in refused(library.build, item["key"], {}, empty)
print("Studio core tests passed")
