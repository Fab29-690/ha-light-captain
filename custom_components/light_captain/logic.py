"""Pure decision logic. Unknown inputs never authorize an action."""


def decide(zone, states, owned, elapsed, hour):
    presence = states.get(zone["presence"])
    if presence not in ("on", "off"):
        return None, "Präsenz unbekannt"
    if presence == "off":
        if not owned:
            return None, "Raum frei"
        if elapsed < zone["delay"]:
            return None, "Nachlauf"
        return 0, "Nachlauf beendet"
    if not owned and zone["away"] and states.get(zone["away"]) != "off":
        return None, "Abwesend oder Status fehlt"
    if zone["lux"]:
        try:
            lux = float(states.get(zone["lux"]))
        except (ValueError, TypeError):
            return None, "Luxwert fehlt"
        if not 0 <= lux < float("inf"):
            return None, "Luxwert ungültig"
        if lux >= zone["threshold"] and not owned:
            return None, "Genug Tageslicht"
    if owned:
        return None, "Präsenz aktiv"
    night = zone["night"] and (hour >= 22 or hour < 6)
    return (zone["low"] if night else zone["level"]), ("Nachtlicht" if night else "Präsenz")
