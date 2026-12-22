"""Central priorities and conflict resolution. Pure functions, no Home Assistant access.

Every source of light (zone automation, scene, special function, manual change)
states a request. One place decides per light and per property who wins and why.
"""

# Higher wins. The values are defaults, the user can change them.
PRIORITIES = {
    "alarm": 100, "emergency": 95, "manual": 90, "mode": 85, "scene": 80, "night": 75,
    "resident": 70, "presence": 60, "adaptive": 50, "daylight": 40, "eco": 30, "base": 10,
}
SAFETY = ("alarm", "emergency")
# A limit narrows what automation wants. It never touches what a person or a scene asked for.
AUTOMATIC = ("night", "resident", "presence", "adaptive", "daylight", "eco", "base")
SCOPES = ("home", "building", "floor", "area", "zone", "group", "light")
PROPERTIES = ("power", "brightness", "color", "effect")


def priorities(custom=None):
    return {**PRIORITIES, **(custom or {})}


def check_priorities(values):
    """Safety light must stay above everything else, whatever else is reordered."""
    table = priorities(values)
    highest = max(v for k, v in table.items() if k not in SAFETY)
    if min(table[k] for k in SAFETY) <= highest:
        raise ValueError("Alarm und Notfall müssen über allen anderen Prioritäten liegen")
    if table["alarm"] < table["emergency"]:
        raise ValueError("Alarm darf nicht unter der Notfallsteuerung liegen")
    return values


def request(key, cls, name, lights, *, table=None, priority=None, scope="light", since=0,
            until=None, after="leave", reason="", limit=None, holds=(), source=""):
    """Describe one wish.

    lights maps an entity to the wanted values: on, level, kelvin, color, effect, fade.
    A property that is missing stays free for others. "holds" names properties this
    request keeps as they are, for example after a manual change.
    """
    return dict(key=key, cls=cls, name=name, lights=lights, scope=scope, since=since, until=until,
                priority=priorities(table)[cls] if priority is None else priority,
                after=after, reason=reason or name, limit=limit, holds=tuple(holds), source=source)


def expired(item, clock):
    return item["until"] is not None and clock >= item["until"]


def rank(item):
    """Priority, then the narrower scope, then the newer request, then a stable name."""
    return (-item["priority"], -SCOPES.index(item["scope"]), -item["since"], item["key"])


def wants(item, eid):
    """Properties one request claims for one light, with their values."""
    values = item["lights"].get(eid)
    if values is None:
        return {}
    found = {name: None for name in item["holds"]}
    if "on" in values:
        found["power"] = bool(values["on"])
    if values.get("on", True):
        if values.get("level"):
            found["brightness"] = values["level"]
        if values.get("color"):
            found["color"] = ("color", values["color"])
        elif values.get("kelvin"):
            found["color"] = ("kelvin", values["kelvin"])
        if values.get("effect"):
            found["effect"] = values["effect"]
    elif "on" in values:
        # Switching off settles brightness and colour as well.
        found.update(brightness=None, color=None, effect=None)
    return found


def resolve(eid, requests, clock=0):
    """Return the winner per property and every rejected claim with its reason."""
    active = sorted((r for r in requests if eid in r["lights"] and not r["limit"] and not expired(r, clock)), key=rank)
    winners, rejected = {}, []
    for item in active:
        for name, value in wants(item, eid).items():
            holder = winners.get(name)
            if holder is None:
                winners[name] = dict(value=value, by=item)
            elif holder["by"] is not item:
                same = holder["by"]["priority"] == item["priority"]
                if holder["value"] == value and value is not None:
                    why = "same"
                elif not same:
                    why = "priority"
                elif holder["by"]["scope"] != item["scope"]:
                    why = "scope"
                else:
                    why = "newer" if holder["by"]["since"] != item["since"] else "tie"
                rejected.append(dict(property=name, name=item["name"], key=item["key"], cls=item["cls"],
                                     priority=item["priority"], why=why, by=holder["by"]["name"]))
    top = winners.get("brightness")
    if top and top["value"] and top["by"]["cls"] in AUTOMATIC:
        for item in sorted((r for r in requests if r["limit"] and eid in r["lights"] and not expired(r, clock)), key=rank):
            low, high = item["limit"].get("min", 1), item["limit"].get("max", 100)
            value = max(low, min(high, top["value"]))
            if value != top["value"]:
                winners["brightness"] = top = dict(value=value, by=top["by"], limited=item)
    return dict(winners=winners, rejected=rejected)


def command(result):
    """Translate winners into one lamp command, or None when nobody asks for a change."""
    win = result["winners"]
    power = win.get("power")
    if power and power["value"] is False:
        return dict(level=0)
    item = {}
    if power and power["value"]:
        item["on"] = True
    if (value := win.get("brightness", {}).get("value")) is not None:
        item["level"] = value
    if color := win.get("color", {}).get("value"):
        item[color[0]] = color[1]
    if effect := win.get("effect", {}).get("value"):
        item["effect"] = effect
    return item or None


def owner(result):
    """The request responsible for the light being on or off."""
    for name in ("power", "brightness", "color", "effect"):
        if name in result["winners"]:
            return result["winners"][name]["by"]
    return None


def ties(requests):
    """Requests of equal priority and scope that want different values for one light."""
    found = {}
    for i, a in enumerate(requests):
        for b in requests[i+1:]:
            if a["limit"] or b["limit"] or a["priority"] != b["priority"] or a["scope"] != b["scope"]:
                continue
            for eid in a["lights"].keys() & b["lights"].keys():
                left, right = wants(a, eid), wants(b, eid)
                if any(left[k] != right[k] for k in left.keys() & right.keys()):
                    found.setdefault((a["key"], b["key"]), dict(first=a["name"], second=b["name"],
                                     priority=a["priority"], lights=[]))["lights"].append(eid)
    return list(found.values())
