"""Stage only reviewed project files, never local backups or user configuration."""
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile
from distribution import COMPONENT, ICONS, NAME, verify, check_content

out = Path(sys.argv[1]).resolve()
stage = out / "ha-light-captain"
include = [
    "test_connect.py", "docs/CAPTAIN-CONNECT.md", "docs/FEATURE_AUDIT.md", "docs/IMPLEMENTATION_PLAN.md", "docs/LIGHTING_ARCHITECTURE.md", "docs/CAPTAIN_CONNECTION.md", "docs/USER_GUIDE.md", "docs/API.md", "docs/DEVELOPMENT_HISTORY.md", "CHANGELOG.md",
    "test_design.py", "rooms.test.cjs", "overview.test.cjs", "roomview.test.cjs", "test_timeline.py", "test_protection.py", "test_presence.py","test_groups.py","test_fixtures.py","test_virtual.py","test_builder.py","builder.test.cjs","test_dispatch.py","dispatch.test.cjs","test_connect31.py","test_setup.py","setup.test.cjs","fake_home.py","studio_fixture.py","studio_fixture.json","studio_sent.json","test_studio_core.py","test_studio.py","test_studio_connect.py","test_studio_panel.py","test_release.py","test_startup.py","test_optional_lock.py","test_ahead.py","studio.test.cjs","household.test.cjs","test_household.py","household_fixture.json","guest.test.cjs","test_unreachable.py","test_restart.py","test_leaving.py","test_room_switch.py","test_handover.py","handover.test.cjs","test_watch.py","test_house_light.py","slim.test.cjs","motion.test.cjs","pictures.test.cjs","contracts/setup-zones.json",
    "ARCHITECTURE.md", "DESIGN_SYSTEM.md", "FEATURE_MATRIX.md", "IMPLEMENTATION_PLAN.md", "ROOM_IMAGE_MANAGEMENT.md", "CAPTAIN_CONNECT.md", "AUTOMATION_ENGINE.md", "DECISION_ENGINE.md", "TESTING.md",
    "contracts/3.0/contract.json", "contracts/3.0/fixture.json", "contracts/3.0/snapshot.json",
    "README.md", "README.de.md", "LICENSE", "hacs.json", "docs/images/video.png", "docs/images/video-en.png", "docs/images/overview.png", "docs/images/overview-en.png", "docs/images/room.png", "docs/images/room-en.png", "docs/images/profiles.png", "docs/images/profiles-en.png", "docs/images/move.png", "docs/images/move-en.png", "test_house.py", "follow.test.cjs", "connect.test.cjs", "english.test.cjs", "build.py", "test_features.py", "test_controller.py", "test_rules.py",
    "distribution.py", "test_portable.py", "test_building.py", "scale.test.cjs", "panel.test.cjs", "brand.cjs",
    "brand/icon.svg", "room-art/render.cjs", "room-art/scenes.cjs", ".gitignore", "package_release.py"
]
include += [p.as_posix() for p in COMPONENT]
for item in include:
    check_content(item,Path(item).read_bytes())
    (stage / item).parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(item,stage/item)
folders = ("brand", "custom_components/light_captain/brand")
if not all((Path(folder)/file).is_file() for folder in folders
           for file in ("icon.png", "icon@2x.png")):
    subprocess.run(["node", "brand.cjs", str(stage)], check=True)
for folder in folders:
    (stage/folder).mkdir(parents=True,exist_ok=True)
    for file in ("icon.png", "icon@2x.png"):
        name = folder+"/"+file
        if Path(name).is_file():
            shutil.copyfile(name,stage/name)
        if not (stage/name).read_bytes().startswith(b"\x89PNG"):
            raise ValueError(f"Invalid PNG: {name}")
        include.append(name)
unexpected = [p.relative_to(stage) for p in (stage/"custom_components/light_captain").rglob("*")
              if p.suffix in {".js",".json",".py",".png",".webp",".yaml"} and p.relative_to(stage).as_posix() not in include]
if unexpected:
    raise ValueError(f"Unreviewed files in staging directory: {unexpected}")
for test in ("test_controller.py","test_features.py","test_rules.py","test_portable.py","test_building.py","test_connect.py","test_design.py","test_timeline.py","test_protection.py","test_presence.py","test_groups.py","test_fixtures.py","test_virtual.py","test_builder.py","test_dispatch.py","test_connect31.py","test_setup.py","test_household.py","test_studio_core.py","test_studio.py","test_studio_connect.py","test_studio_panel.py","test_release.py","test_startup.py","test_optional_lock.py","test_ahead.py","test_unreachable.py","test_restart.py","test_leaving.py","test_room_switch.py","test_handover.py","test_watch.py","test_house.py","test_house_light.py","build.py"):
    subprocess.run([sys.executable,"-B",test,str(out)],cwd=stage,check=True)
source = out / (NAME+"-Source.zip")
with zipfile.ZipFile(source,"w",zipfile.ZIP_DEFLATED) as z:
    for name in sorted(include):
        z.write(stage/name,name)
verify(source,include)
verify(out/(NAME+".zip"), COMPONENT+ICONS)
