"""Ready-made templates. Each asks a few questions and produces ordinary, editable settings."""
from . import circadian, studio_config


def field(key, kind, label, **extra):
    return dict(key=key, kind=kind, label=label, **extra)


ZONE = field("zone", "zone", "Zone", required=True)
LIGHTS = field("lights", "lights", "Leuchten", required=True)
SENSORS = field("sensors", "presence", "Bewegungs- oder Präsenzmelder", required=True)


def numeric(key, label, default, low, high, unit=""):
    return field(key, "number", label, default=default, min=low, max=high, unit=unit)


def clock(key, label, default):
    return field(key, "time", label, default=default)


TEMPLATES = (
    dict(key="hall", name="Automatische Flurbeleuchtung", icon="door", fields=(ZONE,
         numeric("hold", "Licht bleibt an nach der letzten Bewegung", 90, 10, 1800, "s"),
         numeric("night", "Helligkeit in der Nacht", 10, 1, 100, "%")),
         text="Kurzer Nachlauf am Tag, gedämpftes Licht in der Nacht. Vor dem Ausschalten wird das Licht kurz dunkler."),
    dict(key="bath", name="Intelligente Badezimmerbeleuchtung", icon="shower", fields=(ZONE,
         field("door", "door", "Türkontakt"), numeric("hold", "Licht bleibt an nach der letzten Bewegung", 300, 30, 3600, "s")),
         text="Der Nachlauf wächst mit der Nutzungsdauer. Mit Türkontakt bleibt das Licht an, solange nach einer Bewegung die Tür geschlossen ist."),
    dict(key="living", name="Adaptive Wohnzimmerbeleuchtung", icon="sofa", fields=(ZONE,
         numeric("hold", "Nachlauf", 900, 60, 7200, "s")),
         text="Helligkeit und Lichtfarbe folgen dem Tag. Wer ruhig sitzt, bleibt nicht im Dunkeln."),
    dict(key="office", name="Tageslichtregelung im Büro", icon="desk", fields=(ZONE,
         field("lux", "lux", "Helligkeitssensor"), numeric("target", "Gewünschte Helligkeit", 500, 50, 2000, "lx"),
         numeric("hold", "Nachlauf", 600, 60, 7200, "s")),
         text="Hält die Raumhelligkeit und dimmt bei Tageslicht zurück."),
    dict(key="wake", name="Schlafzimmer-Aufwachlicht", icon="wake", fields=(LIGHTS, clock("time", "Aufwachzeit", "06:30"),
         field("days", "days", "Wochentage", default=[0, 1, 2, 3, 4]), numeric("minutes", "Dauer des Hochdimmens", 30, 5, 120, "min")),
         text="Dimmt von warm nach neutral hoch. Eine Bedienung von Hand beendet das Aufwachlicht."),
    dict(key="night", name="Nachtbeleuchtung", icon="moon", fields=(field("area", "area", "Raum", required=True),),
         text="Legt ein sehr warmes, dunkles Lichtprofil an. Es gilt im Raum, sobald der Schlafmodus aktiv ist, und schaltet nichts ein."),
    dict(key="tv", name="TV-Modus", icon="tv", fields=(field("players", "players", "Fernseher oder Medienspieler", required=True), LIGHTS,
         numeric("level", "Helligkeit", 15, 1, 100, "%"), field("off", "lights", "Diese Leuchten ausschalten")),
         text="Dimmt bei Wiedergabe und stellt danach den vorherigen Zustand wieder her."),
    dict(key="guest", name="Gäste-Modus", icon="guests", fields=(field("area", "areas", "Räume", required=True),
         numeric("factor", "Nachlauf verlängern", 3, 1, 10, "fach"), numeric("hours", "Endet spätestens nach", 24, 1, 720, "h")),
         text="Verlängert den Nachlauf in den gewählten Räumen und endet von selbst."),
    dict(key="vacation", name="Urlaubsbeleuchtung", icon="suitcase", fields=(LIGHTS, numeric("jitter", "Zufällige Abweichung", 15, 0, 60, "min"),
         numeric("keep", "Aufzeichnung behalten", 28, 7, 90, "Tage")),
         text="Merkt sich lokal, wann diese Leuchten an waren, und spielt das im Urlaubsmodus leicht verändert ab."),
    dict(key="follow", name="Mitlaufendes Licht", icon="walk", fields=(field("rooms", "rooms", "Räume mit Bewegungsmelder", required=True),
         numeric("level", "Helligkeit", 60, 1, 100, "%"), numeric("leave", "Verlassenen Raum ausschalten nach", 20, 0, 600, "s")),
         text="Schaltet den nächsten Raum ein und den verlassenen aus, wenn dort niemand mehr ist."),
    dict(key="path", name="Nachtweg", icon="path", fields=(SENSORS, field("lights", "lights", "Leuchten in Laufrichtung", required=True),
         numeric("delay", "Abstand zwischen den Leuchten", 2, 0, 30, "s"), numeric("level", "Helligkeit", 5, 1, 60, "%"),
         clock("start", "Beginn", "22:00"), clock("end", "Ende", "06:00")),
         text="Beleuchtet nachts den Weg, dunkel und warm. Die Deckenleuchten derselben Räume bleiben aus."),
    dict(key="saving", name="Energiesparbeleuchtung", icon="leaf", fields=(field("area", "areas", "Räume", required=True),
         numeric("max", "Automatik höchstens", 70, 10, 100, "%")),
         text="Begrenzt die Automatik, sobald der Energiesparmodus aktiv ist. Handbedienung und Szenen bleiben frei."),
    dict(key="doorbell", name="Türklingel-Lichtsignal", icon="bell", fields=(field("entity", "trigger", "Klingeltaster oder Sensor", required=True), LIGHTS,
         field("color", "color", "Farbe", default="#4a90d9"), numeric("pulses", "Anzahl", 2, 1, 6)),
         text="Zwei sanfte Lichtimpulse, danach der vorherige Zustand. In der Ruhezeit bleibt es dunkel."),
)


def catalog():
    return [dict(t, fields=[dict(f) for f in t["fields"]]) for t in TEMPLATES]


def lights(ids):
    return [dict(type="light", id=e) for e in ids]


def clean(template, values):
    """Only known answers, with defaults. Missing mandatory answers are named."""
    result = {}
    for f in template["fields"]:
        value = values.get(f["key"], f.get("default"))
        if value in (None, "", []) and f.get("required"):
            raise ValueError("Bitte auswählen: "+f["label"])
        if f["kind"] == "number":
            if type(value) is not int or not f["min"] <= value <= f["max"]:
                raise ValueError(f"{f['label']}: {f['min']} bis {f['max']}")
        elif f["kind"] in ("lights", "presence", "players", "areas", "days", "rooms"):
            value = value or []
            if not isinstance(value, list):
                raise ValueError("Auswahl prüfen: "+f["label"])
        elif value is not None and not isinstance(value, str):
            raise ValueError("Auswahl prüfen: "+f["label"])
        result[f["key"]] = value or ("" if f["kind"] not in ("number", "lights", "presence", "players", "areas", "days", "rooms") else value)
    return result


def profile(config, key):
    """Reuse an own profile made from the same template, otherwise add it."""
    source = next(t for t in circadian.TEMPLATES if t["key"] == key)
    found = next((p for p in config["profiles"] if p["name"] == source["name"]), None)
    if found:
        return found["id"], config["profiles"]
    new = dict({k: v for k, v in source.items() if k != "key"}, id=studio_config.slug(source["name"], {p["id"] for p in config["profiles"]}))
    return new["id"], [*config["profiles"], new]


def assign(config, key, target, **extra):
    taken = {a["id"] for a in config["assignments"]}
    kept = [a for a in config["assignments"] if a["target"] != target or a["state"] != extra.get("state", "")]
    return [*kept, dict(id=studio_config.slug("zuordnung", taken), profile=key, target=target, active=True, **extra)]


def build(key, values, config):
    """Return the changed sections. New functions start in trial, never live."""
    template = next((t for t in TEMPLATES if t["key"] == key), None)
    if not template:
        raise ValueError("Vorlage nicht gefunden")
    v = clean(template, values)

    def zone(**parts):
        old = config["zones"].get(v["zone"], {})
        return dict(config["zones"], **{v["zone"]: {**old, **{k: dict(old.get(k, {}), **p, active=True) for k, p in parts.items()}}})

    def function(kind, **data):
        names = {f["name"] for f in config["functions"]}
        name, index = template["name"], 2
        while name in names:
            name, index = f"{template['name']} {index}", index+1
        ident = studio_config.slug(name, {f["id"] for f in config["functions"]})
        return dict(functions=[*config["functions"], dict(id=ident, name=name, type=kind, run="trial", **data)])

    if key == "hall":
        return dict(zones=zone(presence=dict(hold=v["hold"], warnSeconds=10, warnLevel=20,
                                             windows=[dict(start="22:00", end="06:00", hold=v["hold"], level=v["night"])])))
    if key == "bath":
        return dict(zones=zone(presence=dict(hold=v["hold"], dynamic=True, maxHold=max(1800, v["hold"]), door=v["door"], warnSeconds=30)))
    if key == "living":
        ident, profiles = profile(config, "natural")
        return dict(profiles=profiles, assignments=assign(config, ident, dict(type="zone", id=v["zone"])),
                    zones=zone(presence=dict(hold=v["hold"], dynamic=True, maxHold=max(3600, v["hold"]), warnSeconds=60)))
    if key == "office":
        return dict(zones=zone(lux=dict(target=v["target"], band=max(10, v["target"]//10), sensors=[dict(entity=v["lux"], weight=100)] if v["lux"] else []),
                               presence=dict(hold=v["hold"], dynamic=True, maxHold=max(2400, v["hold"]), warnSeconds=30)))
    if key == "wake":
        return function("wake", targets=lights(v["lights"]), time=v["time"], days=v["days"], minutes=v["minutes"])
    if key == "night":
        ident, profiles = profile(config, "night")
        return dict(profiles=profiles, assignments=assign(config, ident, dict(type="area", id=v["area"]), state="sleep"))
    if key == "tv":
        return function("tv", players=v["players"], targets=lights(v["lights"]), level=v["level"], kelvin=2200, off=lights(v["off"]))
    if key == "guest":
        return function("guest", targets=[dict(type="area", id=a) for a in v["area"]], factor=v["factor"], hours=v["hours"])
    if key == "vacation":
        return function("replay", targets=lights(v["lights"]), jitter=v["jitter"], keep=v["keep"])
    if key == "follow":
        if len(v["rooms"]) < 2:
            raise ValueError("Mindestens zwei Räume mit Bewegungsmelder auswählen")
        return function("follow", rooms=[dict(name=r.get("name", ""), sensors=r["sensors"], targets=[dict(type="area", id=r["area"])]) for r in v["rooms"]],
                        level=v["level"], leave=v["leave"])
    if key == "path":
        # The ceiling groups of the user stay dark while the path is lit.
        chosen = set(v["lights"])
        protect = [dict(type="group", id=g["id"]) for g in config["groups"] if g["kind"] == "ceiling" and not chosen & set(g["lights"])]
        return function("path", sensors=v["sensors"], steps=[dict(target=dict(type="light", id=e), delay=min(120, i*v["delay"])) for i, e in enumerate(v["lights"])],
                        level=v["level"], start=v["start"], end=v["end"], protect=protect)
    if key == "saving":
        return function("eco", targets=[dict(type="area", id=a) for a in v["area"]], max=v["max"])
    return function("notify", entity=v["entity"], targets=lights(v["lights"]), color=v["color"], level=70, pulses=v["pulses"])
