"""Named light profiles over the day with fixed and sun-relative points. No HA access."""
from . import solar

ANCHORS = ("time", "sunrise", "sunset", "rising", "setting")
# Used when the sun does not reach the wanted height on that day.
FALLBACK = {"sunrise": 390, "sunset": 1170, "rising": 390, "setting": 1170}
STATES = ("sleep", "vacation", "away", "guest", "eco")
SEASONS = ("spring", "summer", "autumn", "winter")


def point(anchor, value, level, kelvin, color=""):
    return dict(anchor=anchor, value=value, level=level, kelvin=kelvin, color=color)


def template(key, name, points, **extra):
    return dict(key=key, name=name, smooth=True, brightness=True, temperature=True, colored=False,
                points=[point(*p) for p in points], **extra)


# Starting points for own profiles. The names describe the light, not an effect on people.
TEMPLATES = (
    template("natural", "Natürliches Tageslicht", (("time", 0, 10, 2200), ("sunrise", -30, 15, 2300), ("sunrise", 60, 60, 3500),
             ("time", 720, 100, 5200), ("sunset", -90, 85, 4200), ("sunset", 30, 55, 2900), ("time", 1350, 20, 2300))),
    template("work", "Konzentration und Arbeiten", (("time", 0, 10, 2200), ("time", 420, 60, 3500), ("time", 510, 95, 4600),
             ("time", 750, 85, 4000), ("time", 840, 95, 4800), ("time", 1050, 75, 3800), ("time", 1200, 45, 2800), ("time", 1380, 15, 2300))),
    template("relax", "Entspannung", (("time", 0, 8, 2200), ("time", 480, 45, 2900), ("time", 780, 60, 3200),
             ("sunset", 0, 50, 2800), ("time", 1260, 30, 2400), ("time", 1380, 12, 2200))),
    template("bedroom", "Schlafzimmer", (("time", 0, 3, 2000), ("time", 390, 10, 2200), ("time", 450, 55, 3000),
             ("time", 720, 70, 3600), ("time", 1200, 45, 2600), ("time", 1290, 20, 2200), ("time", 1380, 5, 2000))),
    template("kids", "Kinderzimmer", (("time", 0, 3, 2000), ("time", 405, 15, 2300), ("time", 450, 70, 3500),
             ("time", 870, 90, 4200), ("time", 1080, 60, 3000), ("time", 1170, 25, 2300), ("time", 1230, 5, 2000))),
    template("night", "Nachtbeleuchtung", (("time", 0, 4, 2000), ("time", 360, 6, 2100), ("time", 1260, 8, 2100), ("time", 1380, 4, 2000))),
    template("saving", "Energiesparprofil", (("time", 0, 8, 2200), ("time", 420, 40, 3000), ("time", 720, 55, 4000),
             ("sunset", 0, 50, 2900), ("time", 1320, 15, 2300))),
    template("custom", "Individuelles Profil", (("time", 0, 10, 2200), ("time", 720, 100, 4000), ("time", 1320, 20, 2400))),
)


def resolve_point(item, day, place, zone):
    """Minute of the local day for one point."""
    anchor, value = item["anchor"], item["value"]
    if anchor == "time":
        return value % 1440
    latitude, longitude = place
    if anchor in ("sunrise", "sunset"):
        base = solar.minute(day, latitude, longitude, zone, anchor == "sunrise")
        return ((FALLBACK[anchor] if base is None else base) + value) % 1440
    base = solar.minute(day, latitude, longitude, zone, anchor == "rising", value)
    return FALLBACK[anchor] if base is None else base


def timeline(profile, day, place, zone):
    """Points in order of the day. Two points on the same minute keep only the later entry."""
    found = {}
    for index, item in enumerate(profile["points"]):
        found[round(resolve_point(item, day, place, zone), 2)] = (index, item)
    return [(minute, *found[minute]) for minute in sorted(found)]


def blend(a, b, part):
    if not (a and b):
        return a or b or ""
    left, right = bytes.fromhex(a[1:]), bytes.fromhex(b[1:])
    return "#" + "".join(f"{round(x+(y-x)*part):02x}" for x, y in zip(left, right))


def sample(profile, now, place):
    """Values at one moment. The day is a ring, so midnight never jumps."""
    line = timeline(profile, now.date(), place, now.tzinfo)
    minute = now.hour*60 + now.minute + now.second/60
    after = next((i for i, row in enumerate(line) if row[0] > minute), 0)
    start, index, a = line[after-1]
    end, _, b = line[after]
    span = (end-start) % 1440 or 1440
    part = ((minute-start) % 1440)/span if len(line) > 1 else 0
    if profile.get("smooth"):
        part = part*part*(3-2*part)
    result = dict(segment=index, start=start, end=end)
    if profile.get("brightness", True):
        result["level"] = max(1, round(a["level"]+(b["level"]-a["level"])*part))
    if profile.get("colored") and (a.get("color") or b.get("color")):
        result["color"] = blend(a.get("color"), b.get("color"), part)
    elif profile.get("temperature", True):
        result["kelvin"] = round(a["kelvin"]+(b["kelvin"]-a["kelvin"])*part)
    return result


def applies(item, now, latitude, states):
    """Days, season and house state of an assignment. Empty means always."""
    if item["days"] and now.weekday() not in item["days"]:
        return False
    if item["seasons"] and solar.season(now.date(), latitude) not in item["seasons"]:
        return False
    return not item["state"] or item["state"] in states


def specific(item):
    """More conditions beat fewer: a holiday profile replaces the everyday one."""
    return (bool(item["state"]), bool(item["seasons"]), bool(item["days"]))
