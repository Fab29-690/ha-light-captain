"""Released studio scenes as ordinary Home Assistant scenes, for dashboards and voice control."""
from homeassistant.components.scene import Scene
from homeassistant.core import callback


async def async_setup_entry(hass, entry, async_add_entities):
    studio = entry.runtime_data.studio
    present = {}

    @callback
    def refresh():
        """Follow the settings while running. Withdrawn scenes leave the registry as well."""
        wanted = {s["id"]: s for s in studio.config["scenes"] if s["expose"]}
        for key in [k for k in present if k not in wanted]:
            entity = present.pop(key)
            if entity.registry_entry:
                studio.c.registry.async_remove(entity.entity_id)
            else:
                hass.async_create_task(entity.async_remove())
        new = []
        for key, scene in wanted.items():
            if key in present:
                present[key].rename(scene["name"])
            else:
                present[key] = StudioScene(studio, scene)
                new.append(present[key])
        if new:
            async_add_entities(new)

    studio.expose = refresh
    refresh()


class StudioScene(Scene):
    _attr_has_entity_name = True

    def __init__(self, studio, scene):
        self.studio, self.key = studio, scene["id"]
        self._attr_unique_id = "studio_"+scene["id"]
        self._attr_name = scene["name"]

    def rename(self, name):
        if name != self._attr_name:
            self._attr_name = name
            if self.hass:
                self.async_write_ha_state()

    async def async_activate(self, **kwargs):
        self.studio.start_scene(self.key, self.studio.c.clock(), getattr(self._context, "user_id", None))
