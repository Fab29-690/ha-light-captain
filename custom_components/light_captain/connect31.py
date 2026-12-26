"""Captain Connect 3.1 for Light Captain: what this plugin shares and what it reads.

The format itself lives in captain_contract.py. Grants stay exactly as in 3.0.
"""
from . import captain_contract as contract, captain_exchange, engine, modes, room_switch

DOMAIN = "light_captain"
SENSORS = (("lux", "room.illuminance"), ("secondLux", "room.illuminance"),
           ("power", "energy.power"), ("energy", "energy.consumption"))
SOURCE = ("entity_id", "entity_registry_id", "device_id")


def shared(controller):
    """Captain Connect is on as soon as one zone is released."""
    return any(z["shareV3"] for z in controller.zones)


def wants_daylight(z, r, get):
    """A closed shutter keeps the sun out while this zone needs light."""
    return bool(z["daylightRequest"] and not r.get("pulse") and z["cover"]
                and (not z["mode"] or engine.state(get, z["mode"]) == "Normal")
                and engine.state(get, "sun.sun") == "above_horizon"
                and engine.state(get, z["shade"]) in ("down", "intermediate"))


# Every mode of modes.py with a stable key and the house modes it is right for.
# An evening scene suits any day at home. "Manuell" stops the regulation and says nothing.
AT_HOME = ("home", "vacation_home", "guests", "homeoffice")
HOUSE = {
    "Normal": ("normal", ("home", "vacation_home")), "Nacht": ("night", AT_HOME), "Abwesend": ("away", ("away",)),
    "Urlaub": ("vacation", ("vacation_away",)), "Filmabend": ("movie", AT_HOME), "Gäste": ("guests", ("guests",)),
    "Homeoffice": ("homeoffice", ("homeoffice",)), "Reinigung": ("cleaning", AT_HOME), "Manuell": ("manual", None),
}


def current(controller):
    """The modes of the released zones."""
    states = (controller.hass.states.get(z["mode"]) for z in controller.zones if z["shareV3"] and z["mode"])
    return {s.state for s in states if s and s.state not in ("unknown", "unavailable")}


def fits(controller):
    found = current(controller)
    return HOUSE.get(found.pop(), ("other", None))[1] if len(found) == 1 else None


def house(adapter):
    """The mode of the released zones, or None while no zone uses a mode."""
    found = current(adapter.controller)
    if not found:
        return None
    follower = getattr(adapter.exchange, "follower", None)
    report = follower.report() if follower else dict(fits=fits(adapter.controller), follows=False)
    if len(found) > 1:
        return contract.house("mixed", **report)
    name = found.pop()
    return contract.house(HOUSE.get(name, ("other",))[0], name=name, **report)


# --- Following the house mode: the modes of the zones and the house states of the studio

DEFAULTS = dict(home="Normal", vacation_home="Normal", guests="Gäste", homeoffice="Homeoffice", away="Abwesend", vacation_away="Urlaub")
STATES = {"Abwesend": "away", "Urlaub": "vacation", "Gäste": "guest"}


def selects(controller, action):
    """The mode helpers of the zones that know this mode, with their state."""
    for eid in sorted({z["mode"] for z in controller.zones if z["mode"].startswith("input_select.")}):
        state = controller.hass.states.get(eid)
        if state and action in (state.attributes.get("options") or ()):
            yield eid, state.state


def follower(controller, stored, save):
    def matches(action):
        # What the zones show counts. The house states of the studio may be set apart from it.
        return current(controller) == {action} and all(state == action for _, state in selects(controller, action))

    async def apply(action, _confirmed):
        if action not in modes.MODES:
            return
        studio, hass = controller.studio, controller.hass
        if studio:
            for mode, name in STATES.items():
                if (name in studio.data["house"]) != (mode == action):
                    studio.set_state(name, mode == action)
            studio.empty = studio.empty and not studio.data["house"]
        for eid, state in list(selects(controller, action)):
            if state != action:
                await hass.services.async_call("input_select", "select_option", {"entity_id": eid, "option": action}, blocking=True)
        controller.schedule(0)

    return captain_exchange.Follower(controller.hass, stored, defaults=DEFAULTS, valid=modes.MODES[:-1].__contains__,
                                     matches=matches, fits=lambda: fits(controller), apply=apply, save=save)


def followers(controller):
    """Plugins that adopt the house mode of 3D Captain by themselves right now."""
    exchange = getattr(controller.captain_connect, "exchange", None)
    houses = getattr(exchange, "houses", None) or ()
    return {h["plugin_id"] for h in houses if h["follows"]} if any(h["plugin_id"] == contract.HOUSE for h in houses) else set()


def snapshot(adapter, area_id=None):
    c = adapter.controller
    out = contract.Builder(DOMAIN, c.entry.entry_id, adapter.exchange.accepted if adapter.exchange else (),
                           house(adapter) if adapter.active else None)
    states = adapter.hass.states
    once = set()

    def add(area, floor, eid, field, value, kind, at=None):
        identity = adapter.identity(eid)
        # Two zones may use the same sensor or shutter in one room.
        if (area, field, eid) in once:
            return
        once.add((area, field, eid))
        out.add(area, floor, contract.make(field, value, kind, at, **{k: identity[k] for k in SOURCE}))

    for z, r, area, floor in adapter.shared_zones(area_id):
        for eid in z["lights"]:
            state = states.get(eid)
            on = state.state if state and state.state in ("on", "off") else None
            # A light keeps its state until it reports a change, so the state does not age.
            add(area, floor, eid, "lighting.state", on, "measured", contract.utc())
            level = state.attributes.get("brightness") if on == "on" else None
            if contract.number(level):
                add(area, floor, eid, "lighting.brightness", round(level * 100 / 255), "calculated")
            add(area, floor, eid, "device.area", area, "configured")
        for eid in filter(None, (z["presence"], *z["extra"])):
            state = states.get(eid)
            occupied = {"on": True, "off": False}.get(state.state) if state else None
            add(area, floor, eid, "room.occupancy", occupied, "measured", contract.utc())
        for key, field in SENSORS:
            if z.get(key):
                item = adapter.measure(z[key], field, None, adapter.now())
                add(area, floor, z[key], field, item["value"], "measured", item["measured_at"])
        if z["mode"]:
            mode = states.get(z["mode"])
            if mode and mode.state in modes.MODES:
                add(area, floor, z["mode"], "building.vacation", mode.state == "Urlaub", "calculated")
        # Only the kind, never the name a person gave it.
        if (studio := getattr(c, "studio", None)) and (area, "activity") not in once and (kind := studio.in_use(area)):
            once.add((area, "activity"))
            out.add(area, floor, contract.make("room.activity", kind, "calculated"))
        if z["cover"]:
            add(area, floor, z["cover"], "device.area", area, "configured")
            # Only a zone that really controls light may ask for daylight. A simulation or a paused zone never does.
            if z["auto"] and r.get("owned") and not r.get("suspended") and wants_daylight(z, r, states.get):
                add(area, floor, z["cover"], "shutter.recommendation", "open", "requested")
    return out.result()


def lighting(adapter, area_id=None):
    """What exists beside the 3.1 snapshot. Same release per zone, no persons, no rules, no sensor names.

    A scene appears only when the user offers it in Home Assistant and all its lamps belong
    to released rooms. Partners start it with scene.turn_on, so no second control path exists.
    """
    c, studio, rooms = adapter.controller, adapter.controller.studio, {}
    states, shared_lights = adapter.hass.states, set()
    for z, r, area, floor in adapter.shared_zones(area_id):
        shared_lights.update(z["lights"])
        room = rooms.setdefault(area, dict(area_id=area, floor_id=floor, lights=[], groups=[], automation="manual", override=False,
                                           profile=None, unavailable=0))
        room["lights"] = sorted({*room["lights"], *z["lights"]})
        # Switched off for good is no automation. A pause that ends by itself stays an automation with an override.
        off = room_switch.off(z, r)
        state = "manual" if off else "automatic" if z["auto"] and not z["trial"] else "trial" if z["trial"] else "manual"
        if ("manual", "trial", "automatic").index(state) > ("manual", "trial", "automatic").index(room["automation"]):
            room["automation"] = state
        room["override"] |= bool(r.get("paused")) and not off or bool(studio and any(e in studio.overrides for e in z["lights"]))
        room["unavailable"] += sum(engine.state(states.get, e) not in ("on", "off") for e in z["lights"])
        if profile := r.get("studio", {}).get("profile"):
            room["profile"] = profile["name"]
    result = dict(version=1, rooms=list(rooms.values()), scenes=[])
    if not studio or not rooms:
        return result
    for group in studio.config["groups"]:
        for room in rooms.values():
            found = sorted(set(group["lights"]) & set(room["lights"]))
            if found:
                room["groups"].append(dict(id=group["id"], name=group["name"], kind=group["kind"], lights=found))
    running = {j["scene"]["id"] for j in studio.jobs.values()}
    for scene in studio.config["scenes"]:
        lights = studio.scene_lights(scene["id"])
        if scene["expose"] and lights and lights <= shared_lights:
            finder = getattr(adapter.entities, "async_get_entity_id", None)
            result["scenes"].append(dict(id=scene["id"], name=scene["name"], area_id=scene["area"] or None, active=scene["id"] in running,
                                         entity_id=finder("scene", DOMAIN, "studio_"+scene["id"]) if finder else None, lights=sorted(lights)))
    return result


def paused(controller, z):
    """True while the joint daylight functions of this zone wait. The lights keep working."""
    exchange = getattr(controller.captain_connect, "exchange", None)
    return bool(exchange and z["cover"] and exchange.paused(z["cover"]))


def describe(adapter, entry, row):
    """Fill the partner row. A single bad value counts as missing, all others stay usable."""
    values, issues, _ = captain_exchange.read_partner(entry)
    rooms, devices, unknown = {}, set(), set()
    for item in values:
        area = item["area_id"]
        if adapter.areas.async_get_area(area) is None:
            unknown.add(area)
        room = rooms.setdefault(area, dict(area_id=area, conflicts=0, missing=0))
        room["missing"] += not contract.usable(item)
        if item["source"]["device_id"]:
            devices.add(item["source"]["device_id"])
    # A newer partner may send fields that this version does not know yet.
    invalid = [problem for problem, _ in issues if problem != "unknown_field"]
    row.update(connect_version=contract.VERSION, rooms=list(rooms.values()), devices=len(devices),
               capabilities=sorted({v["field"] for v in values}), issues=len(unknown),
               status="limited" if unknown or invalid else "connected" if values else "permission_required")
    if invalid:
        row["error"] = "invalid_values"
