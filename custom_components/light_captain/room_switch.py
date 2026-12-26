"""The automation of a whole room as one switch, for the overview and the room page.

Off is the pause "until resumed" for every zone of the room that switches by itself. The switch marks its own
pauses, so switching on again leaves a zone alone that somebody had paused before. A helper of Home Assistant
that a rule uses as a switch for motion counts as well: while it is off, the room is off.
"""
import asyncio

import voluptuous as vol
from homeassistant.components import websocket_api as ws
from homeassistant.core import Context

from . import engine, insights

DOMAIN = "light_captain"
MARK = "room"
NAMES = vol.All([vol.All(str, vol.Length(min=1, max=80))], vol.Length(min=1, max=500), vol.Unique())


def helpers(z):
    """Helpers that keep this zone dark all day just by being off, such as "Bewegungsmelder Flur"."""
    found = []
    for rule in z["rules"]:
        if (rule["action"] != "block" or rule.get("disabled") or rule["days"] or rule["start"] != rule["end"]
                or any(rule.get(k) for k in ("when", "except", "event", "timing", "targets"))
                or rule["join"] != "any" and len(rule["conditions"]) > 1):
            continue
        found += [c["entity"] for c in rule["conditions"] if "conditions" not in c and not c["attr"]
                  and c["entity"].startswith("input_boolean.") and (c["op"], c["value"]) in (("!=", "on"), ("=", "off"))]
    return list(dict.fromkeys(found))


def closed(z, get):
    return [e for e in helpers(z) if engine.state(get, e) == "off"]


def off(z, r):
    """Switched off on purpose and without an end. A pause that ends by itself is something else."""
    return (r.get("suspended") or {}).get("mode") == "manual"


def view(z, r, get):
    """None for a zone that does not switch by itself."""
    if not z["auto"] or z["trial"]:
        return None
    waiting = closed(z, get)
    return dict(on=not r.get("suspended") and not waiting, helpers=waiting)


async def switch(c, names, active, user=None, may=lambda entities: True, mark=True):
    from . import set_hold
    for _ in range(100):
        if not c.busy:
            break
        await asyncio.sleep(.05)
    pairs = [(z, r) for z, r in zip(c.zones, c.runtime) if z["name"] in names and z["auto"] and not z["trial"]]
    if c.busy or c.closed:
        raise ValueError("Bitte erneut versuchen")
    if not pairs:
        raise ValueError("Keine aktive Zone")
    if not active:
        for z, r in pairs:
            if not off(z, r):
                set_hold(c, z, r, {"mode": "manual", **({MARK: True} if mark else {})})
    else:
        held = [(z, r) for z, r in pairs if r.get("suspended")]
        # Zones somebody paused one by one stay paused, unless nothing else would be switched on.
        back = [(z, r) for z, r in held if r["suspended"].get(MARK)] or (held if len(held) == len(pairs) else [])
        names = {z["name"] for z, _ in back}
        waiting = sorted({e for z, r in pairs if z["name"] in names or not r.get("suspended") for e in closed(z, c.hass.states.get)})
        if waiting:
            if not may(waiting):
                raise ValueError("Der Helfer für diesen Raum ist nicht freigegeben")
            await c.hass.services.async_call("input_boolean", "turn_on", {"entity_id": waiting}, blocking=True, context=Context(user_id=user))
        # The call may have taken a moment. Saving replaces zones and runtime.
        for z, r in zip(c.zones, c.runtime):
            if z["name"] in names and r.get("suspended"):
                # Switching on also ends the pause after manual control.
                r["pause"] = 0
                r.pop("release", None)
                set_hold(c, z, r, None)
    c.schedule(0)
    c.publish()


def carry(zones, old, holds):
    """A zone that is switched off stays off when its lamps change. Pauses are stored by lamps, so follow the name."""
    known = {insights.key(z) for z in old}
    named = {z["name"]: holds.get(insights.key(z)) for z in old}
    result = {}
    for z in zones:
        key = insights.key(z)
        hold = holds.get(key) if key in known else named.get(z["name"])
        if hold and (z["auto"] or z["trial"]):
            result[key] = hold
    return result


@ws.websocket_command({vol.Required("type"): "light_captain/room_automation", vol.Required("zones"): NAMES,
                       vol.Required("active"): bool,
                       # One zone switched on the room page counts as paused by itself, not with its room.
                       vol.Optional("alone", default=False): bool})
@ws.require_admin
@ws.async_response
async def room_automation(hass, connection, msg):
    c = hass.data.get(DOMAIN)
    if not c or c.closed:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    try:
        await switch(c, msg["zones"], msg["active"], connection.user.id, mark=not msg["alone"])
    except ValueError as err:
        return connection.send_error(msg["id"], "refused", str(err))
    connection.send_result(msg["id"], True)


COMMANDS = (room_automation,)
