"""The light gets brighter before a planned close of Shutter Captain. A forecast only, it never lights an empty room."""
import asyncio
from datetime import timedelta

import fake_home as f
from fake_home import NS, TIME, WHITE, Home, zone

studio_config = __import__("custom_components.light_captain.studio_config", fromlist=["x"])


def lux(**more):
    return studio_config.ZONE_LUX(more)


def home(cfg, plan, *, simple=False, occupied="on", daylight=400, **more):
    """One room with a shutter. plan holds what Shutter Captain reports, daylight what the sensor sees."""
    z = zone("Room", ["light.a"], presence="binary_sensor.p", auto=True, lux="sensor.lux", cover="cover.a", threshold=150, **more)
    h = Home({"light.a": ("room", WHITE)}, zones=[z], studio={"zones": {"Room": {"lux": cfg}}},
             sensors={"binary_sensor.p": occupied, "sensor.lux": daylight})
    h.put("cover.a", "open", current_position=100)
    h.c.partners = NS(cover=lambda eid: dict(plan) if eid == "cover.a" else {}, refresh=lambda clock: None, states=set, found={}, close=lambda: None)
    return h


def closes(minutes):
    return (TIME.wall+timedelta(minutes=minutes)).isoformat()


async def test():
    # A zone with a simple threshold: bright room, lamps off, shutter closes in ten minutes.
    plan = dict(closes=closes(10))
    h = home(lux(ahead=3), plan)
    await h.tick(60, 10)
    assert not h.level("light.a") and "ahead" not in h.c.runtime[0]["studio"]
    await h.tick(380, 10)
    assert h.level("light.a"), "on before the shutter moves"
    assert TIME.wall.isoformat() < plan["closes"]
    assert h.c.runtime[0]["studio"]["ahead"]["at"] == plan["closes"]

    # Without the choice, for an empty room, a closed shutter or an unknown plan nothing changes.
    for cfg, more, report, cover in ((lux(), {}, True, 100), (lux(ahead=3), dict(occupied="off"), True, 100), (lux(ahead=3), {}, True, 0), (lux(ahead=3), {}, False, 100)):
        h = home(cfg, dict(closes=closes(2)) if report else {}, **more)
        h.put("cover.a", "open" if cover else "closed", current_position=cover)
        await h.tick(100, 10)
        assert not h.level("light.a"), (cfg, more, report, cover)
    # Opening is no reason to change anything in advance.
    h = home(lux(ahead=3), dict(opens=closes(2)))
    await h.tick(100, 10)
    assert not h.level("light.a")

    # Constant light: up in steps while it is still bright, wait during the move, then trust the sensor again.
    plan = dict(closes=closes(10))
    h = home(lux(active=True, ahead=4, target=300, band=30, step=10, interval=30, min=5, shutter=True), plan, daylight=200)
    await h.tick(20, 10)
    h.sensor("sensor.lux", 500)
    await h.tick(280, 10)
    h.sensor("sensor.lux", 300)
    before = h.level("light.a")
    await h.tick(50, 10)
    assert h.level("light.a") == before
    await h.tick(240, 10)
    after = h.level("light.a")
    assert before and after >= before+10, (before, after)
    await h.tick(20, 10)
    plan["closes"] = closes(24*60)
    h.put("cover.a", "closing", current_position=60)
    await h.tick(30, 10)
    assert h.c.runtime[0]["studio"].get("ahead"), "the forecast lasts until the shutter has stopped"
    held = h.level("light.a")
    h.put("cover.a", "closed", current_position=0)
    h.sensor("sensor.lux", 300)
    await h.tick(60, 10)
    assert "ahead" not in h.c.runtime[0]["studio"] and h.level("light.a") == held

    # A measured share of the lamps gives the needed level instead of the maximum.
    h = home(lux(active=True, ahead=5, target=300, band=20, step=50, interval=10, contribution=600), dict(closes=closes(4)), daylight=250)
    await h.tick(20, 10)
    h.sensor("sensor.lux", 600)
    await h.tick(100, 10)
    assert 45 <= h.level("light.a") <= 55, h.level("light.a")

    # The plan changes, or the shutter never moves: back to the sensor.
    plan = dict(closes=closes(2))
    h = home(lux(ahead=3), plan)
    await h.tick(20, 10)
    assert "ahead" in h.c.runtime[0]["studio"]
    plan.clear()
    await h.tick(10)
    assert "ahead" not in h.c.runtime[0]["studio"]
    plan["closes"] = closes(1)
    await h.tick(50, 10)
    assert "ahead" in h.c.runtime[0]["studio"]
    plan["closes"] = closes(24*60)
    await h.tick(200, 10)
    assert "ahead" in h.c.runtime[0]["studio"]
    await h.tick(200, 10)
    assert "ahead" not in h.c.runtime[0]["studio"]
    print("light ahead of the shutter ok")


asyncio.run(test())
