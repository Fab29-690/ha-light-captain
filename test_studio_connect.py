"""Captain Connect and the lighting studio: optional reading, additive sharing, nothing without a release."""
import asyncio
from datetime import datetime, timezone
from types import SimpleNamespace as NS

from fake_home import TIME, WHITE, Home, light, zone
from custom_components.light_captain import captain_contract as contract, studio_api as api
from custom_components.light_captain.connect_v3 import CaptainConnect
from custom_components.light_captain.partners import Partners

LAMPS = {"light.a": ("room_a", WHITE), "light.b": ("room_b", WHITE)}


def partner(domain, rows, state="loaded"):
    """A plugin that speaks 3.1. rows: area, entity, field, value, kind."""
    def snapshot(area_id=None):
        out = contract.Builder(domain, domain+"-entry", ())
        for area, eid, field, value, kind in rows:
            out.add(area, None, contract.make(field, value, kind, contract.utc() if kind == "measured" else None, entity_id=eid))
        return out.result()
    class Adapter:
        get_snapshot_v31 = staticmethod(snapshot)
    return NS(domain=domain, entry_id=domain+"-entry", state=state, runtime_data=NS(captain_connect=Adapter()))


def adapter(home):
    """The real Connect adapter on top of the fake home."""
    entities = NS(async_get=lambda e: NS(id="reg-"+e, device_id=None, area_id=home.areas.get(e)) if e in home.areas else None,
                  async_get_entity_id=lambda domain, platform, key: "scene."+key)
    areas = NS(async_get_area=lambda a: NS(id=a, name=a, floor_id=None) if a in home.areas.values() else None)
    found = CaptainConnect(home.c, [entities, NS(async_get=lambda d: None), areas, NS(async_get_floor=lambda f: None)], "test")
    found.schedule = lambda *a: None  # announcing changes is covered by test_connect.py
    home.c.captain_connect = found
    return found


async def test():
    zones = [zone("A", ["light.a"], presence="binary_sensor.p", auto=True, cover="cover.a", shareV3=True), zone("B", ["light.b"])]
    scenes = [dict(id=k, name=k, expose=e, steps=[dict(items=[dict(target=light(l), level=30)])]) for k, e, l in (("open", True, "light.a"), ("local", False, "light.a"), ("other", True, "light.b"))]
    lux = dict(lux=dict(active=True, target=300, shutter=True, sensors=[dict(entity="sensor.l", weight=100)]))
    home = Home(LAMPS, zones, dict(scenes=scenes, groups=[dict(id="g", name="Decke", kind="ceiling", lights=["light.a", "light.b"])], zones={"A": lux}),
                sensors={"binary_sensor.p": "on", "sensor.l": 100, "cover.a": "open"})
    connect = adapter(home)
    # Shared data are the same as in a home without the studio
    plain = Home(LAMPS, zones, sensors={"binary_sensor.p": "on", "sensor.l": 100, "cover.a": "open"})
    old = adapter(plain)
    await plain.tick(1)
    await home.tick(1)
    given = connect.get_lighting()
    assert [r["area_id"] for r in given["rooms"]] == ["room_a"] and given["rooms"][0]["automation"] == "automatic"
    assert given["rooms"][0]["groups"][0]["lights"] == ["light.a"], "lamps of closed rooms stay out"
    assert [(s["id"], s["entity_id"]) for s in given["scenes"]] == [("open", "scene.studio_open")]
    text = repr(given)
    assert not any(word in text for word in ("binary_sensor", "sensor.l", "person", "rules", "light.b"))
    fields = lambda found: {(v["area_id"], v["field"], v["value"]) for v in contract.read(found, "light_captain", "entry")[0]}
    assert fields(connect.get_snapshot_v31()) == fields(old.get_snapshot_v31())
    assert connect.get_manifest() == old.get_manifest()
    assert await home.ws(api.shared_scenes) == given
    home.c.zones[0]["shareV3"] = False
    assert connect.get_lighting() == dict(version=1, rooms=[], scenes=[])
    home.c.zones[0]["shareV3"] = True

    # Without partners everything works. Partners are read only when chosen.
    reader = home.c.partners = Partners(home.c)
    entries = []
    home.hass.config_entries.async_entries = lambda *a: entries
    await home.tick(1)
    assert reader.found == {} and reader.states() == set()
    entries += [partner("shutter_captain", [("room_a", "cover.a", "shutter.position", 40, "measured"), ("room_a", "cover.a", "shutter.next_close", "2026-03-18T18:30:00+00:00", "calculated"), ("room_a", "cover.a", "building.vacation", True, "configured")]),
                partner("heating_captain", [("room_a", "climate.a", "heating.eco", True, "configured")]),
                partner("fab3d", []), NS(domain="heating_captain", entry_id="x", state="setup_error", runtime_data=None)]
    reader.next = 0
    await home.tick(1)
    assert reader.found == {"shutter_captain": "connected", "heating_captain": "connected"}
    assert home.c.runtime[0]["studio"]["shutter"]["position"] == 40
    assert home.c.runtime[0]["studio"]["shutter"]["closes"] == "2026-03-18T18:30:00+00:00", "the next move is shown"
    assert home.studio.env.house == set() or not home.studio.config["house"]["partners"]
    assert "vacation" not in home.studio.house(home.states.get, TIME.wall, None), "states of partners count only when chosen"
    home.configure(house=dict(partners=True))
    assert home.studio.house(home.states.get, TIME.wall, None) >= {"vacation", "eco"}
    # A difference between the plugins pauses only the joint part of this shutter
    connect.exchange = NS(paused=lambda *e: ["cover.thermostat"])
    assert reader.cover("cover.a") == {} and home.level("light.a")
    connect.exchange = None
    # Broken or older partners never disturb the light
    entries[:] = [NS(domain="shutter_captain", entry_id="old", state="loaded", runtime_data=NS(captain_connect=NS()))]
    reader.next = 0
    await home.tick(1)
    assert reader.found == {"shutter_captain": "error"} and reader.states() == set() and home.level("light.a")
    print("Studio Connect tests passed")


asyncio.run(test())
