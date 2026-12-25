"""What a house mode does with the light, room by room.

A mode never lights an empty room by itself. It decides how the automation switches a room on:
with own values, with a scene or not at all. Without an entry everything stays as built in.
"""
from homeassistant.core import Context

from . import engine, lamps, modes, protection, studio_config
from .sensing import usable

EVERYWHERE = "*"


def room_of(studio, z):
    """The room that all lamps of a zone share, otherwise None."""
    areas = {studio.area_of(e) for e in z["lights"]}
    return areas.pop() if len(areas) == 1 else None


def entry(studio, mode, area):
    """The stored choice for a room and whether it is its own. A scene that is gone counts as no choice."""
    rooms = studio.config["modes"].get(mode, {})
    for key in (area, EVERYWHERE):
        item = rooms.get(key) if key else None
        if item and not (item["kind"] == "scene" and not playable(studio, item["scene"])):
            return item, key != EVERYWHERE
    return None, False


def playable(studio, key):
    if key.startswith("scene."):
        # A scene is "unknown" until somebody used it for the first time.
        state = studio.hass.states.get(key)
        return bool(state and state.state != "unavailable")
    return studio.scene(key) is not None


def members(get, eid):
    """Lamps behind a group of Home Assistant or a bridge. Empty for a single lamp. Home Assistant reports a list or a set."""
    found = getattr(get(eid), "attributes", {}).get("entity_id")
    return set(found) if isinstance(found, (list, tuple, set, frozenset)) else set()


def single(get, ids):
    """Without groups whose lamps are listed themselves. Otherwise a group would switch what a lamp must not do."""
    return {e for e in ids if not members(get, e) & set(ids)}


def chosen(get, item):
    """The chosen lamps. A chosen group counts for each of its lamps."""
    return set(item["lights"]).union(*(members(get, e) for e in item["lights"]))


def wanted(studio, item, lights, get):
    """Values per lamp. Lamps that are missing here stay dark in this mode."""
    if item["kind"] == "off":
        return {}
    if item["kind"] == "values":
        some = chosen(get, item)
        return {e: {k: item[k] for k in ("level", "kelvin", "color")} for e in lights if not some or e in some}
    found = studio.env_now(studio.c.clock()).scene_values(studio.scene(item["scene"]))
    result = {}
    for eid in lights:
        value = found.get(eid)
        if value and value["on"]:
            effect = value.get("effect", "")
            result[eid] = dict(level=value["level"], kelvin=value.get("kelvin", 0), color=value.get("color", ""),
                               **({"effect": effect} if effect and effect in lamps.abilities(get(eid))["effects"] else {}))
    return result


def resolve(studio, z, get):
    """The choice for one zone in the current mode, ready for the engine, or None."""
    mode = engine.state(get, z["mode"]) if z["mode"] else None
    if mode not in studio.config["modes"]:
        return None
    area = room_of(studio, z)
    item, own = entry(studio, mode, area)
    if not item:
        return None
    base = dict(mode=mode, own=own, area=area, scene="", lights={}, level=0, kelvin=0, reason=mode, key=repr((mode, sorted(item.items()))))
    if item["kind"] == "scene":
        base["reason"] = mode+" · "+scene_name(studio, item["scene"])
    if item["scene"].startswith("scene.") and item["kind"] == "scene":
        return dict(base, scene=item["scene"], level=z["level"], off=False)
    found = wanted(studio, item, z["lights"], get)
    if not found:
        return dict(base, off=True, reason=mode+" · Licht bleibt aus")
    kelvins = {v["kelvin"] for v in found.values()}
    return dict(base, off=False, lights=found, level=max(v["level"] for v in found.values()), kelvin=kelvins.pop() if len(kelvins) == 1 else 0)


def scene_name(studio, key):
    if not key.startswith("scene."):
        return studio.scene(key)["name"]
    return getattr(studio.hass.states.get(key), "attributes", {}).get("friendly_name") or key


def free(c, z, r):
    """The automation of this zone may switch right now."""
    get = c.hass.states.get
    return bool(z["auto"] and not z["schedule"] and z["presence"] and not r.get("suspended") and not r.get("timeline")
                and c.clock() >= r.get("pause", 0) and not protection.guarded(z, get) and not protection.blocks(z, r, get))


def neighbours(c, area):
    """Zones with an automation or a trial in one room."""
    return [(z, r) for z, r in zip(c.zones, c.runtime) if (z["auto"] or z["trial"]) and area and room_of(c.studio, z) == area]


def holding(zones):
    """Lamps the automation switched on. A trial only pretends to."""
    return {e for z, r in zones if z["auto"] for e in r.get("owned") or ()}


def occupied(c, z, env, area):
    """A scene belongs to the whole room, so it stays until the last automatic zone there is empty."""
    return any(o["name"] != z["name"] and free(c, o, r) and c.studio.zone_presence(o, env) == "on" for o, r in neighbours(c, area))


async def play(c, r, house, slot, fade, force=False):
    """Start a Home Assistant scene for a room. Returns why not, or an empty text."""
    studio, get = c.studio, c.hass.states.get
    area, clock = house["area"], c.clock()
    zones = neighbours(c, area)
    if any(protection.blocks(z, s, get) for z, s in zones):
        return "Zusatzlicht aktiv"
    ids = {e for z, _ in zones for e in z["lights"]}
    if any(studio.taken(e) for e in ids):
        return "Szene oder Sonderfunktion aktiv"
    job = studio.rooms.get(area)
    held = holding(zones) | set(job["extras"] if job else ())
    if not force and any(engine.state(get, e) == "on" for e in ids-held):
        return "Licht bereits belegt"
    mine = [(z, s) for z, s in zones if s is r or free(c, z, s)]
    claimed = {e for z, _ in mine for e in z["lights"]}
    # Lamps without a running automation of their own go off together with the room, if they were dark before.
    extras = {e for e in ids-claimed if engine.state(get, e) == "off"} | (set(job["extras"])-claimed if job else set())
    await start(c, house["scene"], ids | studio.expand(dict(type="area", id=area)), fade)
    for z, s in mine:
        s.pop("pulse", None)
        s.update(owned=sorted(z["lights"]), level=house["level"], kelvin=0, house=house["key"], scene=True, lamps=None, withheld=None,
                 late=None, simulation=False, slot=slot, last_adjust=clock)
    studio.rooms[area] = dict(extras=sorted(extras))
    return ""


async def start(c, scene, ids, fade):
    """The lamps report on their own afterwards. For a moment these reports count as an answer to the scene."""
    ctx = Context()
    c.studio.contexts.append(ctx.id)

    def expect():
        for eid in ids:
            c.recent[eid] = dict(at=c.clock(), fade=fade, scene=True)
    expect()
    await c.hass.services.async_call("scene", "turn_on", {"entity_id": scene, **({"transition": fade} if fade else {})}, blocking=True, context=ctx)
    expect()


async def tidy(c):
    """Switch off what only the scene had switched on, once no zone of the room holds the scene any more."""
    studio, get = c.studio, c.hass.states.get
    for area, job in list(studio.rooms.items()):
        zones = neighbours(c, area)
        if any(z["auto"] and r.get("scene") and r.get("owned") for z, r in zones):
            continue
        studio.rooms.pop(area)
        if any(r.get("scene") and c.clock() < r.get("pause", 0) for _, r in zones):
            # A person took over the room. That includes these lamps.
            continue
        mine = holding(zones)
        orders = {e: dict(level=0, by="Hausmodus", reason="Szene beendet") for e in job["extras"]
                  if e not in mine and engine.state(get, e) == "on" and not studio.taken(e)}
        await studio.send(orders, c.clock())


async def switched(c):
    """A new mode was chosen. Rooms that want it change at once, all others when somebody comes in."""
    studio, get = c.studio, c.hass.states.get
    for eid in {z["mode"] for z in c.zones if z["mode"]}:
        mode, before = engine.state(get, eid), studio.modes.get(eid)
        if mode not in modes.MODES:
            continue
        studio.modes[eid] = mode
        # The first look after a start is no change.
        if before in (None, mode):
            continue
        for area, item in studio.config["modes"].get(mode, {}).items():
            if item["now"] and area != EVERYWHERE and entry(studio, mode, area)[0] is item:
                await at_once(c, eid, item, area)


async def at_once(c, eid, item, area):
    studio, get, clock = c.studio, c.hass.states.get, c.clock()
    zones = [(z, r) for z, r in neighbours(c, area) if z["mode"] in ("", eid)]
    rooms = [studio.zone_presence(z, studio.env_now(clock)) for z, _ in zones if z["presence"]]
    if rooms and "on" not in rooms:
        return
    own = set()
    for z, r in zones:
        # Choosing a mode is a decision by hand, so it ends an earlier pause. A pause without an end stays.
        paused, r["pause"] = r.get("pause", 0), 0
        if z["mode"] and free(c, z, r):
            r.pop("release", None)
            own.update(z["lights"])
            # Other zones of the room follow when somebody comes in. Switching off needs nobody.
            r["kick"] = item["kind"] == "off" or studio.zone_presence(z, studio.env_now(clock)) == "on"
        else:
            r["pause"] = paused
    known = {e for z, _ in zones for e in z["lights"]} or studio.expand(dict(type="area", id=area))
    known = {e for e in single(get, known | set(item["lights"])) if not studio.taken(e) and usable(get(e))
             and not ((pair := c.light_index.get(e)) and protection.blocks(*pair, get))}
    for key in known:
        studio.overrides.pop(key, None)
    if item["kind"] == "scene" and item["scene"].startswith("scene."):
        if not own:
            await start(c, item["scene"], known, 2)
        return
    found = wanted(studio, item, known, get)
    orders = {e: dict(found[e], on=True) if e in found else dict(level=0) for e in known-own}
    await studio.send({e: dict(o, fade=2, by="Hausmodus", reason="Hausmodus gewählt") for e, o in orders.items()}, clock)
