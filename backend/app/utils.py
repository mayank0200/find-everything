from math import asin, cos, radians, sin, sqrt
from datetime import datetime, timezone
from typing import Optional
import re


def slugify(value: str) -> str:
    value = value.lower().strip()
    value = re.sub(r"[^a-z0-9\s-]", "", value)
    value = re.sub(r"[\s_-]+", "-", value)
    return value.strip("-")


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    c = 2 * asin(sqrt(min(1.0, a)))
    return round(r * c, 2)


def is_open_now(opening_time: Optional[str], closing_time: Optional[str], is_open_24h: bool = False) -> bool:
    if is_open_24h:
        return True
    if not opening_time or not closing_time:
        return True
    try:
        # Use IST (UTC+5:30) for Jaipur
        from datetime import timedelta
        now_ist = datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)
        now_mins = now_ist.hour * 60 + now_ist.minute
        oh, om = [int(x) for x in opening_time.split(":")[:2]]
        ch, cm = [int(x) for x in closing_time.split(":")[:2]]
        open_mins = oh * 60 + om
        close_mins = ch * 60 + cm
        if close_mins < open_mins:
            # Overnight venue (e.g. 18:00 to 02:00)
            return now_mins >= open_mins or now_mins <= close_mins
        return open_mins <= now_mins <= close_mins
    except Exception:
        return True


def estimate_transport_options(distance_km: float, dest_lat: float, dest_lng: float, dest_name: str, origin_lat: Optional[float] = None, origin_lng: Optional[float] = None):
    d = max(0.3, distance_km)
    gmaps_url = (
        f"https://www.google.com/maps/dir/?api=1&destination={dest_lat},{dest_lng}"
        + (f"&origin={origin_lat},{origin_lng}" if origin_lat is not None and origin_lng is not None else "")
    )
    return [
        {
            "provider": "Rapido Bike",
            "mode": "bike",
            "estimated_fare_min": int(round(max(20, 15 + d * 7))),
            "estimated_fare_max": int(round(max(30, 22 + d * 9.5))),
            "estimated_duration_mins": max(4, int(round(d * 2.8))),
            "label": "Estimated fare — check live price in app",
            "deep_link": f"https://www.rapido.bike/",
        },
        {
            "provider": "Uber Auto",
            "mode": "auto",
            "estimated_fare_min": int(round(max(35, 25 + d * 11))),
            "estimated_fare_max": int(round(max(50, 35 + d * 14))),
            "estimated_duration_mins": max(5, int(round(d * 3.3))),
            "label": "Estimated fare — check live price in app",
            "deep_link": f"https://m.uber.com/ul/?action=setPickup&dropoff[latitude]={dest_lat}&dropoff[longitude]={dest_lng}&dropoff[nickname]={dest_name}",
        },
        {
            "provider": "Uber Cab",
            "mode": "cab",
            "estimated_fare_min": int(round(max(70, 50 + d * 15))),
            "estimated_fare_max": int(round(max(110, 70 + d * 21))),
            "estimated_duration_mins": max(5, int(round(d * 3.0))),
            "label": "Estimated fare — check live price in app",
            "deep_link": f"https://m.uber.com/ul/?action=setPickup&dropoff[latitude]={dest_lat}&dropoff[longitude]={dest_lng}&dropoff[nickname]={dest_name}",
        },
        {
            "provider": "Ola",
            "mode": "cab",
            "estimated_fare_min": int(round(max(65, 45 + d * 14.5))),
            "estimated_fare_max": int(round(max(105, 68 + d * 20))),
            "estimated_duration_mins": max(5, int(round(d * 3.1))),
            "label": "Estimated fare — check live price in app",
            "deep_link": "https://www.olacabs.com/",
        },
        {
            "provider": "Public Transport (Jaipur Metro / JCTSL Bus)",
            "mode": "transit",
            "estimated_fare_min": 10,
            "estimated_fare_max": 35,
            "estimated_duration_mins": max(10, int(round(d * 5.2))),
            "label": "Approximate Jaipur Metro / city bus fare",
            "deep_link": gmaps_url + "&travelmode=transit",
        },
        {
            "provider": "Walking",
            "mode": "walk",
            "estimated_fare_min": 0,
            "estimated_fare_max": 0,
            "estimated_duration_mins": max(3, int(round(d * 12.5))),
            "label": "Free — best for distances under 2 km",
            "deep_link": gmaps_url + "&travelmode=walking",
        },
        {
            "provider": "Personal Vehicle",
            "mode": "drive",
            "estimated_fare_min": int(round(d * 6)),
            "estimated_fare_max": int(round(d * 9 + 40)),
            "estimated_duration_mins": max(4, int(round(d * 2.8))),
            "label": "Approx. fuel + optional parking estimate",
            "deep_link": gmaps_url + "&travelmode=driving",
        },
    ]
