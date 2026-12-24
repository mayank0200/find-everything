"""Snap & Find demo visual/keyword similarity matcher."""
import re
from typing import Any


VISUAL_HINTS = {
    "cafe": ["cafes", "restaurants"],
    "coffee": ["cafes"],
    "rooftop": ["cafes", "restaurants", "nightlife"],
    "fort": ["tourist-places", "temples-and-heritage"],
    "palace": ["tourist-places"],
    "mahal": ["tourist-places", "photography-spots"],
    "hawa": ["tourist-places"],
    "sunset": ["photography-spots", "tourist-places"],
    "pool": ["villas", "resorts", "party-venues"],
    "villa": ["villas", "resorts"],
    "hotel": ["hotels", "resorts"],
    "room": ["hotels", "pg-and-rental-properties"],
    "bazaar": ["local-markets", "shopping"],
    "market": ["local-markets", "shopping"],
    "food": ["restaurants", "street-food", "cafes"],
    "game": ["gaming-zones"],
    "gym": ["gyms-and-fitness"],
    "laptop": ["electronics-and-repairs"],
    "temple": ["temples-and-heritage"],
    "park": ["parks-and-gardens"],
    "salon": ["salons-and-spas"],
}


def match_snap_query(filename: str, caption: str, listings: list[dict[str, Any]]) -> dict[str, Any]:
    text = f"{filename or ''} {caption or ''}".lower()
    tokens = re.findall(r"[a-z0-9]+", text)

    hint_cats = set()
    for t in tokens:
        for kw, cats in VISUAL_HINTS.items():
            if kw in t:
                hint_cats.update(cats)

    scored = []
    for item in listings:
        score = 0.0
        if item.get("category_slug") in hint_cats:
            score += 4.0
        blob = f"{item.get('title', '')} {item.get('short_description', '')} {item.get('area_name', '')}".lower()
        for t in tokens:
            if len(t) >= 3 and t in blob:
                score += 1.5
        if score > 0:
            scored.append((score, item))

    scored.sort(key=lambda x: -x[0])
    matches = [item for _, item in scored[:8]]
    if not matches:
        # Fallback to popular visual photography / tourist spots
        matches = sorted(
            listings,
            key=lambda x: (1 if x.get("category_slug") in ("tourist-places", "cafes", "photography-spots") else 0, x.get("rating", 0)),
            reverse=True,
        )[:6]

    return {
        "mode": "demo_visual_metadata_matcher",
        "note": "Demo visual matching uses image metadata, filename clues, and optional caption keywords. Connect a vision model via Ollama (e.g. LLaVA) in production for full visual embedding search.",
        "detected_categories": sorted(hint_cats),
        "matches": matches,
    }
