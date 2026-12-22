"""Following the house mode of 3D Captain, no double synchronisation, room activity and sleep."""
import asyncio
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock

from fake_home import WHITE, Home, light, zone
from test_studio_connect import adapter, partner
from custom_components.light_captain import captain_contract as contract, connect31, modes
from custom_components.light_captain.partners import Partners

LAMPS = {"light.a": ("room_a", WHITE), "light.b": ("room_b", WHITE)}
MODE = "input_select.house"


async def test():
    acts = [dict(id="film", name="Papas Filmabend", area="room_a", kind="tv", entity="media_player.tv", state="playing")]
    zones = [zone("A", ["light.a"], presence="binary_sensor.p", auto=True, mode=MODE, shareV3=True), zone("B", ["light.b"], mode=MODE)]
    home = Home(LAMPS, zones, dict(activities=acts), sensors={"binary_sensor.p": "off", MODE: "Normal", "media_player.tv": "idle"})
    connect, c = adapter(home), home.c
    home.states[MODE].attributes["options"] = list(modes.MODES)
    calls, saves = [], []

    async def call(domain, service, data, blocking=False):
        calls.append((domain, service, data["entity_id"], data["option"]))
        home.states[MODE].state = data["option"]

    home.hass.services.async_call = call
    jobs = []
    c.schedule = lambda *a: None
    follower = connect31.follower(c, None, lambda: saves.append(1))
    follower.hass = NS(async_create_task=jobs.append)
    connect.exchange = NS(follower=follower, houses=(), paused=lambda *e: [], accepted=[])

    async def choose(mode, base=None, since="2026-01-01T00:00:00+00:00"):
        follower.update(dict(mode=mode, name=None, base=base or mode, since=since, modes=[], apply={}))
        while jobs:
            await jobs.pop()

    await choose("vacation_away")
    assert not calls and not home.studio.data["house"], "off until chosen"
    follower.configure(True, {})
    while jobs:
        await jobs.pop()
    assert calls == [("input_select", "select_option", MODE, "Urlaub")] and set(home.studio.data["house"]) == {"vacation"}
    home.states[MODE].state = "Nacht"
    await choose("vacation_away")
    assert len(calls) == 1, "a change by hand stays until the next choice"
    await choose("guests")
    assert calls[-1][3] == "Gäste" and set(home.studio.data["house"]) == {"guest"}
    await choose("home")
    assert calls[-1][3] == "Normal" and not home.studio.data["house"]
    assert connect31.house(connect)["follows"] is True

    # Shutter and Heating Captain that follow 3D Captain themselves are left out here.
    assert connect31.followers(c) == set()
    row = lambda plugin, follows=False: dict(plugin_id=plugin, follows=follows)
    connect.exchange.houses = [row("shutter_captain", True), row("heating_captain")]
    assert connect31.followers(c) == set(), "without 3D Captain nobody follows"
    connect.exchange.houses.append(row("fab3d"))
    assert connect31.followers(c) == {"shutter_captain"}
    z = dict(sync=True, mode=MODE, vacation="switch.vacation", heatTarget="Haus", mapping={m: m for m in modes.MODES[:4]})
    service = AsyncMock()
    registry = NS(async_get=lambda e: NS(platform="shutter_captain", unique_id="x_vacation"))
    hass = NS(states={MODE: NS(state="Urlaub"), "switch.vacation": NS(state="off")}, services=NS(async_call=service))
    await modes.sync(hass, [z], {}, registry, {"shutter_captain"})
    assert [x.args[0] for x in service.await_args_list] == ["heating_captain"]
    service.reset_mock()
    await modes.sync(hass, [z], {}, registry, {"shutter_captain", "heating_captain"})
    service.assert_not_awaited()
    await modes.sync(hass, [z], {}, registry)
    assert service.await_count == 2

    # The kind of an activity is shared for released rooms, never its name.
    fields = lambda: {(v["area_id"], v["value"]) for v in contract.read(connect.get_snapshot_v31(), "light_captain", "entry")[0] if v["field"] == "room.activity"}
    await home.tick(1)
    assert fields() == set()
    home.states["media_player.tv"].state = "playing"
    await home.tick(1)
    assert fields() == {("room_a", "tv")} and "Papas" not in repr(connect.get_snapshot_v31())
    c.zones[0]["shareV3"] = False
    assert fields() == set()
    c.zones[0]["shareV3"] = True

    # A running TV function counts as well.
    home.states["media_player.tv"].state = "idle"
    home.configure(activities=[], functions=[dict(id="tv", name="TV", type="tv", run="live", players=["media_player.tv"], targets=[light("light.a")], level=20, dark=False)])
    await home.tick(1)
    assert fields() == set()
    home.states["media_player.tv"].state = "playing"
    await home.tick(1)
    assert fields() == {("room_a", "tv")}
    home.states["media_player.tv"].state = "idle"
    for _ in range(4):
        await home.tick(10)
    assert fields() == set()

    # Heating Captain reports sleep. It counts only when the user reads partners.
    reader = c.partners = Partners(c)
    entries = [partner("heating_captain", [("room_a", "climate.a", "building.sleep", True, "calculated")])]
    home.hass.config_entries.async_entries = lambda *a: entries
    home.configure(house=dict(partners=True))
    reader.next = 0
    reader.refresh(1e9)
    assert reader.states() == {"sleep"}
    print("House mode tests passed")


asyncio.run(test())
