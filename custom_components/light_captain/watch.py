"""What the automation of a zone achieved lately, read from its log: switching today and rules that always win.

Nothing here decides or switches. The log keeps at most 150 entries per zone, so every count only
covers the time since its oldest entry.
"""
import voluptuous as vol
from homeassistant.components import websocket_api as ws
from homeassistant.core import callback

from . import engine, insights

DOMAIN = "light_captain"
BLOCKED = "Gesperrt · "
LIMIT = 150
# Fewer visits or a shorter time are normal, for example a rule for the night.
VISITS, HOURS = 5, 12


def lit(action):
    """The log writes the brightness of a command, such as "80 %"."""
    return action.endswith(" %")


def summary(log, today):
    """Walk from the oldest to the newest entry. Trial runs never touched a light and do not count."""
    on, last, count, visits, since, inside = False, None, 0, 0, None, False
    for item in reversed(log):
        if item.get("trial"):
            on, inside = False, False
            continue
        action = item["action"]
        if lit(action):
            if not on:
                last = dict(time=item["time"], on=True, reason=item["reason"], presence=item.get("presence"))
                count += item["time"][:10] == today
            on, visits, since = True, 0, None
        elif action == "Aus":
            if on:
                last = dict(time=item["time"], on=False, reason=item["reason"], presence=item.get("presence"))
            on = False
        elif action != "Halten":
            on = False
        # One visit writes several entries. Only an empty room in between starts the next one.
        blocked = item.get("presence") == "on" and item["reason"].startswith(BLOCKED)
        if blocked and not inside:
            visits += 1
            since = since or item["time"]
        if blocked or item.get("presence") != "on":
            inside = blocked
    return dict(last=last, today=count, more=len(log) >= LIMIT and bool(log) and log[-1]["time"][:10] == today,
                visits=visits, since=since)


def blocking(z, r, get, now):
    """The rule that keeps the light off at this moment."""
    rules = z["rules"]+r.get("incoming", [])
    rule = next((m for m in engine.matching_rules(rules, get, now, z) if m["action"] not in engine.ATTRIBUTE_ACTIONS), {})
    return rule["name"] if rule.get("action") == "block" else None


def view(c, z, r):
    if not z["auto"] or z["trial"]:
        return None
    now = c.now()
    result = summary(c.stats.get(insights.key(z), {}).get("log", []), now.date().isoformat())
    visits, since = result.pop("visits"), result.pop("since")
    hours = (now-now.fromisoformat(since)).total_seconds()/3600 if since else 0
    rule = blocking(z, r, c.hass.states.get, now) if visits >= VISITS and hours >= HOURS and not r.get("suspended") else None
    if rule:
        result["blocked"] = dict(rule=rule, visits=visits, since=since,
                                 quiet=c.entry.options.get("quietBlocks", {}).get(z["name"]) == rule)
    return result


@ws.websocket_command({vol.Required("type"): "light_captain/quiet",
                       vol.Required("zones"): vol.All([vol.All(str, vol.Length(min=1, max=300))], vol.Length(max=500)),
                       vol.Required("rule"): vol.All(str, vol.Length(max=300))})
@ws.require_admin
@callback
def quiet(hass, connection, msg):
    """The administrator wants a rule to win in these zones. Without a rule the notice returns."""
    c = hass.data.get(DOMAIN)
    if not c:
        return connection.send_error(msg["id"], "unloaded", "Nicht geladen")
    names = {z["name"] for z in c.zones}
    stored = {k: v for k, v in c.entry.options.get("quietBlocks", {}).items() if k in names and k not in msg["zones"]}
    if msg["rule"]:
        stored.update({name: msg["rule"] for name in msg["zones"] if name in names})
    options = {k: v for k, v in c.entry.options.items() if k != "quietBlocks"}
    if stored:
        options["quietBlocks"] = stored
    hass.config_entries.async_update_entry(c.entry, options=options)
    connection.send_result(msg["id"], stored)
