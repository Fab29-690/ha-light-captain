"""Special functions such as wake-up light, night path or cinema mode.

Each function turns inputs into requests for the arbiter. Nothing here calls a
device. Playback and simulation run exactly this code. "memory" holds what a
function must remember between two evaluations and never survives a restart.
"""
from datetime import timedelta
from hashlib import sha256

from . import studio_config
from .sensing import in_window, number, occupied, usable

ALL = ("power", "brightness", "color", "effect")
# Functions a person can start by hand. Sleep and cleaning light may have a trigger as well, all others need theirs.
MANUAL = studio_config.STARTABLE
# Buttons and events have no lasting state. Home Assistant keeps the time of the last press instead.
PRESS = ("event.", "button.", "input_button.")
NAMES = {"wake": "Aufwachlicht", "sleep": "Einschlaflicht", "follow": "Mitlaufendes Licht", "replay": "Urlaubslicht",
         "path": "Nachtweg", "guest": "Gästemodus", "cleaning": "Reinigungslicht", "tv": "Fernsehlicht",
         "alarm": "Alarmlicht", "notify": "Lichtsignal", "eco": "Energiesparen"}


def lights(env, targets):
    found = set()
    for target in targets:
        found |= env.expand(target)
    return found


def values(item):
    """Wanted values from a function with its own level and colour."""
    if not item["level"]:
        return dict(on=False, fade=2)
    return dict(on=True, fade=2, level=item["level"], **({"color": item["color"]} if item["color"] else {}),
                **({"kelvin": item["kelvin"]} if item["kelvin"] and not item["color"] else {}))


def chosen(fn, env, default=100):
    """Lights of a function, either from a scene or from its own values."""
    if fn["scene"] and (scene := env.scene(fn["scene"])):
        return env.scene_values(scene)
    wanted = values(fn if fn["level"] or fn["type"] != "alarm" else dict(fn, level=default))
    return {eid: dict(wanted) for eid in lights(env, fn["targets"])}


def rising(memory, name, value):
    """True only for a change that was really seen. The first look after a start never counts."""
    before = memory.get(name)
    if value is not None:
        memory[name] = value
    return before is not None and value is not None and bool(value) and not before


def pressed(fn, old, new):
    """True for a new press of the chosen button. A device that only comes back does not count."""
    if "state" not in fn or not fn["entity"].startswith(PRESS):
        return False
    if not old or old.state == "unavailable" or not usable(new) or old.state == new.state:
        return False
    if not fn["entity"].startswith("event."):
        return True
    kinds = new.attributes.get("event_types") or ()
    return fn["state"] in ("*", new.attributes.get("event_type")) or fn["state"] == "on" and "on" not in kinds


def trigger(fn, env, memory):
    """Whether the chosen trigger has just started or just ended. A press has no end."""
    fired = memory.pop("fired", False)
    if not fn["entity"] or fn["entity"].startswith(PRESS):
        return fired, False
    state, before = env.get(fn["entity"]), memory.get("prev")
    value = state.state == fn["state"] if usable(state) else None
    return rising(memory, "prev", value) or fired, before is True and value is False


def running(fn, env, memory):
    """Sleep and cleaning light run after a start by hand or by their trigger."""
    fired, ended = trigger(fn, env, memory)
    if "start" not in memory:
        if not fired:
            memory["note"] = "Bereit"
            return False
        memory.update(start=env.clock, dropped=set())
    elif ended and fn["endWith"]:
        finish(memory, "Auslöser ist zurückgesetzt")
        return False
    return True


def ask(fn, env, wanted, memory, **extra):
    cls = {"alarm": "alarm", "eco": "eco", "follow": "presence"}.get(fn["type"], "mode")
    # A signal is short and gives the light back, so it may show over a manual setting.
    own = fn["priority"] or (env.table["manual"]+1 if fn["type"] == "notify" else None)
    if own and cls != "alarm":
        own = min(own, env.table["emergency"]-1)
    dropped = memory.get("dropped", ())
    return env.request("fn:"+fn["id"], cls, fn["name"], {e: v for e, v in wanted.items() if e not in dropped},
                       priority=own, since=memory.get("start", 0), **extra)


def finish(memory, note, keep=()):
    for name in [k for k in memory if k not in ("prev", "last", "skipped", *keep)]:
        memory.pop(name)
    memory["note"] = note
    return []


def skip(memory, env, note, keep=()):
    """The trigger came, but a condition was not met. Keep the reason for the user."""
    memory["skipped"] = dict(time=env.now.isoformat(timespec="seconds"), note=note)
    env.emit("skipped", None, note=note)
    return finish(memory, note, keep)


def wake_times(fn, now):
    """Start of the ramp and wake-up time for today and the next days."""
    hour, minute = map(int, fn["time"].split(":"))
    for offset in range(9):
        end = (now+timedelta(days=offset)).replace(hour=hour, minute=minute, second=0, microsecond=0)
        if not fn["days"] or end.weekday() in fn["days"]:
            yield end-timedelta(minutes=fn["minutes"]), end


def wake(fn, env, memory):
    last, memory["last"] = memory.get("last"), env.now
    if "start" not in memory:
        begin, end = next(wake_times(fn, env.now), (None, None))
        if begin and end < env.now:
            begin, end = next(((b, e) for b, e in wake_times(fn, env.now) if e >= env.now), (None, None))
        memory["next"] = begin.isoformat() if begin else None
        if begin and begin > env.now:
            env.later((begin-env.now).total_seconds())
        if not (last and begin and last < begin <= env.now and (env.now-last).total_seconds() < 300):
            return finish(memory, "Wartet auf die Aufwachzeit", ("next",))
        if env.house & {"vacation", "away"}:
            return skip(memory, env, "Ausgelassen: niemand zu Hause", ("next",))
        if fn["person"] and occupied(fn["person"], env.get(fn["person"])) != "on":
            return skip(memory, env, "Ausgelassen: Person nicht zu Hause", ("next",))
        memory["start"] = env.clock
        # Lights that are already on belong to somebody who is up.
        memory["dropped"] = {e for e in lights(env, fn["targets"]) if env.lit(e) is not False}
        env.emit("wake", fn, phase="start")
    elapsed, ramp = env.clock-memory["start"], fn["minutes"]*60
    if elapsed >= ramp and not memory.get("full"):
        memory["full"] = True
        env.emit("wake", fn, phase="full")
    if fn["stay"] and elapsed >= ramp+fn["stay"]*60:
        return finish(memory, "Beendet")
    part = min(1, elapsed/ramp)
    wanted = dict(on=True, level=max(1, round(fn["level"]*part**1.6)),
                  kelvin=round(fn["warm"]+(fn["cool"]-fn["warm"])*part), fade=10)
    memory["note"] = "Dimmt hoch" if part < 1 else "Volle Helligkeit"
    if not fn["stay"] and elapsed >= ramp+30:
        return finish(memory, "Beendet, Licht bleibt an")
    return [ask(fn, env, {e: wanted for e in lights(env, fn["targets"])}, memory,
                after="off" if fn["stay"] else "leave", reason=f"{fn['name']} · {round(part*100)} %")]


def sleep(fn, env, memory):
    if not running(fn, env, memory):
        return []
    part = (env.clock-memory["start"])/(fn["minutes"]*60)
    if part >= 1:
        return finish(memory, "Beendet")
    memory["note"] = "Dimmt ab"
    wanted = dict(on=True, level=max(1, round(fn["level"]*(1-part))), kelvin=fn["kelvin"], fade=10)
    return [ask(fn, env, {e: wanted for e in lights(env, fn["targets"])}, memory, after="off",
                reason=f"{fn['name']} · noch {max(1, round(fn['minutes']*(1-part)))} min")]


def follow(fn, env, memory):
    rooms = memory.setdefault("rooms", {})
    present = {}
    for index, room in enumerate(fn["rooms"]):
        found = [occupied(e, env.get(e)) for e in room["sensors"]]
        present[index] = True if "on" in found else None if None in found else False
    for index, value in present.items():
        state = rooms.setdefault(index, {})
        entered = rising(state, "seen", value)
        if value:
            state["last"] = env.clock
            state.pop("gone", None)
        if entered:
            links = {b if a == index else a for a, b in fn["links"] if index in (a, b)}
            near = any(rooms.get(i, {}).get("last", -999) >= env.clock-120 for i in links)
            others = any(v for i, v in present.items() if i != index)
            if fn["dark"] and not env.dark:
                memory["note"] = "Draußen ist es hell"
            elif links and others and not near:
                memory["note"] = "Kein direkter Übergang aus dem vorherigen Raum"
            elif any(env.lit(e) for e in lights(env, fn["rooms"][index]["targets"])):
                memory["note"] = "Licht im Raum war schon an"
            else:
                state["start"] = env.clock
        if "start" in state and value is False:
            gone = state.setdefault("gone", env.clock)
            # Somebody walked on: switch off soon. Nobody seen elsewhere: probably still here.
            wait = fn["leave"] if any(v for i, v in present.items() if i != index) else fn["alone"]
            if env.clock >= gone+wait:
                state.pop("start")
                state.pop("gone")
            else:
                env.later(gone+wait-env.clock)
    night = "sleep" in env.house or in_window(fn["start"], fn["end"], env.now)
    wanted = {}
    for index, state in rooms.items():
        if "start" in state and index < len(fn["rooms"]):
            wanted.update({e: dict(on=True, level=fn["nightLevel"] if night else fn["level"], kelvin=fn["kelvin"], fade=1)
                           for e in lights(env, fn["rooms"][index]["targets"])})
    if not wanted:
        memory.pop("dropped", None)
        memory.setdefault("note", "Wartet auf Bewegung")
        return []
    memory["note"] = "Aktiv"
    return [ask(fn, env, wanted, memory, after="off")]


def shuffle(*parts):
    """Stable random number between 0 and 1. The same day always looks the same."""
    return int.from_bytes(sha256("|".join(map(str, parts)).encode()).digest()[:4], "big")/2**32


def replay_plan(fn, env, day):
    """Pick a recorded day per light and move it with the sun and a random offset."""
    plan = {}
    sunset = env.sun_minute(day, False)
    for eid in lights(env, fn["targets"])-set(fn["exclude"]):
        days = env.recorded.get(eid, {})
        same = sorted(d for d in days if env.weekday(d) == day.weekday()) or sorted(days)
        if not same:
            continue
        source = same[int(shuffle(fn["id"], eid, day)*len(same))]
        old = env.sun_minute(env.day(source), False)
        rows = []
        for index, (start, end) in enumerate(days[source]):
            move = round((shuffle(eid, day, index)*2-1)*fn["jitter"])
            if sunset is not None and old is not None and abs(start-old) <= 120:
                move += round(sunset-old)
            rows.append((max(0, start+move), min(1440, max(start+move+5, end+move+round((shuffle(day, eid, index)-.5)*fn["jitter"])))))
        plan[eid] = rows
    return plan


def replay(fn, env, memory):
    if "vacation" not in env.house:
        memory.pop("plan", None)
        return finish(memory, "Zeichnet auf, wartet auf Urlaub" if fn["record"] else "Wartet auf Urlaub")
    if env.home is True:
        memory.pop("plan", None)
        return finish(memory, "Beendet: jemand ist zu Hause")
    today = env.now.date()
    if memory.get("day") != today:
        memory.update(day=today, plan=replay_plan(fn, env, today))
    if not memory["plan"]:
        memory["note"] = "Noch keine Aufzeichnung vorhanden"
        return []
    minute = env.now.hour*60+env.now.minute
    wanted = {eid: dict(on=True, level=fn["level"], fade=2) for eid, rows in memory["plan"].items()
              if any(a <= minute < b for a, b in rows)}
    memory["note"] = f"Aktiv, {len(memory['plan'])} Leuchten mit Aufzeichnung"
    memory.setdefault("start", env.clock)
    return [ask(fn, env, wanted, memory, after="off")] if wanted else []


def path(fn, env, memory):
    found = [occupied(e, env.get(e)) for e in fn["sensors"]]
    present = True if "on" in found else None if None in found else False
    entered = rising(memory, "prev", present)
    if present:
        memory["seen"] = env.clock
    if "start" not in memory:
        if not entered:
            return finish(memory, "Wartet auf Bewegung")
        if not ("sleep" in env.house or in_window(fn["start"], fn["end"], env.now)):
            return skip(memory, env, "Außerhalb der Nachtzeit")
        memory["start"] = memory["seen"] = env.clock
        memory["dropped"] = {e for s in fn["steps"] for e in env.expand(s["target"]) if env.lit(e) is not False}
    if present is False and env.clock >= memory["seen"]+fn["hold"]:
        return finish(memory, "Beendet")
    if present is not True:
        env.later(max(1, memory["seen"]+fn["hold"]-env.clock))
    wanted = {}
    for step in fn["steps"]:
        wait = memory["start"]+step["delay"]-env.clock
        if wait > 0:
            env.later(wait)
            continue
        for eid in env.expand(step["target"]):
            wanted.setdefault(eid, dict(on=True, level=fn["level"], kelvin=fn["kelvin"], fade=1))
    memory["note"] = "Aktiv"
    result = [ask(fn, env, wanted, memory, after="off")] if wanted else []
    if guarded := lights(env, fn["protect"])-wanted.keys():
        result.append(keep(fn, env, guarded, memory, "Deckenlicht bleibt aus"))
    return result


def keep(fn, env, found, memory, reason):
    """Leave lights exactly as they are, so no other automation interferes."""
    return env.request("fn:"+fn["id"]+":keep", "mode", fn["name"], {e: {} for e in found}, holds=ALL,
                       priority=fn["priority"] or None, since=memory.get("start", 0), reason=fn["name"]+" · "+reason)


def guest(fn, env, memory):
    source = env.get(fn["entity"]) if fn["entity"] else None
    active = "start" in memory or "guest" in env.house or bool(source and source.state == "on")
    if "start" in memory and env.clock >= memory["start"]+fn["hours"]*3600:
        return finish(memory, "Beendet, Normalbetrieb")
    memory["active"] = active
    memory["note"] = f"Aktiv, Nachlauf {fn['factor']}-fach" if active else "Bereit"
    if active:
        env.guest.append((lights(env, fn["targets"]), fn["factor"]))
    found = lights(env, fn["pause"]) if active else set()
    return [keep(fn, env, found, memory, "Automatik ausgesetzt")] if found else []


def cleaning(fn, env, memory):
    if not running(fn, env, memory):
        return []
    left = memory["start"]+fn["minutes"]*60-env.clock
    if left <= 0:
        return finish(memory, "Beendet")
    env.later(left)
    memory["note"] = f"Aktiv, noch {max(1, round(left/60))} min"
    wanted = dict(on=True, level=fn["level"], kelvin=fn["kelvin"], fade=2)
    return [ask(fn, env, {e: wanted for e in lights(env, fn["targets"])}, memory, after="restore", reason=fn["name"])]


def tv(fn, env, memory):
    states = [s.state for e in fn["players"] if usable(s := env.get(e))]
    playing = any(s in ("playing", "on", "buffering") for s in states)
    paused = not playing and "paused" in states
    entered = rising(memory, "prev", playing if states else None)
    if "start" not in memory:
        if not entered:
            return finish(memory, "Wartet auf Wiedergabe")
        if fn["dark"] and not env.dark:
            return skip(memory, env, "Draußen ist es hell")
        memory["start"] = env.clock
    if playing or paused:
        memory.pop("ended", None)
    else:
        ended = memory.setdefault("ended", env.clock)
        if env.clock >= ended+fn["wait"]:
            return finish(memory, "Beendet")
        env.later(ended+fn["wait"]-env.clock)
    wanted = chosen(fn, env) if fn["scene"] or fn["targets"] else {}
    wanted.update({e: dict(on=False, fade=3) for e in lights(env, fn["off"])})
    if paused and fn["pauseLevel"]:
        wanted = {e: dict(v, level=fn["pauseLevel"]) if v.get("on") else v for e, v in wanted.items()}
    memory["note"] = "Pause" if paused else "Aktiv"
    result = [ask(fn, env, wanted, memory, after="restore", reason=fn["name"]+(" · Pause" if paused else ""))]
    if guarded := lights(env, fn["protect"])-wanted.keys():
        result.append(keep(fn, env, guarded, memory, "Licht bleibt unverändert"))
    return result


def alarm(fn, env, memory):
    active = [t["entity"] for t in fn["triggers"] if usable(s := env.get(t["entity"])) and s.state == t["state"]]
    lost = any(not usable(env.get(t["entity"])) for t in fn["triggers"])
    if active:
        memory.setdefault("trigger", env.clock)
        if "start" not in memory and not memory.get("spent"):
            wait = memory["trigger"]+fn["confirmSeconds"]-env.clock
            if wait > 0:
                env.later(wait)
                memory["note"] = "Auslöser wird geprüft"
                return []
            memory["start"] = env.clock
    elif not lost:
        memory.pop("trigger", None)
        memory.pop("spent", None)
        if "start" in memory and fn["reset"] == "source":
            return finish(memory, "Auslöser ist zurückgesetzt")
    if "start" not in memory:
        memory["note"] = "Beendet, Auslöser noch aktiv" if memory.get("spent") else "Bereit"
        return []
    left = memory["start"]+fn["minutes"]*60-env.clock
    if left <= 0 or memory.get("stop"):
        finish(memory, "Beendet", ("trigger",))
        memory["spent"] = True
        return []
    env.later(left)
    memory["note"] = "Aktiv"
    return [ask(fn, env, chosen(fn, env), memory, after="restore")]


def notify(fn, env, memory):
    fired, _ = trigger(fn, env, memory)
    if "start" not in memory:
        if not fired:
            return finish(memory, memory.get("note", "Wartet auf den Auslöser"), ("ended",))
        if fn["quiet"] and ("sleep" in env.house or in_window(fn["start"], fn["end"], env.now)):
            return skip(memory, env, "Ruhezeit, kein Signal", ("ended",))
        if env.clock-memory.get("ended", -1e9) < fn["pause"]:
            return skip(memory, env, "Kurz zuvor schon gemeldet", ("ended",))
        memory["start"] = env.clock
        memory["dropped"] = {e for e in lights(env, fn["targets"]) if env.lit(e) is None or fn["onlyLit"] and not env.lit(e)}
    phase = int((env.clock-memory["start"])//fn["seconds"])
    if phase >= fn["pulses"]*2:
        finish(memory, "Zuletzt gemeldet")
        memory["ended"] = env.clock
        return []
    env.later(memory["start"]+(phase+1)*fn["seconds"]-env.clock)
    memory["note"] = "Signal läuft"
    level = fn["level"] or 60
    wanted = values(dict(fn, level=level if phase % 2 == 0 else max(1, level//4)))
    wanted["fade"] = max(1, round(fn["seconds"]*.6))
    return [ask(fn, env, {e: wanted for e in lights(env, fn["targets"])}, memory, after="restore")]


def eco(fn, env, memory):
    if fn["entity"]:
        state = env.get(fn["entity"])
        value = state.state if usable(state) else None
        if fn["op"] == "=":
            active = value == fn["value"]
        else:
            a, b = number(value), number(fn["value"])
            active = a is not None and b is not None and (a < b if fn["op"] == "<" else a > b)
    else:
        active = "eco" in env.house
    memory["note"] = f"Aktiv, höchstens {fn['max']} %" if active else "Bereit"
    if not active:
        return []
    return [ask(fn, env, {e: {} for e in lights(env, fn["targets"])}, memory, limit=dict(max=fn["max"]))]


KINDS = dict(wake=wake, sleep=sleep, follow=follow, replay=replay, path=path, guest=guest, cleaning=cleaning,
             tv=tv, alarm=alarm, notify=notify, eco=eco)


def evaluate(fn, env, memory):
    return KINDS[fn["type"]](fn, env, memory)


def sources(fn):
    """Entities whose change can start this function."""
    return {*fn.get("sensors", ()), *fn.get("players", ()), fn.get("entity", ""), *(t["entity"] for t in fn.get("triggers", ())),
            *(s for room in fn.get("rooms", ()) for s in room["sensors"])}-{""}


def prime(fn, env, memory):
    """Simulation only: treat the assumed moment as if its trigger had just happened."""
    kind = fn["type"]
    if kind == "wake":
        for begin, end in wake_times(fn, env.now-timedelta(days=1)):
            if begin <= env.now < end+timedelta(minutes=fn["stay"]):
                memory["start"] = env.clock-(env.now-begin).total_seconds()
                memory["dropped"] = {e for e in lights(env, fn["targets"]) if env.lit(e) is not False}
                break
    elif kind == "follow":
        memory["rooms"] = {i: {"seen": False} for i in range(len(fn["rooms"]))}
    elif kind in ("path", "tv"):
        memory["prev"] = False
    elif kind in ("sleep", "cleaning", "notify"):
        if fn["entity"] and not fn["entity"].startswith(PRESS):
            memory["prev"] = False
        else:
            state = env.get(fn["entity"]) if fn["entity"] else None
            memory["fired"] = not state or state.state != "unavailable"
