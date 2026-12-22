"""Synchronize only on mode transitions. Never write back to the source."""
from time import monotonic

MODES = ("Normal","Nacht","Abwesend","Urlaub","Filmabend","Gäste","Homeoffice","Reinigung","Manuell")


def validate(zones):
    linked = [z for z in zones if z["sync"]]
    if len({z["mode"] for z in linked}) > 1:
        raise ValueError("Für synchronisierte Zonen denselben Hausmodus wählen")
    profiles = {}
    for z in linked:
        if not z["mode"].startswith("input_select."):
            raise ValueError("Gemeinsamen input_select für Hausmodus wählen")
        if z["heatTarget"].strip():
            if any(not z["mapping"].get(m,"").strip() for m in MODES[:4]):
                raise ValueError("Alle vier Heizprofile angeben")
            k = z["heatTarget"].strip().casefold()
            if profiles.setdefault(k,z["mapping"]) != z["mapping"]:
                raise ValueError("Abweichende Profile für dieselbe Heizzone")


async def sync(hass,zones,cache,registry,followers=()):
    """followers: plugins that take the house mode from 3D Captain themselves and get nothing twice."""
    queued = {}
    for z in zones:
        if not z["sync"]:
            continue
        source = hass.states.get(z["mode"])
        mode = source.state if source else None
        if mode not in MODES[:-1]:
            cache.clear()
            return "Pausiert · "+str(mode or "Quelle fehlt")
        if z["vacation"] and "shutter_captain" not in followers:
            eid = z["vacation"]
            registered = registry.async_get(eid)
            state = hass.states.get(eid)
            if (not registered or registered.platform != "shutter_captain"
                    or not registered.unique_id.endswith("_vacation")):
                return "Urlaubsschalter von Shutter Captain prüfen"
            queued[eid] = (mode,"switch","turn_on" if mode=="Urlaub" else "turn_off",
                           {"entity_id":eid},state.state if state else "unknown")
        target = z["heatTarget"].strip()
        if target and "heating_captain" not in followers:
            queued["heat:"+target.casefold()] = (mode,"heating_captain","set_profile",
                {"zone":[target],"profile":(z["mapping"].get(mode) or z["mapping"]["Normal"]).strip()},None)
    errors = []
    for k,(mode,domain,service,data,current) in queued.items():
        previous,retry = cache.get(k,(None,0))
        if previous == mode:
            continue
        if current not in (None,"on","off") or (previous == "retry:"+mode and retry>monotonic()):
            errors.append(k)
            continue
        try:
            if current is None or service != "turn_"+current:
                await hass.services.async_call(domain,service,data,blocking=True)
            cache[k] = (mode,0)
        except Exception:
            cache[k] = ("retry:"+mode,monotonic()+120)
            errors.append(k)
    if errors:
        return "Synchronisierung ausstehend · "+", ".join(errors)
    return "Hausmodus übernommen" if queued else "Keine externen Ziele"
