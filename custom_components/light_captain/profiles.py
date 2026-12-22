"""Local time profiles and capability-aware light commands."""
from hashlib import sha256
from math import isfinite

CURVE = [(0, 10, 2200), (5, 10, 2200), (7, 45, 2900), (10, 90, 4100),
         (13, 100, 5000), (17, 80, 3800), (20, 55, 2800), (22, 20, 2300), (24, 10, 2200)]


def daylight(now, maximum, points=None):
    hour = now.hour + now.minute / 60
    curve = [(p["minute"]/60,p["level"],p["kelvin"]) for p in points] if points else CURVE
    for (a, x, k), (b, y, t) in zip(curve, curve[1:]):
        if hour <= b:
            f = (hour-a)/(b-a)
            return max(1, round(maximum*(x+(y-x)*f)/100)), round(k+(t-k)*f)


def quarter(z, now):
    """Section of the day in which an adaptive profile stays constant, 15 minutes by default."""
    minutes = z.get("slotMinutes", 15)
    return now.minute//15 if minutes == 15 else (now.hour*60+now.minute)//minutes


def holiday(zone, now):
    """Stable daily windows survive restarts without storing movement data."""
    seed = sha256((zone["name"] + now.date().isoformat()).encode()).digest()
    minute = now.hour*60 + now.minute
    return any(start + seed[i] % 35 <= minute < start + seed[i] % 35 + 20 + seed[i+1] % 35
               for i, start in ((0, 1080), (2, 1180), (4, 1280)))


def command(attrs, level, kelvin=0, color="", fade=0):
    modes = set(attrs.get("supported_color_modes") or [])
    data = {}
    if level and modes - {"onoff", "unknown"}:
        data["brightness_pct"] = level
    if level and color and modes & {"rgb", "rgbw", "rgbww", "hs", "xy"}:
        data["rgb_color"] = list(bytes.fromhex(color[1:]))
    elif level and kelvin and "color_temp" in modes:
        lo = attrs.get("min_color_temp_kelvin") or 2000
        hi = attrs.get("max_color_temp_kelvin") or 6500
        data["color_temp_kelvin"] = min(hi, max(lo, kelvin))
    if fade and (attrs.get("supported_features", 0) & 32):
        data["transition"] = fade
    return data


def metric(state, units):
    if not state:
        return None
    try:
        v = float(state.state)*units[state.attributes.get("unit_of_measurement")]
        return v if isfinite(v) and v >= 0 else None
    except (TypeError, ValueError, KeyError):
        return None


def plan(z, r, values, now, elapsed, decide):
    mode = values.get(z.get("mode"), "Normal" if not z.get("mode") else "unknown")
    if mode not in ("Normal", "Nacht", "Abwesend", "Urlaub"):
        return None, 0, "Modus pausiert"
    owned = r.get("owned")
    if mode == "Urlaub" or r.get("simulation"):
        active = (mode == "Urlaub" and z.get("simulate") and holiday(z, now)
                  and values.get(z["presence"]) == "off")
        if owned and not active:
            return 0, 0, "Simulation beendet"
        return (min(z["level"], 45) if active and not owned else None), 2700, "Urlaub"
    if mode == "Abwesend":
        return (0 if owned else None), 0, "Abwesend"
    shaded = values.get(z.get("shade")) in ("sun_protect", "heat_protect")
    local = dict(z)
    if shaded and z.get("shadeLux") and z["lux"]:
        local["threshold"] = z["shadeLux"]
    level, reason = decide(local, values, owned, elapsed, now.hour)
    if level == 0 or (level is None and reason != "Präsenz aktiv"):
        return level, 0, reason
    slot = r.get("slot")
    if owned and slot and slot[-1] == mode and (not (z.get("adaptive") or z.get("solar")) or slot == (now.date(), now.hour, quarter(z, now), mode)):
        return None, 0, reason
    if mode == "Nacht" or (z["night"] and (now.hour >= 22 or now.hour < 6)):
        return z["low"], 2200, "Nachtlicht"
    if z.get("adaptive"):
        if z.get("sampled"):
            return (*z["sampled"], "Tagesprofil · "+z["profileName"])
        curve = z.get("weekendCurve") if now.weekday()>=5 else None
        level, temp = daylight(now, z["level"], curve or z.get("curve"))
        return level, temp, "Tagesprofil · Beschattung" if shaded else "Tagesprofil"
    return level or z["level"], 0, "Beschattung" if shaded else reason


def sample(z, stats, get, now, clock):
    """Sample zone activity, never interpolate through a long offline interval."""
    today = now.date().isoformat()
    if stats.get("day") != today:
        stats.clear()
        stats.update(day=today, seconds=0, empty=0, kwh=0, measured=False)
    delta = clock - stats.get("last", clock)
    stats["last"] = clock
    if not 0 < delta <= 30:
        delta = 0
    empty=False
    if any((s := get(e)) and s.state == "on" for e in z["lights"]):
        stats["seconds"] += delta
        sensors = [z["presence"], *z.get("extra", [])]
        if z.get("alternateSwitch"):
            switch=get(z["alternateSwitch"])
            if switch and switch.state=="on":
                sensors=[z["alternatePresence"]]
            elif not switch or switch.state!="off":
                sensors=[]
        if sensors and z["presence"] and all((s := get(e)) and s.state == "off" for e in sensors):
            stats["empty"] += delta
            empty=True
    power = metric(get(z["power"]), {"W": 1, "kW": 1000}) if z["power"] else None
    if power is not None:
        stats["kwh"] += delta*power/3600000
        stats["kwh_seconds"]=stats.get("kwh_seconds",0)+delta
        if empty:
            stats["unoccupied_wh"]=stats.get("unoccupied_wh",0)+delta*power/3600
        stats["measured"] = True
