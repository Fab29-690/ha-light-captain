"""Sun position and events from latitude and longitude. Local, without network or HA helpers.

Follows the published NOAA approximation. Good to about one minute at usual latitudes.
"""
from datetime import datetime, time, timedelta, timezone
from math import acos, asin, atan2, cos, degrees, floor, radians, sin, tan

HORIZON = -0.833


def _solar(when):
    """Declination in degrees and equation of time in minutes."""
    days = when.timestamp()/86400 + 2440587.5 - 2451545
    c = days/36525
    mean = (280.46646 + c*(36000.76983 + c*0.0003032)) % 360
    anomaly = radians(357.52911 + c*(35999.05029 - 0.0001537*c))
    e = 0.016708634 - c*(0.000042037 + 0.0000001267*c)
    center = (sin(anomaly)*(1.914602 - c*(0.004817 + 0.000014*c))
              + sin(2*anomaly)*(0.019993 - 0.000101*c) + sin(3*anomaly)*0.000289)
    node = radians(125.04 - 1934.136*c)
    longitude = radians(mean + center - 0.00569 - 0.00478*sin(node))
    tilt = radians(23.439291 - c*0.0130042 + 0.00256*cos(node))
    declination = asin(sin(tilt)*sin(longitude))
    y = tan(tilt/2)**2
    m = radians(mean)
    equation = 4*degrees(y*sin(2*m) - 2*e*sin(anomaly) + 4*e*y*sin(anomaly)*cos(2*m)
                         - 0.5*y*y*sin(4*m) - 1.25*e*e*sin(2*anomaly))
    return declination, equation


def aware(now):
    """Tests and old data may hold a naive time. Treat it as UTC instead of guessing a zone."""
    return now if now.tzinfo else now.replace(tzinfo=timezone.utc)


def position(now, latitude, longitude):
    """Elevation and azimuth in degrees. Azimuth 0 is north, 90 is east."""
    utc = aware(now).astimezone(timezone.utc)
    declination, equation = _solar(utc)
    minutes = utc.hour*60 + utc.minute + utc.second/60 + equation + 4*longitude
    angle = radians(minutes/4 - 180)
    lat = radians(latitude)
    height = asin(max(-1, min(1, sin(lat)*sin(declination) + cos(lat)*cos(declination)*cos(angle))))
    azimuth = atan2(sin(angle), cos(angle)*sin(lat) - tan(declination)*cos(lat))
    return round(degrees(height), 2), round((degrees(azimuth) + 180) % 360, 2)


def event(day, latitude, longitude, zone, rising=True, elevation=HORIZON):
    """Moment the sun passes an elevation on a local date, or None when it never does."""
    noon = datetime.combine(day, time(12), zone or timezone.utc).astimezone(timezone.utc)
    guess = noon
    lat = radians(latitude)
    for _ in range(3):
        declination, equation = _solar(guess)
        ratio = (sin(radians(elevation)) - sin(lat)*sin(declination)) / (cos(lat)*cos(declination))
        if not -1 <= ratio <= 1:
            return None
        angle = degrees(acos(ratio)) * (-1 if rising else 1)
        minutes = 720 + 4*(angle - longitude) - equation
        start = datetime.combine(noon.date(), time(0), timezone.utc)
        guess = start + timedelta(minutes=minutes)
        # Far east or west of Greenwich the local day starts on another UTC date.
        shift = floor((guess - noon).total_seconds()/86400 + 0.5)
        guess -= timedelta(days=shift)
    return guess.astimezone(zone or timezone.utc)


def minute(day, latitude, longitude, zone, rising=True, elevation=HORIZON):
    found = event(day, latitude, longitude, zone, rising, elevation)
    return None if found is None else found.hour*60 + found.minute + found.second/60


def upcoming(now, latitude, longitude, rising):
    """Next sunrise or sunset after now."""
    now = aware(now)
    for offset in range(3):
        found = event(now.date()+timedelta(days=offset), latitude, longitude, now.tzinfo, rising)
        if found and found > now:
            return found
    return None


def season(day, latitude=50):
    """Meteorological season, swapped south of the equator."""
    index = (day.month % 12)//3
    return ("winter", "spring", "summer", "autumn")[(index + (2 if latitude < 0 else 0)) % 4]
