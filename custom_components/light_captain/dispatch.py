"""Local event routing and bounded, monotonic activation windows for rule inputs."""
from datetime import datetime

import voluptuous as vol

CONNECT = "captain_connect_updated"
NAME = vol.All(str, vol.Length(min=1, max=80))
TOKEN = vol.All(str, vol.Match(r"^[a-z][a-z0-9_.-]{0,119}\Z"))
TARGETS = vol.All([NAME], vol.Unique(), vol.Length(max=500))
EVENT = vol.Any(
    {vol.Required("kind"): "scene", vol.Required("entity"): vol.Match(r"^scene\.[a-z0-9_]+\Z")},
    {vol.Required("kind"): "preset", vol.Required("zone"): NAME, vol.Required("preset"): NAME},
    {vol.Required("kind"): "connect", vol.Required("source"): TOKEN,
     vol.Required("capability"): TOKEN, vol.Optional("area"): vol.All(str, vol.Length(max=128))},
    {vol.Required("kind"): "external", vol.Required("type"): TOKEN,
     vol.Optional("key"): TOKEN, vol.Optional("value"): vol.All(str,vol.Length(min=1,max=120))},
)


def seconds(low,high):
    def check(value):
        if type(value) is not int or not low<=value<=high:
            raise vol.Invalid("Zeit oder Anzahl außerhalb des zulässigen Bereichs")
        return value
    return check


TIMING = {
    vol.Required("wait"): seconds(0,3600),
    vol.Required("duration"): seconds(0,86400),
    vol.Required("cycles"): seconds(1,12),
    vol.Required("gap"): seconds(1,86400),
}


def validate(rule):
    event=rule.get("event")
    timing=rule.get("timing")
    if timing:
        duration,cycles=timing["duration"],timing["cycles"]
        if (cycles>1 and not duration or
                timing["wait"]+duration*cycles+timing["gap"]*(cycles-1)>86400):
            raise vol.Invalid("Wiederholungen benötigen eine Dauer. Gesamtlaufzeit höchstens 24 Stunden.")
    if event:
        if "when" in rule or not timing or not timing["duration"]:
            raise vol.Invalid("Ereignis benötigt ein begrenztes Wirkfenster und einen eindeutigen Auslöser")
        if event["kind"]=="external":
            if (event["type"] in (CONNECT,"state_changed","state_reported","call_service","service_registered","time_changed")
                    or event["type"].startswith(("homeassistant_","light_captain_"))
                    or ("key" in event)!=("value" in event)):
                raise vol.Invalid("Eigenen Ereignistyp und vollständigen Datenfilter wählen")
        if event["kind"]=="connect" and event["source"]=="light_captain":
            raise vol.Invalid("Eigene Connect-Ereignisse sind ausgeschlossen")
    return rule


def bounded(rule):
    return bool(rule["start"]!=rule["end"] or rule["days"] or rule["conditions"] or rule.get("when")
                or rule.get("event") or rule.get("timing",{}).get("duration"))


def has_schedule(z):
    starts=[r for r in z["rules"] if not r.get("disabled") and r["action"] in ("allow","level")]
    return any(bounded(r) for r in starts) if starts else z.get("waitLinked",False)


def links(zones):
    """Resolve once, without propagation through intermediate zones."""
    by_name={z["name"]:z for z in zones}
    incoming={name:[] for name in by_name}
    for z in zones:
        for rule in z["rules"]:
            event=rule.get("event",{})
            if event.get("kind")=="preset":
                source=by_name.get(event["zone"])
                if not source or not any(p["name"]==event["preset"] for p in source["presets"]):
                    raise ValueError("Verknüpfte Lichtszene prüfen · "+rule["name"])
            for name in rule.get("targets",()):
                target=by_name.get(name)
                if not target or target is z:
                    raise ValueError("Zielzone fehlt oder ist die Ausgangszone · "+rule["name"])
                if rule.get("disabled"):
                    continue
                if not ((z["auto"] and target["auto"]) or (z["trial"] and target["trial"])):
                    continue
                if target["schedule"] and rule["action"] in ("allow","level") and not bounded(rule):
                    raise ValueError("Für die Zeitplanzone eine begrenzte Startregel wählen · "+name)
                incoming[name].append(dict(rule,name=z["name"]+" · "+rule["name"],origin=z["name"],targets=[]))
                if len(incoming[name])+len(target["rules"])>100:
                    raise ValueError("Mehr als 100 eigene und verknüpfte Regeln · "+name)
    return incoming


def channel(event):
    kind=event["kind"]
    if kind=="scene":
        return kind,event["entity"]
    if kind=="preset":
        return kind,(event["zone"],event["preset"])
    return "bus",CONNECT if kind=="connect" else event["type"]


def accepts(event,data):
    if event["kind"]=="connect":
        areas=data.get("area_ids")
        changes=data.get("changed_capabilities")
        return (data.get("schema_version")=="3.0" and data.get("source")==event["source"]
                and isinstance(changes,(tuple,list)) and event["capability"] in changes
                and (not event.get("area") or isinstance(areas,(tuple,list)) and event["area"] in areas))
    if event["kind"]=="external" and "key" in event:
        value=data.get(event["key"])
        return isinstance(value,(str,int,float)) and str(value)==event["value"]
    return True


def scene_changed(old,new):
    """HA scenes report their last activation. Do not treat restored values as a press."""
    if not old or not new or old.state==new.state or new.attributes.get("restored"):
        return False
    try:
        activation=datetime.fromisoformat(new.state)
        if activation.tzinfo is None:
            return False
        changed=getattr(new,"last_changed",None)
        if changed and abs((changed-activation).total_seconds())>60:
            return False
    except (ValueError,TypeError):
        return False
    try:
        return activation>datetime.fromisoformat(old.state)
    except (ValueError,TypeError):
        return True


def clear(runtime):
    for key in ("rule_starts","rule_next","rule_progress"):
        runtime.pop(key,None)


def phase(rule,index,status,runtime,clock):
    """A repeat is a new eligibility window. The zone still decides actual output."""
    timing=rule.get("timing")
    if not timing or rule.get("disabled"):
        return status
    starts=runtime.setdefault("rule_starts",{})
    event="event" in rule
    if event and index not in starts:
        return "event"
    if status!="match":
        starts.pop(index,None)
        return status
    start=starts.setdefault(index,clock-runtime.get("test_elapsed",0))
    age=clock-start-timing["wait"]
    duration=timing["duration"]
    cycle=1
    if age<0:
        state,left="waiting",-age
    elif not duration:
        return "match"
    else:
        period=duration+timing["gap"]
        cycle=int(age//period)+1
        within=age%period
        if cycle>timing["cycles"] or cycle==timing["cycles"] and within>=duration:
            if event:
                starts.pop(index,None)
            return "finished"
        if within<duration:
            state,left="match",duration-within
        else:
            state,left="gap",period-within
    runtime["rule_next"]=min(runtime.get("rule_next",float("inf")),clock+left)
    runtime.setdefault("rule_progress",[]).append(dict(name=rule["name"],phase=state,
        cycle=cycle,cycles=timing["cycles"],due=clock+left))
    return state


def progress(runtime,clock):
    return [dict(name=p["name"],phase=p["phase"],cycle=p["cycle"],cycles=p["cycles"],
                 remaining=max(0,round(p["due"]-clock,1))) for p in runtime.get("rule_progress",())]


def simulate(runtime,rules,event,clock,elapsed):
    """Prepare a fresh test instant. Never publish to the HA bus."""
    runtime["test_elapsed"]=elapsed
    if event:
        data={}
        if event["kind"]=="external" and "key" in event:
            data[event["key"]]=event["value"]
        if event["kind"]=="connect":
            data=dict(schema_version="3.0",source=event["source"],area_ids=[event.get("area")],
                      changed_capabilities=[event["capability"]])
        runtime["rule_starts"]={i:clock-elapsed for i,rule in enumerate(rules)
                                if (not rule.get("disabled") and "event" in rule and
                                    channel(rule["event"])==channel(event) and accepts(rule["event"],data))}
