"""Automation of a zone as a switch. Off is a deliberate pause, exactly like the pause in the panel."""
import asyncio

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory
from homeassistant.exceptions import HomeAssistantError

from . import set_hold, zone_entities


async def async_setup_entry(hass, entry, async_add_entities):
    c = entry.runtime_data
    zone_entities.follow(c, lambda key: ZoneSwitch(c, key), lambda z: z["auto"] or z["trial"], async_add_entities)


class ZoneSwitch(zone_entities.ZoneEntity, SwitchEntity):
    """It never starts automation that was not set up. A zone in simulation stays a simulation."""
    # "All off" in a room must switch lamps, not automation.
    _attr_entity_category = EntityCategory.CONFIG
    _attr_icon = "mdi:lightbulb-auto"

    def __init__(self, c, key):
        super().__init__(c, key, "automation")

    @property
    def available(self):
        z = self.zone
        return bool(z and not self.c.closed and (z["auto"] or z["trial"]))

    @property
    def is_on(self):
        z, r = self.pair
        return bool(z) and not r.get("suspended")

    async def async_turn_off(self, **kwargs):
        await self.apply({"mode": "manual"})

    async def async_turn_on(self, **kwargs):
        await self.apply(None)

    async def apply(self, hold):
        for _ in range(100):
            if not self.c.busy:
                break
            await asyncio.sleep(.05)
        z, r = self.pair
        if self.c.busy or not self.available:
            raise HomeAssistantError("Light Captain is busy or this zone has no automation")
        if not hold:
            # Switching on also ends the pause after manual control.
            r["pause"] = 0
            r.pop("release", None)
        if hold or r.get("suspended"):
            set_hold(self.c, z, r, hold)
        r["paused"] = bool(hold)
        self.c.schedule(0)
        self.c.publish()
