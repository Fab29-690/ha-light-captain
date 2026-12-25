"""Panel commands and Home Assistant services of the lighting studio."""
import asyncio
from datetime import datetime, timedelta

import voluptuous as vol
from homeassistant.components import websocket_api as ws
from homeassistant.core import callback

from . import arbiter, builder, circadian, dispatch, engine, functions, groups, health, lamps, library, releases, scenes, simulator, solar, studio_config
from .studio import Env, HOME_NAMES

DOMAIN = "light_captain"
integer = studio_config.integer
KEY = vol.All(str, vol.Length(max=128))


def studio_of(hass):
    c = hass.data.get(DOMAIN)
    return c.studio if c and not c.closed else None


def fail(connection, msg, code, text):
    return connection.send_error(msg["id"], code, str(text))


def readable(err):
    """Schema errors name the place, so a person finds the wrong field."""
    path = " · ".join(str(getattr(p, "schema", p)) for p in getattr(err, "path", []) or [])
    text = getattr(err, "msg", None) or str(err)
    return f"{text} ({path})" if path else text


def runtime(studio):
    """What is going on right now, for the pages of the panel."""
    c, clock = studio.c, studio.c.clock()
    now, notes = c.now(), {}
    for fn in studio.config["functions"]:
        memory = studio.memory.get(fn["id"], {})
        notes[fn["id"]] = dict(active="start" in memory or bool(memory.get("active")) or any("start" in r for r in memory.get("rooms", {}).values()),
                               note=memory.get("note"), skipped=memory.get("skipped"), next=memory.get("next"))
    return dict(
        functions=notes,
        scenes={j["scene"]["id"]: dict(name=j["scene"]["name"], elapsed=round(clock-j["start"]), length=scenes.length(j["scene"])[1],
                                       release=releases.status(j["release"], clock)) for j in studio.jobs.values()},
        overrides={e: dict(holds=sorted(o["holds"]), origin=o["origin"], release=releases.status(o["release"], clock))
                   for e, o in studio.overrides.items()},
        held={e: dict(name=h["name"], cls=h["cls"], priority=h["priority"]) for e, h in studio.held.items()},
        zones={z["name"]: dict(info(r.get("studio", {}), clock), release=releases.status(r["release"], clock) if r.get("release") else None,
                               paused=max(0, round(min(r.get("pause", 0)-clock, 10**7))))
               for z, r in zip(c.zones, c.runtime)},
        house={k: v.get("until") for k, v in studio.data["house"].items()},
        states=sorted(studio.env.house) if studio.env else [],
        activities=studio.data["activities"],
        shortcuts=[s["id"] for s in studio.config["shortcuts"] if studio.shortcut_active(s, studio.env or studio.env_now(clock))],
        preview=round(studio.preview["until"]-clock) if studio.preview else 0,
        recorded={e: len(d) for e, d in studio.data["replay"].items()},
        partners=dict(c.partners.found) if c.partners else {},
        time=now.isoformat(timespec="seconds"),
    )


def info(data, clock):
    result = {k: v for k, v in data.items() if k in ("profile", "lux", "shutter", "ahead")}
    if room := data.get("presence"):
        result["presence"] = dict(phase=room["phase"], rows=room["rows"], state=room["state"],
                                  remaining=round(room["until"]-clock) if room["until"] else None)
    return result


def sun_table(studio, now):
    place, day = studio.place, now.date()
    base = now.replace(hour=0, minute=0, second=0, microsecond=0)
    return dict(sunrise=solar.minute(day, *place, now.tzinfo, True), sunset=solar.minute(day, *place, now.tzinfo, False),
                elevation=[solar.position(base+timedelta(minutes=10*i), *place)[0] for i in range(145)],
                season=solar.season(day, place[0]), located=place != (51.0, 10.0))


@ws.websocket_command({vol.Required("type"): "light_captain/studio", vol.Optional("view", default="full"): vol.In(("full", "runtime", "log"))})
@ws.require_admin
@callback
def get_studio(hass, connection, msg):
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    if msg["view"] == "log":
        return connection.send_result(msg["id"], dict(log=studio.data["log"]))
    result = dict(runtime=runtime(studio), revision=studio.revision)
    if msg["view"] == "full":
        found = studio.lights()
        result.update(
            config=studio.config, problems=studio.problems, defaults=arbiter.PRIORITIES,
            home={k: studio.home_action(k) for k in studio_config.HOME_KEYS},
            sun=sun_table(studio, studio.c.now()), templates=[dict(t) for t in circadian.TEMPLATES], library=library.catalog(),
            lights={e: dict(area=a, **lamps.abilities(hass.states.get(e))) for e, a in found.items()},
            floors=studio.floors(), log=studio.data["log"][:60])
    connection.send_result(msg["id"], result)


def store(studio, config):
    """Write checked settings. Every caller has validated and compared the revision."""
    c = studio.c
    c.hass.config_entries.async_update_entry(c.entry, options={**c.entry.options, studio_config.KEY: config})
    studio.configure()
    c.schedule(0)


@ws.websocket_command({vol.Required("type"): "light_captain/studio_save", vol.Required("revision"): str,
                       vol.Required("changes"): vol.All({vol.In(studio_config.SECTIONS): vol.Any(dict, list)}, vol.Length(min=1))})
@ws.require_admin
@callback
def save_studio(hass, connection, msg):
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    if msg["revision"] != studio.revision:
        return fail(connection, msg, "stale", "Einstellungen wurden inzwischen geändert. Bitte neu laden.")
    try:
        config = studio_config.check(studio_config.SCHEMA({**studio.config, **msg["changes"]}))
    except vol.Invalid as err:
        return fail(connection, msg, "invalid", readable(err))
    except ValueError as err:
        return fail(connection, msg, "invalid", err)
    names = {z["name"] for z in studio.c.zones}
    config["zones"] = {k: v for k, v in config["zones"].items() if k in names}
    store(studio, config)
    connection.send_result(msg["id"], dict(revision=studio.revision))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_import", vol.Required("revision"): str, vol.Required("data"): dict,
                       vol.Optional("sections"): vol.All([vol.In(studio_config.SECTIONS)], vol.Unique()),
                       vol.Optional("merge", default=False): bool, vol.Optional("apply", default=False): bool})
@ws.require_admin
@callback
def import_studio(hass, connection, msg):
    """Check a backup, show what would change and write it only when asked to."""
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    if msg["revision"] != studio.revision:
        return fail(connection, msg, "stale", "Einstellungen wurden inzwischen geändert. Bitte neu laden.")
    try:
        incoming = studio_config.SCHEMA(studio_config.migrate(msg["data"]))
        present = [s for s in studio_config.SECTIONS if s in msg["data"]]
        chosen = [s for s in msg.get("sections", present) if s in present]
        config = {**studio.config}
        for key in chosen:
            new, old = incoming[key], studio.config[key]
            if msg["merge"] and isinstance(new, list):
                ids = {i["id"] for i in new}
                new = [i for i in old if i["id"] not in ids]+new
            elif msg["merge"] and key in ("zones", "lights", "home", "modes"):
                new = {**old, **new}
            config[key] = new
        # Imported functions never start by themselves. A person switches them on again.
        config["functions"] = [f if f in studio.config["functions"] else dict(f, run="off", **({"approved": False} if f["type"] == "alarm" else {}))
                               for f in config["functions"]]
        config = studio_config.check(studio_config.SCHEMA(config))
    except vol.Invalid as err:
        return fail(connection, msg, "invalid", readable(err))
    except ValueError as err:
        return fail(connection, msg, "invalid", err)
    changes = studio_config.difference(studio.config, config)
    known = set(studio.lights()) | set(studio.c.light_index)
    unknown = sorted({t["id"] for t in studio_config.targets(config) if t["type"] == "light" and t["id"] not in known}
                     | {e for g in config["groups"] for e in g["lights"] if e not in known})
    if msg["apply"]:
        store(studio, config)
    connection.send_result(msg["id"], dict(sections=present, changes=changes, unknown=unknown[:50], applied=msg["apply"], revision=studio.revision))


ACTIONS = ("scene_start", "scene_stop", "function_start", "function_stop", "state", "activity", "home", "shortcut", "release", "zone_release", "preview_stop")


async def act(studio, action, key="", *, active=True, area="", hours=None, minutes=None, user=None):
    """One entry for panel and services, so both follow the same rules."""
    clock = studio.c.clock()
    if action == "scene_start":
        studio.start_scene(key, clock, user, minutes=minutes)
    elif action == "scene_stop":
        if key:
            studio.stop_scene(key, clock, "Von Hand beendet")
        else:
            for job in list(studio.jobs.values()):
                studio.stop_scene(job["scene"]["id"], clock, "Von Hand beendet")
    elif action in ("function_start", "function_stop"):
        studio.run_function(key, action == "function_start", clock)
    elif action == "state":
        if key not in ("sleep", "vacation", "guest", "eco"):
            raise ValueError("Unbekannter Hauszustand")
        studio.set_state(key, active, hours)
    elif action == "activity":
        studio.set_activity(area, key, clock, user)
    elif action == "home":
        if key not in HOME_NAMES:
            raise ValueError("Unbekannte Hausaktion")
        return await studio.run_home(key, clock)
    elif action == "shortcut":
        await studio.run_shortcut(key, clock, user)
    elif action == "release":
        studio.release_override(key or None)
    elif action == "zone_release":
        for z, r in zip(studio.c.zones, studio.c.runtime):
            if z["name"] == key:
                r.pop("release", None)
                r["pause"] = 0
                break
        else:
            raise ValueError("Zone fehlt")
    elif action == "preview_stop":
        studio.preview = None
    studio.empty = studio.empty and not studio.data["house"]
    studio.c.schedule(0)
    return True


@ws.websocket_command({vol.Required("type"): "light_captain/studio_run", vol.Required("action"): vol.In(ACTIONS), vol.Optional("key", default=""): KEY,
                       vol.Optional("active", default=True): bool, vol.Optional("area", default=""): KEY,
                       vol.Optional("hours"): integer(1, 720), vol.Optional("minutes"): integer(1, 1440)})
@ws.require_admin
@ws.async_response
async def run_studio(hass, connection, msg):
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    try:
        result = await act(studio, msg["action"], msg["key"], active=msg["active"], area=msg["area"], hours=msg.get("hours"),
                           minutes=msg.get("minutes"), user=connection.user.id)
    except ValueError as err:
        return fail(connection, msg, "refused", err)
    connection.send_result(msg["id"], result)


@ws.websocket_command({vol.Required("type"): "light_captain/studio_preview", vol.Optional("scene"): studio_config.SCENE,
                       vol.Optional("step", default=0): integer(0, 31), vol.Optional("profile"): studio_config.PROFILE,
                       vol.Optional("minute", default=720): integer(0, 1439), vol.Optional("lights", default=list): vol.All([studio_config.LIGHT], vol.Length(max=100)),
                       vol.Optional("seconds", default=60): integer(5, 600)})
@ws.require_admin
@callback
def preview_studio(hass, connection, msg):
    """Show an unsaved draft on real lamps for a short time. The old state always returns."""
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    clock = studio.c.clock()
    env = studio.env_now(clock)
    if "scene" in msg:
        scene = msg["scene"]
        steps = scene["steps"][:msg["step"]+1]
        draft = dict(scene, steps=[dict(s, after=0, items=[dict(i, delay=0, fade=min(2, i["fade"] or 2)) for i in s["items"]]) for s in steps], cycles=1, fade=1)
        values = env.scene_values(draft)
    elif "profile" in msg and msg["lights"]:
        moment = env.now.replace(hour=msg["minute"]//60, minute=msg["minute"] % 60, second=0)
        found = circadian.sample(msg["profile"], moment, studio.place)
        values = {e: dict(on=True, fade=1, **{k: found[k] for k in ("level", "kelvin", "color") if found.get(k)}) for e in msg["lights"]}
    else:
        return fail(connection, msg, "empty", "Leuchten für die Vorschau auswählen")
    values = {e: v for e, v in values.items() if hass.states.get(e)}
    if not values:
        return fail(connection, msg, "empty", "Keine erreichbare Leuchte in der Vorschau")
    studio.preview = dict(values=values, start=clock, until=clock+msg["seconds"])
    studio.empty = False
    studio.c.schedule(0)
    connection.send_result(msg["id"], dict(lights=sorted(values), seconds=msg["seconds"]))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_curve", vol.Required("profile"): studio_config.PROFILE,
                       vol.Optional("date"): vol.Match(r"^\d{4}-\d{2}-\d{2}\Z")})
@ws.require_admin
@callback
def curve_studio(hass, connection, msg):
    """The curve exactly as the engine will use it, for any day of the year."""
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    now = studio.c.now()
    try:
        day = datetime.fromisoformat(msg["date"]).date() if "date" in msg else now.date()
    except ValueError:
        return fail(connection, msg, "date", "Datum prüfen")
    base = now.replace(year=day.year, month=day.month, day=day.day, hour=0, minute=0, second=0, microsecond=0)
    rows = []
    for index in range(97):
        found = circadian.sample(msg["profile"], base.replace(hour=min(23, index//4), minute=59 if index == 96 else index % 4*15), studio.place)
        rows.append([min(1440, index*15), found.get("level"), found.get("kelvin"), found.get("color")])
    connection.send_result(msg["id"], dict(rows=rows, points=[dict(index=i, minute=m) for m, i, _ in circadian.timeline(msg["profile"], day, studio.place, now.tzinfo)],
                                           **sun_table(studio, base)))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_capture", vol.Required("lights"): vol.All([studio_config.LIGHT], vol.Length(min=1, max=200))})
@ws.require_admin
@callback
def capture_studio(hass, connection, msg):
    """Current lamp settings as scene entries."""
    items, missing = [], []
    for eid in msg["lights"]:
        state = hass.states.get(eid)
        if not state or state.state not in ("on", "off"):
            missing.append(eid)
            continue
        found = lamps.read(state) or dict(level=0, kelvin=0, color="")
        items.append(dict(target=dict(type="light", id=eid), level=found["level"], kelvin=found["kelvin"], color=found["color"],
                          effect=found.get("effect", ""), fade=None, delay=0))
    connection.send_result(msg["id"], dict(items=items, missing=missing))


def explain(studio, eid):
    """Why is this lamp the way it is. Facts only, the panel writes the sentences."""
    c, get, clock = studio.c, studio.hass.states.get, studio.c.clock()
    state, pair = get(eid), c.light_index.get(eid)
    env = studio.env_now(clock)
    found = list(studio.index.get(eid, ())) if not studio.empty else []
    zone = None
    if pair:
        z, r = pair
        tuned = r.get("tuned", z)
        if studio.owned(eid) and r.get("level"):
            found += studio.zone_requests(tuned, r, eid, r["level"], r.get("kelvin"), env)
        statuses = [None]*len(z["rules"])
        for index, rule in enumerate(z["rules"]):
            statuses[index] = builder.status(rule, env.now, lambda leaf: engine.matches(leaf, get, engine.optional_lock(z, rule)))
        presence, lux = engine.inputs(tuned, get)
        zone = dict(name=z["name"], auto=z["auto"], trial=z["trial"], owned=studio.owned(eid), reason=r.get("reason"), priority=r.get("priority"),
                    level=r.get("level"), kelvin=r.get("kelvin"), attributes=r.get("attributes", {}), suppressed=r.get("suppressed", []),
                    paused=bool(r.get("suspended")) or clock < r.get("pause", 0), pause=max(0, round(min(r.get("pause", 0)-clock, 10**7))),
                    release=releases.status(r["release"], clock) if r.get("release") else None, presence=presence, lux=lux,
                    sensors=[dict(entity=e, value=s.state if (s := get(e)) else None) for e in dict.fromkeys(
                        x for x in (z["presence"], *z["extra"], z["lux"], z["secondLux"], z["away"], z["mode"], z["holdOff"], *z["guard"]) if x)],
                    rules=[dict(name=rule["name"], status=s, priority=rule["priority"]) for rule, s in zip(z["rules"], statuses)],
                    **{"studio": info(r.get("studio", {}), clock)})
    result = arbiter.resolve(eid, found, clock)
    override, loop, timer = studio.overrides.get(eid), getattr(c.hass, "loop", None), c.timer
    own = [f for f in studio.config["functions"] if eid in functions.lights(studio, list(studio_config.targets(f)))
           or f.get("scene") and eid in studio.scene_lights(f["scene"])]
    assignment = studio.assignment(eid, env)
    names = {eid, zone["name"] if zone else "", *(f["name"] for f in own)}
    return dict(
        id=eid, state=state.state if state else None, now=lamps.read(state), can=lamps.abilities(state) if state else None,
        winners={k: dict(name=w["by"]["name"], cls=w["by"]["cls"], priority=w["by"]["priority"], reason=w["by"]["reason"],
                         scope=w["by"]["scope"], keep=w["value"] is None, limited=w["limited"]["name"] if w.get("limited") else None)
                 for k, w in result["winners"].items()},
        rejected=result["rejected"], held=studio.held.get(eid, {}).get("name"), zone=zone,
        override=dict(holds=sorted(override["holds"]), origin=override["origin"], release=releases.status(override["release"], clock)) if override else None,
        origin=studio.origin(eid, state),
        profile=studio.profile(assignment["profile"])["name"] if assignment and studio.profile(assignment["profile"]) else None,
        functions=[dict(name=f["name"], type=f["type"], run=f["run"], note=studio.memory.get(f["id"], {}).get("note"),
                        skipped=studio.memory.get(f["id"], {}).get("skipped")) for f in own],
        next=round(max(0, timer.when()-loop.time())) if timer and loop else 10,
        sun=dict(elevation=env.elevation, azimuth=env.azimuth), house=sorted(env.house),
        history=[row for row in studio.data["log"] if eid in row["lights"] or row["name"] in names][:12])


@ws.websocket_command({vol.Required("type"): "light_captain/studio_explain", vol.Required("entity_id"): studio_config.LIGHT})
@ws.require_admin
@callback
def explain_studio(hass, connection, msg):
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    connection.send_result(msg["id"], explain(studio, msg["entity_id"]))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_simulate", vol.Optional("date"): vol.Match(r"^\d{4}-\d{2}-\d{2}\Z"),
                       vol.Optional("time"): studio_config.CLOCK, vol.Optional("elevation"): integer(-90, 90),
                       vol.Optional("assume", default=dict): vol.All({studio_config.ENTITY: vol.All(str, vol.Length(min=1, max=120))}, vol.Length(max=64)),
                       vol.Optional("house"): vol.All([vol.In(circadian.STATES)], vol.Unique()), vol.Optional("home"): vol.Any(None, bool),
                       vol.Optional("activities"): {KEY: KEY}, vol.Optional("scene", default=""): KEY, vol.Optional("function", default=""): KEY,
                       vol.Optional("offline", default=list): [studio_config.LIGHT], vol.Optional("manual", default=list): [studio_config.LIGHT],
                       vol.Optional("dark", default=True): bool, vol.Optional("target"): studio_config.TARGET})
@ws.require_admin
@callback
def simulate_studio(hass, connection, msg):
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    now = studio.c.now()
    try:
        if "date" in msg:
            day = datetime.fromisoformat(msg["date"])
            now = now.replace(year=day.year, month=day.month, day=day.day)
    except ValueError:
        return fail(connection, msg, "date", "Datum prüfen")
    if "time" in msg:
        hour, minute = map(int, msg["time"].split(":"))
        now = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    result = simulator.run(studio, Env, now, studio.c.clock(), assume=msg["assume"], elevation=msg.get("elevation"),
                           house=msg.get("house", ()), home=msg.get("home"), activities=msg.get("activities", {}), scene=msg["scene"],
                           function=msg["function"], offline=msg["offline"], manual=msg["manual"], dark=msg["dark"], target=msg.get("target"))
    connection.send_result(msg["id"], result)


@ws.websocket_command({vol.Required("type"): "light_captain/studio_check"})
@ws.require_admin
@callback
def check_studio(hass, connection, msg):
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    connection.send_result(msg["id"], health.everything(studio, studio.c.now()))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_energy", vol.Optional("month"): vol.Match(r"^\d{4}-\d{2}\Z")})
@ws.require_admin
@callback
def energy_studio(hass, connection, msg):
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    now, data = studio.c.now(), studio.data["lamps"]
    prices = {e: z["price"] for z in studio.c.zones for e in z["lights"] if z["price"]}
    month = msg.get("month", now.date().isoformat()[:7])
    rows = lamps.report(data, month)
    for row in rows:
        price = prices.get(row["id"])
        row["cost"] = round(row["kwh"]*price/100, 2) if row["kwh"] and price else None
    connection.send_result(msg["id"], dict(month=month, rows=rows, reference=studio.config["health"]["reference"],
                                           months=sorted({m for e in data.values() for m in e.get("months", {})}, reverse=True)))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_calibrate", vol.Required("zone"): KEY, vol.Optional("settle", default=20): integer(5, 60)})
@ws.require_admin
@ws.async_response
async def calibrate_studio(hass, connection, msg):
    """Measure how much light the own lamps add at the sensor. Lamps return to their state."""
    studio = studio_of(hass)
    pair = next(((z, r) for z, r in zip(studio.c.zones, studio.c.runtime) if z["name"] == msg["zone"]), None) if studio else None
    if not pair:
        return fail(connection, msg, "missing", "Zone fehlt")
    if studio.preview:
        return fail(connection, msg, "busy", "Eine Vorschau läuft noch")
    z, cfg = pair[0], studio.config["zones"].get(msg["zone"], {}).get("lux") or studio_config.ZONE_LUX({})
    fallback = [dict(entity=e, weight=100) for e in (z["lux"], z["secondLux"]) if e]
    from . import sensing
    read = lambda: sensing.lux(cfg, fallback, hass.states.get)[0]
    if read() is None:
        return fail(connection, msg, "sensor", "Helligkeitssensor liefert keinen Wert")
    values = []
    try:
        for level in (0, 100):
            clock = studio.c.clock()
            studio.preview = mine = dict(values={e: dict(on=bool(level), level=level, fade=0) for e in z["lights"]}, start=clock, until=clock+120)
            studio.empty = False
            studio.c.schedule(0)
            await asyncio.sleep(msg["settle"])
            if studio.preview is not mine or studio.c.closed:
                return fail(connection, msg, "stopped", "Abgebrochen, weil das Licht bedient wurde")
            values.append(read())
    finally:
        studio.preview = None
        studio.c.schedule(0)
    if None in values or values[1]-values[0] < 3:
        return fail(connection, msg, "range", "Der Sensor bemerkt die Leuchten kaum. Bitte bei wenig Tageslicht wiederholen oder den Sensor versetzen.")
    connection.send_result(msg["id"], dict(off=round(values[0], 1), full=round(values[1], 1), contribution=round(values[1]-values[0], 1)))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_draft", vol.Required("template"): KEY, vol.Required("values"): dict})
@ws.require_admin
@callback
def draft_studio(hass, connection, msg):
    """Fill a ready-made template and check it. Nothing is stored or started here."""
    studio = studio_of(hass)
    if not studio:
        return fail(connection, msg, "unloaded", "Nicht geladen")
    try:
        changes = library.build(msg["template"], msg["values"], studio.config)
        config = studio_config.check(studio_config.SCHEMA({**studio.config, **changes}))
    except vol.Invalid as err:
        return fail(connection, msg, "invalid", readable(err))
    except ValueError as err:
        return fail(connection, msg, "invalid", err)
    connection.send_result(msg["id"], dict(changes={k: config[k] for k in changes}, summary=studio_config.difference(studio.config, config)))


@ws.websocket_command({vol.Required("type"): "light_captain/studio_scenes"})
@callback
def shared_scenes(hass, connection, msg):
    """Released scenes for other Captains. Only names, rooms and lamp values, no rules or persons.

    Other users get them once the household may use the light. Scenes start with scene.turn_on as before."""
    studio = studio_of(hass)
    if not connection.user.is_admin and not (studio and studio.c.entry.options.get("household") is True):
        return fail(connection, msg, "unauthorized", "Die Lichtbedienung ist für diesen Benutzer nicht freigegeben")
    connection.send_result(msg["id"], studio.c.captain_connect.get_lighting() if studio and studio.c.captain_connect else dict(version=1, rooms=[], scenes=[]))


COMMANDS = (get_studio, save_studio, import_studio, run_studio, preview_studio, curve_studio, capture_studio, explain_studio, simulate_studio,
            check_studio, energy_studio, calibrate_studio, draft_studio, shared_scenes)

NAME = vol.All(str, vol.Length(min=1, max=128))
SERVICES = {
    "activate_scene": {vol.Required("scene"): NAME, vol.Optional("minutes"): vol.All(vol.Coerce(int), vol.Range(min=1, max=1440))},
    "stop_scene": {vol.Optional("scene", default=""): vol.All(str, vol.Length(max=128))},
    "start_function": {vol.Required("function"): NAME},
    "stop_function": {vol.Required("function"): NAME},
    "set_house_state": {vol.Required("state"): vol.In(("sleep", "vacation", "guest", "eco")), vol.Required("active"): bool,
                        vol.Optional("hours"): vol.All(vol.Coerce(int), vol.Range(min=1, max=720))},
    "set_activity": {vol.Required("area"): NAME, vol.Optional("activity", default=""): vol.All(str, vol.Length(max=128))},
    "home_action": {vol.Required("action"): vol.In(studio_config.HOME_KEYS)},
    "release_override": {vol.Optional("light", default=""): vol.All(str, vol.Length(max=128))},
}


def find(items, text, what):
    """Accept the key or the visible name, because people write names in automations."""
    found = next((i for i in items if text in (i["id"], i["name"])), None)
    if not found:
        raise ValueError(f"{what} nicht gefunden · {text}")
    return found["id"]


async def handle(hass, call):
    from homeassistant.exceptions import ServiceValidationError
    from . import household
    studio = studio_of(hass)
    data, user = call.data, getattr(call.context, "user_id", None)
    try:
        if not studio:
            raise ValueError("Light Captain ist nicht geladen")
        await household.permit(studio.c, call)
        config = studio.config
        if call.service == "activate_scene":
            await act(studio, "scene_start", find(config["scenes"], data["scene"], "Szene"), minutes=data.get("minutes"), user=user)
        elif call.service == "stop_scene":
            await act(studio, "scene_stop", find(config["scenes"], data["scene"], "Szene") if data["scene"] else "")
        elif call.service in ("start_function", "stop_function"):
            key = find(config["functions"], data["function"], "Sonderfunktion")
            await act(studio, "function_start" if call.service == "start_function" else "function_stop", key)
        elif call.service == "set_house_state":
            await act(studio, "state", data["state"], active=data["active"], hours=data.get("hours"))
        elif call.service == "set_activity":
            items = [a for a in config["activities"] if a["area"] == data["area"]]
            await act(studio, "activity", find(items, data["activity"], "Aktivität") if data["activity"] else "", area=data["area"], user=user)
        elif call.service == "home_action":
            await act(studio, "home", data["action"])
        else:
            await act(studio, "release", data["light"])
    except ValueError as err:
        raise ServiceValidationError(str(err)) from err


def register(hass):
    for command in COMMANDS:
        ws.async_register_command(hass, command)

    async def service(call):
        await handle(hass, call)
    for name, schema in SERVICES.items():
        hass.services.async_register(DOMAIN, name, service, schema=vol.Schema(schema))
