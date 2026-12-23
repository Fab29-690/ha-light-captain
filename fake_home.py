"""A synthetic home for the studio tests: lamps react, events arrive, time moves on demand."""
from datetime import datetime, timedelta, timezone, tzinfo
from itertools import count
import sys
from types import ModuleType, SimpleNamespace as NS
from unittest.mock import Mock


def stub(path, **attrs):
    sys.modules[path] = module = ModuleType(path)
    vars(module).update(attrs)
    if "." in path:
        parent, name = path.rsplit(".", 1)
        setattr(sys.modules[parent], name, module)
    return module


class CentralEurope(tzinfo):
    """Clock change on the last Sunday of March and October, without a time zone database."""

    def utcoffset(self, moment):
        last = lambda month: datetime(moment.year, month, 31)-timedelta(days=(datetime(moment.year, month, 31).weekday()+1) % 7)
        naive = moment.replace(tzinfo=None, fold=0)
        start, end = last(3).replace(hour=2), last(10).replace(hour=3-moment.fold)
        return timedelta(hours=2 if start <= naive < end else 1)

    def dst(self, moment):
        return self.utcoffset(moment)-timedelta(hours=1)

    def tzname(self, moment):
        return "local"


BERLIN = CentralEurope()
identity = lambda f: f
# As in Home Assistant: the mark has to fit on the function, a bound method refuses it.
callback = lambda f: setattr(f, "_hass_callback", True) or f
ids = count(1)


class Context:
    def __init__(self, user_id=None, parent_id=None):
        self.id, self.user_id, self.parent_id = f"ctx{next(ids)}", user_id, parent_id


class Clock:
    def __init__(self):
        self.tick, self.wall = 1000.0, datetime(2026, 3, 18, 12, tzinfo=BERLIN)


TIME = Clock()
stub("homeassistant")
stub("homeassistant.components", frontend=None, panel_custom=None)
stub("homeassistant.components.http", StaticPathConfig=None)
stub("homeassistant.components.websocket_api", websocket_command=lambda schema: lambda f: setattr(f, "schema", schema) or f, require_admin=identity, async_response=identity,
     async_register_command=lambda *a: None)
stub("homeassistant.components.scene", Scene=type("Scene", (), {"registry_entry": None, "_context": None, "hass": None}))
stub("homeassistant.core", Context=Context, callback=callback)
stub("homeassistant.exceptions", **{name: type(name, (Exception,), {"__init__": lambda self, *a, context=None: Exception.__init__(self, *a)})
                                    for name in ("ServiceValidationError", "Unauthorized", "UnknownUser")})
stub("homeassistant.util", dt=NS(now=lambda: TIME.wall))
stub("homeassistant.helpers")
stub("homeassistant.helpers.issue_registry")
stub("homeassistant.helpers.event", async_track_state_change_event=lambda *a: Mock(), async_track_time_interval=lambda *a: Mock())
from custom_components import light_captain as lc

lc.monotonic = lambda: TIME.tick
WHITE = dict(supported_color_modes=["color_temp"], min_color_temp_kelvin=2200, max_color_temp_kelvin=6500, supported_features=32)
COLOR = dict(supported_color_modes=["rgb", "color_temp"], min_color_temp_kelvin=2000, max_color_temp_kelvin=6500, supported_features=36,
             effect_list=["Candle", "Rainbow"])
DIM = dict(supported_color_modes=["brightness"])
PLUG = dict(supported_color_modes=["onoff"])


def zone(name, lights, **extra):
    return lc.ZONE({**dict(name=name, lights=lights, presence="", lux="", away="", cover="", climate="", scenes=[], share=False, auto=False,
                           level=80, low=5, night=False, threshold=100, delay=30, fade=0), **extra})


class Home:
    """lamps maps an entity to (area, attributes). floors maps an area to its floor."""

    def __init__(self, lamps, zones=(), studio=None, floors=None, sensors=None):
        self.states, self.calls, self.events, self.broken, self.dead = {}, [], [], set(), set()
        self.areas = {e: a for e, (a, _) in lamps.items()}
        for eid, (_, attrs) in lamps.items():
            self.put(eid, "off", **attrs)
        for eid, value in (sensors or {}).items():
            self.sensor(eid, value)
        home = self
        class Services:
            async def async_call(self, domain, service, data, blocking=False, context=None):
                home.serve(domain, service, data, context)
            has_service = staticmethod(lambda *a: True)
            async_register = Mock()
        # Users of Home Assistant. Without an own entry everybody is an administrator.
        self.users = {}
        async def get_user(key):
            return self.users.get(key, NS(is_admin=True))
        self.entry = NS(options={"zones": list(zones), **({"studio": studio} if studio else {})}, entry_id="entry", state="loaded", domain="light_captain")
        bus = NS(async_fire=lambda name, data=None: self.events.append((name, data)), async_listen=lambda name, f: Mock())
        entries = NS(async_update_entry=lambda entry, options: setattr(entry, "options", options), async_entries=lambda *a: [])
        self.hass = NS(states=self.states, services=Services(), bus=bus, config=NS(latitude=50.0, longitude=8.0, components=set()),
                       config_entries=entries, data={}, auth=NS(async_get_user=get_user))
        registry = NS(async_get=lambda e: NS(area_id=self.areas.get(e), device_id=None, hidden_by=None) if e in self.areas else None)
        self.c = lc.Controller(self.hass, self.entry)
        self.c.registry = registry
        self.c.areas = NS(async_get_area=lambda a: NS(id=a, name=a, floor_id=(floors or {}).get(a)))
        self.hass.data[lc.DOMAIN] = self.c
        self.studio = self.c.studio
        self.studio.configure()

    def put(self, eid, state, context=None, **attrs):
        now = TIME.wall.astimezone(timezone.utc)
        self.states[eid] = NS(entity_id=eid, state=state, attributes=attrs, context=context or Context(), last_changed=now, last_updated=now, last_reported=now)

    def sensor(self, eid, value, **attrs):
        old = self.states.get(eid)
        if eid.startswith("sensor.") and "unit_of_measurement" not in attrs:
            attrs = dict(attrs, unit_of_measurement="lx")
        self.put(eid, str(value), **attrs)
        if hasattr(self, "c"):
            data = dict(entity_id=eid, old_state=old, new_state=self.states[eid])
            self.c.inputs_changed(NS(data=data))
            self.studio.input_changed(NS(data=data))

    def lamp(self, eid, state=None, context=None, **attrs):
        """The lamp reports a new state, as a real device does."""
        old = self.states[eid]
        fixed = {k: v for k, v in old.attributes.items() if k in ("supported_color_modes", "min_color_temp_kelvin", "max_color_temp_kelvin",
                                                                  "supported_features", "effect_list")}
        state = state or old.state
        live = {} if state != "on" else {**{k: v for k, v in old.attributes.items() if k not in fixed}, **attrs}
        self.put(eid, state, context, **fixed, **live)
        event = NS(data=dict(entity_id=eid, old_state=old, new_state=self.states[eid]))
        if eid in self.c.light_index:
            self.c.changed(event)
        self.studio.light_changed(event)

    def serve(self, domain, service, data, context):
        self.calls.append((domain, service, data))
        if domain != "light":
            return
        targets = data["entity_id"]
        for eid in [targets] if isinstance(targets, str) else targets:
            if eid in self.broken:
                raise RuntimeError("lamp refused")
            if eid in self.dead:
                continue
            if service == "turn_off":
                self.lamp(eid, "off", context)
                continue
            attrs, modes = {}, self.states[eid].attributes["supported_color_modes"]
            if modes != ["onoff"]:
                attrs["brightness"] = round(data["brightness_pct"]*2.55) if "brightness_pct" in data else self.states[eid].attributes.get("brightness", 255)
            if "color_temp_kelvin" in data:
                attrs.update(color_temp_kelvin=data["color_temp_kelvin"], color_mode="color_temp", rgb_color=None)
            if "rgb_color" in data:
                attrs.update(rgb_color=tuple(data["rgb_color"]), color_mode="rgb", color_temp_kelvin=None)
            if "effect" in data:
                attrs["effect"] = data["effect"]
            self.lamp(eid, "on", context, **attrs)

    async def tick(self, seconds=0, step=None):
        """Let time pass. With step the controller runs in between, as every ten seconds in real life."""
        rest = seconds
        while True:
            part = min(rest, step) if step else rest
            TIME.tick += part
            TIME.wall += timedelta(seconds=part)
            rest -= part
            await self.c.tick(None)
            if rest <= 0:
                return

    def at(self, hour, minute=0, **date):
        TIME.wall = TIME.wall.replace(hour=hour, minute=minute, second=0, **date)

    def level(self, eid):
        s = self.states[eid]
        return round(s.attributes.get("brightness", 255)/2.55) if s.state == "on" else 0

    def kelvin(self, eid):
        return self.states[eid].attributes.get("color_temp_kelvin")

    def hand(self, eid, level=None, **attrs):
        """A person uses the app."""
        if level == 0:
            return self.lamp(eid, "off", Context(user_id="person"))
        if level is not None:
            attrs["brightness"] = round(level*2.55)
        self.lamp(eid, "on", Context(user_id="person"), **attrs)

    def configure(self, **changes):
        self.entry.options = {**self.entry.options, "studio": {**self.entry.options.get("studio", {}), **changes}}
        self.studio.configure()

    async def ws(self, command, **msg):
        """Call a panel command and return its result, or the error text."""
        conn = Mock()
        conn.user.id = "person"
        found = command(self.hass, conn, dict(id=1, **msg))
        if hasattr(found, "__await__"):
            await found
        if conn.send_error.called:
            return "error", *conn.send_error.call_args.args[1:]
        return conn.send_result.call_args.args[1]


def area(name):
    return dict(type="area", id=name)


def light(name):
    return dict(type="light", id=name)
