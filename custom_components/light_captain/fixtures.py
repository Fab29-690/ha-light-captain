"""Private per-light presentation settings and opt-in consumption estimates."""
from math import isfinite
import re

import voluptuous as vol

LIGHT = vol.Match(re.compile(r"light\.[a-z0-9_]+\Z"))
ICONS = ("", "bulb", "pendant", "floor", "spot", "strip", "wall")


def watts(value):
    if not isfinite(value) or not 0 <= value <= 100000:
        raise vol.Invalid("Ungültige Leistung")
    return value


def validate(item):
    if item["standby"] > item["watts"]:
        raise vol.Invalid("Standby darf die Nennleistung nicht überschreiten")
    return item


POWER = vol.All(vol.Coerce(float), watts)
PROFILE = vol.All({
    vol.Optional("alias",default=""):vol.All(str,str.strip,vol.Length(max=80)),
    vol.Optional("icon",default=""):vol.In(ICONS),
    vol.Optional("favorite",default=False):bool,
    vol.Optional("watts",default=0):POWER,
    vol.Optional("standby",default=0):POWER,
},validate)
PROFILES = vol.All({LIGHT:PROFILE},vol.Length(max=10000))


def valid_item(item):
    if item.get("effect") and (not item["level"] or item["color"] or item["kelvin"]):
        raise vol.Invalid("Effekt benötigt eingeschaltetes Licht ohne feste Farbe")
    return item


def check_effects(items,get):
    """Do not send unsupported effects, even when availability changes after saving."""
    for item in items:
        effect=item.get("effect")
        if not effect:
            continue
        state=get(item["id"])
        attrs=getattr(state,"attributes",{})
        choices=attrs.get("effect_list")
        if (not state or state.state not in ("on","off") or attrs.get("restored")
                or not isinstance(choices,(list,tuple)) or effect not in choices):
            raise ValueError("Effekt nicht verfügbar · "+item["id"])


def energy_zone(z, profiles):
    """Provide an ephemeral, complete model without changing the saved zone."""
    if not profiles or z["energy"] or z["power"]:
        return z
    overrides = {eid: (profiles[eid]["watts"],profiles[eid]["standby"])
                 for eid in z["lights"] if eid in profiles and profiles[eid]["watts"]}
    if not overrides or (not z["watts"] and len(overrides)!=len(z["lights"])):
        return z
    fallback=(z["watts"],z["standby"])
    return dict(z,lightRatings={eid:overrides.get(eid,fallback) for eid in z["lights"]})
