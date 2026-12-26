"""The light for everybody in the household: use it, but change no settings.

Off until an administrator allows it. Lamps themselves are switched with the ordinary Home Assistant
services, so the rights of each user stay in one place. Settings, rules and Connect releases never leave here.

The administrator chooses what the release shows: the plain page, or the overview as it is arranged in the panel,
on request with the analysis. Every reading needs the right of the user to read its source in Home Assistant.
"""
import voluptuous as vol
from homeassistant.components import websocket_api as ws
from homeassistant.core import callback
from homeassistant.exceptions import Unauthorized, UnknownUser

from . import engine, fixtures, insights, protection, room_switch, set_hold, studio_api, studio_config, zone_entities
from . import PAGES, VIEW, effects, hold_of, play, register_panel
from . import household_enabled as enabled, household_view as shown

DOMAIN = "light_captain"
KEY = "household"
DENIED = "Die Lichtbedienung ist für diesen Benutzer nicht freigegeben"
# What the analysis shows about one zone. Names of failed lamps, trial results and learned values stay with administrators.
FIGURES = ("kwh", "cost", "measured", "missing_price", "estimated", "estimated_cost", "counter_kwh", "counter_resets", "seconds", "empty",
           "unoccupied_wh", "months", "periods", "forecast")
NAME = vol.All(str, vol.Length(max=128))
ACTIONS = ("pause", "resume", "preset", "scene", "scene_stop", "home", "shortcut", "automation")


def allowed(c, connection):
    """Administrators may always look, everybody else after the release."""
    return bool(c and not c.closed and (connection.user.is_admin or enabled(c)))


def controls(user, entities, policy="control"):
    """Home Assistant can restrict single users to single entities. That counts here as well."""
    return all(user.permissions.check_entity(e, policy) for e in entities)


def may(connection, entities, policy="control"):
    return controls(connection.user, entities, policy)


async def permit(c, call):
    """The actions follow the same release as the page. Automations run without a user and stay as they are."""
    if not call.context.user_id:
        return
    user = await c.hass.auth.async_get_user(call.context.user_id)
    if user is None:
        raise UnknownUser(context=call.context)
    if user.is_admin:
        return
    if not enabled(c):
        raise Unauthorized(context=call.context)
    studio, data, service = c.studio, call.data, call.service
    scenes, lights = [], set()
    if service in ("activate_scene", "stop_scene"):
        if data.get("scene"):
            scenes = [s for s in studio.config["scenes"] if data["scene"] in (s["id"], s["name"])][:1]
        else:
            lights.update(*(job["frames"] for job in studio.jobs.values()))
    elif service in ("start_function", "stop_function"):
        found = next((f for f in studio.config["functions"] if data["function"] in (f["id"], f["name"])), None)
        lights = {e for target in studio_config.targets(found or {}) for e in studio.expand(target)}
    elif service == "set_activity":
        lights = set(studio.expand(dict(type="area", id=data["area"])))
        running = studio.data["activities"].get(data["area"], {}).get("id")
        used = {a["scene"] for a in studio.config["activities"] if a["area"] == data["area"] and a["scene"]
                and (a["id"] == running or data["activity"] and data["activity"] in (a["id"], a["name"]))}
        for key in used:
            lights |= studio.scene_lights(key)
    elif service == "release_override":
        lights = {data["light"]} if data["light"] else set(studio.overrides)
    else:
        # House states and whole-home actions reach every lamp.
        lights = set(studio.lights())
    for scene in scenes:
        if not scene["expose"]:
            raise ValueError("Szene nicht freigegeben oder entfernt")
        lights |= studio.scene_lights(scene["id"])
    if not controls(user, lights):
        raise ValueError("Nicht für alle Leuchten berechtigt")


def presets(z, connection):
    """Only scenes that switch nothing but lamps. Others ask for a confirmation in the panel of the administrator."""
    return [p for p in z["presets"] if not effects(z, p) and may(connection, [i["id"] for i in p["items"]])]


def quick(studio, connection):
    """Whole-home actions and own quick actions this user may press, without what they do."""
    config, clock = studio.config, studio.c.clock()
    env = studio.env or studio.env_now(clock)
    actions = [k for k in studio_config.HOME_KEYS if studio.home_action(k)["active"]] if may(connection, studio.lights()) else []
    shortcuts = [dict(id=s["id"], name=s["name"], icon=s["icon"], active=studio.shortcut_active(s, env)) for s in config["shortcuts"] if pressable(studio, connection, s)]
    # The keys of other buttons would tell their names or entities.
    known = {"rooms:on", "rooms:off", *("home:"+k for k in actions), *("own:"+s["id"] for s in shortcuts)}
    return dict(actions=actions, shortcuts=shortcuts, quick={k: [key for key in keys if key in known] for k, keys in config["quick"].items()})


def pressable(studio, connection, item):
    """Released by the administrator, and this user may switch everything it reaches."""
    return item["household"] and may(connection, studio.shortcut_lights(item)) and (item["kind"] != "entity" or may(connection, [item["entity"]]))


def view(c, connection, language):
    """Names, lamps and state. No sensors, no rules, no persons, no settings."""
    studio, zones, areas = c.studio, [], {}
    for z, r in zip(c.zones, c.runtime):
        if not may(connection, z["lights"], "read"):
            continue
        area = c.room(z)
        areas.setdefault(area, z["name"])
        entry = c.areas.async_get_area(area) if area and c.areas else None
        info = zone_entities.details(c, z, r, language)
        locked = protection.blocks(z, r, c.hass.states.get)
        moment = zone_entities.until(c, r, c.utc())
        zones.append(dict(
            name=z["name"], area=area, floor=getattr(entry, "floor_id", None), lights=z["lights"],
            status=zone_entities.status(c, z, r), reason=info["reason"], automation=info["automation"],
            paused=bool(r.get("suspended")), minutes=z["pauseMinutes"], until=moment.isoformat() if moment else None,
            control=may(connection, z["lights"]) and not locked,
            scenes=[dict(kind="preset", key=p["name"], name=p["name"], active=False) for p in presets(z, connection)]))
    running = {j["scene"]["id"] for j in studio.jobs.values()}
    house = []
    for scene in studio.config["scenes"]:
        if not scene["expose"] or not may(connection, studio.scene_lights(scene["id"])):
            continue
        row = dict(kind="scene", key=scene["id"], name=scene["name"], active=scene["id"] in running)
        home = next((z for z in zones if scene["area"] and z["name"] == areas.get(scene["area"])), None)
        (home["scenes"] if home else house).append(row)
    # The plain page has no layout of its own, so hidden buttons are left out here.
    found = quick(studio, connection)
    hidden, order = found["quick"]["hidden"], found["quick"]["order"]
    place = lambda key: order.index(key) if key in order else len(order)
    actions = sorted((k for k in found["actions"] if "home:"+k not in hidden), key=lambda k: place("home:"+k))
    shortcuts = sorted((s for s in found["shortcuts"] if "own:"+s["id"] not in hidden), key=lambda s: place("own:"+s["id"]))
    return dict(version=1, enabled=enabled(c), zones=zones, scenes=house, actions=actions, shortcuts=shortcuts)


def overview(c, connection, language, analysis):
    """The start page and the rooms as the administrator arranged them, reduced to what somebody needs to use the light.

    The fields are named as in light_captain/get, so the panel draws both with the same code. Sensors have no names here,
    only a number that tells whether two zones share one."""
    studio, options, get, user = c.studio, c.entry.options, c.hass.states.get, connection.user
    everything, numbers = user.permissions.access_all_entities("read"), {}
    readable = lambda *ids: controls(user, [e for e in ids if e], "read")
    source = lambda eid: f"source{numbers.setdefault(eid, len(numbers)+1)}" if eid and readable(eid) else ""
    now, profiles = c.now(), options.get("lightProfiles", {})
    zones, details, status, stats = [], [], [], []
    for z, r in zip(c.zones, c.runtime):
        if not readable(*z["lights"]):
            continue
        found = engine.detail(r.get("tuned", z), r, get)
        sensors = (z["presence"], *z["extra"], z["alternateSwitch"], z["alternatePresence"])
        info, moment = zone_entities.details(c, z, r, language), zone_entities.until(c, r, c.utc())
        locked, motion = bool(protection.blocks(z, r, get)), room_switch.view(z, r, get)
        zones.append(dict(
            name=z["name"], lights=z["lights"], auto=z["auto"], trial=z["trial"], localArea=z["localArea"], lux=source(z["lux"]), power=source(z["power"]),
            scenes=[e for e in z["scenes"] if readable(e)], protectionMode="live" if locked else "off", dailyWh=z["dailyWh"] if analysis else 0,
            presets=[dict(name=p["name"], items=[{k: i[k] for k in ("id", "level", "color", "kelvin")} for i in p["items"]]) for p in presets(z, connection)]))
        details.append(dict(
            presence=found["presence"] if readable(*sensors) else None,
            lux=found["lux"] if readable(z["lux"], z["secondLux"], z["alternateSwitch"], z["alternateLux"]) else None, watts=found["watts"] if readable(z["power"]) else None,
            motion=motion and dict(on=motion["on"]), protection=dict(blocked=locked), long_running=protection.long_running(z, get, c.utc()),
            suspended=(r.get("suspended") or {}).get("mode"), remaining=max(0, round((moment-c.utc()).total_seconds())) if moment else 0,
            status=zone_entities.status(c, z, r), automation=info["automation"], paused=bool(r.get("suspended")), minutes=z["pauseMinutes"],
            until=moment.isoformat() if moment else None, control=may(connection, z["lights"]) and not locked))
        status.append(info["reason"] or "")
        if analysis:
            model = fixtures.energy_zone(z, profiles)
            report = insights.report(c.stats, model, now) if readable(z["power"], z["energy"], *sensors) else {}
            figures = {k: report[k] for k in FIGURES if k in report}
            guess = engine.model_status(model, profiles, get) if figures else None
            stats.append(dict(figures, model=guess if guess and guess["watts"] is not None else None))
    known = {f"preset:{z['name']}/{p['name']}" for z in zones for p in z["presets"]}
    running = {j["scene"]["id"] for j in studio.jobs.values()}
    offered = [s for s in studio.config["scenes"] if s["expose"] and may(connection, studio.scene_lights(s["id"]))]
    layout = options.get("overview")
    figures = (layout or {}).get("kpis", ())
    lights = [e for e in ids_of(c.hass, "light") if readable(e)]
    return dict(
        page="overview", analysis=analysis, zones=zones, details=details, status=status, stats=stats,
        lightProfiles={e: {k: p[k] for k in ("alias", "icon", "favorite") if k in p} for e, p in profiles.items() if e in lights},
        fixed=[e for e in lights if not may(connection, [e])],
        roomImages=options.get("roomImages", {}), overview=layout,
        roomViews={area: dict(hidden=[k for k in v["hidden"] if visible(k, known, readable)], scenes=[e for e in v["scenes"] if readable(e)])
                   for area, v in options.get("roomViews", {}).items()},
        energyToday=insights.today_energy(c.stats, [fixtures.energy_zone(z, profiles) for z in c.zones], get, now.date())
        if everything and (analysis or "energy" in figures) else None,
        shared=dict(
            scenes=[dict(id=s["id"], name=s["name"], area=s["area"], favorite=s["favorite"], active=s["id"] in running,
                         items=[{k: i.get(k) for k in ("level", "color", "kelvin")} for step in s["steps"] for i in step["items"]][:12]) for s in offered],
            **quick(studio, connection)))


def ids_of(hass, domain):
    states = hass.states
    return states.async_entity_ids(domain) if hasattr(states, "async_entity_ids") else [e for e in states if e.startswith(domain+".")]


def visible(key, known, readable):
    """Hidden entries name a light, a scene, a reading or a scene of a zone. Nobody learns names from them they cannot see anyway."""
    if key.startswith("preset:"):
        return key in known
    return key.startswith("value:") or readable(key)


LANGUAGE = {vol.Optional("language", default="de"): vol.All(str, vol.Length(max=16))}


@ws.websocket_command({vol.Required("type"): "light_captain/household_overview", **LANGUAGE,
                       vol.Optional("view", default="overview"): vol.In(("overview", "analysis"))})
@callback
def household_overview(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not allowed(c, connection):
        return connection.send_error(msg["id"], "unauthorized", DENIED)
    seen = shown(c)
    if seen["page"] != "overview":
        return connection.send_result(msg["id"], dict(page=seen["page"]))
    result = overview(c, connection, msg["language"], seen["analysis"] and msg["view"] == "analysis")
    connection.send_result(msg["id"], dict(result, analysis=seen["analysis"]))


@ws.websocket_command({vol.Required("type"): "light_captain/household_values"})
@ws.async_response
async def household_values(hass, connection, msg):
    """Readings the other Captains share, such as the room temperature. They carry no source, so they need the right to read everything."""
    c = hass.data.get(DOMAIN)
    if not allowed(c, connection):
        return connection.send_error(msg["id"], "unauthorized", DENIED)
    show = shown(c)["page"] == "overview" and c.captain_connect and connection.user.permissions.access_all_entities("read")
    connection.send_result(msg["id"], await c.captain_connect.room_values() if show else {})


@ws.websocket_command({vol.Required("type"): "light_captain/household", **LANGUAGE})
@callback
def household(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not allowed(c, connection):
        return connection.send_error(msg["id"], "unauthorized", DENIED)
    connection.send_result(msg["id"], view(c, connection, msg["language"]))


@ws.websocket_command({vol.Required("type"): "light_captain/household_run", vol.Required("action"): vol.In(ACTIONS),
                       vol.Optional("zone", default=""): NAME, vol.Optional("key", default=""): NAME,
                       vol.Optional("mode", default="timed"): vol.In(("timed", "day", "manual")),
                       vol.Optional("zones", default=list): vol.All([NAME], vol.Length(max=500)), vol.Optional("active", default=True): bool})
@ws.async_response
async def household_run(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not allowed(c, connection):
        return connection.send_error(msg["id"], "unauthorized", DENIED)
    if c.busy:
        return connection.send_error(msg["id"], "busy", "Bitte erneut versuchen")
    action, key, studio = msg["action"], msg["key"], c.studio
    try:
        if action in ("pause", "resume", "preset"):
            z, r = next(((z, r) for z, r in zip(c.zones, c.runtime) if z["name"] == msg["zone"]), (None, None))
            if not z or not may(connection, z["lights"]):
                raise ValueError("Zone fehlt oder ist nicht freigegeben")
            if action == "preset":
                preset = next((p for p in presets(z, connection) if p["name"] == key), None)
                if not preset:
                    raise ValueError("Szene nicht freigegeben oder entfernt")
                await play(c, z, r, preset, connection.user.id)
            else:
                if not (z["auto"] or z["trial"]):
                    raise ValueError("Keine aktive Zone")
                if action == "resume":
                    r["pause"] = 0
                    r.pop("release", None)
                set_hold(c, z, r, hold_of(z, msg["mode"]) if action == "pause" else None)
                c.schedule(0)
                c.publish()
        elif action == "automation":
            found = [z for z in c.zones if z["name"] in msg["zones"]]
            if len(found) != len(set(msg["zones"])) or not all(may(connection, z["lights"]) for z in found):
                raise ValueError("Zone fehlt oder ist nicht freigegeben")
            await room_switch.switch(c, msg["zones"], msg["active"], connection.user.id, lambda entities: may(connection, entities))
        elif action in ("scene", "scene_stop"):
            scene = studio.scene(key)
            if not scene or not scene["expose"] or not may(connection, studio.scene_lights(key)):
                raise ValueError("Szene nicht freigegeben oder entfernt")
            await studio_api.act(studio, "scene_start" if action == "scene" else "scene_stop", key, user=connection.user.id)
        elif action == "shortcut":
            item = next((s for s in studio.config["shortcuts"] if s["id"] == key), None)
            if not item or not pressable(studio, connection, item):
                raise ValueError("Schnellzugriff nicht freigegeben oder entfernt")
            await studio_api.act(studio, "shortcut", key, user=connection.user.id)
        else:
            if not may(connection, studio.lights()):
                raise ValueError("Nicht für alle Leuchten berechtigt")
            await studio_api.act(studio, "home", key, user=connection.user.id)
    except ValueError as err:
        return connection.send_error(msg["id"], "refused", str(err))
    connection.send_result(msg["id"], True)


@ws.websocket_command({vol.Required("type"): "light_captain/household_release", vol.Required("enabled"): bool,
                       vol.Optional("page"): vol.In(PAGES), vol.Optional("analysis"): bool})
@ws.require_admin
@ws.async_response
async def household_release(hass, connection, msg):
    """The decision of the administrator: whether, which page and with or without analysis. It also shows or hides the entry in the sidebar."""
    c = hass.data.get(DOMAIN)
    if not c or c.closed:
        return connection.send_error(msg["id"], "unloaded", "Light Captain")
    changed = msg["enabled"] != enabled(c)
    view = {**shown(c), **{k: msg[k] for k in ("page", "analysis") if k in msg}}
    if changed or view != shown(c):
        hass.config_entries.async_update_entry(c.entry, options={**c.entry.options, KEY: msg["enabled"], VIEW: view})
    if changed:
        await register_panel(hass, msg["enabled"], replace=True)
    connection.send_result(msg["id"], dict(enabled=enabled(c), **shown(c)))


COMMANDS = (household, household_overview, household_values, household_run, household_release)
