"""From the old automation to Light Captain and back. Synthetic household, automations only switch in memory."""
import asyncio
import json
from pathlib import Path

import fake_home as f
from custom_components.light_captain import handover

LAMPS = {f"light.{n}": ("hall", f.DIM) for n in "abcd"}
P = "binary_sensor.p"


def zone(name, lamp, guard=(), **extra):
    return f.zone(name, [lamp], **{**dict(presence=P, trial=True, delay=30, guard=list(guard)), **extra})


class Home(f.Home):
    """Automations react to turn_on and turn_off like Home Assistant."""
    stuck = ()

    def __init__(self, zones, automations, **more):
        super().__init__(LAMPS, zones, sensors={P: "off", **{a: s for a, s in automations.items()}}, **more)

    def serve(self, domain, service, data, context):
        super().serve(domain, service, data, context)
        if domain == "automation":
            for a in data["entity_id"]:
                if a not in self.stuck:
                    self.sensor(a, "on" if service == "turn_on" else "off")

    def state(self, *names):
        return [self.states["automation."+n].state for n in names]

    async def take(self, *rows, revision=None):
        return await self.ws(handover.handover_take, revision=revision or self.c.revision,
                             zones=[dict(name=n, off=["automation."+a for a in off], keep=["automation."+a for a in keep]) for n, off, keep in rows])

    async def back(self, *names):
        keys = [r["key"] for z, r in zip(self.c.zones, handover.view(self.c)["zones"]) if z["name"] in names]
        return await self.ws(handover.handover_back, revision=self.c.revision, keys=keys)

    def zone(self, name):
        return next(z for z in self.c.zones if z["name"] == name)

    def record(self, name):
        return next(r["record"] for z, r in zip(self.c.zones, handover.view(self.c)["zones"]) if z["name"] == name)


async def test():
    # There and back leaves everything as it was.
    home = Home([zone("Hall", "light.a", ["automation.old"]), zone("Bath", "light.b")], {"automation.old": "on", "automation.other": "on"})
    before = json.dumps(home.entry.options["zones"], sort_keys=True)
    assert handover.view(home.c)["zones"][0]["ready"] and not home.record("Hall")
    assert await home.take(("Hall", ["old", "other"], [])) == []
    assert home.state("old", "other") == ["off", "off"]
    z = home.zone("Hall")
    assert z["auto"] and not z["trial"] and z["guard"] == ["automation.old", "automation.other"]
    record = home.record("Hall")
    assert record["automations"] == ["automation.old", "automation.other"] and record["mode"] == "trial" and record["name"] == "Hall"
    assert not home.record("Bath") and home.zone("Bath")["trial"]
    home.calls.clear()
    home.sensor(P, "on")
    await home.tick(10)
    assert home.states["light.a"].state == "on" and home.states["light.b"].state == "off", "only the moved zone switches"
    # Somebody turns the old automation on again: Light Captain waits, moving again helps.
    home.sensor("automation.old", "on")
    await home.tick(10)
    assert home.c.runtime[0]["priority"] == "Konfliktschutz"
    assert await home.take(("Hall", ["old", "other"], [])) == []
    assert home.record("Hall")["automations"] == ["automation.old", "automation.other"] and home.state("old") == ["off"]
    assert await home.back("Hall") == []
    assert home.state("old", "other") == ["on", "on"]
    after = home.zone("Hall")
    assert after["trial"] and not after["auto"] and "handover" not in home.entry.options
    assert after["guard"] == ["automation.old", "automation.other"], "the newly found one stays as a protection"
    home.entry.options["zones"][0]["guard"] = ["automation.old"]
    assert json.dumps(home.entry.options["zones"], sort_keys=True) == before

    # What was already off stays off on the way back. Unchecked ones keep running and no longer block, and return as protection.
    home = Home([zone("Hall", "light.a", ["automation.off", "automation.all", "automation.gone"], auto=False)],
                {"automation.off": "off", "automation.all": "on", "automation.old": "on"})
    error = await home.take(("Hall", ["old"], []))
    assert error[1] == "handover" and "automation.all" in error[2] and home.state("old") == ["on"], "nothing waits unnoticed"
    assert await home.take(("Hall", ["old", "off"], ["all", "gone"])) == []
    assert home.record("Hall")["automations"] == ["automation.old"] and home.state("all", "old") == ["on", "off"]
    assert home.zone("Hall")["guard"] == ["automation.off", "automation.old"]
    home.sensor(P, "on")
    await home.tick(10)
    assert home.states["light.a"].state == "on"
    assert await home.back("Hall") == []
    assert home.state("off", "all", "old") == ["off", "on", "on"]
    assert set(home.zone("Hall")["guard"]) == {"automation.off", "automation.old", "automation.all", "automation.gone"}

    # Zones with a shared automation return together, also when they moved one after the other.
    zones = [zone("Hall", "light.a", ["automation.old"]), zone("Bath", "light.b", ["automation.old"]), zone("Attic", "light.c", ["automation.own"])]
    home = Home(zones, {"automation.old": "on", "automation.own": "on"})
    assert await home.take(("Hall", ["old"], [])) == []
    assert await home.take(("Bath", ["old"], []), ("Attic", ["own"], [])) == []
    assert home.record("Bath")["automations"] == ["automation.old"]
    error = await home.back("Hall")
    assert error[1] == "handover" and home.state("old") == ["off"]
    assert await home.back("Hall", "Bath") == []
    assert home.state("old", "own") == ["on", "off"] and home.zone("Attic")["auto"] and home.record("Attic")

    # If an automation does not react, everything is put back and the zone is not started.
    home = Home(zones, {"automation.old": "on", "automation.own": "on"})
    home.stuck = ("automation.own",)
    error = await home.take(("Hall", ["old"], []), ("Attic", ["own"], []))
    assert error[1] == "handover" and "automation.own" in error[2]
    assert home.state("old", "own") == ["on", "on"] and not any(z["auto"] for z in home.c.zones) and "handover" not in home.entry.options
    assert not home.c.busy
    home.stuck = ()
    assert await home.take(("Hall", ["old"], [])) == []
    home.stuck = ("automation.old",)
    assert (await home.back("Hall"))[1] == "handover"
    assert home.zone("Hall")["auto"] and home.record("Hall"), "still moved, because the automation is still off"

    # Refused without switching anything: outdated view, no trigger, unknown zone, automation missing, controller busy.
    home = Home([zone("Hall", "light.a"), zone("Desk", "light.b", presence="", trial=False)], {"automation.old": "on"})
    assert (await home.take(("Hall", ["old"], []), revision="x"))[1] == "stale"
    for rows in ([("Desk", ["old"], [])], [("None", ["old"], [])], [("Hall", ["missing"], [])], [("Hall", ["old"], ["old"])], [("Hall", ["old"], []), ("Hall", [], [])]):
        assert (await home.take(*rows))[1] == "handover", rows
    home.c.busy = True
    assert (await home.take(("Hall", ["old"], [])))[1] == "busy"
    home.c.busy = False
    assert home.state("old") == ["on"] and not home.calls

    # A light that the old automation switched on is taken over and goes off later. One switched on by hand stays.
    for person, expected in ((False, "off"), (True, "on")):
        home = Home([zone("Hall", "light.a", ["automation.old"])], {"automation.old": "on"})
        home.lamp("light.a", "on", f.Context(user_id="person") if person else f.Context(parent_id="motion"), brightness=200)
        home.c.runtime[0]["pause"] = 0
        assert await home.take(("Hall", ["old"], [])) == []
        await home.tick(120, 10)
        assert home.states["light.a"].state == expected, person

    # Way back while the light is on: it stays on, Light Captain no longer switches.
    home = Home([zone("Hall", "light.a", ["automation.old"])], {"automation.old": "on"})
    await home.take(("Hall", ["old"], []))
    home.sensor(P, "on")
    await home.tick(10)
    await home.back("Hall")
    home.calls.clear()
    home.sensor(P, "off")
    await home.tick(120, 10)
    assert home.states["light.a"].state == "on" and not home.calls

    # A zone without trial returns to manual. Renaming keeps the record. A deleted zone keeps its way back, a deleted automation is reported.
    home = Home([zone("Hall", "light.a", ["automation.old", "automation.dead"], trial=False)], {"automation.old": "on", "automation.dead": "on"})
    await home.take(("Hall", ["old", "dead"], []))
    renamed = [{**home.c.zones[0], "name": "Entrance"}]
    assert await home.ws(f.lc.save, zones=renamed, revision=home.c.revision) is True
    assert home.record("Entrance")["name"] == "Hall"
    key = handover.view(home.c)["zones"][0]["key"]
    assert await home.ws(f.lc.save, zones=[], revision=home.c.revision) is True
    left = handover.view(home.c)["left"]
    assert [r["key"] for r in left] == [key] and home.state("old") == ["off"]
    del home.states["automation.dead"]
    assert await home.ws(handover.handover_back, revision=home.c.revision, keys=[key]) == ["automation.dead"]
    assert home.state("old") == ["on"] and not handover.view(home.c)["left"]
    home = Home([zone("Hall", "light.a", [], trial=False)], {"automation.old": "on"})
    await home.take(("Hall", ["old"], []))
    await home.back("Hall")
    assert not home.zone("Hall")["auto"] and not home.zone("Hall")["trial"]

    # Removing Light Captain from Home Assistant turns the old automations on again.
    await home.take(("Hall", ["old"], []))
    await handover.restore(home.hass, home.entry)
    assert home.state("old") == ["on"]

    # A pause that was set during the trial does not hold up the new start.
    home = Home([zone("Hall", "light.a")], {"automation.old": "on"})
    home.entry.options["holds"] = {f.lc.insights.key(home.c.zones[0]): {"mode": "manual"}}
    home.c.configure()
    await home.take(("Hall", ["old"], []))
    home.sensor(P, "on")
    await home.tick(10)
    assert home.states["light.a"].state == "on"

asyncio.run(test())
source = Path("custom_components/light_captain/__init__.py").read_text(encoding="utf-8")
assert "handover.COMMANDS" in source and "handover.restore" in source and "/light_captain/handover.js" in source
assert all(getattr(c, "schema", None) for c in handover.COMMANDS)
print("handover ok")
