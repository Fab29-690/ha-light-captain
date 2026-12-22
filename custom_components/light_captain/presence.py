"""Local event-driven arrival and orientation lighting. No service access."""
from math import ceil

import voluptuous as vol


LABEL = {"arrival": "Heimkehr", "guide": "Orientierungslicht"}
CLOCK = vol.Match(r"^(?:[01]\d|2[0-3]):[0-5]\d$")
RESIDENT = vol.Match(r"^(person|device_tracker|input_boolean|binary_sensor)\.[a-z0-9_]+$")
FIELDS = {
    vol.Optional("residents", default=list): vol.All([RESIDENT], vol.Length(max=128), vol.Unique()),
    vol.Optional("arrivalProfiles", default=dict): vol.All({RESIDENT: {
        vol.Required("level"): vol.All(int, vol.Range(min=1,max=100)),
        vol.Required("seconds"): vol.All(int, vol.Range(min=5,max=3600)),
    }}, vol.Length(max=128)),
    vol.Optional("guideSensors", default=list): vol.All(
        [vol.Match(r"^(binary_sensor|input_boolean)\.[a-z0-9_]+$")],
        vol.Length(max=128), vol.Unique()),
    vol.Optional("firstArrival", default=False): bool,
}
for kind, start, end, level, seconds in (("arrival","00:00","00:00",65,180), ("guide","22:00","06:00",12,60)):
    FIELDS.update({
        vol.Optional(kind+"Start", default=start): CLOCK,
        vol.Optional(kind+"End", default=end): CLOCK,
        vol.Optional(kind+"Level", default=level): vol.All(int, vol.Range(min=1, max=100)),
        vol.Optional(kind+"Seconds", default=seconds): vol.All(int, vol.Range(min=5, max=3600)),
    })


def enabled(z):
    return bool(z.get("residents") or z.get("guideSensors"))


def validate(z):
    if not set(z["arrivalProfiles"]).issubset(z["residents"]):
        raise ValueError("Heimkehrprofil ohne ausgewählte Quelle")
    if any(profile["seconds"]<=z["fade"] for profile in z["arrivalProfiles"].values()):
        raise ValueError("Heimkehrprofil muss länger als die Überblendung dauern")
    if not enabled(z):
        return
    if z["schedule"]:
        raise ValueError("Für Heimkehr und Orientierung das reine Zeitprogramm deaktivieren")
    if not z["presence"] and z["extra"]:
        raise ValueError("Zusätzliche Präsenz benötigt einen Raumpräsenzsensor")
    if set(z["residents"]) & {z["presence"], *z["extra"], z["alternatePresence"]}:
        raise ValueError("Gebäudeanwesenheit und Raumpräsenz getrennt auswählen")
    if set(z["guideSensors"]) & {z["presence"], *z["extra"], z["alternatePresence"], *z["residents"]}:
        raise ValueError("Für die Orientierung einen eigenen Auslöser wählen")
    for kind, sources in (("arrival",z["residents"]),("guide",z["guideSensors"])):
        if sources and z[kind+"Seconds"] <= z["fade"]:
            raise ValueError("Die Leuchtdauer muss länger als die Überblendung sein")


def signal(eid, state):
    if not state or getattr(state, "attributes", {}).get("restored"):
        return None
    if eid.startswith(("person.", "device_tracker.")):
        return {"home":"on", "not_home":"off"}.get(state.state)
    return state.state if state.state in ("on","off") else None


def combine(sensors, get, require_all=False):
    """Keep unknown, clear and occupied distinct, including restored HA entities."""
    values = [signal(eid, get(eid)) if eid else None for eid in sensors]
    if not values:
        return None
    if require_all:
        if None in values:
            return None
        return "on" if all(value == "on" for value in values) else "off"
    if "on" in values:
        return "on"
    return None if None in values else "off"


def building(z, get):
    return {"on":"home","off":"away",None:"unknown"}[combine(z["residents"],get)]


def observe(z, r, eid, old, new, get, clock):
    """Only real rising edges qualify. Never infer an arrival from startup or recovery."""
    if signal(eid, old) != "off" or signal(eid, new) != "on":
        return
    if r.get("suspended") or r.get("timeline") or r.get("incident") or clock < r.get("pause",0):
        return
    kind = "arrival" if eid in z["residents"] else "guide"
    if kind == "arrival" and z["firstArrival"] and any(
            signal(other, get(other)) != "off" for other in z["residents"] if other != eid):
        return
    r.setdefault("edges", {})[kind] = (clock, eid)


def discard(r):
    r.pop("edges", None)
    r.pop("pulse", None)


def status(z, r, get, clock):
    if not enabled(z) and not z["presence"]:
        return None
    sensors = [z["presence"], *z["extra"]]
    if z["alternateSwitch"]:
        alternate = signal(z["alternateSwitch"],get(z["alternateSwitch"]))
        if alternate != "off":
            sensors = [z["alternatePresence"]] if alternate=="on" else []
    classes = {}
    for eid in (*sensors, *z["guideSensors"]):
        if not eid:
            continue
        source = getattr(get(eid),"attributes",{}).get("device_class")
        kind = {"motion":"motion","occupancy":"occupancy","presence":"occupancy",
                "door":"contact","window":"contact","opening":"contact","garage_door":"contact"}.get(source)
        if kind:
            classes.setdefault(kind,[]).append(eid)
    job = r.get("pulse") if r.get("owned") else None
    return dict(building=building(z,get) if z["residents"] else None,
                signals={kind:combine(ids,get) for kind,ids in classes.items()},
                missing=sum(signal(e,get(e)) is None for e in (*z["residents"], *z["guideSensors"])),
                kind=job["kind"] if job else None,
                remaining=max(0,ceil(job["until"]-clock)) if job else 0)


def in_window(z, kind, now):
    start, end, time = z[kind+"Start"], z[kind+"End"], now.strftime("%H:%M")
    return start == end or (start <= time < end if start < end else time >= start or time < end)


def evaluate(z, r, get, now, clock, room, lux, rule):
    """Return a short lighting decision, or None to defer to the regular room policy."""
    edges = r.pop("edges", {})
    job = r.get("pulse")
    if job and not r.get("owned"):
        r.pop("pulse")
        job = None
    if z["presence"] and room == "on":
        if job:
            # Hand over to the normal profile even within the same 15-minute slot.
            r.pop("pulse")
            r.pop("slot", None)
            r.pop("since", None)
        return None
    if not job and (r.get("owned") or (not edges and z["presence"])):
        return None

    mode = signal_value(get, z["mode"]) if z["mode"] else "Normal"
    if not job and z["presence"] and (mode not in ("Normal","Nacht") or r.get("simulation")):
        return None
    r["priority"] = "Komfort"
    if z["presence"] and room is None:
        return None, 0, "Präsenz unbekannt"
    reason = None
    if mode not in ("Normal", "Nacht"):
        reason = "Hausmodus"
    elif z["away"] and signal(z["away"],get(z["away"])) != "off":
        reason = "Abwesenheit oder Status fehlt"
    elif z["heating"] and (signal(z["heating"],get(z["heating"])) != "on"
                           or get(z["heating"]).attributes.get("away") is not False):
        reason = "Anwesenheitsfreigabe fehlt"
    elif rule.get("action") in ("block","release"):
        reason = "Regel sperrt Komfortlicht"
    elif not job and clock < r.get("lock",0):
        reason = "Wiedereinschaltsperre"
    elif z["lux"] and lux is None:
        reason = "Luxwert fehlt"
    elif z["lux"] and not job:
        alternate = z["alternateSwitch"] and signal_value(get,z["alternateSwitch"])=="on"
        threshold = z["alternateThreshold"] if alternate else z["threshold"]
        if lux >= threshold:
            reason = "Genug Tageslicht"

    # Arrival wins when a door contact and a tracker report together.
    for kind in ("arrival","guide"):
        if reason or kind not in edges or (job and job["kind"]=="arrival" and kind=="guide"):
            continue
        stamp, eid = edges[kind]
        if not 0 <= clock-stamp <= 5:
            continue
        if eid and signal(eid,get(eid)) != "on":
            continue
        if not in_window(z,kind,now):
            continue
        source = eid or r.get("assumed_arrival")
        profile = z["arrivalProfiles"].get(source,{}) if kind=="arrival" else {}
        level = profile.get("level",z[kind+"Level"])
        if mode=="Nacht" or (z["night"] and (now.hour >= 22 or now.hour < 6)):
            level = min(level,z["low"])
        until = clock + profile.get("seconds",z[kind+"Seconds"])
        r["pulse"] = dict(kind=kind,until=until)
        r["attributes"] = dict(power=LABEL[kind], brightness=LABEL[kind])
        return (None if job and level==r.get("level") else level), 0, LABEL[kind]

    if not job:
        return None, 0, reason or ("Kein passender Auslöser im Zeitfenster" if edges else "Warte auf Auslöser")
    label = LABEL[job["kind"]]
    if clock < job["until"] and mode not in ("Abwesend","Urlaub") and rule.get("action")!="release":
        r["attributes"] = dict(power=label, brightness=label)
        return None, 0, label
    if z["holdOff"] and signal(z["holdOff"],get(z["holdOff"])) != "off":
        return None, 0, "Ausschalten gesperrt"
    if mode is None or mode in ("unknown","unavailable","Manuell"):
        return None, 0, "Hausmodus pausiert"
    return 0, 0, label+" beendet"


def signal_value(get, eid):
    state = get(eid)
    return state.state if state and not getattr(state, "attributes", {}).get("restored") else None
