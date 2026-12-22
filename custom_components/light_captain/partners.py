"""Optional readings from Shutter and Heating Captain through Captain Connect 3.1.

Reading only. A missing, silent or older partner leaves everything as it is, and a
partner value never switches a lamp by itself. It only fills in inputs the user chose.
"""
from homeassistant.core import callback

from . import captain_contract as contract, captain_exchange

FRESH = 900
COVER = {"shutter.position": "position", "shutter.shading": "shading", "shutter.recommendation": "planned",
         "shutter.next_open": "opens", "shutter.next_close": "closes"}


class Partners:
    def __init__(self, controller):
        self.c = controller
        self.covers, self.flags, self.found = {}, {}, {}
        self.cancel = None
        self.next = 0

    def start(self):
        self.cancel = self.c.hass.bus.async_listen("captain_connect_updated", self.updated)

    def close(self):
        if self.cancel:
            self.cancel()
            self.cancel = None

    @callback
    def updated(self, event):
        if event.data.get("source") != "light_captain":
            self.next = 0

    def wanted(self):
        studio = self.c.studio
        return bool(studio and (studio.config["house"]["partners"]
                                or any(z.get("lux", {}).get("shutter") or z.get("lux", {}).get("ahead") for z in studio.config["zones"].values())))

    def refresh(self, clock):
        """At most once per second after an event and once per minute without one."""
        if clock < self.next or not self.wanted():
            return
        self.next = clock+60
        covers, flags, found = {}, {}, {}
        for entry in self.c.hass.config_entries.async_entries():
            if entry.domain not in ("shutter_captain", "heating_captain"):
                continue
            if getattr(entry.state, "value", entry.state) != "loaded":
                continue
            try:
                values, _, _ = captain_exchange.read_partner(entry)
            except Exception:
                found[entry.domain] = "error"
                continue
            found[entry.domain] = "connected" if values else "permission_required"
            for item in values:
                if not contract.usable(item, FRESH):
                    continue
                eid = item["source"]["entity_id"]
                if entry.domain == "shutter_captain" and item["field"] in COVER and eid:
                    covers.setdefault(eid, {})[COVER[item["field"]]] = item["value"]
                elif item["field"] == "building.vacation":
                    flags.setdefault("vacation", {})[entry.domain] = item["value"]
                elif item["field"] == "building.sleep":
                    flags.setdefault("sleep", {})[entry.domain] = item["value"]
                elif item["field"] == "heating.eco":
                    flags.setdefault("eco", {}).setdefault(entry.domain, []).append(item["value"])
        self.covers, self.flags, self.found = covers, flags, found

    def cover(self, eid):
        exchange = getattr(self.c.captain_connect, "exchange", None)
        if exchange and exchange.paused(eid):
            # The plugins disagree about this shutter. Joint functions wait, the zone keeps working.
            return {}
        return dict(self.covers.get(eid, {}))

    def states(self):
        """Vacation and sleep as soon as one partner says so. Eco only when all rooms of the heating save."""
        found = {name for name in ("vacation", "sleep") if any(self.flags.get(name, {}).values())}
        eco = self.flags.get("eco", {}).get("heating_captain")
        if eco and all(eco):
            found.add("eco")
        return found
