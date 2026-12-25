"""Stored settings of the lighting studio: schema, defaults, migration and references.

Everything here lives in its own option next to the zones. Older zones, their
backups and Captain Connect never see these keys. An empty studio changes nothing.
"""
from copy import deepcopy
import re

import voluptuous as vol

from . import arbiter, circadian, releases

VERSION = 1
KEY = "studio"
ID = vol.All(str, vol.Match(r"^[a-z0-9][a-z0-9_-]{0,47}\Z"))
NAME = vol.All(str, str.strip, vol.Length(min=1, max=80))
AREA = vol.All(str, vol.Length(max=128))
CLOCK = vol.Match(r"^(?:[01]\d|2[0-3]):[0-5]\d\Z")
COLOR = vol.Match(r"^(#[a-fA-F0-9]{6})?\Z")
LIGHT = vol.Match(r"^light\.[a-z0-9_]+\Z")
ENTITY = vol.Match(r"^[a-z_]+\.[a-z0-9_]+\Z")


def integer(low, high):
    def check(value):
        if type(value) is not int or not low <= value <= high:
            raise vol.Invalid(f"Ganze Zahl von {low} bis {high} erwartet")
        return value
    return check


def optional(pattern):
    return vol.Match(r"^((?:" + pattern + r")\.[a-z0-9_]+)?\Z")


def unique(key="id"):
    def check(items):
        seen = [i[key].casefold() for i in items]
        if len(seen) != len(set(seen)):
            raise vol.Invalid("Namen oder Kennungen müssen eindeutig sein")
        return items
    return check


def listing(schema, limit):
    return vol.All([schema], vol.Length(max=limit), unique(), unique("name"))


PRESENCE = optional("binary_sensor|input_boolean|switch|media_player|person|device_tracker")
TARGET = vol.Schema({vol.Required("type"): vol.In(arbiter.SCOPES),
                     vol.Optional("id", default=""): vol.All(str, vol.Length(max=128))})
TARGETS = vol.All([TARGET], vol.Length(max=200))
DAYS = vol.All([integer(0, 6)], vol.Unique())
VALUES = {
    vol.Optional("level", default=0): integer(0, 100),
    vol.Optional("kelvin", default=0): integer(0, 10000),
    vol.Optional("color", default=""): COLOR,
}
RELEASE = vol.Schema({vol.Optional("mode", default="time"): vol.In(releases.MODES),
                      vol.Optional("minutes", default=60): integer(1, 10080)})

GROUP_KINDS = ("ceiling", "wall", "indirect", "furniture", "work", "accent", "strip", "decor", "custom")
GROUP = vol.Schema({
    vol.Required("id"): ID, vol.Required("name"): NAME,
    vol.Optional("kind", default="custom"): vol.In(GROUP_KINDS),
    vol.Optional("area", default=""): AREA,
    vol.Required("lights"): vol.All([LIGHT], vol.Length(min=1, max=500), vol.Unique()),
})
BUILDING = vol.Schema({vol.Required("id"): ID, vol.Required("name"): NAME,
                       vol.Required("floors"): vol.All([AREA], vol.Length(min=1, max=100), vol.Unique())})


def anchored(item):
    limits = {"time": (0, 1439), "sunrise": (-360, 360), "sunset": (-360, 360), "rising": (-18, 60), "setting": (-18, 60)}
    low, high = limits[item["anchor"]]
    if not low <= item["value"] <= high:
        raise vol.Invalid("Zeitpunkt außerhalb des zulässigen Bereichs")
    return item


POINT = vol.All({
    vol.Required("anchor"): vol.In(circadian.ANCHORS), vol.Required("value"): integer(-360, 1439),
    vol.Required("level"): integer(1, 100), vol.Required("kelvin"): integer(1000, 10000),
    vol.Optional("color", default=""): COLOR,
}, anchored)
PROFILE = vol.Schema({
    vol.Required("id"): ID, vol.Required("name"): NAME,
    vol.Optional("smooth", default=True): bool,
    vol.Optional("brightness", default=True): bool,
    vol.Optional("temperature", default=True): bool,
    vol.Optional("colored", default=False): bool,
    vol.Required("points"): vol.All([POINT], vol.Length(min=1, max=24)),
})
ASSIGNMENT = vol.Schema({
    vol.Required("id"): ID, vol.Required("profile"): ID, vol.Required("target"): TARGET,
    vol.Optional("days", default=list): DAYS,
    vol.Optional("seasons", default=list): vol.All([vol.In(circadian.SEASONS)], vol.Unique()),
    vol.Optional("state", default=""): vol.In(("", *circadian.STATES)),
    vol.Optional("brightness", default=True): bool,
    vol.Optional("temperature", default=True): bool,
    vol.Optional("active", default=False): bool,
})
ADAPTIVE = vol.Schema({
    vol.Optional("interval", default=5): integer(1, 60),
    vol.Optional("fade", default=5): integer(0, 60),
    vol.Optional("minLevel", default=3): integer(1, 20),
    vol.Optional("minKelvin", default=80): integer(10, 1000),
    vol.Optional("onSwitch", default=True): bool,
})

def ordered(item):
    if item["min"] > item["max"] or item["cool"] and item["warm"] > item["cool"]:
        raise vol.Invalid("Kleinster Wert liegt über dem größten")
    return item


# Limits per lamp, for example when it flickers below ten percent. 0 means no limit for white.
LIMITS = vol.All({vol.Optional("min", default=1): integer(1, 100), vol.Optional("max", default=100): integer(1, 100),
                  vol.Optional("warm", default=0): integer(0, 10000), vol.Optional("cool", default=0): integer(0, 10000)}, ordered)

SENSOR = vol.Schema({vol.Required("entity"): ENTITY, vol.Optional("weight", default=100): integer(1, 100)})
ZONE_PRESENCE = vol.Schema({
    vol.Optional("active", default=False): bool,
    vol.Optional("sensors", default=list): vol.All([SENSOR], vol.Length(max=32), unique("entity")),
    vol.Optional("join", default="any"): vol.In(("any", "all", "weight")),
    vol.Optional("score", default=100): integer(1, 1000),
    vol.Optional("missing", default="ignore"): vol.In(("ignore", "pause")),
    vol.Optional("hold", default=300): integer(0, 7200),
    vol.Optional("dynamic", default=False): bool,
    vol.Optional("maxHold", default=1800): integer(0, 14400),
    vol.Optional("door", default=""): optional("binary_sensor"),
    vol.Optional("latchMinutes", default=120): integer(1, 720),
    vol.Optional("warnSeconds", default=0): integer(0, 600),
    vol.Optional("warnLevel", default=20): integer(1, 100),
    vol.Optional("windows", default=list): vol.All([{
        vol.Required("start"): CLOCK, vol.Required("end"): CLOCK, vol.Required("hold"): integer(0, 7200),
        vol.Optional("level", default=0): integer(0, 100),
    }], vol.Length(max=8)),
})
ZONE_LUX = vol.Schema({
    vol.Optional("active", default=False): bool,
    vol.Optional("sensors", default=list): vol.All([SENSOR], vol.Length(max=16), unique("entity")),
    vol.Optional("target", default=300): integer(1, 20000),
    vol.Optional("night", default=0): integer(0, 20000),
    vol.Optional("vacant", default=0): integer(0, 20000),
    vol.Optional("min", default=5): integer(1, 100),
    vol.Optional("max", default=100): integer(1, 100),
    vol.Optional("step", default=8): integer(1, 50),
    vol.Optional("interval", default=30): integer(10, 900),
    vol.Optional("band", default=30): integer(1, 5000),
    vol.Optional("off", default=False): bool,
    vol.Optional("contribution", default=0): vol.All(vol.Coerce(float), vol.Range(min=0, max=100000)),
    vol.Optional("shutter", default=False): bool,
    # Minutes before a planned close of Shutter Captain. 0 leaves the light alone.
    vol.Optional("ahead", default=0): integer(0, 30),
})
ZONE = vol.Schema({
    vol.Optional("release"): RELEASE,
    vol.Optional("presence"): ZONE_PRESENCE,
    vol.Optional("lux"): ZONE_LUX,
})

SCENE_ITEM = vol.Schema({
    vol.Required("target"): TARGET, **VALUES,
    vol.Optional("effect", default=""): vol.All(str, vol.Length(max=128)),
    vol.Optional("fade", default=None): vol.Any(None, integer(0, 7200)),
    vol.Optional("delay", default=0): integer(0, 3600),
})
STEP = vol.Schema({vol.Optional("after", default=0): integer(0, 86400),
                   vol.Required("items"): vol.All([SCENE_ITEM], vol.Length(min=1, max=200))})
SCENE = vol.Schema({
    vol.Required("id"): ID, vol.Required("name"): NAME,
    vol.Optional("area", default=""): AREA,
    vol.Optional("category", default=""): vol.All(str, vol.Length(max=40)),
    vol.Optional("favorite", default=False): bool,
    vol.Optional("expose", default=False): bool,
    vol.Optional("fade", default=2): integer(0, 7200),
    vol.Required("steps"): vol.All([STEP], vol.Length(min=1, max=32)),
    vol.Optional("cycles", default=1): integer(1, 100),
    vol.Optional("gap", default=0): integer(0, 86400),
    vol.Optional("end", default=lambda: {"mode": "time", "minutes": 60}): RELEASE,
    vol.Optional("restore", default=False): bool,
})
PALETTE = vol.Schema({
    vol.Required("id"): ID, vol.Required("name"): NAME, vol.Optional("area", default=""): AREA,
    vol.Required("colors"): vol.All([vol.Match(r"^#[a-fA-F0-9]{6}\Z")], vol.Length(min=1, max=12)),
})

# Special functions. "trial" evaluates and logs, but never sends anything.
BASE = {vol.Required("id"): ID, vol.Required("name"): NAME,
        vol.Optional("run", default="off"): vol.In(("off", "trial", "live")),
        vol.Optional("priority", default=0): integer(0, 100)}
WINDOW = {vol.Optional("start", default="22:00"): CLOCK, vol.Optional("end", default="06:00"): CLOCK}
SOURCES = vol.All([vol.Match(r"^(binary_sensor|input_boolean|switch|person|device_tracker|media_player)\.[a-z0-9_]+\Z")],
                  vol.Length(min=1, max=64), vol.Unique())
# Optional trigger of functions a person can also start by hand. "*" stands for every press of a button.
TRIGGER = {vol.Optional("entity", default=""): vol.Any("", ENTITY),
           vol.Optional("state", default="on"): vol.All(str, vol.Length(min=1, max=60)),
           vol.Optional("endWith", default=False): bool}
FUNCTIONS = {
    "wake": {
        vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
        vol.Optional("time", default="06:30"): CLOCK, vol.Optional("days", default=lambda: [0, 1, 2, 3, 4]): DAYS,
        vol.Optional("minutes", default=30): integer(1, 120), vol.Optional("stay", default=30): integer(0, 240),
        vol.Optional("level", default=80): integer(1, 100),
        vol.Optional("warm", default=2000): integer(1000, 10000), vol.Optional("cool", default=4000): integer(1000, 10000),
        vol.Optional("person", default=""): optional("person|device_tracker"),
        vol.Optional("shutter", default=False): bool,
    },
    "sleep": {
        vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
        vol.Optional("minutes", default=20): integer(1, 120), vol.Optional("level", default=25): integer(1, 100),
        vol.Optional("kelvin", default=2000): integer(1000, 10000), **TRIGGER,
    },
    "follow": {
        vol.Required("rooms"): vol.All([{
            vol.Required("sensors"): SOURCES, vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
            vol.Optional("name", default=""): vol.All(str, vol.Length(max=80)),
        }], vol.Length(min=2, max=40)),
        vol.Optional("links", default=list): vol.All([[integer(0, 39)]], vol.Length(max=200)),
        vol.Optional("level", default=60): integer(1, 100), vol.Optional("kelvin", default=2700): integer(0, 10000),
        vol.Optional("leave", default=20): integer(0, 3600), vol.Optional("alone", default=300): integer(5, 7200),
        vol.Optional("nightLevel", default=10): integer(1, 100), **WINDOW,
        vol.Optional("dark", default=True): bool,
    },
    "replay": {
        vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
        vol.Optional("exclude", default=list): vol.All([LIGHT], vol.Unique()),
        vol.Optional("record", default=True): bool,
        vol.Optional("keep", default=28): integer(7, 90), vol.Optional("jitter", default=15): integer(0, 60),
        vol.Optional("level", default=60): integer(1, 100),
    },
    "path": {
        vol.Required("sensors"): SOURCES,
        vol.Required("steps"): vol.All([{vol.Required("target"): TARGET, vol.Optional("delay", default=0): integer(0, 120)}],
                                       vol.Length(min=1, max=40)),
        vol.Optional("protect", default=list): TARGETS,
        vol.Optional("level", default=5): integer(1, 60), vol.Optional("kelvin", default=2200): integer(1000, 6500),
        vol.Optional("hold", default=60): integer(5, 3600), **WINDOW,
    },
    "guest": {
        vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
        vol.Optional("factor", default=3): integer(1, 10),
        vol.Optional("pause", default=list): TARGETS,
        vol.Optional("hours", default=24): integer(1, 720),
        vol.Optional("entity", default=""): optional("input_boolean|switch|binary_sensor"),
    },
    "cleaning": {
        vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
        vol.Optional("level", default=100): integer(1, 100), vol.Optional("kelvin", default=4500): integer(0, 10000),
        vol.Optional("minutes", default=60): integer(1, 480), **TRIGGER,
    },
    "tv": {
        vol.Required("players"): vol.All([vol.Match(r"^(media_player|binary_sensor|input_boolean|switch)\.[a-z0-9_]+\Z")],
                                         vol.Length(min=1, max=16), vol.Unique()),
        vol.Optional("scene", default=""): vol.Any("", ID),
        vol.Optional("targets", default=list): TARGETS, **VALUES,
        vol.Optional("off", default=list): TARGETS,
        vol.Optional("protect", default=list): TARGETS,
        vol.Optional("pauseLevel", default=0): integer(0, 100),
        vol.Optional("wait", default=10): integer(0, 600), vol.Optional("dark", default=True): bool,
    },
    "alarm": {
        vol.Required("triggers"): vol.All([{vol.Required("entity"): ENTITY,
            vol.Required("state"): vol.All(str, vol.Length(min=1, max=60))}], vol.Length(min=1, max=32)),
        vol.Optional("scene", default=""): vol.Any("", ID),
        vol.Optional("targets", default=list): TARGETS, **VALUES,
        vol.Optional("minutes", default=30): integer(1, 720),
        vol.Optional("confirmSeconds", default=0): integer(0, 60),
        vol.Optional("reset", default="source"): vol.In(("source", "manual")),
        vol.Optional("approved", default=False): bool,
    },
    "notify": {
        vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
        vol.Optional("entity", default=""): vol.Any("", ENTITY),
        vol.Optional("state", default="on"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Optional("event", default=""): vol.Match(r"^([a-z][a-z0-9_.-]{0,119})?\Z"),
        **VALUES,
        vol.Optional("pulses", default=2): integer(1, 6), vol.Optional("seconds", default=4): integer(2, 60),
        vol.Optional("pause", default=300): integer(5, 86400),
        vol.Optional("quiet", default=True): bool, **WINDOW,
        vol.Optional("onlyLit", default=False): bool,
    },
    "eco": {
        vol.Required("targets"): vol.All(TARGETS, vol.Length(min=1)),
        vol.Optional("max", default=70): integer(1, 100),
        vol.Optional("entity", default=""): vol.Any("", ENTITY),
        vol.Optional("op", default="="): vol.In(("=", "<", ">")),
        vol.Optional("value", default="on"): vol.All(str, vol.Length(min=1, max=60)),
    },
}


# These functions also start by hand.
STARTABLE = ("sleep", "cleaning", "guest")


def function(item):
    if not isinstance(item, dict) or item.get("type") not in FUNCTIONS:
        raise vol.Invalid("Unbekannte Sonderfunktion")
    kind = item["type"]
    result = vol.Schema({**BASE, **FUNCTIONS[kind]})({k: v for k, v in item.items() if k != "type"})
    if kind == "wake" and result["warm"] > result["cool"]:
        raise vol.Invalid("Aufwachlicht: Start muss wärmer als das Ende sein")
    if kind in ("tv", "alarm") and not (result["scene"] or result["targets"] or result.get("off")):
        raise vol.Invalid("Szene oder Leuchten auswählen · "+result["name"])
    if kind == "alarm" and result["run"] == "live" and not result["approved"]:
        raise vol.Invalid("Alarmlicht vor dem Start ausdrücklich bestätigen")
    if kind == "notify":
        if bool(result["entity"]) == bool(result["event"]):
            raise vol.Invalid("Genau einen Auslöser wählen · "+result["name"])
        blocked = ("state_changed", "state_reported", "call_service", "service_registered", "time_changed")
        if result["event"] in blocked or result["event"].startswith(("homeassistant_", "light_captain_")):
            raise vol.Invalid("Eigenen Ereignistyp wählen")
    if kind == "follow":
        if any(len(pair) != 2 or max(pair) >= len(result["rooms"]) or pair[0] == pair[1] for pair in result["links"]):
            raise vol.Invalid("Raumübergänge prüfen")
    return dict(result, type=kind)


ACTIVITY_KEYS = ("work", "read", "cook", "tv", "dine", "relax", "sleep", "clean", "guests")
ACTIVITY = vol.Schema({
    vol.Required("id"): ID, vol.Required("name"): NAME, vol.Required("area"): vol.All(AREA, vol.Length(min=1)),
    vol.Optional("kind", default="work"): vol.In(ACTIVITY_KEYS),
    vol.Optional("scene", default=""): vol.Any("", ID), vol.Optional("profile", default=""): vol.Any("", ID),
    vol.Optional("lux", default=0): integer(0, 20000),
    vol.Optional("minutes", default=120): integer(1, 1440),
    vol.Optional("entity", default=""): vol.Any("", ENTITY),
    vol.Optional("state", default="on"): vol.All(str, vol.Length(min=1, max=60)),
})
HOME_KEYS = ("all_off", "leave", "arrive", "night", "morning", "vacation", "guest")
HOME = vol.Schema({
    vol.Optional("active", default=False): bool,
    vol.Optional("off", default=list): TARGETS,
    vol.Optional("except", default=list): TARGETS,
    vol.Optional("scene", default=""): vol.Any("", ID),
    vol.Optional("states", default=dict): {vol.In(circadian.STATES): bool},
})
# Own buttons of the quick actions. Each one does exactly one thing.
SHORTCUT_NEEDS = {"light": "targets", "scene": "scene", "function": "function", "state": "state", "entity": "entity"}
SHORTCUT = vol.Schema({
    vol.Required("id"): ID, vol.Required("name"): NAME,
    vol.Optional("icon", default="lightning-bolt"): vol.Match(r"^[a-z0-9][a-z0-9-]{0,59}\Z"),
    vol.Optional("kind", default="light"): vol.In(tuple(SHORTCUT_NEEDS)),
    vol.Optional("do", default="toggle"): vol.In(("toggle", "on", "off")),
    vol.Optional("targets", default=list): TARGETS, vol.Optional("except", default=list): TARGETS, **VALUES,
    vol.Optional("scene", default=""): vol.Any("", ID), vol.Optional("function", default=""): vol.Any("", ID),
    vol.Optional("state", default=""): vol.In(("", "sleep", "vacation", "guest", "eco")),
    vol.Optional("entity", default=""): optional("script|scene|button|input_button|input_boolean|switch"),
    # Shown to users without administrator rights once the household may use the light.
    vol.Optional("household", default=False): bool,
})


def shortcut(item):
    result = SHORTCUT(item)
    if not result[SHORTCUT_NEEDS[result["kind"]]]:
        raise vol.Invalid("Wirkung auswählen · "+result["name"])
    return result


# Order of all quick actions, the built-in ones included. Unknown keys are ignored, new buttons go to the end.
QUICK_KEYS = vol.All([vol.All(str, vol.Length(min=1, max=300))], vol.Length(max=300), vol.Unique())
QUICK = vol.Schema({vol.Optional("order", default=list): QUICK_KEYS, vol.Optional("hidden", default=list): QUICK_KEYS})
HOUSE = vol.Schema({
    vol.Optional("residents", default=list): vol.All([vol.Match(r"^(person|device_tracker|input_boolean|binary_sensor)\.[a-z0-9_]+\Z")],
                                                     vol.Length(max=64), vol.Unique()),
    **{vol.Optional(k, default=""): optional("input_boolean|switch|binary_sensor|schedule|calendar")
       for k in ("sleep", "vacation", "guest", "eco")},
    vol.Optional("partners", default=False): bool,
})
HOME_DEFAULT = {
    "all_off": dict(active=False, off=[dict(type="home", id="")]),
    "leave": dict(active=False, off=[dict(type="home", id="")], states=dict(sleep=False)),
    "arrive": dict(active=False, states=dict(vacation=False)),
    "night": dict(active=False, off=[dict(type="home", id="")], states=dict(sleep=True)),
    "morning": dict(active=False, states=dict(sleep=False)),
    "vacation": dict(active=False, off=[dict(type="home", id="")], states=dict(vacation=True)),
    "guest": dict(active=False, states=dict(guest=True)),
}


def mode_room(item):
    result = MODE_ROOM(item)
    if result["kind"] == "scene" and not result["scene"]:
        raise vol.Invalid("Szene auswählen")
    return result


def mode_rooms(rooms):
    """The entry for all rooms cannot be a scene and cannot start anything by itself."""
    base = rooms.get("*")
    if base and (base["kind"] == "scene" or base["now"] or base["lights"]):
        raise vol.Invalid("Für alle Räume gelten nur Helligkeit und Lichtfarbe")
    return rooms


# What a house mode does with the light: per room, "*" for all others. Missing entries keep the built-in values.
LIT_MODES = ("Nacht", "Filmabend", "Gäste", "Homeoffice", "Reinigung")
MODE_ROOM = vol.Schema({
    vol.Optional("kind", default="values"): vol.In(("values", "scene", "off")),
    vol.Optional("level", default=50): integer(1, 100),
    vol.Optional("kelvin", default=0): integer(0, 10000),
    vol.Optional("color", default=""): COLOR,
    # Without a choice every lamp of the room counts, new ones included.
    vol.Optional("lights", default=list): vol.All([LIGHT], vol.Length(max=500), vol.Unique()),
    vol.Optional("scene", default=""): vol.Any("", ID, vol.Match(r"^scene\.[a-z0-9_]+\Z")),
    # Change the room as soon as the mode is chosen, even if a rule keeps the light off.
    vol.Optional("now", default=False): bool,
})


def priorities(value):
    table = vol.Schema({vol.In(tuple(arbiter.PRIORITIES)): integer(1, 100)})(value)
    try:
        return arbiter.check_priorities(table)
    except ValueError as err:
        raise vol.Invalid(str(err)) from err


SCHEMA = vol.Schema({
    vol.Optional("version", default=VERSION): vol.In((VERSION,)),
    vol.Optional("priorities", default=dict): priorities,
    vol.Optional("release", default=dict): RELEASE,
    vol.Optional("buildings", default=list): listing(BUILDING, 20),
    vol.Optional("groups", default=list): listing(GROUP, 500),
    vol.Optional("profiles", default=list): listing(PROFILE, 100),
    vol.Optional("assignments", default=list): vol.All([ASSIGNMENT], vol.Length(max=500), unique()),
    vol.Optional("adaptive", default=dict): ADAPTIVE,
    vol.Optional("lights", default=dict): vol.All({LIGHT: LIMITS}, vol.Length(max=2000)),
    vol.Optional("zones", default=dict): vol.All({vol.All(str, vol.Length(min=1, max=80)): ZONE}, vol.Length(max=2000)),
    vol.Optional("scenes", default=list): listing(SCENE, 500),
    vol.Optional("palettes", default=list): listing(PALETTE, 100),
    vol.Optional("functions", default=list): vol.All([function], vol.Length(max=100), unique(), unique("name")),
    vol.Optional("activities", default=list): vol.All([ACTIVITY], vol.Length(max=200), unique()),
    vol.Optional("home", default=dict): {vol.In(HOME_KEYS): HOME},
    vol.Optional("shortcuts", default=list): listing(shortcut, 60),
    vol.Optional("quick", default=dict): QUICK,
    vol.Optional("house", default=dict): HOUSE,
    vol.Optional("modes", default=dict): {vol.In(LIT_MODES): vol.All({vol.All(AREA, vol.Length(min=1)): mode_room}, mode_rooms)},
    vol.Optional("log", default=dict): vol.Schema({
        vol.Optional("days", default=14): integer(1, 90), vol.Optional("entries", default=500): integer(50, 2000)}),
    vol.Optional("health", default=dict): vol.Schema({
        vol.Optional("staleHours", default=24): integer(1, 720), vol.Optional("longHours", default=12): integer(1, 720),
        vol.Optional("switches", default=60): integer(5, 1000),
        vol.Optional("reference", default=100): integer(1, 100)}),
})
SECTIONS = ("priorities", "release", "buildings", "groups", "profiles", "assignments", "adaptive", "lights", "zones", "scenes",
            "palettes", "functions", "activities", "home", "shortcuts", "quick", "house", "modes", "log", "health")


def migrate(data):
    """Bring any stored version to the current one. Newer data is refused, never guessed."""
    data = deepcopy(data or {})
    version = data.get("version", VERSION)
    if type(version) is not int or version > VERSION:
        raise vol.Invalid("Einstellungen stammen aus einer neueren Version von Light Captain")
    data["version"] = VERSION
    return data


def load(stored):
    """Validated settings and a list of problems. A broken entry is skipped, the rest keeps working."""
    try:
        return SCHEMA(migrate(stored)), []
    except vol.Invalid:
        pass
    problems = []
    try:
        data = migrate(stored)
    except vol.Invalid as err:
        return SCHEMA({}), [str(err)]
    good = {}
    for key in SECTIONS:
        if key not in data:
            continue
        try:
            SCHEMA({key: data[key]})
            good[key] = data[key]
        except vol.Invalid:
            if isinstance(data[key], list):
                kept = []
                for item in data[key]:
                    try:
                        SCHEMA({key: [*kept, item]})
                        kept.append(item)
                    except vol.Invalid as err:
                        problems.append(f"{key} · {item.get('name', item.get('id', '?')) if isinstance(item, dict) else '?'}: {err}")
                good[key] = kept
            else:
                problems.append(key)
    return SCHEMA(good), problems


def slug(name, taken):
    """Readable and stable key for a new entry."""
    text = name.casefold()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        text = text.replace(a, b)
    base = re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:40] or "eintrag"
    result, index = base, 2
    while result in taken:
        result, index = f"{base}-{index}", index+1
    return result


def targets(item):
    """Every target inside a scene, function, assignment or whole-home action."""
    if isinstance(item, dict):
        if set(item) == {"type", "id"} and item["type"] in arbiter.SCOPES:
            yield item
            return
        for value in item.values():
            yield from targets(value)
    elif isinstance(item, (list, tuple)):
        for value in item:
            yield from targets(value)


def check(data):
    """Cross references inside the studio. Raises with a sentence a user can act on."""
    scenes, profiles = {s["id"] for s in data["scenes"]}, {p["id"] for p in data["profiles"]}
    groups, buildings = {g["id"] for g in data["groups"]}, {b["id"] for b in data["buildings"]}
    users = [(f["name"], f.get("scene")) for f in data["functions"]]
    users += [(a["name"], a["scene"]) for a in data["activities"]] + [(k, h["scene"]) for k, h in data["home"].items()]
    users += [(s["name"], s["scene"]) for s in data["shortcuts"]]
    users += [(mode, room["scene"]) for mode, rooms in data["modes"].items() for room in rooms.values()
              if room["kind"] == "scene" and not room["scene"].startswith("scene.")]
    for name, scene in users:
        if scene and scene not in scenes:
            raise ValueError("Verwendete Szene fehlt · "+name)
    startable = {f["id"] for f in data["functions"] if f["type"] in STARTABLE}
    for item in data["shortcuts"]:
        if item["function"] and item["function"] not in startable:
            raise ValueError("Verwendete Sonderfunktion fehlt · "+item["name"])
    for item in data["assignments"]:
        if item["profile"] not in profiles:
            raise ValueError("Zugeordnetes Lichtprofil fehlt")
    for item in data["activities"]:
        if item["profile"] and item["profile"] not in profiles:
            raise ValueError("Verwendetes Lichtprofil fehlt · "+item["name"])
    for section in ("assignments", "scenes", "functions", "home", "shortcuts"):
        for target in targets(data[section]):
            if target["type"] != "home" and not target["id"]:
                raise ValueError("Raum, Zone oder Leuchte auswählen")
            if target["type"] == "group" and target["id"] not in groups:
                raise ValueError("Verwendete Lichtgruppe im Raum fehlt")
            if target["type"] == "building" and target["id"] not in buildings:
                raise ValueError("Verwendetes Gebäude fehlt")
    for scene in data["scenes"]:
        total = sum(s["after"] for s in scene["steps"])*scene["cycles"]+scene["gap"]*(scene["cycles"]-1)
        if total > 86400:
            raise ValueError("Ein Ablauf darf höchstens 24 Stunden dauern · "+scene["name"])
        if scene["steps"][0]["after"]:
            raise ValueError("Der erste Schritt startet sofort · "+scene["name"])
        if scene["cycles"] > 1 and total/scene["cycles"] < 2:
            raise ValueError("Wiederholungen brauchen mindestens zwei Sekunden Abstand · "+scene["name"])
    for name, zone in data["zones"].items():
        light = zone.get("lux")
        if light and (light["min"] > light["max"] or light["band"] >= light["target"]):
            raise ValueError("Luxwerte prüfen: Toleranz kleiner als Sollwert, Mindestwert kleiner als Höchstwert · "+name)
        room = zone.get("presence")
        if room and room["dynamic"] and room["maxHold"] < room["hold"]:
            raise ValueError("Längster Nachlauf muss mindestens dem normalen Nachlauf entsprechen · "+name)
    return data


def rename(data, before, after):
    """Keep zone settings when a zone gets a new name. Settings of removed zones disappear."""
    if not data:
        return data
    lights = {tuple(sorted(z["lights"])): z["name"] for z in after}
    names = {z["name"] for z in after}
    moved = {}
    for z in before:
        new = z["name"] if z["name"] in names else lights.get(tuple(sorted(z["lights"])))
        if new and new != z["name"]:
            moved[z["name"]] = new
    result = deepcopy(data)
    result["zones"] = {moved.get(k, k): v for k, v in data.get("zones", {}).items() if moved.get(k, k) in names}
    for target in targets(result):
        if target["type"] == "zone":
            target["id"] = moved.get(target["id"], target["id"])
    return result


def difference(before, after):
    """Readable summary for an import preview."""
    rows = []
    for key in SECTIONS:
        old, new = before[key], after[key]
        if old == new:
            continue
        if isinstance(new, list):
            left, right = {i["id"]: i for i in old}, {i["id"]: i for i in new}
            label = lambda i: i.get("name", i["id"])
            rows.append(dict(section=key, added=[label(right[k]) for k in right if k not in left],
                             removed=[label(left[k]) for k in left if k not in right],
                             changed=[label(right[k]) for k in right if k in left and right[k] != left[k]]))
        else:
            left, right = (old, new) if isinstance(old, dict) else ({}, {})
            rows.append(dict(section=key, added=sorted(k for k in right if k not in left),
                             removed=sorted(k for k in left if k not in right),
                             changed=sorted(k for k in right if k in left and right[k] != left[k])))
    return rows
