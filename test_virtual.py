"""HA light platform lifecycle and local-only inventory with synthetic entities."""
import asyncio
from enum import StrEnum
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

from test_controller import lc, stub


class ColorMode(StrEnum):
    ONOFF = "onoff"
    BRIGHTNESS = "brightness"
    COLOR_TEMP = "color_temp"
    RGB = "rgb"


class Entity:
    writes = 0

    def async_write_ha_state(self):
        self.writes += 1


class States(dict):
    def async_all(self, domain):
        return [s for k, s in self.items() if k.startswith(domain+".")]


stub("homeassistant.components.light", LightEntity=Entity, ColorMode=ColorMode)
from custom_components.light_captain import light


async def test():
    states, records, current = States(), {}, {}
    registry = NS(async_get_entity_id=lambda domain, platform, key: current.get(key),
                  async_get=records.get, async_remove=Mock(side_effect=records.pop))
    entry = NS(entry_id="local", options={"zones": [], "lightGroups": []})
    manager = NS(async_update_entry=lambda e, options: setattr(e, "options", options),
                 async_unload_platforms=AsyncMock(return_value=False))
    hass = NS(states=states, config_entries=manager, services=NS(async_call=AsyncMock()),
              config=NS(components=set()), data={})
    c = entry.runtime_data = hass.data[lc.DOMAIN] = lc.Controller(hass,entry)
    c.registry = registry
    c.store = NS(async_save=AsyncMock())
    c.captain_connect = Mock()
    conn, added = Mock(), []
    await light.async_setup_entry(hass,entry,added.extend)
    assert not added and not lc.virtual.inventory(c)["virtualLights"]
    first = lc.virtual.inventory(c)["virtualRevision"]

    def send(ok=True, **kwargs):
        conn.reset_mock()
        msg = dict(id=1, revision=lc.virtual.inventory(c)["virtualRevision"])
        lc.virtual_light(hass,conn,{**msg, **kwargs})
        assert conn.send_result.called == ok and conn.send_error.called != ok, conn.mock_calls

    send(False, create=dict(name=" ",mode="rgb"))
    send(False, create=dict(name="Unsupported",mode="unknown"))
    send(False, create=dict(name="Remote",mode="rgb",target="switch.other"))
    for mode in ("onoff","brightness","color_temp","rgb","onoff"):
        i = len(added)
        send(create=dict(name=f"Sample {i}",mode=mode))
        lamp = added[-1]
        assert lamp._attr_supported_color_modes == {ColorMode(mode)}
        assert not lamp._attr_is_on and lamp._attr_extra_state_attributes["light_captain_virtual"]
        await lamp.async_turn_on(brightness=112, rgb_color=[30,55,80], color_temp_kelvin=9000)
        assert lamp._attr_is_on and lamp.writes == 1
        assert getattr(lamp,"_attr_brightness",None) == (None if mode=="onoff" else 112)
        assert getattr(lamp,"_attr_rgb_color",None) == ((30,55,80) if mode=="rgb" else None)
        assert getattr(lamp,"_attr_color_temp_kelvin",None) == (6500 if mode=="color_temp" else None)
        await lamp.async_turn_off()
        assert not lamp._attr_is_on and lamp.writes == 2
        key = lamp._attr_unique_id
        eid = current[key] = f"light.other_{i}"
        states[eid] = NS(state="on",attributes=lamp._attr_extra_state_attributes)
        records[eid] = NS(unique_id=key,platform=lc.DOMAIN,config_entry_id=entry.entry_id)

    assert len(added)==len(current)==5
    send(False, create=dict(name=" sample 0 ",mode="rgb"))
    send(False, revision=first, create=dict(name="Fresh",mode="rgb"))
    await added[0].async_turn_on()
    restarted = []
    await light.async_setup_entry(hass,entry,restarted.extend)
    assert [l._attr_unique_id for l in restarted] == list(current)
    assert not any(l._attr_is_on for l in restarted)
    assert lc.virtual.inventory(c)["virtualLights"][-1]["entity_id"] == eid
    assert not await lc.async_unload_entry(hass,entry) and not c.busy and not c.closed
    msg = dict(remove=key, entity_id=eid, confirmed=True)
    send(False, remove=key,entity_id=eid)
    send(False, **{**msg,"entity_id":"light.external"})
    records[eid].config_entry_id = "foreign"
    send(False, **msg)
    records[eid].config_entry_id = entry.entry_id
    for option,value in (("lightGroups",[dict(lights=[eid])]),("lightProfiles",{eid:{}}),
                         ("zones",[dict(lights=[],holdOff=eid)])):
        entry.options[option] = value
        send(False,**msg)
        del entry.options[option]
    states["light.group"] = NS(state="on",attributes={"entity_id":[eid]})
    send(False, **msg)
    z = lc.ZONE(dict(name="Test",lights=["light.group"],presence="",lux="",away="",cover="",
                    climate="",scenes=[],share=True,shareV3=True,auto=False,level=80,low=5,
                    night=False,threshold=100,delay=30,watts=10))
    conn.reset_mock()
    lc.save(hass,conn,dict(id=1,zones=[z]))
    assert conn.send_error.call_args.args[1] == "virtual"
    c.zones,c.runtime = [z],[{}]
    lc.connect(hass,conn,dict(id=2))
    assert not conn.send_result.call_args.args[1]["zones"]
    assert not lc.CaptainConnect(c,[registry]*4,"test").get_snapshot()["rooms"]
    z["lights"]=[eid]
    saved = states.pop(eid)
    lc.connect(hass,conn,dict(id=3))
    assert not conn.send_result.call_args.args[1]["zones"]
    assert not lc.CaptainConnect(c,[registry]*4,"test").get_snapshot()["rooms"]
    z["control"] = True
    z["presets"] = [dict(name="Example",items=[],privacy=False,heatZone="",profile="",fade=0)]
    conn.reset_mock()
    await lc.run(hass,conn,dict(id=4,zone=z["name"],preset="Example",remote=True,confirmed=[]))
    conn.send_error.assert_called_once()
    states[eid] = saved
    assert lc.engine.estimate(z,states.get) is None
    assert lc.engine.model_status(z,{},states.get)["virtual"]
    c.zones,c.runtime = [],[]
    del states["light.group"]
    registry.async_remove.assert_not_called()
    send(**msg)
    registry.async_remove.assert_called_once_with(eid)
    assert len(entry.options["virtualLights"]) == 4
    send(False,**msg)
    manager.async_unload_platforms.return_value = True
    lc.frontend = Mock()
    assert await lc.async_unload_entry(hass,entry) and c.closed and lc.DOMAIN not in hass.data
    manager.async_unload_platforms.assert_awaited_with(entry,["light","scene","sensor","switch"])
    hass.services.async_call.assert_not_called()
    await lifecycle(hass,entry)
    print("Virtual light modes, startup, removal guards, isolation and unload passed")


async def lifecycle(hass, entry):
    """Run the integration's own entry hooks and platform forwarding with HA doubles."""
    store = NS(async_load=AsyncMock(return_value={}),async_save=AsyncMock())
    stub("homeassistant.helpers.storage",Store=Mock(return_value=store))
    for domain in ("entity","area","device","floor"):
        stub("homeassistant.helpers."+domain+"_registry",async_get=Mock())
    lc.panel_custom = NS(async_register_panel=AsyncMock())
    lc.async_track_time_interval = Mock()
    hass.bus = Mock()
    hass.loop = asyncio.get_running_loop()
    entry.async_on_unload = Mock()
    manager = hass.config_entries
    manager.async_forward_entry_setups = AsyncMock(side_effect=RuntimeError("setup failed"))
    try:
        await lc.async_setup_entry(hass,entry)
    except RuntimeError as err:
        assert str(err) == "setup failed"
    else:
        raise AssertionError("Setup failure not propagated")
    assert entry.runtime_data.closed and lc.DOMAIN not in hass.data
    lc.frontend.async_remove_panel.assert_called_with(hass,lc.URL)
    added = []

    async def forward(config, platforms):
        assert platforms == ["light","scene","sensor","switch"] and config.runtime_data is hass.data[lc.DOMAIN]
        await light.async_setup_entry(hass,config,added.extend)

    manager.async_forward_entry_setups = forward
    assert await lc.async_setup_entry(hass,entry)
    assert len(added)==4 and all(not item._attr_is_on for item in added)
    assert await lc.async_unload_entry(hass,entry)
    assert not entry.runtime_data.add_virtual and not entry.runtime_data.captain_connect.active
    entry.options = {"virtualLights": [
        dict(name=f"Sample {n}",mode=tuple(ColorMode)[n%4].value,key=str(n)) for n in range(500)]}
    added.clear()
    assert await lc.async_setup_entry(hass,entry)
    assert len({lamp._attr_unique_id for lamp in added})==500
    assert all(not lamp._attr_is_on for lamp in added)
    await added[-1].async_turn_on(brightness=80)
    assert sum(lamp._attr_is_on for lamp in added)==1
    assert await lc.async_unload_entry(hass,entry)
    entry.options = {}
    added.clear()
    assert await lc.async_setup_entry(hass,entry)
    assert not added and not entry.options
    assert await lc.async_unload_entry(hass,entry)
    hass.services.async_call.assert_not_called()


if __name__ == "__main__":
    asyncio.run(test())
