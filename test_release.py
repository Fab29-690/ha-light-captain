"""One version everywhere, complete packaging lists, matching service texts."""
import json
from pathlib import Path
import re

import distribution

ROOT = distribution.ROOT
read = lambda name: (ROOT/name).read_text(encoding="utf-8")
version = json.loads(read("manifest.json"))["version"]
assert set(re.findall(r"\?v=(\d+\.\d+\.\d+)", read("panel.js")+read("__init__.py"))) == {version}
assert f'"version":"{version}"' in read("__init__.py") and f'CaptainConnect(c,registries,"{version}")' in read("__init__.py")
assert Path("README.md").read_text(encoding="utf-8").startswith("# Light Captain "+version)
assert Path("CHANGELOG.md").read_text(encoding="utf-8").startswith("# "+version)

present = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*") if p.is_file() and "__pycache__" not in p.parts}
listed = {p.relative_to(ROOT).as_posix() for p in (*distribution.COMPONENT, *distribution.ICONS)}
assert present <= listed, f"not in the package: {sorted(present-listed)}"
assert listed-present <= {"brand/icon.png", "brand/icon@2x.png"}, f"missing: {sorted(listed-present)}"

# Every service and field has a name in both languages
schema, service = {}, None
for line in read("services.yaml").splitlines():
    if found := re.match(r"^(\w+):$", line):
        service = found[1]
        schema[service] = set()
    elif found := re.match(r"^    (\w+):$", line):
        schema[service].add(found[1])
api = read("studio_api.py").split("SERVICES = {")[1].split("\n}\n")[0]
assert set(schema) == set(re.findall(r'^    "(\w+)":', api, re.M))
shape = lambda v: {k: shape(x) for k, x in v.items()} if isinstance(v, dict) else None
texts = {lang: json.loads(read(f"translations/{lang}.json")) for lang in ("de", "en")}
assert shape(texts["de"]) == shape(texts["en"]) and json.loads(read("strings.json")) == texts["en"]
for lang in texts.values():
    assert {k: set(v["fields"]) for k, v in lang["services"].items()} == schema
print("release metadata ok")
