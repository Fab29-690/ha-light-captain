"""What would happen if. Uses the live decision code with assumed inputs and sends nothing."""
from types import SimpleNamespace

from . import arbiter, engine, functions, lamps, scenes


def assumed_states(get, assume, offline, dark, lights):
    """A view on Home Assistant with replaced values. The real states are never touched."""
    def look(eid):
        real = get(eid)
        attrs = {k: v for k, v in getattr(real, "attributes", {}).items() if k != "restored"}
        if eid in offline:
            return SimpleNamespace(state="unavailable", entity_id=eid, attributes=attrs)
        if eid in assume:
            value = assume[eid]
            if eid.startswith("cover."):
                position = engine.numeric(value)
                if position is not None:
                    attrs["current_position"] = position
                    value = "closed" if position <= 0 else "open"
            return SimpleNamespace(state=value, entity_id=eid, attributes=attrs)
        if dark and eid in lights and real and real.state == "on":
            return SimpleNamespace(state="off", entity_id=eid, attributes={k: v for k, v in attrs.items()
                                   if k not in ("brightness", "color_temp_kelvin", "rgb_color", "effect", "color_mode")})
        return real
    return look


def run(studio, make_env, now, clock, *, assume=(), elevation=None, house=None, home="?", activities=None, scene="",
        function="", offline=(), manual=(), dark=True, target=None):
    """Return the expected result per lamp, zone and function."""
    c, everything = studio.c, studio.lights()
    chosen = studio.expand(target) if target else set(everything) | set(c.light_index)
    get = assumed_states(studio.hass.states.get, dict(assume), set(offline), dark, chosen)

    def fresh():
        env = make_env(studio, get, now, clock, house=house, home=home, elevation=elevation)
        env.simulated, env.owned, env.activities = True, set(), activities
        return env

    def jobs():
        found = studio.scene(scene) if scene else None
        if not found:
            return {}
        frames = scenes.compile_scene(found, studio.expand)
        return {"scene:"+found["id"]: dict(scene=found, frames=frames, start=clock-scenes.length(found)[1], dropped=set(), initial={},
                                           eid=min(frames, default=""), release=dict(mode="manual", since=clock, until=None))}

    def memories(env):
        found = {}
        for fn in studio.config["functions"]:
            memory = found[fn["id"]] = {}
            if fn["id"] == function:
                if fn["type"] in functions.MANUAL:
                    memory["start"] = clock
                functions.prime(fn, env, memory)
            elif fn["type"] in ("wake", "tv") or functions.sources(fn) & dict(assume).keys():
                functions.prime(fn, env, memory)
        return found

    holds = {e: dict(holds={"brightness", "color", "effect"}, origin="Annahme", since=clock) for e in manual}
    env = fresh()
    studio.collect(env, jobs(), memories(env), holds, function)
    zones, requests = [], {}
    for z in c.zones:
        if not (z["auto"] or z["trial"]) or not chosen.intersection(z["lights"]):
            continue
        r = {}
        tuned = studio.tune(z, r, env, {})
        r.update(since=clock-86400, presence=engine.inputs(tuned, get)[0])
        if tuned["schedule"]:
            r.update(presence=None)
        level, kelvin, reason = engine.evaluate(tuned, r, c.stats, get, now, clock)
        if "Einschaltverzögerung" == reason:
            r["since"] = clock-86400
            level, kelvin, reason = engine.evaluate(tuned, r, c.stats, get, now, clock)
        blocked = [e for e in z["lights"] if engine.state(get, e) not in ("on", "off")]
        if blocked:
            level, reason = None, "Leuchte nicht erreichbar"
        own = r.pop("chosen", None) if level else None
        r.update(reason=reason, scene=bool(own and own["scene"]), lamps=own["lights"] if own else None)
        lit = [e for e in z["lights"] if not own or own["scene"] or e in own["lights"]]
        zones.append(dict(name=z["name"], level=level, kelvin=kelvin, reason=reason, priority=r.get("priority"), trial=z["trial"],
                          suppressed=r.get("suppressed", []), presence=(r.get("studio", {}).get("presence") or {}).get("phase"),
                          lux=r.get("studio", {}).get("lux"), profile=r.get("studio", {}).get("profile")))
        if level:
            env.owned.update(lit)
            for eid in lit:
                requests[eid] = studio.zone_requests(tuned, r, eid, level, kelvin, env)
    second = fresh()
    second.owned = env.owned
    # Profiles adjust lamps that are on. In the simulation these are the ones just switched on.
    lit = env.owned
    second.lit = lambda eid, original=second.lit: True if eid in lit else original(eid)
    remembered = memories(fresh())
    found = studio.collect(second, jobs(), remembered, holds, function)
    index = studio.by_light(found)
    lights = []
    for eid in sorted(chosen & (index.keys() | requests.keys())):
        result = arbiter.resolve(eid, [*index.get(eid, ()), *requests.get(eid, ())], clock)
        cmd, by = arbiter.command(result), arbiter.owner(result)
        state = get(eid)
        call = lamps.convert(state, cmd, studio.config["lights"].get(eid)) if cmd else None
        lights.append(dict(id=eid, wanted=cmd, call=dict(service=call[0], data=call[1]) if call else None,
                           by=by and by["name"], cls=by and by["cls"], priority=by and by["priority"], reason=by and by["reason"],
                           sources={k: dict(name=w["by"]["name"], cls=w["by"]["cls"], priority=w["by"]["priority"],
                                            limited=w["limited"]["name"] if w.get("limited") else None)
                                    for k, w in result["winners"].items()},
                           rejected=result["rejected"], offline=engine.state(get, eid) not in ("on", "off")))
    return dict(time=now.isoformat(timespec="minutes"), elevation=second.elevation, azimuth=second.azimuth, dark=second.dark,
                house=sorted(second.house), lights=lights[:500], total=len(lights), zones=zones,
                conflicts=arbiter.ties([r for r in found if r["cls"] != "manual"]),
                functions=[dict(id=f["id"], name=f["name"], type=f["type"], run=f["run"], note=remembered[f["id"]].get("note"),
                                skipped=remembered[f["id"]].get("skipped"),
                                active=any(r["key"].startswith("fn:"+f["id"]) for r in found)) for f in studio.config["functions"]])
