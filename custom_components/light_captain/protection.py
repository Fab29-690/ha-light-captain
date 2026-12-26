"""Opt-in supplementary lighting. Only the local admin view receives source details."""
from datetime import datetime

from homeassistant.core import Context

from . import timeline


def long_running(z, get, now):
    """Report uninterrupted HA on-states. Never infer earlier runtime after an outage."""
    limit = z.get("warnAfterMinutes", 0)
    if not limit:
        return []
    result = []
    for eid in z["lights"]:
        state = get(eid)
        since = getattr(state, "last_changed", None)
        if (not state or state.state != "on" or getattr(state, "attributes", {}).get("restored")
                or not isinstance(since, datetime) or since.tzinfo is None):
            continue
        minutes = int((now - since).total_seconds() // 60)
        if minutes >= limit:
            result.append(dict(id=eid, minutes=minutes))
    return sorted(result, key=lambda row: -row["minutes"])


def scope(z):
    return (tuple(sorted(z["lights"])), z["smokeSensor"], z["alarmPanel"],
            z["panicEnabled"], tuple(sorted(z["guard"])))


def signals(z, r, get):
    active = {"panic"} if z["panicEnabled"] and r.get("panic") else set()
    unknown = set()
    for key, source in (("smokeSensor", "smoke"), ("alarmPanel", "alarm")):
        if not z[key]:
            continue
        state = get(z[key])
        attrs = getattr(state, "attributes", {})
        if not state or attrs.get("restored"):
            unknown.add(source)
        elif source == "smoke":
            if attrs.get("device_class") != "smoke" or state.state not in ("on", "off"):
                unknown.add(source)
            elif state.state == "on":
                active.add(source)
        elif state.state == "triggered":
            active.add(source)
        elif state.state not in ("disarmed", "armed_home", "armed_away", "armed_night",
                                  "armed_vacation", "armed_custom_bypass", "arming",
                                  "disarming", "pending"):
            unknown.add(source)
    return active, unknown


def guarded(z, get):
    return any(not (s := get(e)) or s.state != "off" or getattr(s, "attributes", {}).get("restored")
               for e in z["guard"])


def blocks(z, r, get):
    return z.get("protectionMode") == "live" and not z["trial"] and (
        "incident" in r or bool(signals(z, r, get)[0]))


def status(z, r, get):
    if z["protectionMode"] == "off":
        return None
    active, unknown = signals(z, r, get)
    job = r.get("incident", {})
    held = job.get("sources", set()) & unknown
    sources = active | held
    return dict(active=sorted(active), unknown=sorted(unknown), held=sorted(held),
                priority=100 if sources & {"smoke", "panic"} else 90 if sources else 0,
                blocked=blocks(z, r, get), guarded=guarded(z, get),
                sent=len(job.get("sent", ())), failed=len(job.get("retry", {})))


async def apply(controller, z, r, clock):
    """Maintain one episode per zone without taking ownership of any light."""
    if z["protectionMode"] != "live" or z["trial"]:
        return False
    get = controller.hass.states.get
    active, unknown = signals(z, r, get)
    job = r.get("incident")
    sources = active | (job["sources"] & unknown if job else set())
    if not sources:
        if job:
            del r["incident"]
            r.update(owned=False, late=None, level=None, paused=z["auto"], priority="Pause" if z["auto"] else "Bereit",
                     hold="Manuell", reason="Zusatzlicht beendet" + (" · Pause" if z["auto"] else ""),
                     pause=max(r.get("pause", 0), clock + 60*z["pauseMinutes"]) if z["auto"] else 0,
                     calm=clock + 60*z["pauseMinutes"] if z["auto"] else 0)
            return True
        return False

    timeline.stop(z, r, clock, "Folge durch Zusatzlicht beendet")
    if not job:
        job = r["incident"] = dict(sent=set(), retry={}, context=Context())
    job["sources"] = sources
    r.update(owned=False, late=None, level=None, kelvin=None, simulation=False, paused=True, request=False,
             priority="Zusatzlicht", reason="Zusatzlicht aktiv", context=job["context"].id,
             attributes={}, suppressed=[])
    if not active:
        r["reason"] = "Zusatzlicht · Quelle prüfen"
        return True
    for eid in z["lights"]:
        if controller.closed or not signals(z, r, get)[0]:
            break
        if guarded(z, get):
            r["reason"] = "Zusatzlicht · Konfliktschutz"
            break
        if eid in job["sent"] or clock < job["retry"].get(eid, 0):
            continue
        s = get(eid)
        if not s or s.state not in ("on", "off") or s.attributes.get("restored"):
            continue
        try:
            await controller.send({"id": eid, "level": 100}, 0, job["context"], supplemental=True)
        except Exception:
            job["retry"][eid] = clock + 60
        else:
            job["sent"].add(eid)
            job["retry"].pop(eid, None)
    if job["retry"]:
        r["reason"] = "Zusatzlicht · Gerätefehler"
    return True
