"""What users without administrator rights get from the server, and what they never get.

household_fixture.json holds the real answers for the browser test. python test_household.py --write renews it."""
import ast
import asyncio
import json
from pathlib import Path
import sys
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

import voluptuous as vol

from fake_home import COLOR, DIM, PLUG, TIME, WHITE, Home, area, lc, light, zone
from custom_components.light_captain import household as hh, insights

LAMPS = {"light.sofa": ("living", WHITE), "light.shelf": ("living", COLOR), "light.hall": ("hall", DIM), "light.plug": ("hall", PLUG), "light.loose": ("office", DIM)}
SENSORS = {"binary_sensor.motion": "on", "sensor.lux": "80", "sensor.power": "12", "input_boolean.tv": "off", "automation.old": "off", "binary_sensor.window": "off", "person.anna": "home"}


def preset(name, level, **more):
    return dict(name=name, fade=1, items=[dict(id="light.sofa", level=level, kelvin=2700, color="")], **more)


def home():
    TIME.tick, TIME.wall = 1000.0, TIME.wall.replace(year=2026, month=3, day=18, hour=18, minute=30, second=0, microsecond=0)
    zones = [zone("Wohnen", ["light.sofa", "light.shelf"], presence="binary_sensor.motion", lux="sensor.lux", power="sensor.power", guard=["automation.old"], auto=True, price=30,
                  dailyWh=400, localArea="living", cover="cover.secret", climate="climate.secret", scenes=["scene.bridge"],
                  presets=[preset("Lesen", 70), preset("Kino", 10, privacy=True), preset("Warm", 30, heatZone="Wohnen", profile="Komfort")],
                  rules=[dict(name="Geheime Regel", start="00:00", end="00:00", days=[0], action="level", join="all", level=30, kelvin=0, conditions=[dict(entity="input_boolean.tv", attr="", op="=", value="on")], priority=50)]),
             zone("Flur", ["light.hall", "light.plug"], localArea="hall")]
    scene = lambda key, name, target, **more: dict(id=key, name=name, fade=0, steps=[dict(items=[dict(target=target, level=20, kelvin=2200)])], **more)
    result = Home(LAMPS, zones, dict(scenes=[scene("film", "Film", light("light.sofa"), area="living", expose=True, favorite=True), scene("secret", "Geheim", light("light.sofa"), area="living"),
                                             scene("away", "Flurlicht", area("hall"), expose=True)],
                                     home=dict(all_off=dict(active=True, off=[dict(type="home", id="")])),
                                     shortcuts=[dict(id="couch", name="Couch", icon="sofa-outline", do="on", targets=[light("light.sofa")], level=40, household=True),
                                                dict(id="private", name="Geheimer Knopf", targets=[light("light.sofa")]),
                                                dict(id="movie", name="Filmstart", kind="scene", scene="secret", household=True),
                                                dict(id="tv", name="Fernseher", kind="entity", entity="input_boolean.tv", household=True)],
                                     quick=dict(order=["own:tv", "own:private", "rooms:on", "mode:input_select.secret=Nacht", "own:couch"], hidden=["rooms:off", "own:private"])), sensors=SENSORS)
    result.c.utc = lambda: TIME.wall
    result.states["sensor.power"].attributes["unit_of_measurement"] = "W"
    result.entry.options.update(
        lightProfiles={"light.sofa": dict(alias="Stehlampe", icon="floor", favorite=True, watts=9, standby=1)}, roomImages={"living": dict(image="std:living", x=50, y=50, zoom=100, shade=0, overlay=12)},
        overview=dict(widgets=["metrics", "rooms", "actions", "notices", "favorites"], kpis=["on", "rooms", "presence", "power", "energy"], order=["living", "hall", "office"], hidden=["office"], unassigned=False),
        roomViews={"living": dict(hidden=["light.shelf", "preset:Wohnen/Kino", "preset:Keller/Party", "value:lux"], scenes=["scene.bridge"])},
        connectAccepted=["signature"], holds={}, lightGroups=[dict(name="Private Gruppe", lights=["light.sofa"], favorite=False)])
    day = dict(day="2026-03-18", kwh=.12, cost=.036, measured=True, kwh_seconds=80000, energy_source="sensor.power", seconds=5400, empty=600, unoccupied_wh=4, observed=80000, offline=60,
               last_loss=dict(time="2026-03-18T10:00:00", entities=["light.shelf"], signal="-70"), comparison=dict(both_on=5))
    result.c.stats = {insights.key(result.c.zones[0]): dict(days={"2026-03-18": day}, learn={"4": {"2026-03-18": 40}}, log=[dict(time="x", reason="Geheim")])}
    result.c.captain_connect = NS(schedule=lambda *a: None, room_values=AsyncMock(return_value={"living": {"temperature": dict(value=21.5, unit="°C", source="heating_captain")}}))
    return result


def person(admin=False, read=None, control=None):
    """read and control name the entities, None stands for everything."""
    rights = dict(read=read, control=control)
    return NS(id="person", is_admin=admin, permissions=NS(access_all_entities=lambda policy: rights[policy] is None,
                                                         check_entity=lambda e, policy: rights[policy] is None or e in rights[policy]))


async def ask(house, user, command, **msg):
    kind = next(v for k, v in command.schema.items() if str(getattr(k, "schema", k)) == "type")
    msg = vol.Schema({vol.Required("id"): int, **command.schema})(dict(id=1, type=kind, **msg))
    conn = Mock(user=user)
    found = command(house.hass, conn, msg)
    if hasattr(found, "__await__"):
        await found
    if conn.send_error.called:
        return conn.send_error.call_args.args[1]
    return json.loads(json.dumps(conn.send_result.call_args.args[1]))


async def release():
    """Off at first. The administrator decides about the page, an old release stays on the plain page."""
    house, user, admin = home(), person(), person(True)
    lc.register_panel = hh.register_panel = AsyncMock()
    everything = (hh.household, {}), (hh.household_overview, {}), (hh.household_overview, dict(view="analysis")), (hh.household_values, {}), (hh.household_run, dict(action="home", key="all_off"))
    for command, msg in everything:
        assert await ask(house, user, command, **msg) == "unauthorized", command.__name__
    assert not house.calls and not house.c.captain_connect.room_values.called
    assert (await ask(house, admin, hh.household_overview))["page"] == "overview", "an administrator may look before the release"
    assert await ask(house, admin, hh.household_release, enabled=True) == dict(enabled=True, page="overview", analysis=False)
    assert hh.register_panel.call_args.args[1] is True and hh.register_panel.call_count == 1
    assert await ask(house, admin, hh.household_release, enabled=True, analysis=True) == dict(enabled=True, page="overview", analysis=True)
    assert await ask(house, admin, hh.household_release, enabled=True, page="simple") == dict(enabled=True, page="simple", analysis=False)
    assert hh.register_panel.call_count == 1, "the entry in the sidebar only changes with the release itself"
    assert await ask(house, user, hh.household_overview) == dict(page="simple") and await ask(house, user, hh.household_values) == {}
    assert not house.c.captain_connect.room_values.called
    assert (await ask(house, admin, hh.household_release, enabled=False))["enabled"] is False
    for command, msg in everything:
        assert await ask(house, user, command, **msg) == "unauthorized", command.__name__
    old = home()
    old.entry.options["household"] = True
    assert await ask(old, user, hh.household_overview) == dict(page="simple"), "an update shows nobody more than before"
    for broken in (None, {}, dict(page="admin", analysis=True), dict(analysis=True)):
        old.entry.options["householdView"] = broken
        assert hh.shown(old.c) == dict(page="simple", analysis=False)


async def content():
    """Names, lamps, readings and released scenes. No settings, rules, sensors or lists of the administrator."""
    house, user = home(), person()
    house.entry.options.update(household=True, householdView=dict(page="overview", analysis=False))
    await house.tick(1)
    page = await ask(house, user, hh.household_overview)
    text = json.dumps(page, ensure_ascii=False)
    for private in ("binary_sensor.", "sensor.", "input_boolean.", "automation.", "person.", "cover.", "climate.", "Geheim", "Kino", "Warm\"", "Private Gruppe", "signature", "Keller", "watts\": 9", "threshold", "rules", "guard", "last_loss"):
        assert private not in text, private
    assert set(page) == {"page", "analysis", "zones", "details", "status", "stats", "lightProfiles", "fixed", "roomImages", "overview", "roomViews", "energyToday", "shared"}
    living = page["zones"][0]
    assert [p["name"] for p in living["presets"]] == ["Lesen"] and living["lux"] != living["power"] and page["stats"] == [] and living["dailyWh"] == 0
    assert page["details"][0]["presence"] == "on" and page["details"][0]["watts"] == 12 and page["details"][0]["control"] and page["fixed"] == []
    assert [s["id"] for s in page["shared"]["scenes"]] == ["film", "away"] and page["shared"]["actions"] == ["all_off"]
    assert [(s["id"], s["icon"], s["active"]) for s in page["shared"]["shortcuts"]] == [("couch", "sofa-outline", False), ("movie", "lightning-bolt", False), ("tv", "lightning-bolt", False)]
    assert page["shared"]["quick"] == dict(order=["own:tv", "rooms:on", "own:couch"], hidden=["rooms:off"])
    plain = await ask(house, user, hh.household)
    assert [s["id"] for s in plain["shortcuts"]] == ["tv", "couch", "movie"] and plain["actions"] == ["all_off"]
    assert page["energyToday"]["kwh"] == .12, "a figure the administrator put on the overview"
    assert (await ask(house, user, hh.household_overview, view="analysis"))["stats"] == [], "the analysis has its own release"
    assert (await ask(house, user, hh.household_values))["living"]["temperature"]["value"] == 21.5
    house.entry.options["overview"]["kpis"].remove("energy")
    assert (await ask(house, user, hh.household_overview))["energyToday"] is None
    house.entry.options["householdView"] = dict(page="overview", analysis=True)
    figures = await ask(house, user, hh.household_overview, view="analysis")
    assert figures["stats"][0]["kwh"] == .12 and figures["zones"][0]["dailyWh"] == 400 and figures["energyToday"]["kwh"] == .12
    assert "last_loss" not in json.dumps(figures) and "comparison_week" not in json.dumps(figures) and "sensor." not in json.dumps(figures)
    english = await ask(house, user, hh.household_overview, language="en")
    assert english["status"][1] in ("", "Ready") or not english["status"][1].startswith("Bereit")


async def rights():
    """Home Assistant can restrict a user to single entities. Every part follows that."""
    house = home()
    house.entry.options.update(household=True, householdView=dict(page="overview", analysis=True))
    await house.tick(1)
    few = person(read=["light.sofa", "light.shelf", "light.loose"], control=["light.sofa"])
    page = await ask(house, few, hh.household_overview, view="analysis")
    assert [z["name"] for z in page["zones"]] == ["Wohnen"] and page["fixed"] == ["light.shelf", "light.loose"]
    detail = page["details"][0]
    assert detail["presence"] is detail["lux"] is detail["watts"] is None and not detail["control"] and page["zones"][0]["lux"] == page["zones"][0]["power"] == ""
    assert page["stats"] == [dict(model=None)] and page["energyToday"] is None and page["shared"]["actions"] == []
    assert [s["id"] for s in page["shared"]["scenes"]] == ["film"] and "scene.bridge" not in json.dumps(page) and "light.hall" not in json.dumps(page)
    assert await ask(house, few, hh.household_values) == {} and not house.c.captain_connect.room_values.called
    assert await ask(house, few, hh.household_run, action="scene", key="away") == "refused"
    assert await ask(house, few, hh.household_run, action="pause", zone="Wohnen") == "refused"
    assert await ask(house, few, hh.household_run, action="home", key="all_off") == "refused"
    assert await ask(house, few, hh.household_run, action="scene", key="film") is True
    assert [s["id"] for s in page["shared"]["shortcuts"]] == ["couch", "movie"], "the switch of the television is not theirs"
    assert await ask(house, few, hh.household_run, action="shortcut", key="tv") == "refused" and not [c for c in house.calls if c[0] == "input_boolean"]
    user = person()
    for zone_name, key in (("Wohnen", "Kino"), ("Wohnen", "Warm"), ("Keller", "Lesen")):
        assert await ask(house, user, hh.household_run, action="preset", zone=zone_name, key=key) == "refused"
    assert await ask(house, user, hh.household_run, action="scene", key="secret") == "refused"
    assert await ask(house, user, hh.household_run, action="shortcut", key="private") == "refused" and await ask(house, user, hh.household_run, action="shortcut", key="gone") == "refused"
    assert await ask(house, user, hh.household_run, action="shortcut", key="tv") is True and house.calls[-1] == ("input_boolean", "toggle", {"entity_id": "input_boolean.tv"})
    assert await ask(house, user, hh.household_run, action="shortcut", key="couch") is True and house.level("light.sofa") == 40
    before = {k: v for k, v in house.entry.options.items() if k != "holds"}
    assert await ask(house, user, hh.household_run, action="pause", zone="Wohnen", mode="day") is True
    detail = (await ask(house, user, hh.household_overview))["details"][0]
    assert detail["paused"] and detail["status"] == "paused" and detail["until"].startswith("2026-03-19T00:00") and detail["remaining"] > 0
    assert await ask(house, user, hh.household_run, action="resume", zone="Wohnen") is True
    assert before == {k: v for k, v in house.entry.options.items() if k != "holds"}, "using the light changes no setting"


async def guarded():
    """Every other command asks for an administrator. A new command without the mark fails here."""
    open_to_all = {"household", "household_overview", "household_values", "household_run", "shared_scenes"}
    found = {}
    for path in Path("custom_components/light_captain").glob("*.py"):
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                marks = [ast.unparse(d) for d in node.decorator_list]
                if any("websocket_command" in m for m in marks):
                    found[node.name] = any(m.endswith("require_admin") for m in marks)
    assert len(found) > 35 and {name for name, admin in found.items() if not admin} == open_to_all, found


async def fixture():
    """The browser test draws exactly what the server sends."""
    house = home()
    house.entry.options.update(household=True, householdView=dict(page="overview", analysis=True))
    await house.tick(1)
    result = {view: await ask(house, person(), hh.household_overview, view=view) for view in ("overview", "analysis")}
    path = Path("household_fixture.json")
    if "--write" in sys.argv:
        path.write_text(json.dumps(result, ensure_ascii=False, indent=1)+"\n", encoding="utf-8")
    assert json.loads(path.read_text(encoding="utf-8")) == result, "python test_household.py --write"


async def main():
    for test in (release, content, rights, guarded, fixture):
        await test()
    print("Household tests passed")


asyncio.run(main())
