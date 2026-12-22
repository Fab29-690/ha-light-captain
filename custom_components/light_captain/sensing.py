"""Weighted presence and daylight for one zone. Pure evaluation, no device access.

Works beside the existing simple sensors. A zone without these settings behaves
exactly as before.
"""
from math import isfinite

UNITS = (None, "", "lx", "lux")


def number(value):
    try:
        found = float(value)
    except (TypeError, ValueError):
        return None
    return found if isfinite(found) else None


def usable(state):
    return state and state.state not in ("unknown", "unavailable") and not getattr(state, "attributes", {}).get("restored")


def occupied(eid, state):
    """on, off or None. Persons and trackers count as present when they are at home."""
    if not usable(state):
        return None
    if eid.startswith(("person.", "device_tracker.")):
        return {"home": "on", "not_home": "off"}.get(state.state)
    if eid.startswith("media_player."):
        return "on" if state.state in ("playing", "paused", "on", "buffering") else "off"
    return state.state if state.state in ("on", "off") else None


def in_window(start, end, now):
    clock = now.strftime("%H:%M")
    return start == end or (start <= clock < end if start < end else clock >= start or clock < end)


def raw_presence(cfg, first, get):
    """Combine the sensors once, without any memory. Returns value and a readable list."""
    sensors = [dict(entity=first, weight=100)] if first else []
    sensors += [s for s in cfg["sensors"] if s["entity"] != first]
    rows = [dict(entity=s["entity"], weight=s["weight"], value=occupied(s["entity"], get(s["entity"]))) for s in sensors]
    known = [r for r in rows if r["value"] is not None]
    if not known or (cfg["missing"] == "pause" and len(known) < len(rows)):
        return None, rows
    active = [r for r in known if r["value"] == "on"]
    if cfg["join"] == "all":
        return ("on" if len(active) == len(known) else "off"), rows
    if cfg["join"] == "weight":
        return ("on" if sum(r["weight"] for r in active) >= cfg["score"] else "off"), rows
    return ("on" if active else "off"), rows


def section(cfg, now):
    """The first time window that fits, for example a shorter follow-up at night."""
    return next((p for p in cfg["windows"] if in_window(p["start"], p["end"], now)), None)


def presence(cfg, first, get, now, clock, memory, factor=1):
    """Presence with a follow-up time that grows while a room is in use.

    phase: occupied, latched (door closed since the last movement), hold, warn, clear, unknown.
    """
    value, rows = raw_presence(cfg, first, get)
    window = section(cfg, now)
    base = (window["hold"] if window else cfg["hold"])*factor
    result = dict(rows=rows, window=window, until=None)
    door = occupied(cfg["door"], get(cfg["door"])) if cfg["door"] else None
    if cfg["door"] and door != memory.get("door"):
        # Every movement of the door starts a new round. Only movement behind a closed door latches.
        memory["door"] = door
        memory.pop("latched", None)
        memory.pop("raw", None)
    if value is None:
        memory.pop("streak", None)
        return dict(result, phase="unknown", state=None)
    if value == "on":
        memory.pop("gone", None)
        cleared = memory.pop("cleared", None)
        if cleared is not None and clock-cleared <= 60:
            # Somebody was still there. Wait longer next time.
            memory["patience"] = min(4, memory.get("patience", 1)*1.5)
        memory.setdefault("streak", clock)
        # A sensor often stays on for a while after somebody left. Only a new movement
        # behind the closed door proves that the room is in use.
        if cfg["door"] and door == "off" and memory.get("raw") == "off":
            memory["latched"] = clock
        memory["raw"] = "on"
        return dict(result, phase="occupied", state="on")
    memory["raw"] = "off"
    if memory.get("latched") is not None:
        if clock-memory["latched"] < cfg["latchMinutes"]*60:
            return dict(result, phase="latched", state="on", until=memory["latched"]+cfg["latchMinutes"]*60)
        memory.pop("latched")
    if "streak" not in memory:
        return dict(result, phase="clear", state="off")
    gone = memory.setdefault("gone", clock)
    hold = base
    if cfg["dynamic"]:
        # Ten minutes of use double the follow-up time, up to the limit.
        hold = max(base, min(cfg["maxHold"], base*(1+(gone-memory["streak"])/600)*memory.get("patience", 1)))
    until = gone+hold
    if clock < until:
        return dict(result, phase="hold", state="on", until=until)
    if cfg["warnSeconds"] and clock < until+cfg["warnSeconds"]:
        return dict(result, phase="warn", state="on", until=until+cfg["warnSeconds"], dim=cfg["warnLevel"])
    for name in ("streak", "gone"):
        memory.pop(name, None)
    memory["cleared"] = clock
    return dict(result, phase="clear", state="off")


def lux(cfg, fallback, get, stamp=None):
    """Weighted mean of all readable sensors. A missing one is left out, never counted as dark."""
    rows, total, weight = [], 0, 0
    for item in cfg["sensors"] or fallback:
        state = get(item["entity"])
        attrs = getattr(state, "attributes", {})
        value = number(state.state) if usable(state) and attrs.get("unit_of_measurement") in UNITS else None
        if value is not None and value < 0:
            value = None
        rows.append(dict(entity=item["entity"], weight=item["weight"], value=value))
        if value is not None:
            total += value*item["weight"]
            weight += item["weight"]
    return (total/weight if weight else None), rows


def daylight(value, contribution, level):
    """Remove the share of our own lamps. Without calibration the reading stays as it is."""
    if value is None or not contribution or not level:
        return value
    return max(0, value-contribution*level/100)


def setpoint(cfg, night, phase, activity=None):
    """Wanted lux for this moment. An activity comes first, then night, then an empty room."""
    if activity:
        return activity
    if phase in ("hold", "warn") and cfg["vacant"]:
        return cfg["vacant"]
    return cfg["night"] if night and cfg["night"] else cfg["target"]


def regulate(cfg, current, value, target, band):
    """Next level for the control loop, or None while the room is within the band.

    With a calibration the needed level is computed. Without it the loop moves in
    small steps. Both are limited by the step size, so a passing cloud never jumps.
    """
    gap = target-value
    if not cfg["min"] <= current <= cfg["max"]:
        # The limits moved, for example with the light profile. Follow them in steps.
        edge = cfg["max"] if current > cfg["max"] else cfg["min"]
        return round(max(current-cfg["step"], min(current+cfg["step"], edge)))
    if abs(gap) <= band:
        return None
    if cfg["contribution"]:
        wanted = current+gap*100/cfg["contribution"]
    else:
        wanted = current+gap*50/target
    step = max(-cfg["step"], min(cfg["step"], wanted-current))
    step = step if abs(step) >= 1 else (1 if gap > 0 else -1)
    level = max(cfg["min"], min(cfg["max"], round(current+step)))
    return None if level == current else level
