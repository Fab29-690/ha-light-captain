"""Findings for the diagnosis page: faults, contradictions and suggestions.

Only codes and facts leave this module. The panel turns them into sentences.
Nothing here changes a setting.
"""
from datetime import datetime, timezone

from . import arbiter, builder, functions, insights, lamps, scenes, studio_config
from .sensing import UNITS, number, usable

LEVELS = ("error", "warning", "info")


def finding(code, level, *, lights=(), **facts):
    return dict(code=code, level=level, lights=sorted(lights)[:20], count=len(lights), **facts)


def age(state, now):
    when = getattr(state, "last_reported", None) or getattr(state, "last_updated", None)
    return (now-when).total_seconds() if isinstance(when, datetime) and when.tzinfo else None


def sensors(config, zones):
    """Every sensor a setting relies on, with the kind of value it has to deliver."""
    found = {}
    for z in zones:
        if z["auto"] or z["trial"]:
            for eid in (z["presence"], *z["extra"]):
                found.setdefault(eid, ("presence", z["name"]))
            for eid in (z["lux"], z["secondLux"]):
                found.setdefault(eid, ("lux", z["name"]))
        own = config["zones"].get(z["name"], {})
        for part, kind in (("presence", "presence"), ("lux", "lux")):
            if own.get(part, {}).get("active"):
                for item in own[part]["sensors"]:
                    found.setdefault(item["entity"], (kind, z["name"]))
        if own.get("presence", {}).get("active"):
            found.setdefault(own["presence"]["door"], ("door", z["name"]))
    for fn in config["functions"]:
        if fn["run"] != "off":
            for eid in (*fn.get("sensors", ()), *(s for room in fn.get("rooms", ()) for s in room["sensors"])):
                found.setdefault(eid, ("presence", fn["name"]))
            for eid in (*fn.get("players", ()), fn.get("entity", ""), fn.get("person", ""), *(t["entity"] for t in fn.get("triggers", ()))):
                found.setdefault(eid, ("trigger", fn["name"]))
    found.pop("", None)
    return found


def faults(studio, now):
    """Lamps and sensors that do not behave."""
    c, get, config = studio.c, studio.hass.states.get, studio.config
    limits, rows = config["health"], []
    utc = now.astimezone(timezone.utc)
    known = {e for z in c.zones for e in z["lights"]} | getattr(studio, "interest", set())
    missing = {e for e in known if get(e) is None}
    offline = {e for e in known-missing if not usable(get(e))}
    if missing:
        rows.append(finding("light_missing", "error", lights=missing))
    if offline:
        rows.append(finding("light_offline", "error", lights=offline))
    for eid in sorted(known):
        days = studio.data["lamps"].get(eid, {}).get("days", {})
        failed = sum(d.get("failed", 0) for d in days.values())
        silent = sum(d.get("silent", 0) for d in days.values())
        if failed:
            rows.append(finding("light_failed", "error" if failed >= 3 else "warning", lights=[eid], value=failed))
        if silent >= 3:
            rows.append(finding("light_silent", "warning", lights=[eid], value=silent))
        today = days.get(now.date().isoformat(), {}).get("switched", 0)
        if today >= limits["switches"]:
            rows.append(finding("light_flapping", "warning", lights=[eid], value=today))
        state = get(eid)
        since = getattr(state, "last_changed", None)
        if state and state.state == "on" and isinstance(since, datetime) and since.tzinfo:
            hours = (utc-since).total_seconds()/3600
            if hours >= limits["longHours"]:
                rows.append(finding("light_long", "info", lights=[eid], value=round(hours)))
    for eid, (kind, user) in sorted(sensors(config, c.zones).items()):
        state = get(eid)
        if state is None:
            rows.append(finding("sensor_missing", "error", entity=eid, user=user))
        elif state.state == "unknown" and eid.startswith(functions.PRESS):
            continue  # A button nobody has pressed yet is not a fault.
        elif not usable(state):
            rows.append(finding("sensor_offline", "warning", entity=eid, user=user))
        else:
            attrs = getattr(state, "attributes", {})
            if kind == "lux":
                if attrs.get("unit_of_measurement") not in UNITS or number(state.state) is None:
                    rows.append(finding("sensor_wrong", "error", entity=eid, user=user, kind=kind))
                elif not 0 <= number(state.state) <= 200000:
                    rows.append(finding("sensor_implausible", "warning", entity=eid, user=user, value=state.state))
                old = age(state, utc)
                if old is not None and old > limits["staleHours"]*3600:
                    rows.append(finding("sensor_stale", "warning", entity=eid, user=user, value=round(old/3600)))
            elif kind == "presence" and attrs.get("device_class") in ("smoke", "gas", "battery", "problem", "update", "moisture"):
                rows.append(finding("sensor_wrong", "error", entity=eid, user=user, kind=kind))
    rows.extend(finding("config_problem", "error", text=text) for text in studio.problems)
    return rows


def unsupported(studio):
    """Scenes and profiles that ask more of a lamp than it can do. The lamp then uses its nearest option."""
    get, rows, wrong = studio.hass.states.get, [], {}
    for scene in studio.config["scenes"]:
        for eid, frames in scenes.compile_scene(scene, studio.expand).items():
            state = get(eid)
            if not state:
                continue
            can = lamps.abilities(state)
            for _, _, item in frames:
                for code, bad in (("no_color", item["color"] and not can["color"]),
                                  ("no_dim", 0 < item["level"] < 100 and not can["dim"]),
                                  ("no_white", item["kelvin"] and not item["color"] and not (can["white"] or can["color"])),
                                  ("no_effect", item["effect"] and item["effect"] not in can["effects"])):
                    if bad:
                        wrong.setdefault((code, scene["name"]), set()).add(eid)
    for (code, name), lights in sorted(wrong.items()):
        rows.append(finding(code, "info", lights=lights, user=name))
    return rows


def conflicts(studio):
    """Settings that work against each other, found without waiting for the moment."""
    config, c, rows = studio.config, studio.c, []
    active = [a for a in config["assignments"] if a["active"]]
    names = {p["id"]: p["name"] for p in config["profiles"]}
    for i, a in enumerate(active):
        for b in active[i+1:]:
            if (a["target"]["type"] != b["target"]["type"] or bool(a["state"]) != bool(b["state"]) or a["state"] != b["state"]
                    or a["days"] and b["days"] and not set(a["days"]) & set(b["days"]) or bool(a["days"]) != bool(b["days"])
                    or a["seasons"] and b["seasons"] and not set(a["seasons"]) & set(b["seasons"]) or bool(a["seasons"]) != bool(b["seasons"])):
                continue
            shared = studio.expand(a["target"]) & studio.expand(b["target"])
            if shared and a["profile"] != b["profile"]:
                rows.append(finding("profiles_overlap", "warning", lights=shared, first=names[a["profile"]], second=names[b["profile"]]))
    live = [f for f in config["functions"] if f["run"] == "live" and f["type"] not in ("eco", "guest", "alarm")]
    reach = {f["id"]: functions.lights(studio, [t for t in studio_config.targets({k: v for k, v in f.items() if k != "protect"})])
             | (studio.scene_lights(f["scene"]) if f.get("scene") else set()) for f in live}
    table = arbiter.priorities(config["priorities"])
    level = lambda f: f["priority"] or table["presence" if f["type"] == "follow" else "mode"]
    for i, a in enumerate(live):
        for b in live[i+1:]:
            shared = reach[a["id"]] & reach[b["id"]]
            if shared and "notify" not in (a["type"], b["type"]) and level(a) == level(b):
                rows.append(finding("functions_equal", "info", lights=shared, first=a["name"], second=b["name"], value=level(a)))
        if a["type"] == "follow":
            zones = {}
            for eid in reach[a["id"]]:
                pair = c.light_index.get(eid)
                if pair and pair[0]["auto"]:
                    zones.setdefault(pair[0]["name"], set()).add(eid)
            for name, lights in zones.items():
                rows.append(finding("follow_zone", "warning", lights=lights, first=a["name"], second=name))
    for fn in config["functions"]:
        sources = functions.sources(fn)
        own = functions.lights(studio, list(studio_config.targets(fn))) | (studio.scene_lights(fn["scene"]) if fn.get("scene") else set())
        if fn["run"] != "off" and (loop := sources & own):
            rows.append(finding("loop", "error", lights=loop, first=fn["name"]))
        if fn["run"] != "off" and not own:
            rows.append(finding("empty_target", "error", first=fn["name"]))
    for item in config["activities"]:
        if item["entity"] and item["scene"] and item["entity"] in studio.scene_lights(item["scene"]):
            rows.append(finding("loop", "error", lights=[item["entity"]], first=item["name"]))
    for item in active:
        if not studio.expand(item["target"]):
            rows.append(finding("empty_target", "error", first=names[item["profile"]]))
    for scene in config["scenes"]:
        if not studio.scene_lights(scene["id"]):
            rows.append(finding("empty_target", "warning", first=scene["name"]))
        for step in scene["steps"]:
            seen, twice = set(), set()
            for item in step["items"]:
                found = studio.expand(item["target"])
                twice |= seen & found
                seen |= found
            if twice:
                rows.append(finding("scene_twice", "info", lights=twice, first=scene["name"]))
                break
    for item in config["shortcuts"]:
        if item["kind"] == "light" and not studio.shortcut_lights(item):
            rows.append(finding("empty_target", "warning", first=item["name"]))
    for z in c.zones:
        overlaps = builder.report(z["rules"], [None]*len(z["rules"]))
        if overlaps["total"]:
            pair = overlaps["conflicts"][0]
            rows.append(finding("rules_overlap", "warning", zone=z["name"], value=overlaps["total"],
                                first=z["rules"][pair["first"]]["name"], second=z["rules"][pair["second"]]["name"]))
        own = config["zones"].get(z["name"], {})
        light, room = own.get("lux"), own.get("presence")
        if light and light["active"]:
            if not (light["sensors"] or z["lux"]):
                rows.append(finding("lux_sensor_needed", "error", zone=z["name"]))
            elif light["off"] and not light["contribution"]:
                rows.append(finding("lux_feedback", "warning", zone=z["name"]))
            if z["targetLux"]:
                rows.append(finding("lux_twice", "info", zone=z["name"]))
        if room and room["active"] and not z["presence"]:
            rows.append(finding("presence_needed", "error", zone=z["name"]))
        if own and not (z["auto"] or z["trial"]) and (light and light["active"] or room and room["active"]):
            rows.append(finding("zone_manual", "info", zone=z["name"]))
    if studio.env:
        for tie in arbiter.ties([r for r in studio.requests if r["cls"] not in ("manual",)]):
            rows.append(finding("tie_now", "warning", lights=tie["lights"], first=tie["first"], second=tie["second"], value=tie["priority"]))
    return rows


def advice(studio, now):
    """Suggestions from local data. Each names its reason and the place where it could be changed."""
    c, get, rows = studio.c, studio.hass.states.get, []
    for z, r in zip(c.zones, c.runtime):
        own = studio.config["zones"].get(z["name"], {})
        days = c.stats.get(insights.key(z), {}).get("days", {})
        recent = [days[d] for d in sorted(days)[-7:]]
        empty = [d for d in recent if d.get("empty", 0) >= 1800]
        if len(empty) >= 3:
            minutes = round(sum(d["empty"] for d in empty)/len(empty)/60)
            automatic = z["auto"] or z["trial"]
            rows.append(finding("empty_room" if not automatic else "delay_long", "info", zone=z["name"], value=minutes, days=len(empty)))
        memory = studio.zone_memory.get(z["name"], {}).get("presence", {})
        if memory.get("patience", 1) >= 2:
            rows.append(finding("delay_short", "info", zone=z["name"]))
        dim = [e for e in z["lights"] if (s := get(e)) and lamps.abilities(s)["dim"]]
        if (z["auto"] or z["trial"]) and z["lux"] and dim and not z["targetLux"] and not own.get("lux", {}).get("active"):
            rows.append(finding("use_daylight", "info", zone=z["name"]))
        history = [v for _, v, _ in r.get("lux_history", []) if v is not None]
        if len(history) >= 60 and min(history) == max(history) and history[0] > 0:
            rows.append(finding("lux_frozen", "warning", zone=z["name"], value=round(history[0])))
        if r.get("studio", {}).get("lux") and not own["lux"]["contribution"]:
            rows.append(finding("calibrate", "info", zone=z["name"]))
    if not studio.config["profiles"] and any(lamps.abilities(s)["white"] for z in c.zones for e in z["lights"] if (s := get(e))):
        rows.append(finding("use_profile", "info"))
    return rows


def everything(studio, now):
    rows = faults(studio, now)+conflicts(studio)+unsupported(studio)
    order = {name: i for i, name in enumerate(LEVELS)}
    return dict(findings=sorted(rows, key=lambda r: order[r["level"]]), advice=advice(studio, now))
