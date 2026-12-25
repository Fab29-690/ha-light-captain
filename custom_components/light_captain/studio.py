"""Runtime of the lighting studio: one loop from inputs to lamps.

1 read inputs, 2 check sensors, 3 collect requests, 4 resolve priorities,
5 compute the wanted state, 6 respect the lamp, 7 drop needless changes,
8 call Home Assistant, 9 log the reason. Zones keep their own engine and hand
their result over as one more request. Without studio settings nothing here acts.
"""
import asyncio
from collections import deque
from copy import deepcopy
from datetime import date, datetime, timedelta
import logging
from types import SimpleNamespace

from homeassistant.core import Context, callback
from homeassistant.helpers.event import async_track_state_change_event

from . import arbiter, circadian, engine, functions, groups, house_light, lamps, protection, releases, scenes, sensing, solar, studio_config, timeline
from .sensing import number, occupied, usable

LOG = logging.getLogger(__name__)
CENTRAL = (51.0, 10.0)
RETRY = 60
# What the zone engine calls its sources, as classes of the arbiter.
BRIGHTNESS = {"Tagesprofil": "adaptive", "Konstantlicht": "daylight", "Zone": "base", "Nachtlicht": "night",
              "Heimkehr": "resident", "Orientierungslicht": "resident"}
POWER = {"Komfort": "resident", "Hausmodus": "resident"}


class Env:
    """All inputs of one evaluation. The simulator builds the same object from assumed values."""

    def __init__(self, studio, get, now, clock, *, house=None, home="?", elevation=None):
        self.studio, self.get, self.now, self.clock = studio, get, now, clock
        self.place = studio.place
        self.table = arbiter.priorities(studio.config["priorities"])
        self.home = studio.residents(get) if home == "?" else home
        self.house = studio.house(get, now, self.home) if house is None else set(house)
        if home is False:
            self.house.add("away")
        self.elevation, self.azimuth = solar.position(now, *self.place)
        if elevation is not None:
            self.elevation = elevation
        self.dark = self.elevation < 0
        self.guest, self.events, self.samples, self.wait = [], [], {}, None
        self.recorded = studio.data["replay"]
        self.current = None

    def later(self, seconds):
        if seconds > 0:
            self.wait = seconds if self.wait is None else min(self.wait, seconds)

    def emit(self, kind, fn, **data):
        self.events.append((kind, fn or self.current, data))

    def expand(self, target):
        return self.studio.expand(target)

    def lit(self, eid):
        state = self.get(eid)
        return {"on": True, "off": False}.get(state.state) if state else None

    def scene(self, key):
        return self.studio.scene(key)

    def scene_values(self, scene):
        frames = scenes.compile_scene(scene, self.expand)
        return scenes.values(scene, frames, scenes.length(scene)[1], {})

    def request(self, key, cls, name, lights, **extra):
        return arbiter.request(key, cls, name, lights, table=self.table, **extra)

    def sun_minute(self, day, rising):
        return solar.minute(day, *self.place, self.now.tzinfo, rising)

    @staticmethod
    def day(text):
        return date.fromisoformat(text)

    @staticmethod
    def weekday(text):
        return date.fromisoformat(text).weekday()

    def sample(self, profile):
        if profile["id"] not in self.samples:
            self.samples[profile["id"]] = circadian.sample(profile, self.now, self.place)
        return self.samples[profile["id"]]


class Studio:
    def __init__(self, controller):
        self.c = controller
        self.hass = controller.hass
        self.data = dict(house={}, activities={}, replay={}, lamps={}, log=[], follow={})
        self.store = None
        self.dirty = False
        self.jobs, self.memory, self.zone_memory = {}, {}, {}
        self.overrides, self.held, self.before, self.wanted = {}, {}, {}, {}
        self.limited, self.fresh, self.shadow = set(), set(), {}
        self.contexts = deque(maxlen=400)
        # Who changed a lamp last. The context of its state may only belong to a later report of the device.
        self.sources, self.interest = {}, set()
        self.index, self.env, self.preview = {}, None, None
        # Last known house mode per helper, and lamps that a scene of a house mode switched on beside the zones.
        self.modes, self.rooms = {}, {}
        self.last_adaptive, self.failed = {}, {}
        self.next_save = 0
        self.cancel, self.listeners = None, []
        self.expose = None
        self.config, self.problems, self.revision = None, [], ""
        self.configure()

    # Settings and places

    @property
    def place(self):
        config = getattr(self.hass, "config", None)
        lat, lon = getattr(config, "latitude", None), getattr(config, "longitude", None)
        return (lat, lon) if isinstance(lat, (int, float)) and isinstance(lon, (int, float)) else CENTRAL

    def configure(self):
        stored = self.c.entry.options.get(studio_config.KEY)
        old = self.config
        self.config, self.problems = studio_config.load(stored)
        self.revision = groups.revision(self.config)
        self.empty = not stored and not self.data["house"]
        self.cache = {}
        known = {f["id"]: f for f in self.config["functions"]}
        if old:
            before = {f["id"]: f for f in old["functions"]}
            for key in [k for k in self.memory if known.get(k) != before.get(k)]:
                self.memory.pop(key)
            changed = {s["id"] for s in old["scenes"] if s != self.scene(s["id"])}
            for key in [k for k, j in self.jobs.items() if j["scene"]["id"] in changed]:
                self.jobs.pop(key)
            self.zone_memory = {k: v for k, v in self.zone_memory.items() if old["zones"].get(k) == self.config["zones"].get(k)}
        self.listen()
        if self.expose:
            self.expose()

    def close(self):
        if self.cancel:
            self.cancel()
            self.cancel = None
        for cancel in self.listeners:
            cancel()
        self.listeners.clear()

    def listen(self):
        """Watch only what the settings mention. An empty studio watches nothing."""
        self.close()
        self.interest = set()
        if self.empty or self.c.closed:
            return
        inputs, interest = set(), set()
        house = self.config["house"]
        inputs.update(house["residents"], filter(None, (house[k] for k in ("sleep", "vacation", "guest", "eco"))))
        for zone in self.config["zones"].values():
            for part in ("presence",):
                if zone.get(part, {}).get("active"):
                    inputs.update(s["entity"] for s in zone[part]["sensors"])
                    inputs.add(zone[part]["door"])
        for fn in self.config["functions"]:
            if fn["run"] == "off":
                continue
            inputs.update(fn.get("sensors", ()), fn.get("players", ()), (t["entity"] for t in fn.get("triggers", ())))
            inputs.update(s for room in fn.get("rooms", ()) for s in room["sensors"])
            inputs.update((fn.get("entity", ""), fn.get("person", "")))
            if fn.get("event"):
                self.listeners.append(self.hass.bus.async_listen(fn["event"], self.signal(fn["id"])))
            for target in studio_config.targets(fn):
                interest |= self.expand(target)
            if fn.get("scene"):
                interest |= self.scene_lights(fn["scene"])
        inputs.update(a["entity"] for a in self.config["activities"])
        for item in self.config["assignments"]:
            if item["active"]:
                interest |= self.expand(item["target"])
        for scene in self.config["scenes"]:
            interest |= self.scene_lights(scene["id"])
        self.inputs = {e for e in inputs if e}
        self.interest = interest
        cancels = []
        if self.inputs:
            cancels.append(async_track_state_change_event(self.hass, sorted(self.inputs), self.input_changed))
        if interest:
            cancels.append(async_track_state_change_event(self.hass, sorted(interest), self.light_changed))
        self.cancel = (lambda: [c() for c in cancels]) if cancels else None

    def signal(self, key):
        @callback
        def fired(event):
            self.memory.setdefault(key, {})["fired"] = True
            self.c.schedule(0)
        return fired

    def scene(self, key):
        return next((s for s in self.config["scenes"] if s["id"] == key), None)

    def scene_lights(self, key):
        scene = self.scene(key)
        found = set()
        for target in studio_config.targets(scene or {}):
            found |= self.expand(target)
        return found

    def area(self, eid):
        """Area of an entity, from itself or its device."""
        registry = getattr(self.c, "registry", None)
        entry = registry.async_get(eid) if registry else None
        if not entry:
            return None
        if getattr(entry, "area_id", None):
            return entry.area_id
        devices = getattr(self.c, "devices", None)
        device = devices.async_get(entry.device_id) if devices and getattr(entry, "device_id", None) else None
        return getattr(device, "area_id", None)

    def lights(self):
        """All single lamps with their area. A Home Assistant group is left out when its lamps are known."""
        if "all" not in self.cache:
            states = self.hass.states
            ids = states.async_entity_ids("light") if hasattr(states, "async_entity_ids") else [e for e in states if e.startswith("light.")]
            registry = getattr(self.c, "registry", None)
            known, found = set(ids), {}
            for eid in ids:
                members = getattr(states.get(eid), "attributes", {}).get("entity_id")
                if isinstance(members, (list, tuple)) and members and known.issuperset(members):
                    continue
                entry = registry.async_get(eid) if registry else None
                if entry and getattr(entry, "hidden_by", None) and eid not in self.c.light_index:
                    continue
                found[eid] = self.area(eid)
            self.cache["all"] = found
        return self.cache["all"]

    def floors(self):
        if "floors" not in self.cache:
            areas = getattr(self.c, "areas", None)
            found = {}
            for area in set(self.lights().values()) - {None}:
                entry = areas.async_get_area(area) if areas else None
                found[area] = getattr(entry, "floor_id", None)
            self.cache["floors"] = found
        return self.cache["floors"]

    def expand(self, target):
        """All lamps of a target. Unknown places give an empty set."""
        key = (target["type"], target["id"])
        if key in self.cache:
            return self.cache[key]
        kind, name = key
        if kind == "light":
            found = {name}
        elif kind == "group":
            found = set(next((g["lights"] for g in self.config["groups"] if g["id"] == name), ()))
        elif kind == "zone":
            found = set(next((z["lights"] for z in self.c.zones if z["name"] == name), ()))
        elif kind == "area":
            found = {e for e, a in self.lights().items() if a == name}
        elif kind == "home":
            found = set(self.lights())
        else:
            wanted = {name} if kind == "floor" else set(next((b["floors"] for b in self.config["buildings"] if b["id"] == name), ()))
            areas = {a for a, f in self.floors().items() if f in wanted}
            found = {e for e, a in self.lights().items() if a in areas}
        self.cache[key] = found
        return found

    @callback
    def forget_places(self, _event=None):
        """Rooms or lamps changed in Home Assistant."""
        self.cache = {}
        self.listen()

    # House state

    def residents(self, get):
        found = [occupied(e, get(e)) for e in self.config["house"]["residents"]]
        return True if "on" in found else None if not found or None in found else False

    def house(self, get, now, home):
        active = set()
        for name, entry in list(self.data["house"].items()):
            if entry.get("until") and now.timestamp() >= entry["until"]:
                self.data["house"].pop(name)
                self.dirty = True
                continue
            active.add(name)
        for name in ("sleep", "vacation", "guest", "eco"):
            eid = self.config["house"][name]
            if eid and usable(state := get(eid)) and state.state == "on":
                active.add(name)
        if home is False:
            active.add("away")
        if self.config["house"]["partners"] and (partner := getattr(self.c, "partners", None)):
            active |= partner.states()
        return active

    def set_state(self, name, active, hours=None):
        if active:
            self.data["house"][name] = dict(until=self.stamp()+hours*3600 if hours else None)
        else:
            self.data["house"].pop(name, None)
        self.dirty = True
        self.log("Haus", f"{STATE_NAMES[name]} {'ein' if active else 'aus'}", cls="resident")

    @staticmethod
    def stamp():
        return datetime.now().timestamp()

    # Light profiles

    def assignment(self, eid, env, wide=False):
        """The assignment that counts for one lamp now. wide leaves out groups and single lamps."""
        area = self.area_of(eid)
        activity = self.activity(area, env) if area else None
        best = None
        for order, item in enumerate(self.config["assignments"]):
            if not item["active"] or eid not in self.expand(item["target"]):
                continue
            kind = item["target"]["type"]
            if wide and kind in ("group", "light") or not circadian.applies(item, env.now, self.place[0], env.house):
                continue
            place = (arbiter.SCOPES.index(kind), circadian.specific(item), order)
            if best is None or place > best[0]:
                best = place, item
        if activity and activity["profile"] and (best is None or best[1]["target"]["type"] not in ("group", "light")):
            return dict(id="activity:"+activity["id"], profile=activity["profile"], target=dict(type="area", id=area),
                        brightness=True, temperature=True)
        return best[1] if best else None

    def area_of(self, eid):
        found = self.lights()
        return found[eid] if eid in found else self.area(eid)

    def profile(self, key):
        return next((p for p in self.config["profiles"] if p["id"] == key), None)

    def wish(self, item, env):
        """Values of an assignment at this moment."""
        profile = self.profile(item["profile"])
        if not profile:
            return None, None
        found = env.sample(profile)
        values = {}
        if item["brightness"] and "level" in found:
            values["level"] = found["level"]
        if item["temperature"]:
            values.update({k: found[k] for k in ("kelvin", "color") if found.get(k)})
        return values, (profile["id"], found["segment"])

    # Activities

    def activity(self, area, env):
        """Chosen by hand or detected by a device. The hand always wins."""
        entry = self.data["activities"].get(area)
        items = [a for a in self.config["activities"] if a["area"] == area]
        if entry and not self.is_simulated(env):
            if entry["until"] and env.now.timestamp() >= entry["until"]:
                self.data["activities"].pop(area)
                self.dirty = True
            else:
                return next((a for a in items if a["id"] == entry["id"]), None)
        if (assumed := getattr(env, "activities", None)) is not None:
            return next((a for a in items if a["id"] == assumed.get(area)), None)
        return next((a for a in items if a["entity"] and usable(s := env.get(a["entity"])) and s.state == a["state"]), None)

    def in_use(self, area):
        """What partners may know about a room: the kind of its activity. A running TV function counts as well."""
        env = self.env
        if not env:
            return None
        if item := self.activity(area, env):
            return item["kind"]
        for fn in self.config["functions"]:
            if fn["type"] == "tv" and fn["run"] == "live" and "start" in self.memory.get(fn["id"], {}):
                lamps = functions.lights(env, [*fn["targets"], *fn["off"], *fn["protect"]])
                if any(self.area_of(e) == area for e in lamps | (self.scene_lights(fn["scene"]) if fn["scene"] else set())):
                    return "tv"
        return None

    @staticmethod
    def is_simulated(env):
        return getattr(env, "simulated", False)

    def set_activity(self, area, key, clock, user=None):
        item = next((a for a in self.config["activities"] if a["id"] == key and a["area"] == area), None)
        if key and not item:
            raise ValueError("Aktivität nicht gefunden")
        before = self.data["activities"].pop(area, None)
        if before:
            old = next((a for a in self.config["activities"] if a["id"] == before["id"]), None)
            if old and old["scene"]:
                self.stop_scene(old["scene"], clock)
        if item:
            self.data["activities"][area] = dict(id=key, until=self.stamp()+item["minutes"]*60)
            if item["scene"]:
                self.start_scene(item["scene"], clock, user, minutes=item["minutes"])
            self.log(item["name"], "Raumaktivität gewählt", cls="mode")
        self.dirty = True

    # Scenes

    def start_scene(self, key, clock, user=None, *, minutes=None, scene=None, source="Szene"):
        scene = scene or self.scene(key)
        if not scene:
            raise ValueError("Szene nicht gefunden")
        frames = scenes.compile_scene(scene, self.expand)
        get = self.hass.states.get
        frames = {e: rows for e, rows in frames.items() if get(e)}
        if not frames:
            raise ValueError("Szene enthält keine vorhandene Leuchte")
        for job in list(self.jobs.values()):
            # The newer scene takes the lamp over for good, the older one never comes back.
            job["dropped"].update(frames)
            if job["dropped"].issuperset(job["frames"]):
                self.jobs.pop(job["key"], None)
        for eid in frames:
            self.overrides.pop(eid, None)
        end = dict(scene["end"], **({"mode": "time", "minutes": minutes} if minutes else {}))
        env = self.env_now(clock)
        eid = sorted(frames)[0]
        total = scenes.length(scene)[1]
        release = self.arm(end, clock, eid, env)
        if release["until"] is not None and end["mode"] == "time":
            release["until"] += total
        job = dict(key="scene:"+scene["id"], scene=scene, frames=frames, start=clock, release=release, eid=eid,
                   dropped=set(), initial={e: lamps.read(get(e)) or scenes.BLANK for e in frames}, user=user)
        self.jobs[job["key"]] = job
        self.log(scene["name"], source+" gestartet", cls="scene", lights=frames)
        self.fire("scene", id=scene["id"], name=scene["name"], phase="start")
        self.c.schedule(0)
        return job

    def stop_scene(self, key, clock, reason="Szene beendet"):
        """End playback. Lamps go back only when the scene says so."""
        job = self.jobs.pop("scene:"+key, None)
        if job:
            self.log(job["scene"]["name"], reason, cls="scene")
            self.fire("scene", id=job["scene"]["id"], name=job["scene"]["name"], phase="end")
            self.c.schedule(0)
        return bool(job)

    def scene_requests(self, env, jobs):
        for key, job in list(jobs.items()):
            elapsed = env.clock-job["start"]
            total = scenes.length(job["scene"])[1]
            presence, segment = self.context(job["eid"], env)
            if elapsed >= total and releases.due(job["release"], env.clock, presence=presence, segment=segment):
                jobs.pop(key)
                if jobs is self.jobs:
                    self.log(job["scene"]["name"], "Szene beendet · "+releases.TEXT[job["release"]["mode"]], cls="scene")
                    self.fire("scene", id=job["scene"]["id"], name=job["scene"]["name"], phase="end")
                continue
            wait = scenes.upcoming(job["scene"], job["frames"], elapsed)
            if wait:
                env.later(wait)
            elif job["release"]["until"]:
                env.later(job["release"]["until"]-env.clock)
            found = scenes.values(job["scene"], job["frames"], elapsed, job["initial"])
            found = {e: v for e, v in found.items() if e not in job["dropped"]}
            if found:
                yield env.request(key, "scene", job["scene"]["name"], found, since=job["start"],
                                  after="restore" if job["scene"]["restore"] else "leave", reason="Szene · "+job["scene"]["name"])

    # Special functions

    def run_function(self, key, active, clock):
        fn = next((f for f in self.config["functions"] if f["id"] == key), None)
        if not fn:
            raise ValueError("Sonderfunktion nicht gefunden")
        memory = self.memory.setdefault(key, {})
        if active:
            if fn["run"] == "off":
                raise ValueError("Sonderfunktion ist ausgeschaltet")
            if fn["type"] not in functions.MANUAL:
                raise ValueError("Diese Funktion startet über ihren Auslöser")
            memory.update(start=clock, dropped=set())
            for eid in functions.lights(self.env_now(clock), fn["targets"]):
                self.overrides.pop(eid, None)
        elif fn["type"] == "alarm":
            memory["stop"] = True
        else:
            functions.finish(memory, "Von Hand beendet")
            if fn["type"] == "guest":
                self.data["house"].pop("guest", None)
                self.dirty = True
            if fn["type"] == "follow":
                memory["rooms"] = {i: {"seen": r.get("seen")} for i, r in memory.get("rooms", {}).items()}
        self.log(fn["name"], "Gestartet" if active else "Von Hand beendet", cls="mode", trial=fn["run"] == "trial")
        self.c.schedule(0)

    def function_requests(self, env, memories, only=None):
        """Yield requests of all live functions. A trial runs along without being sent."""
        env.trials = {}
        for fn in self.config["functions"]:
            if fn["run"] == "off" and fn["id"] != only:
                continue
            memory = memories.setdefault(fn["id"], {})
            env.current = fn
            running = "start" in memory
            try:
                found = functions.evaluate(fn, env, memory)
            except Exception:
                LOG.exception("Function %s", fn["name"])
                memory["note"] = "Fehler, siehe Protokoll von Home Assistant"
                continue
            if memories is self.memory and not running and "start" in memory and fn["type"] in functions.MANUAL and fn["run"] == "live":
                # Like a start by hand: the function takes over lights somebody has set before.
                for eid in functions.lights(env, fn["targets"]):
                    self.overrides.pop(eid, None)
            if memories is self.memory and running != ("start" in memory) and fn["type"] != "follow":
                self.log(fn["name"], memory["note"] if running else "Gestartet", cls=found[0]["cls"] if found else "mode",
                         trial=fn["run"] == "trial")
                self.fire("function", id=fn["id"], name=fn["name"], kind=fn["type"], phase="end" if running else "start")
            if fn["run"] == "live" or fn["id"] == only:
                yield from found
            elif found:
                env.trials[fn["id"]] = found

    # Manual changes

    def rule(self, eid):
        """Return strategy for one lamp: its zone, otherwise the general setting."""
        pair = self.c.light_index.get(eid)
        zone = self.config["zones"].get(pair[0]["name"], {}) if pair else {}
        return zone.get("release") or self.config["release"]

    def zone_near(self, eid):
        """A zone with a presence sensor in the same place."""
        pair = self.c.light_index.get(eid)
        if pair and pair[0]["presence"]:
            return pair
        area = self.area_of(eid)
        if area:
            for z, r in zip(self.c.zones, self.c.runtime):
                if z["presence"] and any(self.area_of(e) == area for e in z["lights"]):
                    return z, r
        return None

    def context(self, eid, env):
        """Presence and profile section that decide about the return to automation."""
        pair = self.zone_near(eid)
        presence = self.zone_presence(pair[0], env) if pair else None
        item = self.assignment(eid, env)
        return presence, self.wish(item, env)[1] if item else None

    def zone_presence(self, z, env):
        cfg = self.config["zones"].get(z["name"], {}).get("presence")
        if cfg and cfg["active"]:
            return sensing.raw_presence(cfg, z["presence"], env.get)[0]
        return self.c.zone_inputs(z, env.get)[0]

    def arm(self, rule, clock, eid, env):
        mode = rule["mode"]
        presence, segment = self.context(eid, env)
        if (mode in ("enter", "leave") and not self.zone_near(eid)) or (mode == "profile" and segment is None):
            # Nothing could ever end it. The time limit is the safe way back.
            mode = "time"

        def sun(rising):
            found = solar.upcoming(env.now, *self.place, rising)
            return (found-solar.aware(env.now)).total_seconds() if found else None
        return releases.arm(mode, rule["minutes"], clock, sun=sun, segment=segment, presence=presence)

    def mine(self, context):
        return bool(context) and (context.id in self.contexts or getattr(context, "parent_id", None) in self.contexts)

    def changed_by(self, eid, old, new, clock):
        """Remember who changed a lamp. Later reports of the device carry a context of their own and say nothing."""
        if any(not s or s.state not in ("on", "off") for s in (old, new)):
            self.sources.pop(eid, None)
        elif old.state != new.state or lamps.changes(old, new):
            pair = self.c.light_index.get(eid)
            own = self.mine(new.context) or pair and new.context.id == pair[1].get("context") or self.c.echo(eid, new, clock)
            self.sources[eid] = "Light Captain" if own else lamps.origin(new.context)

    def origin(self, eid, state):
        """Who changed the lamp last, or None when nobody watched, for example since the last restart."""
        if eid in self.c.light_index or eid in self.interest:
            return self.sources.get(eid)
        return lamps.origin(state.context) if getattr(state, "context", None) else None

    @callback
    def input_changed(self, event):
        old, new = event.data.get("old_state"), event.data.get("new_state")
        for fn in self.config["functions"]:
            # The next press may follow before the next evaluation, so each one is remembered right here.
            if fn["run"] != "off" and fn.get("entity") == event.data.get("entity_id") and functions.pressed(fn, old, new):
                self.memory.setdefault(fn["id"], {})["fired"] = True
        if not old or not new or old.state != new.state:
            self.c.schedule(0)

    @callback
    def light_changed(self, event):
        eid = event.data.get("entity_id")
        old, new = event.data.get("old_state"), event.data.get("new_state")
        if (old is None) != (new is None):
            self.cache = {}
        if not old or not new or old.state not in ("on", "off") or new.state not in ("on", "off"):
            self.changed_by(eid, old, new, self.c.clock())
            self.c.schedule(0)
            return
        power = old.state != new.state
        clock = self.c.clock()
        pair = self.c.light_index.get(eid)
        own = self.mine(new.context) or bool(pair and new.context.id == pair[1].get("context"))
        self.changed_by(eid, old, new, clock)
        if power:
            self.record(eid, new.state == "on", own)
        if own or self.c.echo(eid, new, clock):
            return
        changed = {"power"} if power else lamps.changes(old, new)
        if not changed:
            return
        self.manual(eid, changed, new, clock, lamps.origin(new.context))

    def manual(self, eid, changed, new, clock, origin):
        """Somebody else changed the lamp. Automation steps back for exactly these properties."""
        if self.held.get(eid, {}).get("cls") in arbiter.SAFETY:
            # Safety light stays in charge. A lost command is repeated twice at most.
            return
        self.wanted.pop(eid, None)
        self.shadow.pop(eid, None)
        holder = self.held.pop(eid, None)
        self.before.pop(eid, None)
        if holder and holder["key"] == "preview":
            self.preview = None
        elif holder:
            job = self.jobs.get(holder["key"]) or self.memory.get(holder["key"].split(":")[1])
            if job is not None:
                fn = next((f for f in self.config["functions"] if "fn:"+f["id"] == holder["key"]), None)
                if fn and fn["type"] in ("wake", "sleep"):
                    functions.finish(job, "Abgebrochen durch Bedienung", ("next",))
                    for other in [e for e, h in self.held.items() if h["key"] == holder["key"]]:
                        self.held.pop(other)
                        self.before.pop(other, None)
                        self.wanted.pop(other, None)
                else:
                    job["dropped"] = set(job.get("dropped") or ()) | {eid}
        if "power" in changed:
            self.overrides.pop(eid, None)
            self.last_adaptive.pop(eid, None)
            if new.state == "on" and self.config["adaptive"]["onSwitch"]:
                self.fresh.add(eid)
        else:
            before = self.overrides.get(eid, {})
            self.overrides[eid] = dict(holds=set(before.get("holds", ())) | changed, origin=origin, since=clock,
                                       release=self.arm(self.rule(eid), clock, eid, self.env_now(clock)))
        if holder or "power" not in changed:
            self.log(eid, "Von Hand geändert · "+origin, cls="manual", lights=[eid],
                     detail="Beendet für diese Leuchte: "+holder["name"] if holder else "")
        self.c.schedule(0)

    def release_override(self, eid=None):
        found = [eid] if eid else list(self.overrides)
        for key in found:
            if self.overrides.pop(key, None):
                self.last_adaptive.pop(key, None)
                self.log(key, "Automatik wieder aktiv", cls="manual", lights=[key])
        self.c.schedule(0)

    def zone_paused(self, z, r, clock):
        """Called after a manual change in an automatic zone."""
        rule = self.config["zones"].get(z["name"], {}).get("release")
        r.pop("release", None)
        if not rule:
            return
        r["release"] = self.arm(rule, clock, z["lights"][0], self.env_now(clock))
        r["pause"] = r["release"]["until"] if r["release"]["until"] is not None else clock+releases.FAR

    def zone_release(self, z, r, env):
        """End a zone pause early when its condition is met."""
        job = r.get("release")
        if not job:
            return
        presence, segment = self.context(z["lights"][0], env)
        if releases.due(job, env.clock, presence=presence, segment=segment):
            r.pop("release")
            r["pause"] = 0
            self.log(z["name"], "Automatik wieder aktiv · "+releases.TEXT[job["mode"]], cls="manual")

    # Zone settings

    def tune(self, z, r, env, memory=None):
        """Return the zone as the engine should see it now. Unchanged without studio settings."""
        if self.empty or not (z["auto"] or z["trial"]):
            return z
        cfg = self.config["zones"].get(z["name"], {})
        room, light = cfg.get("presence"), cfg.get("lux")
        found = {}
        memory = self.zone_memory.setdefault(z["name"], {}) if memory is None else memory
        factor = max((f for lights, f in env.guest if lights.intersection(z["lights"])), default=1)
        info = r["studio"] = {}
        phase = None
        if room and room["active"] and z["presence"] and not self.asleep(z, env):
            state = sensing.presence(room, z["presence"], env.get, env.now, env.clock, memory.setdefault("presence", {}), factor)
            phase = state["phase"]
            info["presence"] = state
            found.update(fused=state["state"], delay=0)
            if state["until"]:
                env.later(state["until"]-env.clock)
            if state["window"] and state["window"]["level"]:
                found["level"] = state["window"]["level"]
        elif factor > 1:
            found["delay"] = min(14400, max(60, z["delay"])*factor)
        level = found.get("level", z["level"])
        item = self.assignment(z["lights"][0], env, wide=True)
        if item:
            wish, segment = self.wish(item, env)
            if wish:
                fields = [n for n, k in (("brightness", "level"), ("kelvin", "kelvin")) if k in wish]
                name = self.profile(item["profile"])["name"]
                found.update(adaptive=True, adaptiveFields=fields, slotMinutes=self.config["adaptive"]["interval"], profileName=name,
                             sampled=(max(1, round(level*wish.get("level", 100)/100)), wish.get("kelvin", 0)))
                info["profile"] = dict(name=name, **wish)
                if "color" in wish:
                    info["color"] = wish["color"]
        soon = self.ahead(z, env, light, memory) if light and light["ahead"] and z["cover"] else None
        if soon:
            info["ahead"] = soon
        if light and light["active"]:
            self.tune_lux(z, r, env, light, phase, level, item, found, info)
        elif soon and z["lux"] and engine.inputs(z, env.get)[1] is not None:
            # A zone with a simple threshold sees the room as it will be behind the closed shutter.
            found["luxValue"] = 0
        if house := house_light.resolve(self, z, env.get):
            found["house"] = house
            if house["scene"] and z["auto"] and r.get("owned") and not self.is_simulated(env) and self.c.zone_inputs({**z, **found}, env.get)[0] == "off" \
                    and house_light.occupied(self.c, z, env, house["area"]):
                found["fused"] = "on"
        return {**z, **found} if found else z

    @staticmethod
    def asleep(z, env):
        """The zone has its own second sensor set for sleeping. That choice stays in charge."""
        return bool(z["alternateSwitch"]) and occupied(z["alternateSwitch"], env.get(z["alternateSwitch"])) != "off"

    def tune_lux(self, z, r, env, light, phase, level, item, found, info):
        fallback = [dict(entity=e, weight=100) for e in (z["lux"], z["secondLux"]) if e]
        value, rows = sensing.lux(light, fallback, env.get)
        activity = self.activity(self.area_of(z["lights"][0]), env)
        target = sensing.setpoint(light, env.dark, phase, activity and activity["lux"])
        band = min(light["band"], max(1, target-1))
        current = r.get("level") if r.get("owned") else 0
        if "ahead" in info and value is not None:
            # Only the own lamps count from now on, so they get brighter while daylight is still there.
            value = min(value, light["contribution"]*(current or 0)/100)
        day = sensing.daylight(value, light["contribution"], current)
        high = min(level, light["max"])
        if "sampled" in found and env.table["adaptive"] >= env.table["daylight"] and "brightness" in found["adaptiveFields"]:
            # Both are active: the profile sets the upper limit, daylight decides below it.
            high = min(high, found["sampled"][0])
        low = min(light["min"], high)
        shutter = self.shutter(z, env) if light["shutter"] else None
        if shutter:
            info["shutter"] = shutter
            if shutter.get("moving"):
                r["waited"] = True
            elif r.pop("waited", False):
                # The shutter has stopped. Correct at once instead of waiting for the next interval.
                r["last_adjust"] = -1e9
        found.update(luxValue=value, targetLux=target, band=band, minDim=low, interval=light["interval"], threshold=max(1, round(target-band)),
                     lux=z["lux"] or "studio.lux", regulation=dict(light, min=low, max=high), daylightValue=day, offLux=0)
        if light["contribution"] and value is not None:
            # The first level already fits, so the lamp does not start bright and dim down.
            found["startLevel"] = max(low, min(high, round((target-day)*100/light["contribution"])))
        if light["off"]:
            found["offLux"] = target+band
            enough = day if light["contribution"] else value if current and current <= low else 0
            found["offValue"] = enough
        info["lux"] = dict(rows=rows, value=value, daylight=day, target=target, band=band, max=high, min=low)

    def shutter(self, z, env):
        """What the shutter does right now, read from Home Assistant and optionally from Shutter Captain."""
        state = env.get(z["cover"]) if z["cover"] else None
        found = {}
        if usable(state):
            position = number(state.attributes.get("current_position"))
            found.update(state=state.state, position=position, moving=state.state in ("opening", "closing"))
        if z["shade"] and usable(shade := env.get(z["shade"])):
            found["shading"] = shade.state in ("sun_protect", "heat_protect")
        if (partner := getattr(self.c, "partners", None)) and z["cover"]:
            found.update(partner.cover(z["cover"]))
        return found or None

    def ahead(self, z, env, light, memory):
        """A planned close of Shutter Captain, from shortly before it until the shutter has stopped.

        Only a forecast for the brightness. It never moves a shutter and never lights an empty room.
        Opening needs nothing in advance: dimming before the daylight arrives would make the room dark.
        """
        plan, job = self.shutter(z, env) or {}, memory.get("ahead")
        position, moving = plan.get("position"), bool(plan.get("moving"))
        when = datetime.fromisoformat(plan["closes"]) if plan.get("closes") else None
        if job:
            late = (env.now-job["at"]).total_seconds()
            if late < 0 and (when is None or abs((when-job["at"]).total_seconds()) > 120):
                job = None  # The plan was changed or the partner is silent.
            else:
                job["moved"] |= moving or position != job["position"]
                if late > 300 or job["moved"] and not moving:
                    job = None  # The sensor tells the truth again.
        closed = plan.get("state") == "closed" or position is not None and position <= 5
        if not job and when and not closed and not moving and 0 < (when-env.now).total_seconds() <= light["ahead"]*60:
            job = dict(at=when, position=position, moved=False)
        if not job:
            memory.pop("ahead", None)
            return None
        memory["ahead"] = job
        return dict(at=job["at"].isoformat())

    def finish(self, z, r, level, kelvin, reason, env):
        """Dim as a warning before switching off, and skip changes nobody would see."""
        state = r.get("studio", {}).get("presence")
        if not r.get("owned"):
            r.pop("dimmed", None)
            return level, kelvin, reason
        if state and state["phase"] == "warn":
            if not r.get("dimmed") and (r.get("level") or 0) > state["dim"]:
                r["dimmed"] = r["level"]
                return state["dim"], kelvin or r.get("kelvin", 0), "Schaltet gleich aus"
            return None, kelvin, "Schaltet gleich aus"
        if state and r.get("dimmed") and state["state"] == "on":
            back = r.pop("dimmed")
            r.pop("slot", None)
            return level or back, kelvin or r.get("kelvin", 0), reason
        shutter = r.get("studio", {}).get("shutter")
        if shutter and shutter.get("moving") and reason == "Konstantlicht":
            # Wait until the shutter has stopped instead of chasing it.
            return None, kelvin, "Rollladen in Bewegung"
        limits = self.config["adaptive"]
        if (level and r.get("level") and z.get("sampled") and reason.startswith("Tagesprofil")
                and abs(level-r["level"]) < limits["minLevel"] and abs((kelvin or 0)-(r.get("kelvin") or 0)) < limits["minKelvin"]):
            return None, kelvin, reason
        return level, kelvin, reason

    def zone_requests(self, z, r, eid, level, kelvin, env):
        """The zone decision as requests, one per property, so each can win or lose alone."""
        # While the engine only holds the light it names no sources. The last ones still apply.
        if level and r.get("attributes"):
            r["sources"] = r["attributes"]
        attributes, name = r.get("attributes") or r.get("sources") or {}, z["name"]
        power = POWER.get(r.get("priority"), "night" if attributes.get("brightness") == "Nachtlicht" else "presence")
        base = dict(scope="zone", since=0, after="leave", reason=r.get("reason") or name)
        result = [env.request("zone:"+name, power, name, {eid: dict(on=bool(level))}, **base)]
        if level and r.get("scene"):
            # The values belong to a scene of Home Assistant. Only the switching itself is known.
            return result
        own = (r.get("lamps") or {}).get(eid) if level else None
        if own:
            level, kelvin = own["level"], own["kelvin"]
        if level:
            for prop, key, value in (("brightness", "level", level), ("kelvin", "kelvin", kelvin)):
                if value:
                    source = attributes.get(prop)
                    cls = BRIGHTNESS.get(source, "presence" if source else "base")
                    result.append(env.request(f"zone:{name}:{prop}", cls, f"{name} · {source or 'Zone'}", {eid: {key: value}}, **base))
            for key in ("color", "effect") if own else ():
                if own.get(key):
                    result.append(env.request(f"zone:{name}:{key}", "presence", name, {eid: {key: own[key]}}, **{**base, "since": 1}))
            if not own and (color := r.get("studio", {}).get("color")):
                result.append(env.request(f"zone:{name}:color", "adaptive", name, {eid: {"color": color}}, **{**base, "since": 1}))
        return result

    def arbitrate(self, z, r, eid, level, kelvin):
        """Called before a zone sends. None means a higher request holds this lamp."""
        env = self.env
        found = self.index.get(eid)
        if not env or not found:
            if level and (own := (r.get("lamps") or {}).get(eid)):
                return dict(own, id=eid)
            color = r.get("studio", {}).get("color") if level else None
            return dict(id=eid, level=level, kelvin=kelvin, **({"color": color} if color else {}))
        result = arbiter.resolve(eid, [*found, *self.zone_requests(z, r, eid, level, kelvin, env)], env.clock)
        top = result["winners"].get("power")
        if top and not top["by"]["key"].startswith("zone:"):
            if eid in self.held:
                self.shadow[eid] = (level, kelvin)
            return None
        wanted = arbiter.command(result) or {}
        self.wanted[eid] = dict(cmd=wanted, at=env.clock, tries=0)
        if any(w.get("limited") for w in result["winners"].values()):
            self.limited.add(eid)
        return dict(id=eid, level=wanted.get("level", level) if level else 0, kelvin=wanted.get("kelvin", 0),
                    color=wanted.get("color", ""), effect=wanted.get("effect"))

    def owned(self, eid, env=None):
        """The zone automation switched this lamp on. A trial zone only pretends to."""
        if self.is_simulated(env):
            return eid in env.owned
        pair = self.c.light_index.get(eid)
        return bool(pair and not pair[0]["trial"] and eid in (pair[1].get("owned") or ()))

    def taken(self, eid):
        """A scene or function holds this lamp, so the zone must not count it as occupied."""
        return eid in self.held

    # Evaluation

    def env_now(self, clock):
        return Env(self, self.hass.states.get, self.c.now(), clock)

    def collect(self, env, jobs, memories, overrides, only=None):
        """All current requests except those of the zones."""
        found = [*self.function_requests(env, memories, only), *self.scene_requests(env, jobs)]
        if self.preview and not self.is_simulated(env):
            if env.clock >= self.preview["until"]:
                self.preview = None
            else:
                env.later(self.preview["until"]-env.clock)
                found.append(env.request("preview", "scene", "Live-Vorschau", self.preview["values"], after="restore",
                                         priority=env.table["manual"]+1 if env.table["manual"]+1 < env.table["emergency"] else env.table["manual"],
                                         since=self.preview["start"]))
        for eid, entry in overrides.items():
            found.append(env.request("manual:"+eid, "manual", "Von Hand eingestellt", {eid: {}}, scope="light", holds=entry["holds"],
                                     since=entry["since"], reason="Von Hand eingestellt · "+entry["origin"]))
        found.extend(self.adaptive_requests(env))
        return found

    def adaptive_requests(self, env):
        """Profiles only adjust lamps that are already on. They never switch anything on."""
        rows = {}
        for item in self.config["assignments"]:
            if item["active"]:
                for eid in self.expand(item["target"]):
                    rows.setdefault(eid, None)
        for area in {a["area"] for a in self.config["activities"]}:
            if (current := self.activity(area, env)) and current["profile"]:
                rows.update({e: None for e in self.expand(dict(type="area", id=area)) if e not in rows})
        joined = {}
        for eid in rows:
            if env.lit(eid) is not True:
                continue
            pair = self.c.light_index.get(eid)
            if pair and pair[1].get("timeline"):
                continue
            item = self.assignment(eid, env)
            if not item:
                continue
            kind = item["target"]["type"]
            if self.owned(eid, env) and kind not in ("group", "light"):
                continue
            values, segment = self.wish(item, env)
            if values:
                joined.setdefault((item["id"], kind, segment), {})[eid] = values
        for (key, kind, segment), values in joined.items():
            name = self.profile(segment[0])["name"]
            yield env.request("profile:"+key, "adaptive", name, values, scope=kind, reason="Lichtprofil · "+name)

    @staticmethod
    def by_light(requests):
        index = {}
        for item in requests:
            for eid in item["lights"]:
                index.setdefault(eid, []).append(item)
        return index

    def begin(self, clock):
        """First half of a tick: know all requests before any zone sends."""
        if self.empty:
            return None
        if self.c.partners:
            self.c.partners.refresh(clock)
        env = self.env = self.env_now(clock)
        for eid, entry in list(self.overrides.items()):
            presence, segment = self.context(eid, env)
            if releases.due(entry["release"], clock, presence=presence, segment=segment):
                self.overrides.pop(eid)
                self.last_adaptive.pop(eid, None)
                self.log(eid, "Automatik wieder aktiv · "+releases.TEXT[entry["release"]["mode"]], cls="manual", lights=[eid])
            elif entry["release"]["until"]:
                env.later(entry["release"]["until"]-clock)
        self.requests = self.collect(env, self.jobs, self.memory, self.overrides)
        self.index = self.by_light(self.requests)
        for kind, fn, data in env.events:
            if kind == "skipped":
                self.log(fn["name"], data["note"], cls="mode", trial=fn["run"] == "trial")
            elif fn["run"] == "live":
                self.fire(kind, id=fn["id"], name=fn["name"], **data)
                if kind == "wake" and data["phase"] == "start" and fn.get("shutter"):
                    self.ask_daylight(fn, env)
        return env

    def ask_daylight(self, fn, env):
        """Only a hint. Whoever owns the shutter decides what to do with it."""
        for area in sorted({a for e in functions.lights(env, fn["targets"]) if (a := self.area_of(e))}):
            self.hass.bus.async_fire("light_captain_daylight_request", {"area_id": area, "reason": "wake"})

    async def apply(self):
        """Second half of a tick: send what differs and hand lamps back."""
        env = self.env
        if self.empty or not env:
            return
        clock, orders = env.clock, {}
        touched = set(self.index) | set(self.held) | self.limited
        for eid in sorted(touched):
            pair = self.c.light_index.get(eid)
            if pair and protection.blocks(*pair, self.hass.states.get):
                self.held.pop(eid, None)
                self.before.pop(eid, None)
                self.wanted.pop(eid, None)
                continue
            order = self.decide(eid, env, pair)
            if order:
                orders[eid] = order
        self.fresh.clear()
        await self.send(orders, clock)
        if env.wait is not None:
            self.c.schedule(max(.05, env.wait))

    def decide(self, eid, env, pair):
        """One lamp: who holds it, what should it do, is a command needed."""
        zone = self.owned(eid) and pair[1].get("level")
        found = list(self.index.get(eid, ()))
        if zone:
            found += self.zone_requests(*pair, eid, pair[1]["level"], pair[1].get("kelvin"), env)
        result = arbiter.resolve(eid, found, env.clock)
        winners = result["winners"]
        holder = next((winners[p]["by"] for p in ("power", "brightness", "color", "effect") if p in winners
                       and winners[p]["value"] is not None and winners[p]["by"]["key"].split(":")[0] in ("fn", "scene", "preview")), None)
        state = self.hass.states.get(eid)
        if not usable(state) or state.state not in ("on", "off"):
            return None
        if holder:
            if eid not in self.held:
                self.before[eid] = dict(lamps.read(state) or scenes.BLANK, on=state.state == "on")
                if pair and pair[1].get("timeline"):
                    timeline.stop(*pair, env.clock, "Folge beendet · "+holder["name"])
            self.held[eid] = dict(key=holder["key"], name=holder["name"], after=holder["after"], cls=holder["cls"],
                                  priority=holder["priority"], reason=holder["reason"])
            return self.changed(eid, arbiter.command(result), env, state, holder)
        limited = any(w.get("limited") for w in winners.values())
        was = eid in self.limited
        (self.limited.add if limited else self.limited.discard)(eid)
        if eid in self.held:
            return self.back(eid, env, pair, zone, result, state)
        if zone:
            narrow = any(w["by"]["cls"] == "adaptive" and w["by"]["scope"] in ("group", "light") for w in winners.values())
            manual = any(w["by"]["cls"] == "manual" for w in winners.values())
            return self.changed(eid, arbiter.command(result), env, state, None) if (limited or was or narrow) and not manual else None
        owner = arbiter.owner(result)
        if owner and any(w["by"]["cls"] == "adaptive" for w in winners.values()):
            return self.adapt(eid, arbiter.command(result), env, state)
        return None

    def back(self, eid, env, pair, zone, result, state):
        """The last scene or function let go. Newer manual changes were already sorted out."""
        holder, before = self.held.pop(eid), self.before.pop(eid, None)
        shadow = self.shadow.pop(eid, None)
        self.wanted.pop(eid, None)
        if zone:
            pair[1].pop("slot", None)
            if pair[1].get("scene"):
                # The zone starts the scene of the house mode once more.
                pair[1].pop("house", None)
                self.c.schedule(0)
                return None
            return dict(arbiter.command(result) or {}, by=holder["name"], reason="Zurück zur Automatik")
        if shadow and not shadow[0]:
            return dict(level=0, by=holder["name"], reason="Raum inzwischen leer")
        if holder["after"] == "leave" or not before:
            return None
        if holder["after"] == "off" or not before["on"]:
            return dict(level=0, by=holder["name"], reason="Vorheriger Zustand") if state.state == "on" else None
        return dict({k: before[k] for k in ("level", "kelvin", "color", "effect") if before.get(k)}, on=True,
                    by=holder["name"], reason="Vorheriger Zustand")

    def changed(self, eid, cmd, env, state, holder):
        """Compare with the last order, not with the lamp, so rounding never causes a loop."""
        if not cmd or self.blocked(eid, env.clock):
            return None
        fade = next((r["lights"][eid].get("fade") for r in self.index.get(eid, ()) if holder and r["key"] == holder["key"]), None)
        last = self.wanted.get(eid)
        if last and last["cmd"] == cmd:
            lost = (last["tries"] < 2 and env.clock-last["at"] > 15+last.get("fade", 0)
                    and (cmd.get("on") and state.state == "off" or cmd.get("level") == 0 and state.state == "on"))
            if not lost:
                return None
            lamps.count(self.data["lamps"], eid, env.now, "silent")
            last["tries"] += 1
            last["at"] = env.clock
        else:
            self.wanted[eid] = dict(cmd=cmd, at=env.clock, tries=0, fade=fade or 0)
        return dict(cmd, fade=fade, by=holder["name"] if holder else "", reason=holder["reason"] if holder else "Angepasst")

    def blocked(self, eid, clock):
        """After a failed command the lamp gets a break that doubles up to half an hour."""
        return clock < self.failed.get(eid, (0, 0))[0]

    def adapt(self, eid, cmd, env, state):
        """Rate limit for profiles: visible steps only, at most once per interval."""
        if state.state != "on" or not cmd or self.blocked(eid, env.clock):
            return None
        cfg, last = self.config["adaptive"], self.last_adaptive.get(eid)
        source = sorted(r["key"] for r in self.index.get(eid, ()) if r["cls"] == "adaptive")
        fresh = eid in self.fresh or not last or last["source"] != source
        if not fresh:
            if env.clock-last["at"] < cfg["interval"]*60:
                return None
            small = (abs(cmd.get("level", 0)-last["cmd"].get("level", 0)) < cfg["minLevel"]
                     and abs(cmd.get("kelvin", 0)-last["cmd"].get("kelvin", 0)) < cfg["minKelvin"]
                     and cmd.get("color") == last["cmd"].get("color"))
            if small:
                return None
        self.last_adaptive[eid] = dict(cmd=cmd, at=env.clock, source=source)
        return dict(cmd, fade=min(2, cfg["fade"]) if eid in self.fresh else cfg["fade"], by="Lichtprofil", reason="Lichtprofil")

    async def send(self, orders, clock):
        """Join equal commands, call Home Assistant once per group and isolate failures."""
        get, calls = self.hass.states.get, {}
        limits = self.config["lights"]
        for eid, order in orders.items():
            state = get(eid)
            call = lamps.convert(state, order, limits.get(eid))
            if call:
                service, data = call
                calls.setdefault((service, repr(sorted(data.items()))), (service, data, []))[2].append(eid)
        queue = deque(calls.values())
        while queue:
            service, data, ids = queue.popleft()
            ctx = Context()
            self.contexts.append(ctx.id)
            for eid in ids:
                self.c.remember(eid, get(eid), dict(data, on=service == "turn_on"), clock)
            try:
                async with asyncio.timeout(10):
                    await self.hass.services.async_call("light", service, {"entity_id": ids if len(ids) > 1 else ids[0], **data},
                                                        blocking=True, context=ctx)
            except Exception as err:
                if len(ids) > 1:
                    # One faulty lamp must not hold back the others. Ask each one alone.
                    queue.extend((service, data, [eid]) for eid in ids)
                    continue
                eid = ids[0]
                tries = self.failed.get(eid, (0, 0))[1]
                self.failed[eid] = (clock+min(1800, RETRY*2**tries), min(5, tries+1))
                self.wanted.pop(eid, None)
                self.last_adaptive.pop(eid, None)
                lamps.count(self.data["lamps"], eid, self.c.now(), "failed")
                self.dirty = True
                self.log(orders[eid].get("by") or "Leuchte", "Befehl fehlgeschlagen · "+type(err).__name__, cls="base", lights=ids, error=True, merge=True)
                continue
            for eid in ids:
                self.failed.pop(eid, None)
            first = orders[ids[0]]
            quiet = first.get("by") == "Lichtprofil"
            self.log(first.get("by") or "Automatik", first.get("reason") or "", cls="adaptive" if quiet else "mode", lights=ids,
                     action="Aus" if service == "turn_off" else f"{data.get('brightness_pct', '')} %".strip() if "brightness_pct" in data else "Ein",
                     merge=True)

    # Recording, log and storage

    def record(self, eid, on, own):
        """Remember on and off times for the holiday playback. Only selected lamps, only locally."""
        fn = next((f for f in self.config["functions"] if f["type"] == "replay" and f["record"] and f["run"] != "off"
                   and eid not in f["exclude"] and eid in functions.lights(self, f["targets"])), None)
        if not fn or self.env and "vacation" in self.env.house:
            return
        holder = self.held.get(eid, {})
        if holder.get("cls") == "mode":
            return
        now = self.c.now()
        minute = now.hour*60+now.minute
        days = self.data["replay"].setdefault(eid, {})
        today = days.setdefault(now.date().isoformat(), [])
        if on:
            if len(today) < 40 and not (today and today[-1][1] == 1440):
                today.append([minute, 1440])
        elif today and today[-1][1] == 1440:
            today[-1][1] = max(today[-1][0]+1, minute)
            if today[-1][1]-today[-1][0] < 3:
                today.pop()
        elif not today and (before := days.get((now.date()-timedelta(days=1)).isoformat())) and before[-1][1] == 1440:
            today.append([0, max(1, minute)])
        for key in sorted(days)[:-fn["keep"]]:
            days.pop(key)
        self.dirty = True

    def measure(self, now, clock):
        """Running time and calculated energy per lamp, once per tick."""
        profiles = self.c.entry.options.get("lightProfiles", {})
        self.dirty |= lamps.measure(self.data["lamps"], self.c.zones, profiles, self.hass.states.get, now, clock,
                                    self.c.lamp_clock, self.config["health"]["reference"])

    def log(self, name, text, *, cls="base", lights=(), action="", detail="", trial=False, error=False, merge=False):
        now = self.c.now()
        entries = self.data["log"]
        row = dict(time=now.isoformat(timespec="seconds"), name=name, text=text, cls=cls, count=len(lights), lights=sorted(lights)[:12],
                   action=action, detail=detail, trial=trial, error=error)
        if merge and entries and entries[0]["name"] == name and entries[0]["text"] == text and entries[0]["lights"] == row["lights"]:
            # A ramp is one event with a changing value, not a hundred lines.
            entries[0].update(action=action, last=row["time"])
        else:
            entries.insert(0, row)
        cfg = self.config["log"]
        oldest = (now-timedelta(days=cfg["days"])).isoformat(timespec="seconds")
        del entries[cfg["entries"]:]
        while entries and entries[-1]["time"][:19] < oldest[:19]:
            entries.pop()
        self.dirty = True

    def fire(self, kind, /, **data):
        self.hass.bus.async_fire("light_captain_"+kind, data)

    def restore(self, stored):
        """Load data of an earlier run. Nothing that switches lamps is ever stored."""
        stored = stored if isinstance(stored, dict) else {}
        for key in self.data:
            if isinstance(stored.get(key), type(self.data[key])):
                self.data[key] = stored[key]
        if self.data["house"]:
            self.empty = False

    def keep_follow(self):
        """The choice of a house mode must survive a restart, otherwise it would count twice."""
        self.data["follow"] = self.c.captain_connect.exchange.follower.stored
        self.dirty, self.next_save = True, 0
        self.save_later(0)

    def save_later(self, clock):
        # Asking for a delayed save on every tick would push the save back forever.
        if self.dirty and self.store and clock >= self.next_save:
            self.dirty = False
            self.next_save = clock+120
            self.store.async_delay_save(lambda: self.data, 10)

    # Whole home

    def home_action(self, key):
        stored = self.config["home"].get(key)
        return stored or studio_config.HOME(deepcopy(studio_config.HOME_DEFAULT[key]))

    async def run_home(self, key, clock):
        """A deliberate command for the whole home. Exceptions stay untouched."""
        cfg = self.home_action(key)
        if not cfg["active"]:
            raise ValueError("Diese Hausaktion ist noch nicht freigegeben")
        env = self.env_now(clock)
        spared = functions.lights(env, cfg["except"])
        off = {e for e in functions.lights(env, cfg["off"])-spared if env.lit(e)}
        for job in list(self.jobs):
            if off & self.jobs[job]["frames"].keys():
                self.jobs[job]["dropped"] |= off
        for eid in off:
            self.overrides.pop(eid, None)
            self.held.pop(eid, None)
            self.before.pop(eid, None)
            self.wanted.pop(eid, None)
            pair = self.c.light_index.get(eid)
            if pair and pair[1].get("timeline"):
                timeline.stop(*pair, clock, "Folge beendet · Hausaktion")
            if pair and eid in (pair[1].get("owned") or ()):
                pair[1]["owned"] = [e for e in pair[1]["owned"] if e != eid]
        for name, active in cfg["states"].items():
            self.set_state(name, active)
        await self.send({e: dict(level=0, by=HOME_NAMES[key], reason="Hausaktion") for e in off
                         if not (p := self.c.light_index.get(e)) or not protection.blocks(*p, self.hass.states.get)}, clock)
        if cfg["scene"]:
            self.start_scene(cfg["scene"], clock)
        self.log(HOME_NAMES[key], f"{len(off)} Leuchten ausgeschaltet", cls="mode", lights=off)
        self.fire("home", action=key)
        self.c.schedule(0)
        return len(off)

    # Own quick actions

    def shortcut_lights(self, item):
        """Every lamp a quick action can reach. House states may move all of them."""
        kind = item["kind"]
        if kind == "light":
            return functions.lights(self, item["targets"])-functions.lights(self, item["except"])
        if kind == "scene":
            return self.scene_lights(item["scene"])
        if kind == "function":
            fn = next((f for f in self.config["functions"] if f["id"] == item["function"]), {})
            return functions.lights(self, studio_config.targets(fn))
        return set(self.lights()) if kind == "state" else set()

    def shortcut_active(self, item, env):
        """Whether the next press ends something. Lamps and devices show their state themselves."""
        kind = item["kind"]
        if kind == "scene":
            return "scene:"+item["scene"] in self.jobs
        if kind == "function":
            return "start" in self.memory.get(item["function"], {})
        return kind == "state" and item["do"] != "off" and item["state"] in env.house

    async def run_shortcut(self, key, clock, user=None):
        item = next((s for s in self.config["shortcuts"] if s["id"] == key), None)
        if not item:
            raise ValueError("Schnellzugriff nicht gefunden")
        kind, env = item["kind"], self.env_now(clock)
        active = self.shortcut_active(item, env)
        if kind == "light":
            await self.press_lights(item, env, user)
        elif kind == "scene":
            if active:
                self.stop_scene(item["scene"], clock, "Von Hand beendet")
            else:
                self.start_scene(item["scene"], clock, user)
        elif kind == "function":
            self.run_function(item["function"], not active, clock)
        elif kind == "state":
            name = item["state"]
            wanted = item["do"] == "on" or item["do"] == "toggle" and name not in env.house
            if wanted or name in self.data["house"]:
                self.set_state(name, wanted)
            if not wanted and name in self.env_now(clock).house:
                raise ValueError("Dieser Hauszustand ist in Home Assistant oder einem anderen Captain eingeschaltet und endet dort")
        else:
            await self.press_entity(item["entity"], user)
        self.c.schedule(0)

    async def press_lights(self, item, env, user):
        """The same as switching these lamps by hand, so zones and profiles step back as usual."""
        ids = []
        for eid in sorted(self.shortcut_lights(item)):
            pair = self.c.light_index.get(eid)
            if env.lit(eid) is not None and not (pair and protection.blocks(*pair, self.hass.states.get)):
                ids.append(eid)
        if not ids:
            raise ValueError("Keine dieser Leuchten ist gerade erreichbar oder frei")
        on = item["do"] == "on" or item["do"] == "toggle" and not any(env.lit(e) for e in ids)
        order = dict({k: item[k] for k in ("level", "kelvin", "color") if item[k]}, on=True) if on else dict(level=0)
        calls = {}
        for eid in ids:
            if call := lamps.convert(self.hass.states.get(eid), order, self.config["lights"].get(eid)):
                calls.setdefault(repr(call), (*call, []))[2].append(eid)
        failed = []
        for service, data, found in calls.values():
            try:
                async with asyncio.timeout(10):
                    await self.hass.services.async_call("light", service, {"entity_id": found, **data}, blocking=True, context=Context(user_id=user))
            except Exception:
                LOG.exception("Quick action %s", item["name"])
                failed += found
        self.log(item["name"], "Schnellzugriff", cls="manual", lights=ids, action="Ein" if on else "Aus", error=bool(failed))
        if failed:
            raise ValueError("Einige Leuchten haben den Befehl nicht angenommen")

    async def press_entity(self, eid, user):
        state, domain = self.hass.states.get(eid), eid.split(".")[0]
        # Scenes and buttons are "unknown" until they were used for the first time.
        if not state or state.state == "unavailable":
            raise ValueError("Skript oder Gerät ist nicht verfügbar")
        service = {"button": "press", "input_button": "press", "input_boolean": "toggle", "switch": "toggle"}.get(domain, "turn_on")
        await self.hass.services.async_call(domain, service, {"entity_id": eid}, blocking=True, context=Context(user_id=user))


STATE_NAMES = {"sleep": "Schlafmodus", "vacation": "Urlaubsmodus", "away": "Abwesend", "guest": "Gästemodus", "eco": "Energiesparmodus"}
HOME_NAMES = {"all_off": "Alles ausschalten", "leave": "Haus verlassen", "arrive": "Nach Hause kommen", "night": "Gute Nacht",
              "morning": "Guten Morgen", "vacation": "Urlaubsmodus", "guest": "Gästemodus"}
