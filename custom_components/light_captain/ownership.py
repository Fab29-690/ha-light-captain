"""Which lamps the automation switched on, kept across a restart of Home Assistant.

A lamp comes back to its zone only if it still shows exactly what it showed before. Everything
unclear counts as set by a person and stays as it is. Nothing here switches a lamp.
"""
from datetime import date
import logging

from homeassistant.core import callback

from . import house_light, insights, lamps

LOG = logging.getLogger(__name__)
# Nobody knows what happened during a longer break.
LIMIT = 1800
# How long a lamp may take to report after Home Assistant is up.
PATIENCE = 300
# Seconds between two saves while the same lamps are on. Without a clean end the last one has to do.
ALIVE = 300
FIELDS = ("level", "kelvin", "house", "scene", "lamps", "withheld", "simulation", "requested_at", "last_rule", "modifier_key")


def running(z):
    return z["auto"] and not z["trial"]


def reachable(state):
    return bool(state and state.state in ("on", "off") and not state.attributes.get("restored"))


class Ownership:
    def __init__(self, controller):
        self.c = controller
        self.store = None
        # Zones of the last run whose lamps have not been checked yet.
        self.waiting, self.deadline = {}, None
        self.seen, self.saved = {}, {}
        self.next_save = 0

    # Before a restart

    def rows(self):
        """What has to be known after a restart, per zone."""
        get, studio, found, seen = self.c.hass.states.get, self.c.studio, dict(self.waiting), {}

        def show(eid):
            """The last known setting. A lamp that is out of reach keeps it, a dark one has none."""
            state = get(eid)
            value = lamps.read(state) if reachable(state) else self.seen.get(eid)
            if value:
                seen[eid] = value
            return value

        for z, r in zip(self.c.zones, self.c.runtime):
            if not running(z) or r.get("timeline") or "incident" in r:
                continue
            # A scene, a function or a person may hold single lamps. They do not continue after a restart.
            shown = {e: show(e) for e in {*(r.get("owned") or ()), *(r.get("late") or ())}
                     if not studio.taken(e) and e not in studio.overrides}
            shown = {e: v for e, v in sorted(shown.items()) if v}
            if not shown:
                continue
            row = {k: r[k] for k in FIELDS if r.get(k)}
            row.update(shown=shown, late=sorted(shown.keys() & set(r.get("late") or ())))
            if slot := r.get("slot"):
                row["slot"] = [slot[0].isoformat(), *slot[1:]]
            if job := r.get("pulse"):
                row["pulse"] = dict(kind=job["kind"], until=round(self.c.utc().timestamp()+job["until"]-self.c.clock()))
            if r.get("scene") and (room := studio.rooms.get(house_light.room_of(studio, z))):
                row["extras"] = {e: v for e in room["extras"] if not studio.taken(e) and (v := show(e))}
            found[insights.key(z)] = row
        self.seen = seen
        return found

    def data(self):
        self.saved = self.rows()
        return dict(at=self.c.utc().timestamp(), zones=self.saved)

    def keep(self, clock):
        """After every run. A new or lost lamp is saved at once, values and the time now and then."""
        if not self.store:
            return
        rows = self.rows()
        owners = lambda found: {k: (list(v["shown"]), v["late"]) for k, v in found.items()}
        if owners(rows) == owners(self.saved) and not (rows and clock >= self.next_save):
            return
        self.next_save = clock+ALIVE
        self.saved = rows
        # The lamps report their new setting within this moment.
        self.store.async_delay_save(self.data, 2)

    @callback
    def stopping(self, event=None):
        """Home Assistant writes pending data at the very end of its shutdown."""
        if self.store:
            self.store.async_delay_save(self.data, 0)

    # After a restart

    def restore(self, stored):
        try:
            age = self.c.utc().timestamp()-stored["at"]
            rows = {k: dict(row, shown=dict(row["shown"]), late=list(row["late"])) for k, row in stored["zones"].items()}
        except (TypeError, KeyError, ValueError, AttributeError):
            return
        if -60 <= age <= LIMIT:
            known = {insights.key(z) for z in self.c.zones if running(z)}
            self.waiting = {k: row for k, row in rows.items() if k in known}
        self.saved = rows

    def pending(self, eid):
        """Nobody may adjust this lamp before it is clear whose light it is."""
        pair = self.waiting and self.c.light_index.get(eid)
        return bool(pair and eid in self.waiting.get(insights.key(pair[0]), {}).get("shown", ()))

    def settling(self, z, old, new):
        """True while a lamp only finds its values during the start. Anything else is an operation from outside."""
        key = insights.key(z) if self.waiting else None
        if key not in self.waiting:
            return False
        if not self.ready() and old.state == new.state and not new.context.user_id:
            return True
        self.waiting.pop(key)
        return False

    def ready(self):
        return getattr(self.c.hass, "is_running", True)

    def settle(self, clock):
        """Before every run, until all lamps of the last run have been checked."""
        if not self.waiting or not self.ready():
            return
        if self.deadline is None:
            self.deadline = clock+PATIENCE
        zones = {insights.key(z): (z, r) for z, r in zip(self.c.zones, self.c.runtime)}
        for key, row in list(self.waiting.items()):
            z, r = zones.get(key, (None, None))
            verdict = False
            if z and running(z) and not (r.get("owned") or r.get("timeline") or "incident" in r):
                try:
                    verdict = self.check(row, clock)
                    if verdict:
                        self.adopt(z, r, row, verdict, clock)
                except (TypeError, KeyError, ValueError, AttributeError):
                    LOG.warning("Stored light of zone %s is not readable", z["name"])
                    verdict = False
            if verdict is not None:
                self.waiting.pop(key)

    def check(self, row, clock):
        """The lamps that are still ours, None to wait, or nothing if somebody else changed one of them."""
        get, found, missing = self.c.hass.states.get, [], False
        for eid, value in row["shown"].items():
            state = get(eid)
            if not reachable(state):
                missing = True
            elif self.c.studio.taken(eid) or not lamps.same(value, lamps.read(state)):
                return []
            else:
                found.append(eid)
        return None if missing and clock < self.deadline else found

    def adopt(self, z, r, row, found, clock):
        studio, late = self.c.studio, set(row["late"])
        fresh = {k: row[k] for k in FIELDS if k in row}
        # The engine compares these as tuples.
        if "last_rule" in fresh:
            fresh["last_rule"] = tuple(fresh["last_rule"])
        if "modifier_key" in fresh:
            fresh["modifier_key"] = tuple(map(tuple, fresh["modifier_key"]))
        if "slot" in row:
            fresh["slot"] = (date.fromisoformat(row["slot"][0]), *row["slot"][1:])
        if "pulse" in row:
            left = row["pulse"]["until"]-self.c.utc().timestamp()
            fresh["pulse"] = dict(kind=row["pulse"]["kind"], until=clock+max(0, left))
        r.update(fresh, owned=[e for e in found if e not in late], late=[e for e in found if e in late] or None, last_adjust=clock)
        for eid in found:
            studio.sources[eid] = "Light Captain"
        if r.get("scene") and (area := house_light.room_of(studio, z)):
            get = self.c.hass.states.get
            extras = {e for e, v in row.get("extras", {}).items() if reachable(get(e)) and lamps.same(v, lamps.read(get(e)))}
            studio.rooms[area] = dict(extras=sorted(extras.union(studio.rooms.get(area, {}).get("extras", ()))))
        LOG.info("Zone %s: %d of its own lamps recognised after the restart", z["name"], len(found))
