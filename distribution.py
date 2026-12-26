"""Reviewed distribution boundary. Never scan a user's config for package inputs."""
import json
from pathlib import Path
import re
import zipfile

ROOT = Path("custom_components/light_captain")
COMPONENT = tuple(ROOT / name for name in (
    "__init__.py", "config_flow.py", "engine.py", "insights.py", "logic.py",
    "modes.py", "profiles.py", "panel.js", "manifest.json", "strings.json","connect_v3.py","timeline.py","protection.py","presence.py","groups.py","fixtures.py","house_light.py", "room_switch.py",
    "light.py", "virtual.py", "builder.py", "dispatch.py", "captain_contract.py", "captain_exchange.py", "connect31.py", "frontend/captain-deviations.js",
    "arbiter.py", "circadian.py", "functions.py", "health.py", "lamps.py", "library.py", "partners.py", "releases.py", "scene.py", "scenes.py",
    "sensing.py", "services.yaml", "simulator.py", "solar.py", "studio.py", "studio_api.py", "studio_config.py", "household.py", "frontend/household.js", "handover.py", "ownership.py", "frontend/handover.js", "sensor.py", "switch.py", "zone_entities.py", "watch.py", "frontend/studio.js", "translations/de.json", "translations/en.json",
    *(f"rooms/{kind}.webp" for kind in ("bath", "bedroom", "dining", "garage", "hall", "kids", "kitchen", "laundry", "living", "neutral", "office", "outdoor", "storage", "toilet")),
))
ICONS = (ROOT / "brand/icon.png", ROOT / "brand/icon@2x.png")
VERSION = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))["version"]
if not re.fullmatch(r"\d+\.\d+\.\d+",VERSION):
    raise ValueError("Invalid version")
NAME = "Light-Captain-" + VERSION
PRIVATE = re.compile(
    r"(?i)(?:\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b"
    r"|[A-Z]:[\\/]+Users[\\/]|/(?:home|Users)/[^/\s]+/|https?://[^/\s]+\.local\b"
    r"|Bearer\s+[a-z0-9._-]{12,}|eyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{10,}\."
    r"|\b[0-9a-f]{32}\b|\b[0-9A-HJKMNP-TV-Z]{26}\b)"
)


def check_content(path, data):
    if path.endswith(".png"):
        if not data.startswith(b"\x89PNG\r\n\x1a\n"):
            raise ValueError(f"Bad icon: {path}")
        return
    if path.endswith(".webp"):
        if data[:4] != b"RIFF" or data[8:12] != b"WEBP" or b"EXIF" in data or b"XMP " in data:
            raise ValueError(f"Bad picture: {path}")
        return
    if PRIVATE.search(data.decode("utf-8")):
        raise ValueError(f"Possible private data in {path}")


def verify(archive, paths):
    expected = {Path(p).as_posix() for p in paths}
    with zipfile.ZipFile(archive) as z:
        if len(z.namelist()) != len(expected) or set(z.namelist()) != expected or z.testzip():
            raise ValueError(f"Unexpected archive contents: {archive}")
        for path in expected:
            check_content(path,z.read(path))
    print(archive.name,len(expected),"entries verified")
