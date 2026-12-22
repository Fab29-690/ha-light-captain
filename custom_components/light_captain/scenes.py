"""Studio scenes as a function of elapsed time. The same code plays, previews and simulates."""

STEP = 10
BLANK = dict(level=0, kelvin=0, color="")


def length(scene):
    """Seconds of one pass and of the whole sequence, including the last fade."""
    once = sum(s["after"] for s in scene["steps"])
    tail = max((i["delay"]+(scene["fade"] if i["fade"] is None else i["fade"])
                for i in scene["steps"][-1]["items"]), default=0)
    lap = once+scene["gap"]
    return lap, lap*(scene["cycles"]-1)+once+tail


def compile_scene(scene, expand):
    """Keyframes per light: start, fade and wanted values. Later entries replace earlier ones."""
    frames, start = {}, 0
    for step in scene["steps"]:
        start += step["after"]
        chosen = {}
        for item in step["items"]:
            for eid in expand(item["target"]):
                chosen[eid] = item
        for eid, item in chosen.items():
            fade = scene["fade"] if item["fade"] is None else item["fade"]
            frames.setdefault(eid, []).append((start+item["delay"], fade, {k: item[k] for k in ("level", "kelvin", "color", "effect")}))
    for rows in frames.values():
        rows.sort(key=lambda row: row[0])
    return frames


def blend(a, b, part):
    """Values between two settings. A colour only blends with a colour, white only with white."""
    level = a["level"]+(b["level"]-a["level"])*part
    result = dict(b, level=round(level) if b["level"] else max(0, round(level)))
    if b["level"] and not result["level"]:
        result["level"] = 1
    if not b["level"] and part < 1:
        # Keep the light alive while it fades out, with the colour it had.
        result.update(level=max(1, result["level"]), kelvin=a.get("kelvin", 0), color=a.get("color", ""))
    elif a.get("color") and b["color"]:
        left, right = bytes.fromhex(a["color"][1:]), bytes.fromhex(b["color"][1:])
        result["color"] = "#"+"".join(f"{round(x+(y-x)*part):02x}" for x, y in zip(left, right))
    elif a.get("kelvin") and b["kelvin"] and not b["color"]:
        result["kelvin"] = round(a["kelvin"]+(b["kelvin"]-a["kelvin"])*part)
    return result


def at(rows, moment, initial):
    """Value and target fade of one light at a moment inside one pass, or None before its first frame."""
    current, fade = None, 0
    for index, (start, length_, wanted) in enumerate(rows):
        if start > moment:
            break
        base = current or initial or BLANK
        stop = min(moment, rows[index+1][0]) if index+1 < len(rows) else moment
        if length_ <= STEP:
            current, fade = dict(wanted), length_
        else:
            # Long fades run in small steps, so lamps without own transitions work as well.
            part = min(1, (stop-start+STEP)/length_)
            current, fade = blend(base, wanted, part), STEP
    return None if current is None else dict(current, fade=fade)


def values(scene, frames, elapsed, initial):
    """Wanted values per light. Lights whose first frame is still ahead stay out."""
    lap, _ = length(scene)
    cycle = min(int(elapsed//lap), scene["cycles"]-1) if lap and scene["cycles"] > 1 else 0
    moment = elapsed-cycle*lap
    result = {}
    for eid, rows in frames.items():
        start = initial.get(eid)
        if cycle:
            start = at(rows, lap+rows[-1][1], start)
        found = at(rows, moment, start)
        if found is None and cycle:
            found = start
        if found is None:
            continue
        item = dict(on=bool(found["level"]), fade=found["fade"])
        if found["level"]:
            item.update({k: found[k] for k in ("level", "kelvin", "color", "effect") if found.get(k)})
        result[eid] = item
    return result


def upcoming(scene, frames, elapsed):
    """Seconds until something changes, or None when the scene stands still."""
    lap, total = length(scene)
    if elapsed >= total:
        return None
    cycle = min(int(elapsed//lap), scene["cycles"]-1) if lap and scene["cycles"] > 1 else 0
    moment = elapsed-cycle*lap
    waits = [lap-moment] if cycle < scene["cycles"]-1 else []
    for rows in frames.values():
        for start, fade, _ in rows:
            if start > moment:
                waits.append(start-moment)
            elif fade > STEP and moment < start+fade:
                waits.append(STEP)
    return max(.5, min(waits)) if waits else None
