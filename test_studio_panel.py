"""The browser test and the real commands must agree, in both directions."""
import asyncio
import json
from pathlib import Path
from types import SimpleNamespace as NS

import voluptuous as vol

import studio_fixture as fixture
from fake_home import TIME, Home
from custom_components.light_captain import studio_api as api


async def replay():
    """Everything the panel sent in the browser test passes the schema and the real handler."""
    TIME.tick, TIME.wall = 1000.0, TIME.wall.replace(year=2026, month=3, day=18, hour=18, minute=30, second=0, microsecond=0)
    home = Home(fixture.LAMPS, fixture.zones(), fixture.STUDIO, fixture.FLOORS, fixture.SENSORS)
    commands = {next(v for k, v in f.schema.items() if str(getattr(k, "schema", k)) == "type"): f for f in api.COMMANDS}
    values = iter((20, 180))

    async def measure(seconds):
        await home.tick(seconds)
        home.sensor("sensor.lux", next(values))
    api.asyncio = NS(sleep=measure)
    counted = {}
    for sent in json.loads(Path("studio_sent.json").read_text(encoding="utf-8")):
        kind = sent["type"].rsplit("/", 1)[1]
        command = commands[sent["type"]]
        if any(str(getattr(k, "schema", k)) == "revision" for k in command.schema):
            sent["revision"] = home.studio.revision
        try:
            checked = vol.Schema(command.schema)(sent)
        except vol.Invalid as err:
            raise AssertionError(f"{kind} does not fit its schema: {err}") from err
        answer = await home.ws(command, **checked)
        if not (isinstance(answer, tuple) and answer[0] == "error"):
            counted[kind] = counted.get(kind, 0)+1
        else:
            raise AssertionError(f"{kind} was refused: {answer} {json.dumps(sent, ensure_ascii=False)[:400]}")
        await home.tick(61 if kind == "studio_preview" else 1)
    return counted


made = asyncio.run(fixture.record())
assert json.loads(fixture.FILE.read_text(encoding="utf-8")) == made, "run studio_fixture.py and check the browser test"
for name, answer in made["answers"].items():
    assert not isinstance(answer, list), f"{name} was refused: {answer}"
counted = asyncio.run(replay())
assert {"studio_save", "studio_import", "studio_run", "studio_preview", "studio_curve", "studio_capture", "studio_explain", "studio_simulate",
        "studio_calibrate", "studio_draft"} <= counted.keys()
print("studio panel contract ok", counted)
