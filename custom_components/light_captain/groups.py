"""Local manual light collections. No virtual occupancy, energy or partner sources."""
from hashlib import sha256
import json
import re

import voluptuous as vol

from . import protection

LIGHT = re.compile(r"light\.[a-z0-9_]+\Z")
SCHEMA = vol.All([{
    vol.Required("name"):vol.All(str,str.strip,vol.Length(min=1,max=80)),
    vol.Required("lights"):vol.All([vol.Match(LIGHT)],vol.Length(min=1,max=2000),vol.Unique()),
    vol.Optional("favorite",default=False):bool,
}],vol.Length(max=500))


def revision(value):
    return sha256(json.dumps(value,sort_keys=True).encode()).hexdigest()[:16]


def expand(ids, get, strict=False):
    """Expand a graph once. Reject cycles but allow shared branches for manual commands."""
    stack = [(eid,False) for eid in ids]
    seen, active, leaves = set(), set(), set()
    duplicates = 0
    while stack:
        eid, closing = stack.pop()
        if closing:
            active.remove(eid)
            continue
        if not isinstance(eid,str) or not LIGHT.fullmatch(eid) or eid in active:
            raise ValueError("Ungültige oder zyklische Lichtgruppe")
        if eid in seen:
            if strict:
                raise ValueError("Leuchte mehrfach enthalten · "+eid)
            duplicates += 1
            continue
        seen.add(eid)
        children = getattr(get(eid),"attributes",{}).get("entity_id")
        if isinstance(children,(list,tuple)):
            if not children:
                raise ValueError("Leere Lichtgruppe · "+eid)
            active.add(eid)
            stack.append((eid,True))
            stack.extend((child,False) for child in children)
        else:
            leaves.add(eid)
    return leaves,duplicates


def validate(items, get, previous=()):
    names = set()
    for item in items:
        name = item["name"].casefold()
        if not name or name in names:
            raise ValueError("Gruppennamen müssen eindeutig sein")
        names.add(name)
        if item not in previous:
            expand(item["lights"],get)


def zones_index(controller):
    get = controller.hass.states.get
    zones = {}
    locked = set()
    playback = {}
    for index,(zone,runtime) in enumerate(zip(controller.zones,controller.runtime)):
        leaves,_ = expand(zone["lights"],get)
        for eid in leaves:
            zones.setdefault(eid,set()).add(index)
        if runtime.get("timeline"):
            playback[index]=runtime["timeline"]["id"]
        if protection.blocks(zone,runtime,get):
            locked.update(leaves)
    return zones,locked,playback


def affected(ids, index):
    return sorted({zone for eid in ids for zone in index[0].get(eid,())})


def plan(item,get,index):
    _,locked,playback=index
    leaves,repeated=expand(item["lights"],get)
    targets,dim,on=[],[],[]
    offline=blocked=0
    for eid in sorted(leaves):
        s=get(eid)
        if eid in locked:
            blocked+=1
        elif not s or s.state not in ("on","off") or getattr(s,"attributes",{}).get("restored"):
            offline+=1
        else:
            targets.append(eid)
            if s.state=="on":
                on.append(eid)
            modes=getattr(s,"attributes",{}).get("supported_color_modes") or ()
            if set(modes) & {"brightness","color_temp","rgb","rgbw","rgbww","hs","xy","white"}:
                dim.append(eid)
    all_zones,dim_zones=affected(targets,index),affected(dim,index)
    sequences={i:playback[i] for i in all_zones if i in playback}
    token=revision([item,sorted(leaves),targets,dim,all_zones,dim_zones,sequences])
    info=dict(total=len(leaves),online=len(targets),on=len(on),dim=len(dim),offline=offline,
              zones=len(all_zones),dimZones=len(dim_zones),sequences=len(sequences),
              dimSequences=sum(i in sequences for i in dim_zones),
              blocked=blocked,repeated=repeated,token=token)
    return info, targets, dim


def describe(controller):
    items=controller.entry.options.get("lightGroups",[])
    if not items:
        return []
    try:
        index=zones_index(controller)
    except ValueError:
        return [dict(invalid=True) for _ in items]
    details=[]
    for item in items:
        try:
            details.append(plan(item,controller.hass.states.get,index)[0])
        except ValueError:
            details.append(dict(invalid=True))
    return details
