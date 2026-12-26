"""One automation switch and one status sensor per zone, for dashboards, automations and voice control.

Zones have no key of their own. Names and lamps may both change, so the entry option "zoneIds"
keeps one stable key per zone. Entities and their history stay when a zone gets a new name.
"""
from datetime import timedelta
from uuid import uuid4

from homeassistant.core import callback

from . import engine, insights, protection

DOMAIN = "light_captain"
NAME = "Light Captain"
STATES = ("ready", "on", "trial", "paused", "override", "scene", "blocked", "conflict", "fault", "extra_light", "manual")
FAULTS = ("Leuchte nicht erreichbar", "Präsenz unbekannt", "Luxwert fehlt", "Luxwert ungültig", "Fehler", "Gesperrt · Daten fehlen")
BLOCKED = ("Gesperrt", "Ausschalten gesperrt", "Wiedereinschaltsperre", "Regel sperrt", "Abwesen", "Anwesenheitsfreigabe fehlt",
           "Modus pausiert", "Hausmodus pausiert", "Freigabe beendet")
# Rule, scene and profile names belong to the user and stay as they are.
ENGLISH = {
    "Bereit": "Ready", "Automatik pausiert": "Automation paused", "Pause": "paused", "Manuell": "Manual", "Manuelle Pause": "Manual pause",
    "Manuelle Gruppe": "Manual group", "Fehler": "Error", "Pause 60 s": "paused for 60 s", "Leuchte nicht erreichbar": "Light not reachable",
    "Ausschalten wird nachgeholt": "switches off as soon as it is back",
    "Licht bereits belegt": "Light is already on", "Bestehende Automatik aktiv oder unbekannt": "Existing automation active or unknown",
    "Präsenz unbekannt": "Unknown occupancy", "Präsenz aktiv": "Occupied", "Präsenz": "Occupied", "Raum frei": "Room empty", "Alle unterwegs": "Everybody away",
    "Nachlauf": "Switch-off delay", "Nachlauf beendet": "Switch-off delay ended", "Luxwert fehlt": "Lux reading missing",
    "Luxwert ungültig": "Lux reading invalid", "Genug Tageslicht": "Sufficient daylight", "Tageslicht ausreichend": "Sufficient daylight",
    "Abwesend": "Away", "Abwesend oder Status fehlt": "Away or state missing", "Abwesenheit oder Status fehlt": "Away or state missing",
    "Gesperrt": "Blocked", "Daten fehlen": "data missing", "Ausschalten gesperrt": "Switch-off blocked",
    "Wiedereinschaltsperre": "Restart blocked", "Einschaltverzögerung": "Switch-on delay", "Kein aktives Zeitfenster": "No active time window",
    "Freigabe beendet": "Permission ended", "Nachtlicht": "Night light", "Tagesprofil": "Daily profile", "Beschattung": "shading",
    "Konstantlicht": "Constant light", "Rollladen in Bewegung": "Shutter is moving", "Schaltet gleich aus": "Switches off soon",
    "Modus pausiert": "Mode paused", "Hausmodus": "Home mode", "Hausmodus pausiert": "Home mode paused", "Urlaub": "Vacation",
    "Simulation beendet": "Simulation ended", "Regel sperrt Komfortlicht": "Rule blocks comfort lighting",
    "Anwesenheitsfreigabe fehlt": "Presence permission missing", "Warte auf Auslöser": "Waiting for a trigger",
    "Kein passender Auslöser im Zeitfenster": "No matching trigger within the time window", "Heimkehr": "Arrival",
    "Orientierungslicht": "Path lighting", "Heimkehr beendet": "Arrival lighting ended", "Orientierungslicht beendet": "Path lighting ended",
    "Zusatzlicht aktiv": "Extra light active", "Zusatzlicht beendet": "Extra light ended", "Folge pausiert": "Sequence paused",
    "Szene": "Scene", "Nacht": "Night", "Filmabend": "Movie night", "Gäste": "Guests", "Homeoffice": "Home office", "Reinigung": "Cleaning",
    "Licht bleibt aus": "Light stays off", "Szene oder Sonderfunktion aktiv": "Scene or special function active", "Szene beendet": "Scene ended",
}


def match(c):
    """Match stored keys by name first, then by lamps. A zone that changed both is a new one."""
    stored = c.entry.options.get("zoneIds", {})
    free, result = dict(stored), {}
    rows = [(z["name"], insights.key(z)) for z in c.zones]
    found = {}
    for field, part in (("name", 0), ("lights", 1)):
        for row in rows:
            if row not in found and (key := next((k for k, v in free.items() if v[field] == row[part]), None)):
                found[row] = key
                free.pop(key)
    for name, lights in rows:
        result[found.get((name, lights)) or uuid4().hex] = dict(name=name, lights=lights)
    return result


def assign(c):
    result = match(c)
    if result != c.entry.options.get("zoneIds", {}):
        c.hass.config_entries.async_update_entry(c.entry, options={**c.entry.options, "zoneIds": result})
    return {key: index for index, key in enumerate(result)}


def follow(c, create, wanted, add):
    """Keep one platform in step with the zones while running. create(key) builds an entity, wanted(zone) limits them."""
    present = {}

    @callback
    def refresh():
        c.zone_index = index = assign(c)
        for key in [k for k in present if k not in index]:
            remove(c, present.pop(key), key)
        new = [key for key, i in index.items() if key not in present and wanted(c.zones[i])]
        for entity in present.values():
            entity.saved()
        for key in new:
            present[key] = create(key)
        if new:
            add([present[key] for key in new])

    @callback
    def publish():
        for entity in present.values():
            entity.publish()

    c.views.append((refresh, publish))
    refresh()


def device_of(c, key):
    """The device of a zone. Home Assistant 2027.8 drops the lookup without a config entry, older versions only have that one."""
    if find := getattr(c.devices, "async_get_device_by_identifier", None):
        return find((DOMAIN, key), c.entry.entry_id)
    return c.devices.async_get_device(identifiers={(DOMAIN, key)})


def remove(c, entity, key):
    """The zone is gone. Its entity and device leave Home Assistant as well."""
    if entity.registry_entry:
        c.registry.async_remove(entity.entity_id)
    elif entity.hass:
        c.hass.async_create_task(entity.async_remove())
    if device := device_of(c, key):
        c.devices.async_remove_device(device.id)


def room(c, z):
    """The room all lamps of the zone share, only as a proposal for a new device."""
    key = c.room(z)
    area = c.areas.async_get_area(key) if key else None
    return area.name if area else None


class ZoneEntity:
    """Shared part of switch and sensor. The zone is looked up each time, because saving replaces it."""
    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, c, key, kind):
        self.c, self.key = c, key
        self._attr_unique_id = f"zone_{key}_{kind}"
        self._attr_translation_key = "zone_"+kind
        self.name_now = self.zone["name"]
        self._attr_device_info = dict(identifiers={(DOMAIN, key)}, name=self.name_now, manufacturer=NAME, model="Lichtzone",
                                      entry_type="service", configuration_url="homeassistant://light-captain")
        if area := room(c, self.zone):
            self._attr_device_info["suggested_area"] = area

    @property
    def pair(self):
        index = self.c.zone_index.get(self.key)
        return (self.c.zones[index], self.c.runtime[index]) if index is not None else (None, None)

    @property
    def zone(self):
        return self.pair[0]

    def saved(self):
        """After saving. A new zone name reaches the device, a name chosen in Home Assistant stays."""
        if self.zone["name"] != self.name_now:
            self.name_now = self.zone["name"]
            if device := device_of(self.c, self.key):
                self.c.devices.async_update_device(device.id, name=self.name_now)
        self.publish()

    def publish(self):
        if getattr(self, "hass", None) and self.zone:
            self.async_write_ha_state()


def status(c, z, r):
    """One key of STATES. The most important cause wins."""
    reason, studio, clock = r.get("reason", ""), c.studio, c.clock()
    if protection.blocks(z, r, c.hass.states.get):
        return "extra_light"
    if r.get("timeline") or studio and any(studio.taken(e) for e in z["lights"]):
        return "scene"
    if not (z["auto"] or z["trial"]):
        return "manual"
    if r.get("suspended"):
        return "paused"
    if reason.startswith(FAULTS):
        return "fault"
    if clock < r.get("pause", 0):
        return "override"
    if z["trial"]:
        return "trial"
    if r.get("priority") == "Konfliktschutz":
        return "conflict"
    if r.get("owned"):
        return "on"
    if reason == "Licht bereits belegt":
        return "override"
    return "blocked" if reason.startswith(BLOCKED) else "ready"


def words(text, language):
    """The reason as the panel shows it. Fixed parts in English, names unchanged."""
    if not text or not str(language or "").startswith("en"):
        return text
    return " · ".join(ENGLISH.get(part, part) for part in text.split(" · "))


def until(c, r, now):
    """End of a pause as a moment, or None when only a person or an event ends it."""
    hold, rest = r.get("suspended"), r.get("pause", 0)-c.clock()
    if hold:
        if hold["mode"] == "timed":
            return now+timedelta(seconds=hold["until"]-now.timestamp())
        if hold["mode"] == "day":
            return (c.now()+timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
        return None
    return now+timedelta(seconds=rest) if 0 < rest < 30*86400 else None


def details(c, z, r, language):
    info = engine.detail(r.get("tuned", z), r, c.hass.states.get)
    return dict(reason=words(r.get("reason") or "Bereit", language) if z["auto"] or z["trial"] or r.get("reason") else None,
                automation="automatic" if z["auto"] and not z["trial"] else "trial" if z["trial"] else "manual",
                light={True: "on", False: "off"}.get(info["actual"]), brightness=info["target"], color_temp_kelvin=info["kelvin"] or None,
                occupancy=info["presence"], unavailable_lights=info["offline"])
