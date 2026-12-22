"""Local inventory and guards for software lights created by this entry."""
from uuid import uuid4

import voluptuous as vol

from . import groups


CREATE = vol.Schema({
    vol.Required("name"): vol.All(str, str.strip, vol.Length(min=1, max=80)),
    vol.Required("mode"): vol.In(("onoff", "brightness", "color_temp", "rgb")),
})


def includes(ids, get, registry=None):
    """Check nested groups as well, even if a branch has a cycle."""
    pending = list(ids)
    seen = set()
    while pending:
        eid = pending.pop()
        if not isinstance(eid, str) or eid in seen:
            continue
        seen.add(eid)
        attrs = getattr(get(eid), "attributes", {})
        if attrs.get("light_captain_virtual"):
            return True
        if registry and getattr(registry.async_get(eid), "platform", None) == "light_captain":
            return True
        children = attrs.get("entity_id")
        if isinstance(children, (list, tuple)):
            pending.extend(children)
    return False


def entity_id(c, item):
    return c.registry.async_get_entity_id("light", "light_captain", item["key"])


def inventory(c):
    items = c.entry.options.get("virtualLights", [])
    return {"virtualLights": [dict(item, entity_id=entity_id(c, item)) for item in items],
            "virtualRevision": groups.revision(items)}


def references(value, eid):
    if isinstance(value, dict):
        return eid in value or any(references(v, eid) for v in value.values())
    if isinstance(value, (list, tuple)):
        return any(references(v, eid) for v in value)
    return value == eid


def update(c, msg):
    """Only explicit admin operations may change this inventory, never backup import."""
    items = list(c.entry.options.get("virtualLights", []))
    if msg["revision"] != groups.revision(items):
        raise ValueError("Leuchten wurden geändert. Bitte neu laden.")
    if ("create" in msg) == ("remove" in msg):
        raise ValueError("Genau eine Aktion auswählen")
    if "create" in msg:
        new = CREATE(msg["create"])
        if any(item["name"].casefold() == new["name"].casefold() for item in items):
            raise ValueError("Dieser Name ist bereits vergeben")
        new["key"] = uuid4().hex
        items.append(new)
        c.add_virtual([new])
    else:
        item = next((i for i in items if i["key"] == msg["remove"]), None)
        if not item or not msg.get("confirmed"):
            raise ValueError("Entfernen einer vorhandenen Leuchte bestätigen")
        eid = entity_id(c, item)
        record = c.registry.async_get(eid) if eid else None
        if (not record or record.config_entry_id != c.entry.entry_id
                or record.platform != "light_captain" or record.unique_id != item["key"]
                or eid != msg.get("entity_id")):
            raise ValueError("Registrierung der Leuchte prüfen und neu laden")
        if any(references(c.entry.options.get(key), eid)
               for key in ("zones", "lightGroups", "lightProfiles", "studio")):
            raise ValueError("Zuerst Zonenzuordnung, Lichtgruppe, Lichtstudio und Leuchtenprofil prüfen")
        for state in c.hass.states.async_all("light"):
            members = getattr(state, "attributes", {}).get("entity_id")
            if isinstance(members, (list, tuple)) and eid in members:
                raise ValueError("Leuchte zuerst aus der HA-Lichtgruppe entfernen")
        c.registry.async_remove(eid)
        items.remove(item)
    c.hass.config_entries.async_update_entry(c.entry, options={**c.entry.options, "virtualLights": items})
