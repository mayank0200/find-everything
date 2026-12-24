"""Day-wise Jaipur AI Trip & Day Planner using real DB listings."""
from math import asin, cos, radians, sin, sqrt
from typing import Any


def _dist_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return round(2 * r * asin(sqrt(min(1.0, a))), 2)


def generate_day_wise_itinerary(
    listings: list[dict[str, Any]],
    days_count: int,
    people_count: int,
    budget_total: int,
    interests: list[str],
    stay_pref: str = "mid_range",
    transport_pref: str = "cab_auto",
) -> dict[str, Any]:
    days_count = max(1, min(7, days_count))
    people_count = max(1, min(20, people_count))

    by_cat: dict[str, list[dict[str, Any]]] = {}
    for item in listings:
        by_cat.setdefault(item.get("category_slug", ""), []).append(item)

    interest_set = {i.lower() for i in (interests or [])}

    def pick(cats: list[str], used_ids: set[int], max_unit: int = 100000) -> dict[str, Any] | None:
        pool = []
        for c in cats:
            for item in by_cat.get(c, []):
                if item["id"] not in used_ids:
                    score = (item.get("rating") or 4.0)
                    if item.get("price_min", 0) <= max_unit:
                        score += 2.0
                    if any(i in " ".join(item.get("mood_tags", [])).lower() for i in interest_set):
                        score += 1.5
                    pool.append((score, item))
        if not pool:
            return None
        pool.sort(key=lambda x: -x[0])
        chosen = pool[0][1]
        used_ids.add(chosen["id"])
        return chosen

    stay_max = 1800 if stay_pref == "budget" else (6000 if stay_pref == "mid_range" else 25000)
    per_day_food_budget = max(250, int((budget_total / days_count) * 0.35 / people_count))

    used_ids: set[int] = set()
    itinerary_items: list[dict[str, Any]] = []
    total_cost = 0
    total_distance = 0.0

    for day in range(1, days_count + 1):
        prev_coords = None
        order = 0
        slots = [
            ("Morning Activity", "08:00", 75, ["parks-and-gardens", "temples-and-heritage", "photography-spots"]),
            ("Breakfast", "09:30", 60, ["cafes", "street-food"]),
            ("Tourist Attraction", "11:00", 120, ["tourist-places", "temples-and-heritage"]),
            ("Lunch", "13:30", 75, ["restaurants", "street-food"]),
            ("Shopping / Culture", "15:30", 90, ["local-markets", "shopping", "gaming-zones", "adventure"]),
            ("Sunset Point", "17:30", 60, ["photography-spots", "tourist-places", "parks-and-gardens"]),
            ("Dinner", "20:00", 90, ["restaurants", "cafes", "nightlife"]),
        ]
        if day < days_count or days_count >= 2:
            slots.append(("Accommodation", "22:00", 480, ["hotels", "resorts", "villas"]))

        for label, start_time, duration, cats in slots:
            unit_limit = stay_max if label == "Accommodation" else max(300, per_day_food_budget * 2)
            chosen = pick(cats, used_ids, max_unit=unit_limit)
            if not chosen:
                chosen = pick(["tourist-places", "cafes", "restaurants", "local-markets"], used_ids)
            if not chosen:
                continue

            dist = 0.0
            if prev_coords:
                dist = _dist_km(prev_coords[0], prev_coords[1], chosen["latitude"], chosen["longitude"])
            prev_coords = (chosen["latitude"], chosen["longitude"])
            total_distance += dist

            if label == "Accommodation":
                rooms_needed = max(1, (people_count + 1) // 2)
                cost = max(0, (chosen.get("price_min") or 0)) * rooms_needed
            else:
                cost = max(0, (chosen.get("price_min") or 0)) * people_count
            total_cost += cost

            order += 1
            itinerary_items.append(
                {
                    "day_number": day,
                    "sort_order": order,
                    "slot_label": label,
                    "start_time": start_time,
                    "duration_mins": duration,
                    "listing_id": chosen["id"],
                    "title": chosen["title"],
                    "notes": f"{chosen['area_name']} · {chosen['price_label']}. {chosen.get('short_description') or ''}",
                    "estimated_cost": int(cost),
                    "travel_distance_km": round(dist, 2),
                }
            )

    transport_rate = 12 if transport_pref == "cab_auto" else (8 if transport_pref == "bike" else 5)
    transport_cost = int(round(total_distance * transport_rate))
    total_cost += transport_cost

    return {
        "items": itinerary_items,
        "estimated_cost": total_cost,
        "transport_estimate": transport_cost,
        "remaining_budget": budget_total - total_cost,
        "total_distance_km": round(total_distance, 2),
    }
