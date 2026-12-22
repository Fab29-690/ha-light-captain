"""What the light of a zone does right now, and why."""
from homeassistant.components.sensor import SensorDeviceClass, SensorEntity
from homeassistant.const import EntityCategory

from . import zone_entities
from .connect_v3 import utc

ICONS = {"ready": "mdi:lightbulb-auto-outline", "on": "mdi:lightbulb-on", "trial": "mdi:flask-outline", "paused": "mdi:pause-circle-outline",
         "override": "mdi:hand-back-right-outline", "scene": "mdi:palette-outline", "blocked": "mdi:lock-outline",
         "conflict": "mdi:swap-horizontal", "fault": "mdi:alert-circle-outline", "extra_light": "mdi:alarm-light-outline",
         "manual": "mdi:lightbulb-outline"}


async def async_setup_entry(hass, entry, async_add_entities):
    c = entry.runtime_data
    zone_entities.follow(c, lambda key: ZoneStatus(c, key), lambda z: True, async_add_entities)


class ZoneStatus(zone_entities.ZoneEntity, SensorEntity):
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_options = list(zone_entities.STATES)
    # Values that change with every correction do not belong into the database.
    _unrecorded_attributes = frozenset({"brightness", "color_temp_kelvin", "paused_until"})

    def __init__(self, c, key):
        super().__init__(c, key, "status")
        self.pause = (None, None)

    @property
    def available(self):
        return bool(self.zone and not self.c.closed)

    @property
    def native_value(self):
        z, r = self.pair
        return zone_entities.status(self.c, z, r) if z else None

    @property
    def icon(self):
        return ICONS.get(self.native_value)

    @property
    def extra_state_attributes(self):
        z, r = self.pair
        if not z:
            return None
        # Computed once per pause. Otherwise rounding would report a new moment every few seconds.
        mark = (r.get("pause", 0), repr(r.get("suspended")), self.c.clock() < r.get("pause", 0))
        if self.pause[0] != mark:
            moment = zone_entities.until(self.c, r, utc())
            self.pause = (mark, moment.isoformat(timespec="seconds") if moment else None)
        language = getattr(getattr(self.c.hass, "config", None), "language", "de")
        return dict(zone_entities.details(self.c, z, r, language), paused_until=self.pause[1])
