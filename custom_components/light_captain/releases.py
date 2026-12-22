"""When a manual change or a scene gives the light back to automation."""
MODES = ("time", "enter", "leave", "profile", "sunrise", "sunset", "manual", "on")
FAR = 3650*86400
TEXT = {"time": "nach Ablauf der Zeit", "enter": "beim nächsten Betreten", "leave": "beim Verlassen des Raumes",
        "profile": "beim nächsten Profilwechsel", "sunrise": "bei Sonnenaufgang", "sunset": "bei Sonnenuntergang",
        "manual": "nur von Hand", "on": "beim nächsten Einschalten"}


def arm(mode, minutes, clock, *, sun=None, segment=None, presence=None):
    """Remember what must happen. sun returns seconds until the next sunrise or sunset."""
    job = dict(mode=mode, since=clock, until=None)
    if mode == "time":
        job["until"] = clock+60*minutes
    elif mode in ("sunrise", "sunset"):
        wait = sun(mode == "sunrise") if sun else None
        # Without a sun event, as in polar summer, one day is the limit.
        job["until"] = clock+(86400 if wait is None else wait)
    elif mode == "profile":
        job["segment"] = segment
    elif mode in ("enter", "leave"):
        job["presence"] = presence
    return job


def due(job, clock, *, segment=None, presence=None):
    """True once the light may be handed back. Unknown presence never releases anything."""
    mode = job["mode"]
    if job["until"] is not None:
        return clock >= job["until"]
    if mode == "profile":
        if job["segment"] is None:
            job["segment"] = segment
        return segment is not None and job["segment"] is not None and segment != job["segment"]
    if mode in ("enter", "leave") and presence in ("on", "off"):
        before, job["presence"] = job.get("presence"), presence
        if mode == "leave":
            return presence == "off" and before == "on"
        return presence == "on" and before == "off"
    return False


def status(job, clock):
    return dict(mode=job["mode"], text=TEXT[job["mode"]],
                remaining=max(0, round(job["until"]-clock)) if job["until"] is not None else None)
