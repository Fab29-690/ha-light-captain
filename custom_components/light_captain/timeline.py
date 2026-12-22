"""Bounded light-only sequences. Playback exists only in controller runtime."""
from uuid import uuid4

import voluptuous as vol

from .engine import state
from .fixtures import check_effects


def integer(low, high):
    return vol.All(int, vol.Range(min=low,max=high))


SCHEMA = vol.All([{
    vol.Required("name"): vol.All(str,vol.Length(min=1,max=60)),
    vol.Required("cycles"): integer(1,12),
    vol.Required("gap"): integer(1,86400),
    vol.Required("steps"): vol.All([{
        vol.Required("after"): integer(0,86400),
        vol.Required("preset"): vol.All(str,vol.Length(min=1,max=60)),
    }],vol.Length(min=2,max=32)),
}],vol.Length(max=16))


def validate(z):
    names=set()
    presets={p["name"]:p for p in z["presets"]}
    for sequence in z.get("timelines",[]):
        name=sequence["name"].strip().casefold()
        if not name or name in names:
            raise ValueError("Szenenfolgen eindeutig benennen")
        names.add(name)
        steps=sequence["steps"]
        duration=sum(s["after"] for s in steps)
        if duration*sequence["cycles"]+sequence["gap"]*(sequence["cycles"]-1)>86400:
            raise ValueError("Eine Folge darf höchstens 24 Stunden dauern")
        for i,step in enumerate(steps):
            preset=presets.get(step["preset"])
            if not preset or preset["privacy"] or preset["heatZone"] or preset["profile"]:
                raise ValueError("Szenenfolge benötigt vorhandene reine Lichtszenen")
            ids=[item["id"] for item in preset["items"]]
            if len(set(ids))!=len(ids) or not set(ids)<=set(z["lights"]):
                raise ValueError("Leuchten der Folge prüfen")
            if i==0 and step["after"]!=0:
                raise ValueError("Erster Schritt muss sofort starten")
            wait=steps[i+1]["after"] if i+1<len(steps) else sequence["gap"] if sequence["cycles"]>1 else None
            if wait is not None and wait<max(1,preset["fade"]):
                raise ValueError("Abstand muss mindestens der Überblendung und einer Sekunde entsprechen")


def status(runtime,clock):
    job=runtime.get("timeline")
    if not job:
        return None
    paused=job["remaining"] is not None
    delay=job["remaining"] if paused else max(0,job["due"]-clock)
    return dict(id=job["id"],name=job["plan"]["name"],paused=paused,
                completed=job["completed"],remaining=round(delay,1))


def stop(z,r,clock,reason):
    if r.pop("timeline",None):
        r.update(reason=reason,hold=reason,timeline_result=reason,paused=z["auto"],priority="Szene",
                 pause=clock+60*z["pauseMinutes"] if z["auto"] else 0,attributes={},suppressed=[])


def check(z,r,plan,get,*,targets=True):
    if z["trial"] or r.get("suspended"):
        raise ValueError("Simulation oder Automatikpause aktiv")
    if any(state(get,e)!="off" for e in [z["away"],*z["guard"]] if e):
        raise ValueError("Abwesenheit oder Sperre prüfen")
    if z["mode"] and state(get,z["mode"])!="Normal":
        raise ValueError("Hausmodus ist nicht Normal")
    if z["heating"]:
        heating=get(z["heating"])
        if not heating or heating.state!="on" or heating.attributes.get("away") is not False:
            raise ValueError("Anwesenheitsfreigabe fehlt")
    if targets and any(state(get,e) not in ("on","off") for e in z["lights"]):
        raise ValueError("Leuchte nicht erreichbar")
    if targets:
        names={s["preset"] for s in plan["steps"]}
        for preset in z["presets"]:
            if preset["name"] in names:
                check_effects(preset["items"],get)
    if z["holdOff"] and state(get,z["holdOff"])!="off":
        names={s["preset"] for s in plan["steps"]}
        if any(not item["level"] for p in z["presets"] if p["name"] in names for item in p["items"]):
            raise ValueError("Ausschalten gesperrt")


def start(z,r,plan,context,get,clock):
    validate(z)
    check(z,r,plan,get)
    if r.get("timeline"):
        raise ValueError("Bereits eine Folge aktiv")
    r.update(context=context.id,owned=False,late=None,level=None,kelvin=None,simulation=False,timeline_result=None,
             priority="Szene",reason=plan["name"],paused=True,attributes={},suppressed=[],
             timeline=dict(id=uuid4().hex,plan=plan,context=context,completed=0,due=clock,remaining=None))


def control(z,r,action,job_id,clock,get):
    job=r.get("timeline")
    if not job or job["id"]!=job_id:
        raise ValueError("Folge ist nicht mehr aktiv")
    if action=="stop":
        stop(z,r,clock,"Folge beendet")
    elif action=="pause" and job["remaining"] is None:
        job["remaining"]=max(0,job["due"]-clock)
        r["reason"]="Folge pausiert"
    elif action=="resume" and job["remaining"] is not None:
        check(z,r,job["plan"],get)
        job["due"]=clock+job["remaining"]
        job["remaining"]=None
        r["reason"]=job["plan"]["name"]
    else:
        raise ValueError("Status der Folge hat sich geändert")


async def advance(controller,z,r,clock):
    """Run at most one frame. A delayed tick never fires a burst of missed frames."""
    job=r["timeline"]
    plan=job["plan"]
    get=controller.hass.states.get
    try:
        check(z,r,plan,get)
        if job["remaining"] is not None:
            return
        if clock<job["due"]:
            controller.schedule(job["due"]-clock)
            return
        steps=plan["steps"]
        index=job["completed"]%len(steps)
        p=next(p for p in z["presets"] if p["name"]==steps[index]["preset"])
        for item in p["items"]:
            if r.get("timeline") is not job or controller.closed:
                return
            check(z,r,plan,get,targets=False)
            await controller.send(item,p["fade"],job["context"])
        if r.get("timeline") is not job:
            return
        controller.rule_event("preset",(z["name"],p["name"]),{})
        job["completed"]+=1
        if job["completed"]==plan["cycles"]*len(steps):
            stop(z,r,clock,"Folge abgeschlossen")
            return
        r["reason"]=plan["name"]+" · "+p["name"]
        delay=steps[index+1]["after"] if index+1<len(steps) else plan["gap"]
        job["due"]=clock+delay
        controller.schedule(delay)
    except ValueError as err:
        stop(z,r,clock,"Folge gestoppt · "+str(err))
    except Exception:
        stop(z,r,clock,"Folge gestoppt · Gerätefehler")
        raise
