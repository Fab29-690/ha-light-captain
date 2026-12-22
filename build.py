"""Check sources, exercise control decisions and package the local test release."""
import json
import sys
from pathlib import Path
import runpy
from zipfile import ZipFile, ZIP_DEFLATED

from distribution import ROOT as root, COMPONENT, ICONS, NAME, verify, check_content
files = list(COMPONENT) + [p for p in ICONS if p.is_file()]
for path in files:
    check_content(path.as_posix(),path.read_bytes())
    if path.suffix == ".py":
        compile(path.read_text(encoding="utf-8"), str(path), "exec")
    if path.suffix == ".json":
        json.loads(path.read_text(encoding="utf-8"))

decide = runpy.run_path(str(root / "logic.py"))["decide"]
zone = dict(presence="p", lux="l", away="a", threshold=150, low=8, level=70, night=True, delay=90)
cases = [
    ("on", "80", "off", False, 0, 12, 70),
    ("on", "80", "off", False, 0, 23, 8),
    ("on", "150", "off", False, 0, 12, None),
    ("on", "unknown", "off", False, 0, 12, None),
    ("on", "80", "on", False, 0, 12, None),
    ("on", "80", "unknown", False, 0, 12, None),
    ("off", "80", "off", False, 100, 12, None),
    ("off", "80", "off", True, 89, 12, None),
    ("off", "80", "off", True, 90, 12, 0),
    ("unknown", "80", "off", True, 90, 12, None),
    ("on", "600", "off", True, 0, 12, None),
]
for p, l, a, owned, elapsed, hour, expected in cases:
    assert decide(zone, dict(p=p,l=l,a=a), owned, elapsed, hour)[0] == expected
print(len(cases), "decision checks passed", flush=True)
from datetime import datetime, timedelta
from types import SimpleNamespace
profiles = runpy.run_path(str(root / "profiles.py"))
t = datetime(2026, 12, 13, 13)
z = dict(zone, name="Test", mode="m", shade="s", shadeLux=300, simulate=True,
         adaptive=True, lights=["test"], power="power")
def check(mode="Normal", owned=False, now=t, **states):
    return profiles["plan"](z, {"owned": owned}, dict({"p":"on","l":"80","a":"off","m":mode}, **states), now, 0, decide)
assert check()[:2] == (70,5000)
assert check("Nacht")[0] == 8
assert check("Manuell")[0] is None
assert check("Abwesend", True)[0] == 0
assert check(l="200")[0] is None
assert check(l="200",s="sun_protect")[0] == 70
assert check(l="unknown",s="sun_protect")[0] is None
assert check("Urlaub",p="off")[0] is None
windows = [t+timedelta(minutes=i) for i in range(600) if profiles["holiday"](z,t+timedelta(minutes=i))]
assert 60 <= len(windows) <= 165
assert check("Urlaub",now=windows[0],p="off")[0] == 45
assert check("Urlaub",now=windows[0])[0] is None
command = profiles["command"]
assert command({"supported_color_modes":["onoff"]},80,3000) == {}
assert command({"supported_color_modes":["color_temp"]},20,1000)["color_temp_kelvin"] == 2000
assert command({"supported_color_modes":["rgb"]},20,0,"#ff00aa")["rgb_color"] == [255,0,170]
assert command({"supported_features":32},0,fade=5) == {"transition":5}
stats = {}
get = {"power":SimpleNamespace(state="360",attributes={"unit_of_measurement":"W"}),
       "test":SimpleNamespace(state="on"),"p":SimpleNamespace(state="off")}.get
for stamp in (0,10,80):
    profiles["sample"](z,stats,get,t,stamp)
assert stats["kwh"] == .001 and stats["empty"] == 10
profiles["sample"](z,stats,get,t+timedelta(days=1),90)
assert stats["seconds"] == 0
print("17 profile, capability and energy checks passed")
name = Path(sys.argv[1] if len(sys.argv)>1 else ".") / (NAME+".zip")
with ZipFile(name, "w", ZIP_DEFLATED) as out:
    for path in files:
        out.write(path)
verify(name,files)
