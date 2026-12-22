"""Bounded condition trees and weekly overlap checks for the local rule editor."""
import voluptuous as vol


JOIN = vol.In(("all", "any"))
LEAF = vol.Schema({
    vol.Required("entity"): vol.Match(r"^[a-z_]+\.[a-z0-9_]+\Z"),
    vol.Required("attr"): vol.Match(r"^[a-z0-9_]*\Z"),
    vol.Required("op"): vol.In(("=", "!=", "<", ">", "<=", ">=")),
    vol.Required("value"): vol.All(str, vol.Length(max=120)),
})


def tree(items):
    """Limit total nodes as well as depth before expanding untrusted drafts."""
    budget = 32

    def visit(nodes, depth):
        nonlocal budget
        if not isinstance(nodes, list) or depth > 3 or (depth and not nodes):
            raise vol.Invalid("Leere oder zu tief verschachtelte Bedingungsgruppe")
        budget -= len(nodes)
        if budget < 0:
            raise vol.Invalid("Maximal 32 Bedingungen einschließlich Gruppen")
        result = []
        for node in nodes:
            if isinstance(node, dict) and set(node) == {"join", "conditions"}:
                result.append(dict(join=JOIN(node["join"]), conditions=visit(node["conditions"], depth+1)))
            else:
                result.append(LEAF(node))
        return result
    return visit(items, 0)


def leaves(rule):
    if "when" in rule:
        yield rule["when"]
    for node in (*rule["conditions"], *rule.get("except", ())):
        if "conditions" in node:
            yield from leaves(node)
        else:
            yield node


def combine(nodes, join, test):
    """An unknown operand is decisive only in the absence of a conclusive result."""
    decisive = join == "any"
    unknown = False
    for node in nodes:
        result = (combine(node["conditions"],node["join"],test)
                  if "conditions" in node else test(node))
        if result is decisive:
            return decisive
        unknown |= result is None
    return None if unknown else not decisive


def status(rule, now, test):
    if rule.get("disabled"):
        return "disabled"
    a,b = rule["start"],rule["end"]
    clock = now.strftime("%H:%M")
    if a < b and not a <= clock < b or a > b and b <= clock < a:
        return "time"
    day = (now.weekday()-int(a>b and clock<b))%7
    if rule["days"] and day not in rule["days"]:
        return "day"
    exception = combine(rule.get("except",()),"any",test)
    if exception is True:
        return "except"
    trigger = test(rule["when"]) if "when" in rule else True
    if trigger is False:
        return "trigger"
    if rule["conditions"]:
        conditions = combine(rule["conditions"],rule["join"],test)
        if conditions is False:
            return "conditions"
        if conditions is None:
            return "missing"
    if trigger is None or exception is None:
        return "missing"
    return "match"


def week(rule):
    """Half-open intervals in local minutes, splitting Sunday into next Monday."""
    def minute(t):
        return int(t[:2])*60+int(t[3:])
    start,end = minute(rule["start"]),minute(rule["end"])
    if start==end:
        start,end=0,1440
    elif end<start:
        end+=1440
    intervals=[]
    for day in set(rule["days"]) or range(7):
        a,b=day*1440+start,day*1440+end
        intervals.append((a,min(b,10080)))
        if b>10080:
            intervals.append((0,b-10080))
    return intervals


def report(rules, statuses, origin=None):
    """Preview only. Never run the pairwise comparison in the controller loop."""
    windows=[week(r) if not r.get("disabled") else [] for r in rules]
    fields=[r["action"] if r["action"] in ("brightness","temperature") else "power" for r in rules]
    conflicts=[]
    for i,first in enumerate(rules):
        for j in range(i+1,len(rules)):
            if origin and first.get("origin")!=origin and rules[j].get("origin")!=origin:
                continue
            if fields[i]!=fields[j] or not any(a<d and c<b for a,b in windows[i] for c,d in windows[j]):
                continue
            left,right=first["priority"],rules[j]["priority"]
            conflicts.append(dict(first=i,second=j,field=fields[i],tie=left==right,
                                  preferred=i if left>=right else j,
                                  active=statuses[i]==statuses[j]=="match"))
    conflicts.sort(key=lambda c:(not c["active"],not c["tie"]))
    return dict(statuses=statuses,conflicts=conflicts[:60],total=len(conflicts))
