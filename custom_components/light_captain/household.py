"""The light for everybody in the household: use it, but change no settings.

Off until an administrator allows it. Lamps themselves are switched with the ordinary Home Assistant
services, so the rights of each user stay in one place. Settings, rules and Connect releases never leave here.
"""
import voluptuous as vol
from homeassistant.components import websocket_api as ws
from homeassistant.core import callback
from homeassistant.exceptions import Unauthorized, UnknownUser

from . import protection, set_hold, studio_api, studio_config, zone_entities
from . import effects, hold_of, play, register_panel

DOMAIN = "light_captain"
KEY = "household"
NAME = vol.All(str, vol.Length(max=128))
ACTIONS = ("pause", "resume", "preset", "scene", "scene_stop", "home")


def enabled(c):
    return c.entry.options.get(KEY) is True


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
    actions = [k for k in studio_config.HOME_KEYS if studio.home_action(k)["active"]] if may(connection, studio.lights()) else []
    return dict(version=1, enabled=enabled(c), zones=zones, scenes=house, actions=actions)


@ws.websocket_command({vol.Required("type"): "light_captain/household", vol.Optional("language", default="de"): vol.All(str, vol.Length(max=16))})
@callback
def household(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not allowed(c, connection):
        return connection.send_error(msg["id"], "unauthorized", "Die Lichtbedienung ist für diesen Benutzer nicht freigegeben")
    connection.send_result(msg["id"], view(c, connection, msg["language"]))


@ws.websocket_command({vol.Required("type"): "light_captain/household_run", vol.Required("action"): vol.In(ACTIONS),
                       vol.Optional("zone", default=""): NAME, vol.Optional("key", default=""): NAME,
                       vol.Optional("mode", default="timed"): vol.In(("timed", "day", "manual"))})
@ws.async_response
async def household_run(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not allowed(c, connection):
        return connection.send_error(msg["id"], "unauthorized", "Die Lichtbedienung ist für diesen Benutzer nicht freigegeben")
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
        elif action in ("scene", "scene_stop"):
            scene = studio.scene(key)
            if not scene or not scene["expose"] or not may(connection, studio.scene_lights(key)):
                raise ValueError("Szene nicht freigegeben oder entfernt")
            await studio_api.act(studio, "scene_start" if action == "scene" else "scene_stop", key, user=connection.user.id)
        else:
            if not may(connection, studio.lights()):
                raise ValueError("Nicht für alle Leuchten berechtigt")
            await studio_api.act(studio, "home", key, user=connection.user.id)
    except ValueError as err:
        return connection.send_error(msg["id"], "refused", str(err))
    connection.send_result(msg["id"], True)


@ws.websocket_command({vol.Required("type"): "light_captain/household_release", vol.Required("enabled"): bool})
@ws.require_admin
@ws.async_response
async def household_release(hass, connection, msg):
    """The one decision of the administrator. It also shows or hides the entry in the sidebar."""
    c = hass.data.get(DOMAIN)
    if not c or c.closed:
        return connection.send_error(msg["id"], "unloaded", "Light Captain")
    if msg["enabled"] != enabled(c):
        hass.config_entries.async_update_entry(c.entry, options={**c.entry.options, KEY: msg["enabled"]})
        await register_panel(hass, msg["enabled"], replace=True)
    connection.send_result(msg["id"], msg["enabled"])


COMMANDS = (household, household_run, household_release)
