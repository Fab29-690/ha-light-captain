"""What the overview says about the automation: switching today, the last time and a rule that always wins."""
import asyncio

import fake_home as f
from custom_components.light_captain import watch

P, HELPER = "binary_sensor.p", "input_boolean.motion"


def rule(**extra):
    return dict(name="Motion off", action="block", start="00:00", end="00:00", days=[], join="any", priority=100, level=50, kelvin=0,
                conditions=[dict(entity=HELPER, attr="", op="!=", value="on")], **extra)


def entry(time, action, reason="Präsenz", presence="on", **extra):
    return dict(time=time, action=action, reason=reason, presence=presence, trial=False, **extra)


def newest_first(*rows):
    return list(reversed(rows))


def counting():
    day = "2026-12-25"
    log = newest_first(
        entry("2026-12-24T22:00:00+01:00", "80 %"), entry("2026-12-24T22:05:00+01:00", "Aus", "Nachlauf beendet", "off"),
        entry(day+"T07:00:00+01:00", "60 %"), entry(day+"T07:01:00+01:00", "70 %"), entry(day+"T07:09:00+01:00", "Aus", "Nachlauf beendet", "off"),
        # After a pause somebody switched by hand. The next command is a new start.
        entry(day+"T08:00:00+01:00", "60 %"), entry(day+"T08:01:00+01:00", "Pause", "Manuell · Pause"), entry(day+"T09:10:00+01:00", "60 %"))
    found = watch.summary(log, day)
    assert found["today"] == 3 and found["last"]["on"] and found["last"]["time"] == day+"T09:10:00+01:00" and not found["more"]
    assert watch.summary(log[3:], day)["last"] == dict(time=day+"T07:09:00+01:00", on=False, reason="Nachlauf beendet", presence="off")
    # A trial run switches nothing, so it is no benefit either.
    assert watch.summary([dict(row, trial=True) for row in log], day)["today"] == 0
    assert watch.summary([], day) == dict(last=None, today=0, more=False, visits=0, since=None)
    # A full log only reaches back to its oldest entry.
    assert watch.summary([entry(day+"T07:00:00+01:00", "Halten")]*150, day)["more"]

    blocked = lambda hour: (entry(f"{day}T{hour}:00:00+01:00", "Halten", "Gesperrt · Motion off"), entry(f"{day}T{hour}:01:00+01:00", "Halten", "Gesperrt · Motion off", actual=True),
                            entry(f"{day}T{hour}:30:00+01:00", "Halten", "Raum frei", "off"))
    found = watch.summary(newest_first(*blocked("06"), *blocked("07"), *blocked("08")), day)
    assert found["visits"] == 3 and found["since"] == day+"T06:00:00+01:00", "several entries are one visit"
    # Once the light came on by itself, the block is no permanent state.
    found = watch.summary(newest_first(*blocked("06"), entry(day+"T06:40:00+01:00", "80 %"), *blocked("07")), day)
    assert found["visits"] == 1 and found["since"] == day+"T07:00:00+01:00"


async def visits(home, count, hours):
    for _ in range(count):
        home.sensor(P, "on")
        await home.tick(10)
        home.sensor(P, "off")
        await home.tick(hours*3600)


async def living():
    home = f.Home({"light.a": ("living", f.DIM), "light.b": ("living", f.DIM)},
                  [f.zone("Living", ["light.a"], presence=P, auto=True, trial=False, rules=[rule()]),
                   f.zone("Trial", ["light.b"], presence=P, auto=False, trial=True, rules=[rule()])], sensors={P: "off", HELPER: "off"})
    view = lambda i=0: watch.view(home.c, home.c.zones[i], home.c.runtime[i])
    await home.tick(10)
    await visits(home, 4, 5)
    assert "blocked" not in view(), "four times is no pattern"
    await visits(home, 1, 5)
    found = view()["blocked"]
    assert (found["rule"], found["visits"], found["quiet"]) == ("Motion off", 5, False)
    assert view(1) is None, "a trial run promises nothing"
    before = {k: v for k, v in home.entry.options.items()}
    assert await home.ws(watch.quiet, zones=["Living", "Gone"], rule="Motion off") == {"Living": "Motion off"}
    assert view()["blocked"]["quiet"] and {k: v for k, v in home.entry.options.items() if k != "quietBlocks"} == before, "nothing else changes"
    # Another rule is another question.
    home.entry.options = {**home.entry.options, "quietBlocks": {"Living": "Something else"}}
    assert not view()["blocked"]["quiet"]
    assert await home.ws(watch.quiet, zones=["Living"], rule="") == {} and "quietBlocks" not in home.entry.options
    # The cause is gone. The notice disappears at once and the light works.
    home.sensor(HELPER, "on")
    assert "blocked" not in view()
    home.sensor(P, "on")
    await home.tick(10)
    assert home.states["light.a"].state == "on"
    assert view()["last"]["on"] and view()["today"] == 1


async def night():
    home = f.Home({"light.a": ("living", f.DIM)}, [f.zone("Living", ["light.a"], presence=P, auto=True, trial=False, rules=[rule()])], sensors={P: "off", HELPER: "off"})
    await home.tick(10)
    await visits(home, 20, .25)
    assert "blocked" not in watch.view(home.c, home.c.zones[0], home.c.runtime[0]), "one night with a rule for the night is normal"

counting()
asyncio.run(living())
asyncio.run(night())
print("automation at a glance ok")
