"""Move a zone from existing automations to Light Captain and back.

Taking over switches the chosen automations off first and starts the zone only when they really are off.
A record keeps exactly what was changed, so the way back restores nothing else. An automation is never
edited or deleted, only switched off and on like in Home Assistant.
"""
import voluptuous as vol
from homeassistant.components import websocket_api as ws
from homeassistant.core import Context

from . import insights, presence, zone_entities

DOMAIN = "light_captain"
KEY = "handover"
AUTOMATION = vol.Match(r"^automation\.[a-z0-9_]+$")
AUTOMATIONS = vol.All([AUTOMATION], vol.Length(max=100), vol.Unique())


def records(c):
    return c.entry.options.get(KEY, {})


def ready(z):
    """Something has to start the light, otherwise nobody would switch it afterwards."""
    return bool(z["presence"] or z["schedule"] or presence.enabled(z))


def keys_of(c):
    """The lasting key of each zone, in order. It survives a new name and other lamps."""
    return list(zone_entities.assign(c))


def view(c):
    """One row per zone, and records whose zone was removed while its automations were still off."""
    # Only reading: a zone without a stored key cannot have a record either.
    keys, stored = list(zone_entities.match(c)), records(c)
    return dict(zones=[dict(key=key, ready=ready(z), record=stored.get(key)) for key, z in zip(keys, c.zones)],
                left=[dict(key=key, record=row) for key, row in stored.items() if key not in keys])


def linked(stored, keys):
    """An automation runs for all its rooms or for none. So zones that share one go back together."""
    found = set(keys)
    while True:
        shared = {a for key in found for a in stored[key]["automations"]}
        more = {key for key, row in stored.items() if shared & set(row["automations"])}-found
        if not more:
            return found
        found |= more


async def switch(c, ids, on, user):
    """Switch automations and make sure that it worked. Otherwise everything is put back."""
    get = c.hass.states.get
    changed = [a for a in ids if get(a).state != ("on" if on else "off")]
    if not changed:
        return []
    async def call(service, entities):
        await c.hass.services.async_call("automation", service, {"entity_id": entities}, blocking=True, context=Context(user_id=user))
    try:
        await call("turn_on" if on else "turn_off", changed)
        missed = [a for a in changed if not get(a) or get(a).state != ("on" if on else "off")]
        if missed:
            raise ValueError(", ".join(missed))
    except Exception as err:
        await undo(call, "turn_off" if on else "turn_on", changed)
        raise ValueError(("Automation lässt sich nicht einschalten" if on else "Automation lässt sich nicht ausschalten")+" · "+str(err)) from err
    return changed


async def undo(call, service, entities):
    try:
        await call(service, entities)
    except Exception:
        from . import LOG
        LOG.exception("Automations could not be put back: %s", ", ".join(entities))


def lit(c, z):
    """Lamps that an automation switched on. Light Captain has to switch them off again later.
    Lamps switched on by a person stay with that person."""
    found = []
    for eid in z["lights"]:
        state = c.hass.states.get(eid)
        if state and state.state == "on" and not state.context.user_id and state.context.parent_id:
            found.append(eid)
    return sorted(found)


def store(c, zones, stored, holds=None):
    options = {**c.entry.options, "zones": zones, KEY: stored}
    if holds is not None:
        options["holds"] = holds
    if not stored:
        options.pop(KEY)
    c.hass.config_entries.async_update_entry(c.entry, options=options)
    c.configure()


async def take(c, rows, user):
    get, revision, keys, index = c.hass.states.get, c.revision, keys_of(c), {z["name"]: z for z in c.zones}
    if not rows or len({row["name"] for row in rows}) != len(rows) or any(row["name"] not in index for row in rows):
        raise ValueError("Zone fehlt")
    for row in rows:
        z = index[row["name"]]
        if not ready(z):
            raise ValueError("Präsenzsensor oder Zeitprogramm fehlt · "+z["name"])
        if set(row["off"]) & set(row["keep"]):
            raise ValueError("Auswahl der Automationen prüfen")
        # Whatever still blocks the zone needs a decision. Otherwise it would wait without anybody noticing.
        open_ = [a for a in z["guard"] if a not in row["off"] and a not in row["keep"] and (not get(a) or get(a).state != "off")]
        if open_:
            raise ValueError("Automation noch aktiv · "+", ".join(open_))
    ids = sorted({a for row in rows for a in row["off"]})
    for a in ids:
        if not get(a) or get(a).state not in ("on", "off"):
            raise ValueError("Automation nicht verfügbar · "+a)
    adopted = {row["name"]: lit(c, index[row["name"]]) for row in rows}
    c.busy = True
    try:
        changed = await switch(c, ids, False, user)
        try:
            if c.closed or c.revision != revision:
                raise ValueError("Zonen wurden zwischenzeitlich geändert. Bitte neu laden.")
            stored, chosen, zones = dict(records(c)), {row["name"]: row for row in rows}, []
            holds = dict(c.entry.options.get("holds", {}))
            # Already switched off for another zone. The way back has to know that this zone depends on it as well.
            held = {*changed, *(a for row in stored.values() for a in row["automations"])}
            for key, z in zip(keys, c.zones):
                row = chosen.get(z["name"])
                if row:
                    z = dict(z)
                    before = stored.get(key) or dict(automations=[], removed=[], mode="trial" if z["trial"] or z["auto"] else "manual")
                    off = [a for a in row["off"] if a in held]
                    stored[key] = dict(name=z["name"], at=c.utc().isoformat(timespec="seconds"), mode=before["mode"],
                                       automations=sorted({*before["automations"], *off}-set(row["keep"])),
                                       removed=sorted({*before["removed"], *(a for a in z["guard"] if a in row["keep"])}-set(row["off"])))
                    # The guard stays: if somebody switches the automation on again, Light Captain waits.
                    z.update(auto=True, trial=False, guard=[*(a for a in z["guard"] if a not in row["keep"]), *(a for a in row["off"] if a not in z["guard"])])
                    holds.pop(insights.key(z), None)
                zones.append(z)
            store(c, zones, stored, holds)
        except Exception:
            if changed:
                await switch(c, changed, True, user)
            raise
        for z, r in zip(c.zones, c.runtime):
            if adopted.get(z["name"]) and not r.get("owned"):
                r["owned"] = adopted[z["name"]]
    finally:
        c.busy = False
    c.schedule(0)
    c.publish()


async def back(c, keys, user):
    """The old automations first. While one of them is on, the guard already keeps Light Captain quiet."""
    get, revision, stored = c.hass.states.get, c.revision, dict(records(c))
    if not keys or any(key not in stored for key in keys):
        raise ValueError("Keine Umstellung gespeichert")
    if linked(stored, keys) != set(keys):
        raise ValueError("Zonen mit derselben Automation gehen gemeinsam zurück. Bitte neu laden.")
    ids = sorted({a for key in keys for a in stored[key]["automations"]})
    present = [a for a in ids if get(a) and get(a).state in ("on", "off")]
    sleeping = [a for a in ids if get(a) and a not in present]
    if sleeping:
        raise ValueError("Automation nicht verfügbar · "+", ".join(sleeping))
    c.busy = True
    try:
        changed = await switch(c, present, True, user)
        try:
            if c.closed or c.revision != revision:
                raise ValueError("Zonen wurden zwischenzeitlich geändert. Bitte neu laden.")
            zones = []
            for key, z in zip(keys_of(c), c.zones):
                if key in keys:
                    row = stored[key]
                    trial = row["mode"] == "trial" and ready(z) and not z["sync"] and z["protectionMode"] != "live"
                    z = {**z, "auto": False, "trial": trial, "guard": [*z["guard"], *(a for a in row["removed"] if a not in z["guard"])]}
                zones.append(z)
            store(c, zones, {k: v for k, v in stored.items() if k not in keys})
        except Exception:
            if changed:
                await switch(c, changed, False, user)
            raise
    finally:
        c.busy = False
    c.schedule(0)
    c.publish()
    return [a for a in ids if a not in present]


async def restore(hass, entry):
    """Light Captain is removed. The automations it switched off must not stay off."""
    ids = sorted({a for row in entry.options.get(KEY, {}).values() for a in row["automations"]
                  if (state := hass.states.get(a)) and state.state == "off"})
    if ids:
        await hass.services.async_call("automation", "turn_on", {"entity_id": ids}, blocking=True)


async def answer(hass, connection, msg, work):
    c = hass.data.get(DOMAIN)
    if not c or c.closed or c.busy:
        return connection.send_error(msg["id"], "busy", "Bitte erneut versuchen")
    if c.revision != msg["revision"]:
        return connection.send_error(msg["id"], "stale", "Zonen wurden zwischenzeitlich geändert. Bitte neu laden.")
    try:
        connection.send_result(msg["id"], await work(c) or [])
    except ValueError as err:
        connection.send_error(msg["id"], "handover", str(err))


@ws.websocket_command({vol.Required("type"): "light_captain/handover_take", vol.Required("revision"): str,
                       vol.Required("zones"): vol.All([{vol.Required("name"): str, vol.Required("off"): AUTOMATIONS,
                                                        vol.Optional("keep", default=list): AUTOMATIONS}], vol.Length(min=1, max=200))})
@ws.require_admin
@ws.async_response
async def handover_take(hass, connection, msg):
    await answer(hass, connection, msg, lambda c: take(c, msg["zones"], connection.user.id))


@ws.websocket_command({vol.Required("type"): "light_captain/handover_back", vol.Required("revision"): str,
                       vol.Required("keys"): vol.All([str], vol.Length(min=1, max=200), vol.Unique())})
@ws.require_admin
@ws.async_response
async def handover_back(hass, connection, msg):
    await answer(hass, connection, msg, lambda c: back(c, msg["keys"], connection.user.id))


COMMANDS = (handover_take, handover_back)
