"""Local time series and opt-in adaptation."""
from datetime import timedelta
from hashlib import sha256
from math import isfinite
from statistics import median


def key(z):
    return sha256("|".join(sorted(z["lights"])).encode()).hexdigest()[:24]


def source(z):
    """Keep counters, integrated power and per-lamp models distinct."""
    if z.get("energy"):
        return "counter_kwh",z["energy"]
    if z.get("power"):
        return "kwh",z["power"]
    if z.get("lightRatings"):
        values=sorted(z["lightRatings"].items())
        return "estimated","model-"+sha256(repr(values).encode()).hexdigest()[:16]
    if z.get("watts"):
        return "estimated",f'{z["watts"]}/{z.get("standby",0)}'
    return None,None


def forecast(days,z,today):
    field,identity=source(z)
    if not field:
        return None
    values=[]
    for offset in range(1,29):
        row=days.get((today-timedelta(days=offset)).isoformat(),{})
        if (row.get("energy_source")==identity and row.get(field+"_seconds",0)>=22*3600
                and field in row and isfinite(row[field]) and row[field]>=0
                and not (field=="counter_kwh" and row.get("counter_resets"))):
            values.append(row[field])
    return dict(days=len(values),source=field,
                week_kwh=round(7*median(values),4) if len(values)>=7 else None)


def members(ids,get):
    """Expand known HA light groups, conservatively rejecting ambiguous trees."""
    from .groups import expand
    try:
        return expand(ids,get,strict=True)[0]
    except ValueError:
        return None


def today_energy(db,zones,get,today):
    """Return one subtotal, excluding overlaps and reporting missing coverage."""
    meters=set()
    lamps=set()
    total=cost=0
    priced=True
    included=missing=duplicates=overlap=derived=0
    for z in zones:
        field,identity=source(z)
        row=db.get(key(z),{}).get("days",{}).get(today.isoformat(),{})
        if (not field or row.get("energy_source")!=identity or not row.get(field+"_seconds")
                or field not in row or not isfinite(row[field])):
            missing+=1
            continue
        sources={s for s in (z.get("energy"),z.get("power")) if s}
        if sources & meters:
            duplicates+=1
            continue
        group=members(z["lights"],get)
        if not group or group & lamps:
            overlap+=1
            continue
        lamps.update(group)
        meters.update(sources)
        included+=1
        derived+=int(field!="counter_kwh")
        total+=row[field]
        price_key={"counter_kwh":"counter_cost","estimated":"estimated_cost","kwh":"cost"}[field]
        if row.get("missing_price") or price_key not in row:
            priced=False
        else:
            cost+=row[price_key]
    return dict(kwh=total if included else None,cost=cost if included and priced else None,
                sources=included,missing=missing,overlap=overlap,duplicates=duplicates,derived=derived)


def collect(db,z,now,clock,get,sample):
    days = db.setdefault(key(z),{}).setdefault("days",{})
    row = days.setdefault(now.date().isoformat(),{})
    if not row:
        cutoff = (now.date()-timedelta(days=399)).isoformat()
        for d in list(days):
            if d < cutoff:
                del days[d]
    prior = row.get("kwh",0)
    recorded=any(row.get(field+"_seconds",0)>0 for field in ("estimated","counter_kwh","kwh"))
    sample(z,row,get,now,clock)
    _,identity=source(z)
    if not recorded:
        row["energy_source"]=identity
    elif row.setdefault("energy_source",identity)!=identity:
        row["energy_source"]=None
    price=z["price"] or None
    tariff=get(z["tariff"]) if z.get("tariff") else None
    if tariff:
        unit=tariff.attributes.get("unit_of_measurement")
        try:
            rate=float(tariff.state)
            if isfinite(rate) and unit in ("€/kWh","EUR/kWh","ct/kWh","€ct/kWh"):
                price=rate*(1 if "ct" in unit else 100)
        except (ValueError,TypeError):
            pass
    row["cost"] = row.get("cost",0)+(row["kwh"]-prior)*(price or 0)/100
    if row["measured"] and price is None:
        row["missing_price"] = True


def report(db,z,now,week_only=False):
    record = db.get(key(z),{})
    months = {}
    periods = {}
    comparison = {}
    availability = dict(observed=0,offline=0,interruptions=0)
    days = record.get("days",{})
    for day,row in sorted(days.items()):
        if week_only and day<(now.date()-timedelta(days=6)).isoformat():
            continue
        bucket = months.setdefault(day[:7],dict(kwh=0,cost=0,seconds=0,empty=0,days=0,measured=False))
        from datetime import date
        stamp=date.fromisoformat(day)
        if 0 <= (now.date()-stamp).days < 7:
            for field in ("observed","offline","interruptions"):
                availability[field]+=row.get(field,0)
            if row.get("last_loss"):
                availability["last_loss"]=row["last_loss"]
            for category,seconds in row.get("comparison",{}).items():
                comparison[category] = comparison.get(category,0) + seconds
        if week_only:
            continue
        for label in [str(stamp.year),stamp.strftime("%G-W%V"),day]:
            period=periods.setdefault(label,dict(seconds=0,empty=0,kwh=0,cost=0,estimated=0,estimated_cost=0))
            for field in ("seconds","empty","kwh","cost","estimated","estimated_cost"):
                period[field]+=row.get(field,0)
            if row.get("missing_price"):
                period["missing_price"]=True
            if row["measured"]:
                period["measured"]=True
            if "counter_kwh" in row:
                period["counter_kwh"]=period.get("counter_kwh",0)+row["counter_kwh"]
        for field in ("seconds","empty","kwh","cost","estimated","estimated_cost"):
            bucket[field] = bucket.get(field,0)+row.get(field,0)
        bucket["days"] += 1
        bucket["measured"] |= row["measured"]
        if "counter_kwh" in row:
            bucket["counter_kwh"]=bucket.get("counter_kwh",0)+row["counter_kwh"]
        if row.get("missing_price"):
            bucket["missing_price"] = True
    if week_only:
        return dict(comparison_week=comparison,availability_week=availability)
    return dict(days.get(now.date().isoformat(),{}),months=months,forecast=forecast(days,z,now.date()),
                periods={k:v for k,v in periods.items() if len(k)<10 or k>=(now.date()-timedelta(days=30)).isoformat()},
                comparison_week=comparison,availability_week=availability,
                samples=sum(len(v) for v in record.get("learn",{}).values()))


def observe(db,z,now,brightness):
    if not z.get("learn") or not brightness or not 1 <= brightness <= 255:
        return
    history = db.setdefault(key(z),{}).setdefault("learn",{}).setdefault(str(now.hour//4),{})
    history[now.date().isoformat()] = round(100*brightness/255)
    for date in sorted(history)[:-14]:
        del history[date]


def adapt(db,z,now,level,kelvin,sun):
    note = ""
    if z.get("solar") and sun and sun.state in ("above_horizon","below_horizon"):
        try:
            elevation = float(sun.attributes.get("elevation"))
        except (ValueError,TypeError):
            elevation = None
        if elevation is not None and isfinite(elevation):
            factor = min(1,max(0,(elevation+6)/36))
            level = max(1,round(level*(.65+.35*factor)))
            kelvin = round((kelvin or 4000)*.4+(2300+2400*factor)*.6)
            note += " · Sonne"
    history = db.get(key(z),{}).get("learn",{}).get(str(now.hour//4),{})
    if z.get("learn") and len(history)>=3:
        level = max(1,min(z["level"],level+max(-15,min(15,round(median(history.values())-level)))))
        note += " · Lernwert"
    return level,kelvin,note
