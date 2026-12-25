"""Policy evaluation. This module cannot call HA services."""
from datetime import timedelta
from math import isfinite
from statistics import median

import voluptuous as vol

from . import insights, presence as occupancy, builder, dispatch, sensing
from .logic import decide
from .profiles import plan
from .profiles import metric

EXTRA = {"Filmabend": (15, 2400), "Gäste": (75, 3000),
         "Homeoffice": (90, 4200), "Reinigung": (100, 5000)}
ENTITY = vol.Match(r"^[a-z_]+\.[a-z0-9_]+$")
CLOCK = vol.Match(r"^(?:[01]\d|2[0-3]):[0-5]\d$")
NUM = vol.All(vol.Coerce(float), vol.Range(min=0,max=100000))
RULE = {
    vol.Required("name"): vol.All(str,vol.Length(min=1,max=80)),
    vol.Required("priority"): vol.All(int,vol.Range(min=0,max=999)),
    vol.Required("start"): CLOCK, vol.Required("end"): CLOCK,
    vol.Required("days"): [vol.All(int,vol.Range(min=0,max=6))],
    vol.Required("join"): vol.In(["all","any"]),
    vol.Required("action"): vol.In(["block","release","allow","level","brightness","temperature"]),
    vol.Required("level"): vol.All(int,vol.Range(min=1,max=100)),
    vol.Required("kelvin"): vol.All(int,vol.Range(min=0,max=10000)),
    vol.Required("conditions"): builder.tree,
    vol.Optional("when"): builder.LEAF,
    vol.Optional("except"): builder.tree,
    vol.Optional("disabled"): bool,
    vol.Optional("targets"): dispatch.TARGETS,
    vol.Optional("event"): dispatch.EVENT,
    vol.Optional("timing"): dispatch.TIMING,
}


def validate_action(rule):
    if rule["action"]=="temperature" and rule["kelvin"]<1000:
        raise vol.Invalid("Eine Farbtemperaturregel benötigt mindestens 1000 K")
    return dispatch.validate(rule)


def validate_curve(points):
    minutes = [p["minute"] for p in points]
    if minutes and (minutes[0]!=0 or minutes[-1]!=1440 or minutes!=sorted(set(minutes))):
        raise vol.Invalid("Tageskurve muss von 00:00 bis 24:00 aufsteigend sein")
    return points


PROFILE = vol.All([{
    vol.Required("minute"): vol.All(int,vol.Range(min=0,max=1440)),
    vol.Required("level"): vol.All(int,vol.Range(min=1,max=100)),
    vol.Required("kelvin"): vol.All(int,vol.Range(min=1000,max=10000)),
}],vol.Length(max=24),validate_curve)
FIELDS = {
    vol.Optional("curve",default=list): PROFILE,
    vol.Optional("weekendCurve",default=list): PROFILE,
    vol.Optional("requireAll",default=False): bool,
    vol.Optional("luxFactor",default=1): vol.All(vol.Coerce(float),vol.Range(min=.1,max=10)),
    vol.Optional("luxMedian",default=False): bool,
    vol.Optional("daylightPriority",default=40): vol.All(int,vol.Range(min=1,max=49)),
    vol.Optional("adaptivePriority",default=30): vol.All(int,vol.Range(min=1,max=49)),
    vol.Optional("signal",default=""): vol.Match(r"^(sensor\.[a-z0-9_]+)?$"),
    vol.Optional("uptime",default=""): vol.Match(r"^(sensor\.[a-z0-9_]+)?$"),
    vol.Optional("schedule",default=False): bool,
    vol.Optional("trialOptional",default=""): vol.Match(r"^((media_player|binary_sensor|switch|input_boolean)\.[a-z0-9_]+)?$"),
    vol.Optional("holdOff",default=""): vol.Match(r"^((light|binary_sensor|input_boolean|switch)\.[a-z0-9_]+)?$"),
    vol.Optional("secondLux",default=""): vol.Match(r"^(sensor\.[a-z0-9_]+)?$"),
    vol.Optional("alternateSwitch",default=""): vol.Match(r"^((input_boolean|binary_sensor)\.[a-z0-9_]+)?$"),
    vol.Optional("alternatePresence",default=""): vol.Match(r"^(binary_sensor\.[a-z0-9_]+)?$"),
    vol.Optional("alternateLux",default=""): vol.Match(r"^(sensor\.[a-z0-9_]+)?$"),
    vol.Optional("alternateThreshold",default=6): vol.All(int,vol.Range(min=1,max=100000)),
    vol.Optional("trial", default=False): bool,
    vol.Optional("extra",default=list): [vol.Match(r"^binary_sensor\.[a-z0-9_]+$")],
    vol.Optional("rules",default=list): vol.All([vol.All(RULE,validate_action)],vol.Length(max=50)),
    vol.Optional("guard",default=list): [vol.Match(r"^automation\.[a-z0-9_]+$")],
    vol.Optional("onDelay",default=0): vol.All(int,vol.Range(min=0,max=3600)),
    vol.Optional("offLux",default=0): NUM,
    vol.Optional("targetLux",default=0): NUM,
    vol.Optional("maxStep",default=8): vol.All(int,vol.Range(min=1,max=20)),
    vol.Optional("interval",default=30): vol.All(int,vol.Range(min=10,max=600)),
    vol.Optional("minDim",default=1): vol.All(int,vol.Range(min=1,max=100)),
    vol.Optional("warm",default=1000): vol.All(int,vol.Range(min=1000,max=10000)),
    vol.Optional("cool",default=10000): vol.All(int,vol.Range(min=1000,max=10000)),
    vol.Optional("band",default=25): NUM,
    vol.Optional("fade",default=2): vol.All(int,vol.Range(min=0,max=60)),
    vol.Optional("watts",default=0): NUM,
    vol.Optional("dailyWh",default=0): NUM,
    vol.Optional("standby",default=0): NUM,
    vol.Optional("tariff",default=""): vol.Match(r"^(sensor\.[a-z0-9_]+)?$"),
    vol.Optional("daylightRequest",default=False): bool,
}


def numeric(v):
    try:
        n = float(v)
        return n if isfinite(n) else None
    except (ValueError,TypeError):
        return None


def state(get,e):
    s = get(e) if e else None
    return s.state if s and s.state not in ("unknown","unavailable") else None


def optional_lock(z,rule):
    """The source whose outage must not lock the light. It only counts inside blocking rules."""
    return z.get("trialOptional","") if rule["action"]=="block" else ""


def unreachable(z,get):
    """The optional source is switched off or gone. Unknown or missing entities still count as a fault."""
    source = get(z["trialOptional"]) if z.get("trialOptional") else None
    return bool(source and source.state=="unavailable")


def matches(c,get,optional=""):
    # A television that is off reports nothing. After a restart the same state carries "restored".
    if (optional and c["entity"]==optional and not c["attr"] and c["op"]=="=" and c["value"]=="on"
            and unreachable({"trialOptional":optional},get)):
        return False
    value = state(get,c["entity"])
    if getattr(get(c["entity"]),"attributes",{}).get("restored"):
        return None
    if value is not None and c["attr"]:
        value = get(c["entity"]).attributes.get(c["attr"])
    if value is None:
        return None
    op,expected = c["op"],c["value"]
    if op in ("=","!="):
        return (str(value).casefold()==expected.casefold()) == (op=="=")
    a,b = numeric(value),numeric(expected)
    if a is None or b is None:
        return None
    return {"<":a<b,">":a>b,"<=":a<=b,">=":a>=b}[op]


ATTRIBUTE_ACTIONS = {"brightness":"brightness","temperature":"kelvin"}


def matching_rules(rules,get,now,z={},statuses=None,runtime=None,clock=0):
    """Stable order resolves ties without relying on unique display names."""
    if runtime is None:
        runtime={}
    runtime.pop("rule_next",None)
    runtime.pop("rule_progress",None)
    for index,rule in sorted(enumerate(rules),key=lambda pair:-pair[1]["priority"]):
        optional=optional_lock(z,rule)
        status=builder.status(rule,now,lambda c: matches(c,get,optional))
        status=dispatch.phase(rule,index,status,runtime,clock)
        if statuses is not None:
            statuses[index]=status
        if status=="match":
            yield rule
        elif status=="missing":
            if rule["action"] in ATTRIBUTE_ACTIONS:
                yield dict(rule,missing=True)
            else:
                yield dict(rule,name="Daten fehlen · "+rule["name"],action="block")


def rule_at(rules,get,now):
    return next((rule for rule in matching_rules(rules,get,now)
                 if rule["action"] not in ATTRIBUTE_ACTIONS),{})


def resolve_attributes(z,r,active,adaptive,regulate):
    """Resolve independent values only after the control path permits light."""
    claims={"brightness":[], "kelvin":[]}
    for rule in active:
        field=ATTRIBUTE_ACTIONS[rule["action"]]
        if rule.get("missing"):
            r["suppressed"].append([field,rule["name"],"missing"])
        else:
            claims[field].append((rule["priority"],rule["name"],rule))
    if regulate:
        claims["brightness"].append((z.get("daylightPriority",40),"Konstantlicht",None))
    if adaptive:
        for field in z.get("adaptiveFields",claims):
            claims[field].append((z.get("adaptivePriority",30),"Tagesprofil",None))
    winners={}
    for field,candidates in claims.items():
        if not candidates:
            continue
        candidates.sort(key=lambda item:-item[0])
        rank,name,winner=candidates[0]
        winners[field]=winner
        if field=="brightness" and winner is None and name=="Konstantlicht":
            winners["regulate"]=True
        r["attributes"][field]=name
        for priority,source,_ in candidates[1:]:
            r["suppressed"].append([field,source,"tie" if priority==rank else "priority"])
    return winners


def inputs(z,get):
    sleep = occupancy.signal(z["alternateSwitch"],get(z["alternateSwitch"])) if z.get("alternateSwitch") else "off"
    if sleep not in ("on","off"):
        return None,None
    sensors = [z["presence"],*z["extra"]]
    meters = [z["lux"],z.get("secondLux","")]
    if sleep=="on":
        sensors = [z["alternatePresence"]]
        meters = [z["alternateLux"]]
    presence = z["fused"] if "fused" in z else occupancy.combine(sensors,get,z.get("requireAll"))
    if "luxValue" in z:
        return presence,z["luxValue"]
    readings = []
    for eid in meters:
        sensor=get(eid) if eid else None
        if not sensor:
            continue
        attrs=getattr(sensor,"attributes",{})
        # Older manually selected template sensors can report a bare number.
        if attrs.get("unit_of_measurement") not in (None,"","lx","lux") or attrs.get("restored"):
            continue
        if attrs.get("device_class") not in (None,"illuminance"):
            continue
        readings.append(numeric(sensor.state))
    lux = min((v for v in readings if v is not None and v>=0),default=None)
    return presence,numeric(lux*z.get("luxFactor",1)) if lux is not None else None


def sample_daylight(z,r,get,clock):
    """Keep local chart samples separate from the safety and switching inputs."""
    if not z["lux"]:
        return
    _,lux=inputs(z,get)
    if z.get("luxMedian"):
        alternate=state(get,z["alternateSwitch"]) if z.get("alternateSwitch") else "off"
        window=r.setdefault("lux_window",[])
        if (lux is None or alternate!=r.get("lux_mode") or
                (window and not 0<=clock-window[-1][0]<=25)):
            window.clear()
        r["lux_mode"]=alternate
        if lux is not None and (not window or clock-window[-1][0]>=8):
            window.append((clock,lux))
            del window[:-3]
        r["filtered_lux"]=median(v for _,v in window) if len(window)==3 else lux
    history=r.setdefault("lux_history",[])
    if not history or clock-history[-1][0]>=30 or (history[-1][1] is None)!=(lux is None):
        history.append((clock,lux,r.get("filtered_lux")))
        del history[:-121]


def daylight_series(r,clock):
    return [dict(age=round(clock-stamp,1),lux=lux,filtered=filtered)
            for stamp,lux,filtered in r.get("lux_history",[]) if 0<=clock-stamp<=3600]


def evaluate(z,r,db,get,now,clock,rule_statuses=None):
    r["attributes"]={}
    r["suppressed"]=[]
    r.pop("chosen",None)
    rules=z["rules"]+r.get("incoming",[])
    matches=list(matching_rules(rules,get,now,z,rule_statuses,r,clock))
    controls=[m for m in matches if m["action"] not in ATTRIBUTE_ACTIONS]
    modifiers=[m for m in matches if m["action"] in ATTRIBUTE_ACTIONS]
    rule=controls[0] if controls else {}
    for other in controls[1:]:
        r["suppressed"].append(["power",other["name"],"tie" if other["priority"]==rule["priority"] else "priority"])
    decision=None
    if occupancy.enabled(z):
        decision=occupancy.evaluate(z,r,get,now,clock,*inputs(z,get),rule)
    if decision is None:
        decision=evaluate_control(z,r,db,get,now,clock,rule,modifiers)
    if not r.pop("resolved",False):
        for m in modifiers:
            r["suppressed"].append([ATTRIBUTE_ACTIONS[m["action"]],m["name"],"missing" if m.get("missing") else "control"])
    return decision


def evaluate_control(z,r,db,get,now,clock,rule,modifiers):
    presence,lux = inputs(z,get)
    scheduled=z.get("schedule",False)
    r["priority"]="Automatik"
    if scheduled:
        # A schedule can request light but must never fabricate occupancy in telemetry.
        presence="on" if rule.get("action") in ("allow","level") else "off"
    last_bright = r.pop("bright_sample",None)
    if last_bright is None or not 0 < clock-last_bright <= 30:
        r.pop("bright",None)
    mode = state(get,z["mode"]) if z["mode"] else "Normal"
    vals = {e:state(get,e) for e in [z["lux"],z["mode"],z["shade"],z["away"]] if e}
    local = dict(z)
    if scheduled:
        local["presence"]="schedule"
    vals[local["presence"]] = presence
    if z["lux"]:
        vals[z["lux"]] = lux
    if z.get("alternateSwitch") and state(get,z["alternateSwitch"])=="on":
        local.update(threshold=z["alternateThreshold"],shadeLux=0)
    if z["heating"]:
        switch = get(z["heating"])
        if not switch or switch.state!="on" or switch.attributes.get("away") is not False:
            local["away"]="heating"
            vals["heating"]="on"
    if presence!=r.get("presence"):
        r.pop("since",None)
        r["presence"]=presence
    elapsed = clock-r.setdefault("since",clock)
    if mode in EXTRA:
        vals[z["mode"]]="Normal"
    if mode in ("Abwesend","Urlaub") or r.get("simulation") or mode not in (*EXTRA,"Normal","Nacht"):
        r["priority"]="Hausmodus"
        return plan(local,r,vals,now,elapsed,decide)
    if rule.get("action")=="release":
        r["priority"]="Regel"
        if z.get("holdOff") and state(get,z["holdOff"])!="off":
            return None,0,"Ausschalten gesperrt"
        return (0 if r.get("owned") else None),0,"Freigabe beendet · "+rule["name"]
    if presence is None:
        return None,0,"Präsenz unbekannt"
    if presence=="off":
        if scheduled:
            r["priority"]="Zeitprogramm"
            if not r.get("owned"):
                return None,0,"Gesperrt · "+rule["name"] if rule else "Kein aktives Zeitfenster"
        if r.get("owned") and z.get("holdOff") and state(get,z["holdOff"])!="off":
            return None,0,"Ausschalten gesperrt"
        return plan(local,r,vals,now,elapsed,decide)
    if local["away"] and vals.get(local["away"])!="off":
        return None,0,"Abwesenheit oder Status fehlt"
    house=z.get("house")
    if house and house["off"] and (house["own"] or rule.get("action")!="level"):
        r["priority"]="Hausmodus"
        if z.get("holdOff") and state(get,z["holdOff"])!="off":
            return None,0,"Ausschalten gesperrt"
        return (0 if r.get("owned") else None),0,house["reason"]
    if rule:
        r["priority"]="Zeitprogramm" if scheduled else "Regel"
    if rule.get("action")=="block":
        return None,0,"Gesperrt · "+rule["name"]
    if elapsed<z["onDelay"]:
        return None,0,"Einschaltverzögerung"
    if z["lux"] and lux is None:
        return None,0,"Luxwert fehlt"
    if mode in EXTRA:
        local["night"]=False
    if r.get("owned") and z["offLux"] and lux is not None and z.get("offValue",lux)>=z["offLux"]:
        r["bright_sample"]=clock
        if clock-r.setdefault("bright",clock)>=60:
            if z.get("holdOff") and state(get,z["holdOff"])!="off":
                return None,0,"Ausschalten gesperrt"
            r["lock"]=clock+120
            return 0,0,"Tageslicht ausreichend"
    else:
        r.pop("bright",None)
    if not r.get("owned") and clock<r.get("lock",0):
        return None,0,"Wiedereinschaltsperre"
    signature = (mode,rule.get("name"),rule.get("action"),rule.get("level"),rule.get("kelvin"),
                 *([house["key"]] if house else ()))
    night=mode=="Nacht" or (z["night"] and (now.hour>=22 or now.hour<6))
    active=modifiers if mode=="Normal" and not night and rule.get("action")!="level" else []
    modifier_key=tuple((m["action"],m["priority"],m["level"],m["kelvin"]) for m in active if not m.get("missing"))
    modifiers_changed=modifier_key!=r.get("modifier_key",())
    r["modifier_key"]=modifier_key
    if r.get("last_rule")!=signature:
        r.pop("slot",None)
        r["last_rule"]=signature
    # Re-evaluate the profile when a claim starts or expires, preserving the
    # actual daylight controller slot and its bounded adjustment history.
    profile_state=dict(r,slot=None) if modifiers_changed else r
    level,temp,reason=plan(local,profile_state,vals,now,elapsed,decide)
    if not r.get("owned") and not level:
        return level,temp,reason
    if house and (house["own"] or rule.get("action")!="level"):
        r["priority"]="Hausmodus"
        r["attributes"]=dict(power="Zeitprogramm" if scheduled else "Präsenz",
                             brightness=mode,kelvin=mode if house["kelvin"] else None)
        if r.get("owned") and r.get("house")==house["key"]:
            return None,0,house["reason"]
        r["chosen"]=house
        return house["level"],house["kelvin"],house["reason"]
    if rule.get("action")=="level":
        r["attributes"]=dict(power="Zeitprogramm" if scheduled else "Präsenz",
                             brightness=rule["name"],kelvin=rule["name"] if rule["kelvin"] else None)
        return (rule["level"] if level else None),rule["kelvin"],rule["name"]
    if mode in EXTRA:
        return (*EXTRA[mode],mode) if level else (None,0,mode)
    if level and reason!="Nachtlicht":
        level,temp,note=insights.adapt(db,z,now,level,temp,get("sun.sun"))
        reason+=note
        values=learned(db,z,now)
        if z["learn"] and values["kelvin"] and temp:
            temp+=max(-500,min(500,values["kelvin"]-temp))
    if temp:
        temp=max(z["warm"],min(temp,z["cool"]))
    adaptive=(z["adaptive"] or z.get("solar")) and not night
    regulate=bool(z["targetLux"] and lux is not None and mode=="Normal"
            and not (z["night"] and (now.hour>=22 or now.hour<6)))
    r["attributes"]={"power":"Zeitprogramm" if scheduled else "Präsenz",
                     "brightness":"Nachtlicht" if night else "Zone",
                     "kelvin":"Nachtlicht" if night else None}
    r["resolved"]=not night
    winners=resolve_attributes(z,r,active,adaptive,regulate)
    brightness,temperature=winners.get("brightness"),winners.get("kelvin")
    if brightness or temperature:
        r["priority"]="Regel"
        reason=" · ".join(dict.fromkeys(m["name"] for m in (brightness,temperature) if m))
        if brightness and level:
            level=brightness["level"]
        if temperature:
            temp=max(z["warm"],min(temperature["kelvin"],z["cool"]))
    if winners.get("regulate"):
        if not r.get("owned") or not r.get("level") or not r.get("slot"):
            if level:
                level=max(z["minDim"],z.get("startLevel",level))
                if r.get("owned") and r.get("level") and z.get("regulation"):
                    # A new profile section changes the limits, not the balance with daylight.
                    level=max(z["regulation"]["min"],min(z["regulation"]["max"],r["level"]))
        else:
            # Keep the closed-loop brightness when the adaptive colour profile advances.
            current=r["level"]
            kelvin=temp or r.get("kelvin",0)
            filtered=r.get("filtered_lux") if z.get("luxMedian") else None
            gap=z["targetLux"]-(filtered if filtered is not None else lux)
            if z.get("regulation"):
                if clock-r.get("last_adjust",0)>=max(z["interval"],z["fade"]+10):
                    proposed=sensing.regulate(z["regulation"],current,lux,z["targetLux"],z["band"])
                    if proposed:
                        return proposed,kelvin,"Konstantlicht"
            elif (abs(gap)>z["band"] and
                    clock-r.get("last_adjust",0)>=max(z["interval"],z["fade"]+10)):
                step=max(1,min(z["maxStep"],round(abs(gap)*50/z["targetLux"])))
                proposed=max(z["minDim"],min(z["level"],current+(step if gap>0 else -step)))
                if proposed!=current:
                    return proposed,kelvin,"Konstantlicht"
            level=current if kelvin!=r.get("kelvin",0) else None
    if (active or modifiers_changed) and r.get("owned") and level==r.get("level") and temp==r.get("kelvin"):
        level=None
    return level,temp,reason if brightness or temperature else rule.get("name") or reason


def observation(db,z,now,new,old):
    rec=db.setdefault(insights.key(z),{})
    if new.state=="on" and old.state=="off":
        category="weekend" if now.weekday()>=5 else "weekday"
        dates=rec.setdefault(category,{})
        dates.setdefault(now.date().isoformat(),now.hour*60+now.minute)
        for day in sorted(dates)[:-28]:
            dates.pop(day)
    if new.state=="on" and new.attributes.get("color_temp_kelvin") and new.attributes.get("color_temp_kelvin")!=old.attributes.get("color_temp_kelvin"):
        colors=rec.setdefault("colors",{}).setdefault(str(now.hour//4),{})
        colors[now.date().isoformat()]=new.attributes["color_temp_kelvin"]
        for date in sorted(colors)[:-14]:
            colors.pop(date)


def learned(db,z,now):
    rec=db.get(insights.key(z),{})
    result={}
    for k in ("weekday","weekend","colors","learn"):
        d=rec.get(k,{})
        if k in ("colors","learn"):
            d=d.get(str(now.hour//4),{})
        m=round(median(d.values())) if len(d)>=3 else None
        result[{"colors":"kelvin","learn":"brightness"}.get(k,k)]=(
            f"{m//60:02}:{m%60:02}" if m is not None and k in ("weekday","weekend") else m)
    return result


def comparison(db,z,r,get,now,clock):
    """Attribute elapsed time to the last observed state, excluding gaps."""
    day = now.date().isoformat()
    lamps = [state(get,e) for e in z["lights"]]
    presence,lux = inputs(z,get)
    if (r.get("paused") or (presence is None and not z.get("schedule") and
                            (z["presence"] or not occupancy.enabled(z))) or (z["lux"] and lux is None)
            or any(v not in ("on","off") for v in lamps)
            or (z["mode"] and state(get,z["mode"]) in (None,"Manuell"))
            or "Daten fehlen" in r.get("reason","")):
        category = "excluded"
    elif bool(r.get("owned")):
        category = "both_on" if "on" in lamps else "virtual_only"
    else:
        category = "actual_only" if "on" in lamps else "both_off"
    previous = r.get("comparison")
    r["comparison"] = day,clock,category
    if previous and previous[0]==day and 0<clock-previous[1]<=30:
        totals = db[insights.key(z)]["days"][day].setdefault("comparison",{})
        key = previous[2]
        totals[key] = totals.get(key,0) + (clock-previous[1])


def availability(db,z,r,get,now,clock):
    """Track only monitored time, excluding restarts and long sampling gaps."""
    day=now.date().isoformat()
    row=db[insights.key(z)]["days"][day]
    missing=tuple(e for e in z["lights"] if state(get,e) not in ("on","off"))
    previous=r.get("availability")
    r["availability"]=(day,clock,missing)
    if not missing:
        source=get(z["signal"]) if z.get("signal") else None
        if source and source.attributes.get("unit_of_measurement") in ("dBm","%") and numeric(source.state) is not None:
            r["last_signal"]=(clock,source.state+" "+source.attributes["unit_of_measurement"])
    if previous and previous[0]==day and 0<clock-previous[1]<=30:
        delta=clock-previous[1]
        row["observed"]=row.get("observed",0)+delta
        if previous[2]:
            row["offline"]=row.get("offline",0)+delta
        if missing and not previous[2]:
            row["interruptions"]=row.get("interruptions",0)+1
            stamp,signal=r.get("last_signal",(-100,None))
            row["last_loss"]={"time":now.isoformat(timespec="seconds"),"entities":list(missing),
                              "signal":signal if clock-stamp<=30 else None}
    r["offline"]=missing


def detail(z,r,get):
    presence,lux=inputs(z,get)
    power=get(z["power"]) if z["power"] else None
    watts=metric(power,{"W":1,"kW":1000})
    return {"presence":presence,"lux":lux,"watts":watts,"trial":z["trial"],
            "offline":[e for e in z["lights"] if state(get,e) not in ("on","off")],
            "priority":r.get("priority","Bereit"),
            "attributes":r.get("attributes",{}),
            "suppressed":r.get("suppressed",[]),
            "testFallback":unreachable(z,get),
            "auto":z["auto"],"target":None if r.get("scene") else r.get("level"),"kelvin":r.get("kelvin"),
            "conflicts":[e for e in z["guard"] if state(get,e)!="off"],
            "request":r.get("request",False),"pause":bool(r.get("paused")),
            "actual":True if any(state(get,e)=="on" for e in z["lights"]) else
                     False if all(state(get,e)=="off" for e in z["lights"]) else None}


def record(db,z,r,get,now,action):
    item=detail(z,r,get)
    phases=[dict(name=p["name"],phase=p["phase"],cycle=p["cycle"],cycles=p["cycles"])
            for p in r.get("rule_progress",())]
    if phases:
        item["rulePhases"]=phases
    current=(r.get("reason"),item["actual"],r.get("level"),item["presence"],item["trial"],
             item["testFallback"],tuple(item["conflicts"]),tuple(item["offline"]),item["priority"],
             item["attributes"],item["suppressed"],item["kelvin"],phases)
    if r.get("signature")==current:
        return
    r["signature"]=current
    rec=db.setdefault(insights.key(z),{})
    log=rec.setdefault("log",[])
    log.insert(0,dict(time=now.isoformat(timespec="seconds"),reason=r.get("reason",""),
                      action=action,**item))
    del log[150:]


def estimate(z,get):
    """Return watts only when all lamps are distinct and have usable states."""
    ratings=z.get("lightRatings",{})
    if not (z["watts"] or ratings) or insights.members(z["lights"],get)!=set(z["lights"]):
        return None
    total=0
    for eid in z["lights"]:
        s=get(eid)
        attrs=getattr(s,"attributes",{})
        if not s or s.state not in ("on","off") or attrs.get("restored") or attrs.get("light_captain_virtual"):
            return None
        watts,standby=ratings.get(eid,(z["watts"],z["standby"]))
        if s.state=="off":
            total+=standby
            continue
        brightness=numeric(attrs["brightness"]) if attrs.get("brightness") is not None else 255
        if brightness is None or not 0<=brightness<=255:
            return None
        total+=standby+(watts-standby)*brightness/255
    return total


def model_status(z,profiles,get):
    if z["power"] or z["energy"]:
        return None
    from .virtual import includes
    if includes(z["lights"],get):
        return dict(virtual=True,watts=None)
    count=sum(bool(profiles.get(eid,{}).get("watts")) for eid in z["lights"])
    if not count and not z["watts"]:
        return None
    return dict(individual=count,missing=0 if z["watts"] else len(z["lights"])-count,
                watts=estimate(z,get))


def energy(db,z,get,now,clock,r):
    row=db[insights.key(z)]["days"][now.date().isoformat()]
    tariff=get(z["tariff"]) if z["tariff"] else None
    rate=numeric(tariff.state) if tariff else None
    unit=tariff.attributes.get("unit_of_measurement") if tariff else ""
    if rate is not None and unit in ("€/kWh","EUR/kWh","ct/kWh","€ct/kWh"):
        rate*=1 if "ct" in unit else 100
    else:
        rate=z["price"] or None
    # Keep counter deltas separate from integrated power to avoid double counting.
    if z["energy"]:
        reading=metric(get(z["energy"]),{"Wh":.001,"kWh":1,"MWh":1000})
        previous=r.pop("counter",None)
        if reading is not None:
            r["counter"]=(row["day"],clock,reading)
            if previous and previous[0]==row["day"] and 0<clock-previous[1]<=30:
                delta=reading-previous[2]
                if delta>=0:
                    row["counter_kwh"]=row.get("counter_kwh",0)+delta
                    row["counter_kwh_seconds"]=row.get("counter_kwh_seconds",0)+clock-previous[1]
                    if rate is None:
                        row["missing_price"]=True
                    else:
                        row["counter_cost"]=row.get("counter_cost",0)+delta*rate/100
                else:
                    row["counter_resets"]=row.get("counter_resets",0)+1
    w=None if z["power"] or z["energy"] else estimate(z,get)
    if w is None:
        r.pop("previous",None)
        return
    source=insights.source(z)[1]
    if r.get("model_source")!=source:
        r.pop("previous",None)
        r["model_source"]=source
    delta=clock-r.get("previous",clock)
    r["previous"]=clock
    if 0<delta<=30 and r.get("date")==row["day"]:
        kwh=delta*w/3600000
        row["estimated"]=row.get("estimated",0)+kwh
        row["estimated_seconds"]=row.get("estimated_seconds",0)+delta
        if rate is not None:
            row["estimated_cost"]=row.get("estimated_cost",0)+kwh*rate/100
        else:
            row["missing_price"]=True
    r["date"]=row["day"]
