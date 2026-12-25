"""One synthetic household for the studio pages. The browser test reads the recorded answers of the real commands."""
import asyncio
import json
from datetime import timedelta
from pathlib import Path

from fake_home import COLOR, DIM, PLUG, TIME, WHITE, Home, light, zone
from custom_components.light_captain import studio_api as api, studio_config

FILE = Path("studio_fixture.json")
LAMPS = {"light.sofa": ("living", COLOR), "light.ceiling": ("living", WHITE), "light.strip": ("living", COLOR), "light.desk": ("office", WHITE),
         "light.hall": ("hall", DIM), "light.stairs": ("hall", DIM), "light.bath": ("bath", WHITE), "light.plug": ("bath", PLUG)}
SENSORS = {"binary_sensor.hall": "off", "binary_sensor.living": "on", "binary_sensor.bell": "off", "binary_sensor.door": "off",
           "sensor.lux": 180, "media_player.tv": "idle", "person.a": "home", "input_boolean.guests": "off", "input_boolean.sleep": "off", "input_select.house": "Normal", "scene.cinema": "unknown"}
NAMES = {"light.sofa": "Stehlampe <Sofa>", "light.ceiling": "Decke Wohnen", "light.strip": "Lichtband", "light.desk": "Schreibtisch", "light.hall": "Flur",
         "light.stairs": "Treppe", "light.bath": "Bad", "light.plug": "Spiegel", "binary_sensor.hall": "Bewegung Flur", "binary_sensor.living": "Präsenz Wohnen",
         "binary_sensor.bell": "Klingel", "binary_sensor.door": "Badtür", "sensor.lux": "Helligkeit Büro", "media_player.tv": "Fernseher", "person.a": "Bewohner A",
         "input_boolean.guests": "Gäste da", "input_boolean.sleep": "Schlafmodus", "event.remote": "Taster Bett", "input_select.house": "Hausmodus", "scene.cinema": "Kino"}
FLOORS = {"living": "ground", "office": "upper", "hall": "ground", "bath": "upper"}
STUDIO = dict(
    groups=[dict(id="decke", name="Deckenlicht", kind="ceiling", area="living", lights=["light.ceiling"])],
    profiles=[dict(id="tag", name="Mein Tag", points=[dict(anchor="time", value=0, level=10, kelvin=2200), dict(anchor="sunrise", value=30, level=60, kelvin=3500),
                                                      dict(anchor="time", value=780, level=100, kelvin=5000), dict(anchor="sunset", value=-30, level=50, kelvin=2800)])],
    assignments=[dict(id="z", profile="tag", target=dict(type="zone", id="Wohnen"), active=True),
                 dict(id="y", profile="tag", target=dict(type="area", id="office"), active=True)],
    scenes=[dict(id="film", name="Filmabend", area="living", favorite=True, category="Abend",
                 steps=[dict(items=[dict(target=light("light.sofa"), level=20, color="#ff8a2a"), dict(target=dict(type="group", id="decke"), level=0)])]),
            dict(id="hell", name="Alles hell", expose=True, steps=[dict(items=[dict(target=dict(type="home", id=""), level=100)])])],
    palettes=[dict(id="herbst", name="Herbst", colors=["#aa5500", "#dd8822"])],
    functions=[dict(id="putzen", name="Putzen", type="cleaning", run="live", targets=[dict(type="area", id="hall")]),
               dict(id="melder", name="Rauch im Flur", type="alarm", triggers=[dict(entity="binary_sensor.door", state="on")], targets=[dict(type="home", id="")]),
               dict(id="klingel", name="Klingel", type="notify", run="trial", entity="binary_sensor.bell", targets=[light("light.hall")], color="#4a90d9", level=70)],
    activities=[dict(id="lesen", name="Lesen", area="living", kind="read", scene="film", minutes=90)],
    shortcuts=[dict(id="lesen", name="Lese<b>ecke", icon="book-open-variant", targets=[light("light.sofa")], level=60, kelvin=3000),
               dict(id="schlafen", name="Schlafen", kind="state", state="sleep", icon="bed-outline")],
    home=dict(night=dict(active=True, off=[dict(type="home", id="")], states=dict(sleep=True))),
    modes={"Filmabend": dict(living=dict(level=15, color="#ff8a2a", lights=["light.sofa", "light.strip"]), hall=dict(kind="off")),
           "Gäste": {"*": dict(level=60, kelvin=2700)}},
    zones={"Wohnen": dict(presence=dict(active=True, hold=600, dynamic=True), lux=dict(active=True, target=300, sensors=[dict(entity="sensor.lux")]))},
)


def zones():
    return [zone("Wohnen", ["light.sofa", "light.ceiling", "light.strip"], presence="binary_sensor.living", lux="sensor.lux", auto=True, mode="input_select.house"),
            zone("Flur", ["light.hall", "light.stairs"], presence="binary_sensor.hall", trial=True, mode="input_select.house")]


async def later(home, command):
    """Two days without a report, so that the check has something to find."""
    before, TIME.wall = TIME.wall, TIME.wall+timedelta(hours=48)
    try:
        return await home.ws(command)
    finally:
        TIME.wall = before


async def record():
    TIME.tick, TIME.wall = 1000.0, TIME.wall.replace(year=2026, month=3, day=18, hour=18, minute=30, second=0, microsecond=0)
    home = Home(LAMPS, zones(), STUDIO, FLOORS, SENSORS)
    home.put("event.remote", "unknown", event_types=["initial_press", "long_press"])
    home.put("input_select.house", "Normal", options=["Normal", "Abwesend", "Nacht", "Urlaub", "Filmabend", "Gäste", "Homeoffice", "Reinigung", "Manuell"])
    home.put("scene.cinema", "unknown", entity_id=["light.sofa", "light.ceiling"])
    home.lamp("light.sofa", "on", brightness=120, color_mode="color_temp", color_temp_kelvin=2700)
    for _ in range(3):
        await home.tick(10)
    home.hand("light.strip", 40)
    home.hand("light.desk")
    await home.tick(20)
    home.hand("light.desk", 70)
    home.put("light.plug", "unavailable")
    await home.ws(api.run_studio, action="scene_start", key="film", active=True, area="")
    await home.tick(10)
    export = {"version": 1, **{k: home.studio.config[k] for k in ("scenes", "palettes")}, "palettes": [dict(id="see", name="See", area="", colors=["#0b6e99"])]}
    simulated = dict(assume={"binary_sensor.living": "on", "binary_sensor.bell": "on"}, home=True, house=[], scene="", function="", offline=["light.sofa"], manual=[], dark=True, time="21:00")
    profile = home.studio.config["profiles"][0]
    answers = dict(
        full=await home.ws(api.get_studio, view="full"), log=await home.ws(api.get_studio, view="log"), check=await later(home, api.check_studio),
        energy=await home.ws(api.energy_studio), explain=await home.ws(api.explain_studio, entity_id="light.desk"),
        simulate=await home.ws(api.simulate_studio, **simulated), curve=await home.ws(api.curve_studio, profile=profile, date="2026-06-21"),
        capture=await home.ws(api.capture_studio, lights=["light.sofa", "light.ceiling", "light.strip"]),
        draft=await home.ws(api.draft_studio, template="path", values=dict(sensors=["binary_sensor.hall"], lights=["light.stairs", "light.hall"], delay=2, level=5, start="22:00", end="06:00")),
        imported=await home.ws(api.import_studio, revision=home.studio.revision, data=export, merge=True, apply=False),
    )
    states = {e: dict(state=s.state, attributes={**s.attributes, "friendly_name": NAMES[e]}) for e, s in home.states.items()}
    # Context ids and the like never reach the panel, so the recording is the same on every run.
    return json.loads(json.dumps(dict(answers=answers, states=states, areas=home.areas, floors=FLOORS, zones=home.c.zones), default=list))


def text(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":"), sort_keys=True)+"\n"


if __name__ == "__main__":
    FILE.write_text(text(asyncio.run(record())), encoding="utf-8", newline="\n")
