"""Opt-in software lamps. No forwarding to a physical device or service."""
from homeassistant.components.light import ColorMode, LightEntity
from homeassistant.core import callback


async def async_setup_entry(hass, entry, async_add_entities):
    """Keep the same platform for startup and lights added from the panel."""
    controller = entry.runtime_data

    @callback
    def add(items):
        async_add_entities([VirtualLight(item) for item in items])

    controller.add_virtual = add
    if items := entry.options.get("virtualLights"):
        add(items)


class VirtualLight(LightEntity):
    """An HA light with volatile state and a persistent registry identity."""

    _attr_should_poll = False
    _attr_has_entity_name = True
    _attr_is_on = False
    _attr_extra_state_attributes = {"light_captain_virtual": True}

    def __init__(self, item):
        self._attr_unique_id = item["key"]
        self._attr_name = item["name"]
        mode = ColorMode(item["mode"])
        self._attr_supported_color_modes = {mode}
        self._attr_color_mode = mode
        if mode != ColorMode.ONOFF:
            self._attr_brightness = 255
        if mode == ColorMode.RGB:
            self._attr_rgb_color = (255, 255, 255)
        if mode == ColorMode.COLOR_TEMP:
            self._attr_min_color_temp_kelvin = 2000
            self._attr_max_color_temp_kelvin = 6500
            self._attr_color_temp_kelvin = 3000

    async def async_turn_on(self, **kwargs):
        mode = self._attr_color_mode
        if mode != ColorMode.ONOFF and "brightness" in kwargs:
            self._attr_brightness = max(1, min(255, kwargs["brightness"]))
        if mode == ColorMode.RGB and "rgb_color" in kwargs:
            self._attr_rgb_color = tuple(kwargs["rgb_color"])
        if mode == ColorMode.COLOR_TEMP and "color_temp_kelvin" in kwargs:
            self._attr_color_temp_kelvin = max(self._attr_min_color_temp_kelvin,
                min(self._attr_max_color_temp_kelvin, kwargs["color_temp_kelvin"]))
        self._attr_is_on = True
        self.async_write_ha_state()

    async def async_turn_off(self, **kwargs):
        self._attr_is_on = False
        self.async_write_ha_state()
