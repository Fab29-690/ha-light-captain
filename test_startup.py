"""Start, run, restart and unload the whole integration against a strict double of Home Assistant.

The double insists on the rules that a loose mock would hide: event listeners must be
callbacks or coroutines, stored data must be JSON, every listener must be released.
"""
import asyncio
from inspect import iscoroutinefunction
import json
from types import SimpleNamespace as NS

from fake_home import DIM, TIME, WHITE, Context, Home, area, light as lamp, lc, stub, zone

DISK = {}


class Store:
    def __init__(self, hass, version, key):
        self.key = key

    async def async_load(self):
        return json.loads(DISK[self.key]) if self.key in DISK else None

    async def async_save(self, data):
        DISK[self.key] = json.dumps(data)

    def async_delay_save(self, data, delay=0):
        DISK[self.key] = json.dumps(data())

    async def async_remove(self):
        DISK.pop(self.key, None)


class Bus:
    def __init__(self):
        self.listeners, self.fired = [], []

    def async_listen(self, name, listener):
        assert getattr(listener, "_hass_callback", False) or iscoroutinefunction(listener), f"{listener} would run in a thread"
        row = (name, listener)
        self.listeners.append(row)
        return lambda: self.listeners.remove(row)

    def async_fire(self, name, data=None):
        json.dumps(data)
        self.fired.append(name)
        for key, listener in list(self.listeners):
            if key == name:
                listener(NS(event_type=name, data=data or {}))

    def track(self, hass, ids, listener):
        assert ids and not isinstance(ids, str)
        return self.async_listen("state", listener)


async def start(home, options):
    hass, bus, unload = home.hass, Bus(), []
    hass.bus, hass.loop, hass.is_running = bus, asyncio.get_running_loop(), False
    hass.async_create_task = asyncio.ensure_future
    entry = NS(options=options, entry_id="entry", state="loaded", domain="light_captain", async_on_unload=unload.append)
    platforms = {}

    async def forward(config, names):
        for name in names:
            module = __import__(f"custom_components.light_captain.{name}", fromlist=["x"])
            await module.async_setup_entry(hass, config, lambda new, name=name: platforms.setdefault(name, []).extend(new))

    async def unload_platforms(config, names):
        assert set(names) == {"light", "scene", "sensor", "switch"}
        return True
    hass.config_entries = NS(async_update_entry=lambda e, options: setattr(e, "options", options), async_entries=lambda *a: [entry],
                             async_forward_entry_setups=forward, async_unload_platforms=unload_platforms)
    lc.async_track_state_change_event = bus.track
    __import__("custom_components.light_captain.studio", fromlist=["x"]).async_track_state_change_event = bus.track
    __import__("custom_components.light_captain.connect_v3", fromlist=["x"]).async_track_state_change_event = bus.track
    assert await lc.async_setup_entry(hass, entry)
    home.c = entry.runtime_data
    home.studio = home.c.studio
    return entry, bus, unload, platforms


async def stop(home, entry, bus, unload):
    assert await lc.async_unload_entry(home.hass, entry)
    for cancel in unload:
        cancel()
    assert not bus.listeners, f"left behind: {bus.listeners}"
    assert home.c.closed


async def test():
    lamps = {"light.sofa": ("living", WHITE), "light.hall": ("hall", DIM)}
    studio = dict(
        scenes=[dict(id="abend", name="Abend", expose=True, steps=[dict(items=[dict(target=lamp("light.sofa"), level=30, kelvin=2400)])])],
        profiles=[dict(id="tag", name="Tag", points=[dict(anchor="time", value=0, level=50, kelvin=2700)])],
        assignments=[dict(id="a", profile="tag", target=area("living"), active=True)],
        functions=[dict(id="putzen", name="Putzen", type="cleaning", run="live", targets=[area("hall")]),
                   dict(id="klingel", name="Klingel", type="notify", run="live", targets=[area("hall")], event="doorbell_pressed", quiet=False),
                   dict(id="urlaub", name="Urlaub", type="replay", run="live", targets=[area("living")])])
    home = Home(lamps, sensors={"binary_sensor.hall": "off"})
    registry = NS(async_get=lambda e: NS(area_id=home.areas.get(e), device_id=None, hidden_by=None) if e in home.areas else None,
                  async_get_entity_id=lambda *a: None, async_get_device=lambda **kw: None, async_remove=lambda e: None, async_get_area=lambda a: NS(id=a, name=a, floor_id=None),
                  async_get_floor=lambda f: None, entities={}, devices={}, async_list_areas=lambda: [], async_list_floors=lambda: [])
    stub("homeassistant.helpers.storage", Store=Store)
    for name in ("entity", "device", "area", "floor"):
        stub(f"homeassistant.helpers.{name}_registry", async_get=lambda hass: registry)
    stub("homeassistant.components.light", LightEntity=type("LightEntity", (), {}), ColorMode=NS(ONOFF="onoff", BRIGHTNESS="brightness", COLOR_TEMP="color_temp", RGB="rgb"))
    stub("homeassistant.components.sensor", SensorEntity=type("SensorEntity", (), {}), SensorDeviceClass=NS(ENUM="enum"))
    stub("homeassistant.components.switch", SwitchEntity=type("SwitchEntity", (), {}))
    stub("homeassistant.exceptions", HomeAssistantError=type("HomeAssistantError", (Exception,), {}))
    stub("homeassistant.const", EntityCategory=NS(CONFIG="config", DIAGNOSTIC="diagnostic"))

    async def nothing(*a, **kw):
        pass
    lc.panel_custom = NS(async_register_panel=nothing)
    lc.frontend = NS(async_remove_panel=lambda *a: None)
    lc.async_track_time_interval = lambda *a: lambda: None
    exchange = __import__("custom_components.light_captain.captain_exchange", fromlist=["x"])
    exchange.async_track_time_interval = lambda *a: lambda: None

    # An empty installation starts, runs and stops without touching a lamp
    entry, bus, unload, platforms = await start(home, {})
    assert not platforms.get("scene") and not platforms.get("switch") and not platforms.get("sensor")
    await home.tick(30)
    await stop(home, entry, bus, unload)
    assert not home.calls

    # A full one starts, reacts to bus events and offers its scene
    options = {"zones": [zone("Flur", ["light.hall"], presence="binary_sensor.hall", auto=True)], "studio": studio}
    entry, bus, unload, platforms = await start(home, options)
    assert [e._attr_name for e in platforms["scene"]] == ["Abend"]
    assert [e.is_on for e in platforms["switch"]] == [True] and [e.native_value for e in platforms["sensor"]] == ["ready"]
    for name in ("area_registry_updated", "homeassistant_started", "captain_connect_updated"):
        bus.async_fire(name, {})
    await home.tick(10)
    assert not home.calls, home.calls
    entity = platforms["scene"][0]
    entity._context = Context(user_id="person")
    await entity.async_activate()
    await home.tick(1)
    assert home.level("light.sofa") == 30
    bus.async_fire("doorbell_pressed", {})
    await home.tick(1)
    assert home.level("light.hall") == 60
    home.studio.run_function("putzen", True, TIME.tick)
    home.studio.set_state("sleep", True)
    await home.tick(130)
    assert home.level("light.hall") == 100
    await stop(home, entry, bus, unload)

    # After a restart nothing continues, only the house state is known again
    home.calls.clear()
    entry, bus, unload, platforms = await start(home, entry.options)
    await home.tick(120, 10)
    assert not home.studio.jobs and "sleep" in home.studio.data["house"]
    # The profile may adjust the lamp that is still on. Nothing else is sent.
    assert {c[2]["entity_id"] for c in home.calls} <= {"light.sofa"} and home.level("light.sofa") == 50, home.calls
    assert home.studio.data["log"]
    await stop(home, entry, bus, unload)

    # Without a readable store the integration still starts
    DISK["light_captain.studio.entry"] = json.dumps([1, 2])
    entry, bus, unload, platforms = await start(home, entry.options)
    await home.tick(10)
    await stop(home, entry, bus, unload)
    print("startup ok")


asyncio.run(test())
