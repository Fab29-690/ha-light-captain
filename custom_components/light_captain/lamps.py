"""What a lamp can do, what it shows and how it behaved. No decisions."""
COLOR = {"rgb", "rgbw", "rgbww", "hs", "xy"}
TRANSITION, EFFECT = 32, 4


def abilities(state):
    """Capabilities as Home Assistant reports them."""
    attrs = getattr(state, "attributes", {})
    modes = set(attrs.get("supported_color_modes") or [])
    features = attrs.get("supported_features") or 0
    return dict(dim=bool(modes-{"onoff", "unknown"}), white="color_temp" in modes, color=bool(modes & COLOR), modes=sorted(modes),
                transition=bool(features & TRANSITION), effects=list(attrs.get("effect_list") or []) if features & EFFECT else [],
                warm=attrs.get("min_color_temp_kelvin") or (2000 if "color_temp" in modes else None),
                cool=attrs.get("max_color_temp_kelvin") or (6500 if "color_temp" in modes else None))


def white(kelvin):
    """Approximate a white tone for lamps that only mix colours."""
    from math import log
    t = max(10, min(100, kelvin/100))
    red = 255 if t <= 66 else 329.7*(t-60)**-0.1332
    green = 99.47*log(t)-161.12 if t <= 66 else 288.12*(t-60)**-0.0755
    blue = 255 if t >= 66 else 0 if t <= 19 else 138.52*log(t-10)-305.04
    return [round(max(0, min(255, v))) for v in (red, green, blue)]


def read(state):
    """Current setting as scene values, or None when the lamp is off."""
    if not state or state.state != "on":
        return None
    attrs = state.attributes
    level = attrs.get("brightness")
    result = dict(level=max(1, round(level*100/255)) if isinstance(level, (int, float)) else 100, kelvin=0, color="")
    mode, rgb = attrs.get("color_mode"), attrs.get("rgb_color")
    if mode in COLOR and isinstance(rgb, (list, tuple)) and len(rgb) == 3:
        result["color"] = "#%02x%02x%02x" % tuple(int(v) for v in rgb)
    elif isinstance(attrs.get("color_temp_kelvin"), (int, float)):
        result["kelvin"] = round(attrs["color_temp_kelvin"])
    if attrs.get("effect") and str(attrs["effect"]).casefold() not in ("none", "off"):
        result["effect"] = attrs["effect"]
    return result


def convert(state, order, limits=None):
    """Service and data for one lamp, or None when nothing would change."""
    if not state or state.state not in ("on", "off"):
        return None
    can, fade = abilities(state), order.get("fade") or 0
    extra = {"transition": fade} if fade and can["transition"] else {}
    if order.get("level") == 0 and not order.get("on"):
        return ("turn_off", extra) if state.state == "on" else None
    if not order.get("on") and state.state != "on":
        return None
    limits = limits or {}
    data, now = {}, read(state) or {}
    if order.get("level") and can["dim"]:
        level = max(limits.get("min", 1), min(limits.get("max", 100), order["level"]))
        if abs(level-now.get("level", -9)) > 0:
            data["brightness_pct"] = level
    if order.get("color") and can["color"]:
        if order["color"].casefold() != now.get("color", "").casefold():
            data["rgb_color"] = list(bytes.fromhex(order["color"][1:]))
    elif order.get("kelvin"):
        if can["white"]:
            value = max(can["warm"], limits.get("warm", 0), min(can["cool"], limits.get("cool") or 10000, order["kelvin"]))
            if abs(value-(now.get("kelvin") or 0)) > 25:
                data["color_temp_kelvin"] = value
        elif can["color"]:
            wanted = white(order["kelvin"])
            have = bytes.fromhex(now["color"][1:]) if now.get("color") else (0, 0, 0)
            if max(abs(a-b) for a, b in zip(wanted, have)) > 6:
                data["rgb_color"] = wanted
    if order.get("effect") and order["effect"] in can["effects"] and order["effect"] != now.get("effect"):
        data["effect"] = order["effect"]
    if state.state == "on" and not data:
        return None
    return "turn_on", {**data, **extra}


def changes(old, new):
    """Properties a person would call changed. Rounding and reporting noise is ignored."""
    found, a, b = set(), old.attributes, new.attributes
    if abs((a.get("brightness") or 0)-(b.get("brightness") or 0)) >= 4:
        found.add("brightness")
    left, right = read(old) or {}, read(new) or {}
    if left.get("color") != right.get("color") or abs((left.get("kelvin") or 0)-(right.get("kelvin") or 0)) >= 40:
        found.add("color")
    if left.get("effect") != right.get("effect"):
        found.add("effect")
    return found


def same(a, b):
    """Two settings from read() that a person would call equal. Used across a restart, when no event tells who changed what."""
    if not a or not b or a.get("effect") != b.get("effect") or bool(a["color"]) != bool(b["color"]):
        return False
    tones = zip(bytes.fromhex(a["color"][1:]), bytes.fromhex(b["color"][1:]))
    return abs(a["level"]-b["level"]) <= 2 and abs(a["kelvin"]-b["kelvin"]) < 40 and all(abs(x-y) <= 6 for x, y in tones)


def origin(context):
    """Best guess who changed a lamp. Home Assistant only tells us about users and automations."""
    if getattr(context, "user_id", None):
        return "Bedienung in Home Assistant"
    return "andere Automation" if getattr(context, "parent_id", None) else "Schalter, App oder Gerät"


def between(value, a, b, slack):
    return min(a, b)-slack <= value <= max(a, b)+slack


def echo(sent, state, clock):
    """A lamp reports while it fades. These steps belong to our own command."""
    if not sent or not 0 <= clock-sent["at"] <= sent["fade"]+8 or getattr(state.context, "user_id", None):
        return False
    if sent.get("scene"):
        # Nobody knows beforehand what a scene of Home Assistant does with this lamp.
        return True
    if (state.state == "on") != sent["on"]:
        return False
    if not sent["on"]:
        return True
    level, kelvin = state.attributes.get("brightness"), state.attributes.get("color_temp_kelvin")
    if sent["level"] is not None and isinstance(level, (int, float)):
        if not between(level*100/255, sent["from"].get("level", 0), sent["level"], 3):
            return False
    elif isinstance(level, (int, float)) and sent["from"].get("level") and abs(level*100/255-sent["from"]["level"]) > 3:
        return False
    if sent["kelvin"] and isinstance(kelvin, (int, float)):
        return between(kelvin, sent["from"].get("kelvin") or sent["kelvin"], sent["kelvin"], 120)
    return True


def count(data, eid, now, kind):
    """Counters per lamp for the last seven days."""
    days = data.setdefault(eid, {}).setdefault("days", {})
    row = days.setdefault(now.date().isoformat(), {})
    row[kind] = row.get(kind, 0)+1
    for day in sorted(days)[:-7]:
        days.pop(day)


def measure(data, zones, profiles, get, now, clock, memory, reference):
    """Add running time, calculated energy and the comparison value of each lamp in a zone."""
    last = memory.get("clock")
    memory["clock"] = clock
    if last is None or not 0 < clock-last <= 30:
        memory["on"] = {}
        return False
    delta, month, seen, dirty = clock-last, now.date().isoformat()[:7], {}, False
    for z in zones:
        for eid in z["lights"]:
            state = get(eid)
            if not state or state.state not in ("on", "off") or state.attributes.get("light_captain_virtual"):
                continue
            on = seen[eid] = state.state == "on"
            before = memory.get("on", {}).get(eid)
            if on and before is False:
                count(data, eid, now, "switched")
                dirty = True
            if not on or not before:
                continue
            row = data.setdefault(eid, {}).setdefault("months", {}).setdefault(month, dict(seconds=0, wh=0, reference=0, starts=0))
            row["seconds"] += delta
            profile = profiles.get(eid, {})
            watts = profile.get("watts") or z["watts"]
            if watts:
                level = state.attributes.get("brightness")
                part = level/255 if isinstance(level, (int, float)) else 1
                standby = profile.get("standby") or z["standby"]
                row["wh"] += (standby+(watts-standby)*part)*delta/3600
                row["reference"] += (standby+(watts-standby)*reference/100)*delta/3600
            dirty = True
    for eid, on in seen.items():
        if on and memory.get("on", {}).get(eid) is False:
            row = data.setdefault(eid, {}).setdefault("months", {}).setdefault(month, dict(seconds=0, wh=0, reference=0, starts=0))
            row["starts"] += 1
    for entry in data.values():
        for old in sorted(entry.get("months", {}))[:-13]:
            entry["months"].pop(old)
    memory["on"] = seen
    return dirty


def report(data, month, price=None):
    """Per lamp: hours, average switch-on time, calculated energy and estimated saving."""
    rows = []
    for eid, entry in data.items():
        row = entry.get("months", {}).get(month)
        if row:
            rows.append(dict(id=eid, hours=round(row["seconds"]/3600, 2), starts=row["starts"],
                             average=round(row["seconds"]/60/row["starts"], 1) if row["starts"] else None,
                             kwh=round(row["wh"]/1000, 3) if row["wh"] else None,
                             reference=round(row["reference"]/1000, 3) if row["wh"] else None,
                             saved=round((row["reference"]-row["wh"])/1000, 3) if row["wh"] else None,
                             cost=round(row["wh"]/1000*price/100, 2) if row["wh"] and price else None))
    return sorted(rows, key=lambda r: -(r["kwh"] or 0) or -r["hours"])
