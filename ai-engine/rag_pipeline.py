"""Grounded RAG pipeline for Find AI — never invents businesses, prices, ratings or contacts."""
import os
from typing import Any, Optional
import httpx

try:
    from .embeddings import compute_local_embedding, cosine_similarity
    from .intent_parser import parse_query_intent
except ImportError:
    from embeddings import compute_local_embedding, cosine_similarity
    from intent_parser import parse_query_intent


def _score_listing(
    listing: dict[str, Any],
    intent: dict[str, Any],
    query_vec: list[float],
    embedding_vec: Optional[list[float]],
    user_lat: Optional[float],
    user_lng: Optional[float],
) -> float:
    score = 0.0
    cat_slug = listing.get("category_slug", "")
    area = (listing.get("area_name") or "").lower()
    title = (listing.get("title") or "").lower()
    desc = (listing.get("short_description") or "").lower() + " " + (listing.get("description") or "").lower()
    moods = [m.lower() for m in listing.get("mood_tags", [])]
    collections = [c.lower() for c in listing.get("collection_tags", [])]
    amenities = [a.lower() for a in listing.get("amenities", [])]

    # Category match
    if cat_slug in intent["categories"]:
        score += 4.0 if intent["categories"][0] == cat_slug else 2.5

    # Area match
    for a in intent["areas"]:
        if a in area or a in title or a in (listing.get("city_name") or "").lower():
            score += 3.5

    # Mood match
    for m in intent["moods"]:
        if m in moods or m.replace("-", " ") in desc or m.replace("-", " ") in " ".join(collections):
            score += 2.0

    # Keyword match
    for kw in intent["keywords"]:
        if kw in title:
            score += 2.5
        elif kw in desc or kw in " ".join(collections):
            score += 1.0
        elif kw in " ".join(amenities):
            score += 1.2

    # Semantic vector similarity
    if embedding_vec:
        sim = cosine_similarity(query_vec, embedding_vec)
        score += max(0.0, sim) * 3.5

    # Budget fit
    budget_max = intent["budget_max"]
    if budget_max is not None:
        p = listing.get("price_min", 0) or 0
        if p <= budget_max:
            score += 2.2
        elif p <= budget_max * 1.25:
            score += 0.5
        else:
            score -= 2.5

    # Quality & popularity bonus
    score += (listing.get("rating") or 0) * 0.35
    if listing.get("is_featured"):
        score += 0.4
    if listing.get("is_verified"):
        score += 0.5

    # Proximity bonus
    dist = listing.get("distance_km")
    if dist is not None and intent["near_me"]:
        score += max(0.0, 3.0 - (dist / 4.0))

    return score


async def _try_ollama_summary(query: str, grounded_facts: str) -> Optional[str]:
    provider = os.getenv("AI_PROVIDER", "fallback").lower()
    if provider != "ollama":
        return None
    base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
    model = os.getenv("OLLAMA_MODEL", "llama3.2")
    prompt = (
        "You are Find AI, the helpful assistant for Find Everything in Jaipur, India. "
        "ONLY use the verified database listings provided below. "
        "Do NOT invent any business names, prices, ratings, addresses, or phone numbers.\n\n"
        f"User Query: {query}\n\n"
        f"Database Listings:\n{grounded_facts}\n\n"
        "Respond concisely in warm, helpful English (mirror Hinglish slightly if user wrote Hinglish). "
        "Include budget breakdown if the user mentioned a budget."
    )
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                f"{base_url}/api/generate",
                json={"model": model, "prompt": prompt, "stream": False},
            )
            if resp.status_code == 200:
                data = resp.json()
                text = (data.get("response") or "").strip()
                if text:
                    return text
    except Exception:
        return None
    return None


def _compose_fallback_response(
    query: str,
    intent: dict[str, Any],
    ranked: list[dict[str, Any]],
) -> tuple[str, Optional[dict[str, Any]], list[str]]:
    if intent["is_healthcare_excluded"]:
        return (
            "Find Everything excludes healthcare, hospitals, pharmacies, doctors, ambulances, and veterinary services in this version. "
            "I can help you discover cafes, restaurants, Jaipur tourist places, hotels, events, gaming zones, PG rentals, salons, gyms, electronics repairs, and more!",
            None,
            [
                "Best rooftop cafes in Jaipur",
                "Tourist places near Hawa Mahal",
                "Laptop repair shops in Malviya Nagar",
            ],
        )

    if not ranked:
        return (
            f"I couldn't find an exact match in our Jaipur database for \"{query}\". "
            "Try broadening your budget, removing a specific neighborhood filter, or post a custom requirement in Find My Deal so verified local merchants can send you offers.",
            None,
            [
                "Best rooftop cafes under ₹500",
                "I have ₹1500, plan an evening in Jaipur for two people",
                "Hidden gems in Jaipur for sunset",
            ],
        )

    budget = intent.get("budget_max")
    people = intent.get("people_count") or 2
    budget_breakdown = None

    # Special evening/trip planner response when intent == plan_trip or budget + multi-category
    if intent["intent"] == "plan_trip" or (budget and budget >= 400 and len(ranked) >= 2):
        attractions = [x for x in ranked if x.get("category_slug") in ("tourist-places", "temples-and-heritage", "photography-spots", "parks-and-gardens")]
        food_places = [x for x in ranked if x.get("category_slug") in ("cafes", "restaurants", "street-food")]
        pick_a = attractions[0] if attractions else ranked[0]
        pick_f = next((x for x in food_places if x["id"] != pick_a["id"]), ranked[1] if len(ranked) > 1 else None)

        lines = [f"Here is a grounded Jaipur plan built strictly from our database listings for **{people} {'person' if people == 1 else 'people'}**:"]
        total_est = 0
        items = []

        cost_a = (pick_a.get("price_min") or 0) * people
        total_est += cost_a
        lines.append(
            f"\n1. **Start at {pick_a['title']}** ({pick_a['area_name']}) — {pick_a['price_label']}. "
            f"Best time: {pick_a.get('best_time_to_visit') or 'Late afternoon / golden hour'} (~{pick_a.get('visiting_duration_mins', 90)} mins)."
        )
        items.append({"label": pick_a["title"], "category": pick_a["category_name"], "cost": cost_a})

        if pick_f:
            cost_f = (pick_f.get("price_min") or 0) * people
            total_est += cost_f
            lines.append(
                f"2. **Head to {pick_f['title']}** ({pick_f['area_name']}) — {pick_f['price_label']}. "
                f"Rating: {pick_f['rating']:.1f}★ ({pick_f['data_source'].replace('_', ' ')})."
            )
            items.append({"label": pick_f["title"], "category": pick_f["category_name"], "cost": cost_f})

        transport_est = 160 if people <= 3 else 280
        total_est += transport_est
        items.append({"label": "Estimated local auto/cab travel (approx.)", "category": "Transport", "cost": transport_est})
        lines.append(f"3. **Local Transport:** ~₹{transport_est} estimated (check live fares in Rapido/Uber/Ola).")

        if budget is not None:
            remaining = budget - total_est
            budget_breakdown = {
                "budget_total": budget,
                "estimated_total": total_est,
                "remaining_budget": remaining,
                "people_count": people,
                "items": items,
            }
            if remaining >= 0:
                lines.append(f"\n**Estimated Total:** ₹{total_est} | **Remaining Budget:** ₹{remaining}")
            else:
                lines.append(f"\n**Estimated Total:** ₹{total_est} (about ₹{abs(remaining)} over your ₹{budget} target — consider a budget cafe or free attraction).")
        else:
            budget_breakdown = {
                "budget_total": None,
                "estimated_total": total_est,
                "remaining_budget": None,
                "people_count": people,
                "items": items,
            }

        lines.append("\nTap any card below to inspect hours, map directions, or book directly. Prices and availability for demo listings are illustrative.")
        follow_ups = [
            "Swap the cafe for a rooftop option",
            "Build a full 2-day Jaipur itinerary",
            "Show live deals nearby",
        ]
        return "\n".join(lines), budget_breakdown, follow_ups

    # Standard recommendation summary
    area_hint = f" around **{intent['areas'][0].title()}**" if intent["areas"] else " in **Jaipur**"
    budget_hint = f" within **₹{budget}**" if budget is not None else ""
    header = f"I found **{len(ranked)} matching places**{area_hint}{budget_hint} in the Find Everything database:"
    bullets = []
    for item in ranked[:4]:
        dist_str = f" · {item['distance_km']} km" if item.get("distance_km") is not None else ""
        src_note = "Verified heritage info" if item.get("data_source") == "verified_info" else "Demo listing"
        bullets.append(
            f"- **{item['title']}** ({item['area_name']}{dist_str}) — {item['price_label']} · {item['rating']:.1f}★ · _{src_note}_"
        )
    footer = "\nExplore the interactive cards below to view menus, routes, comparisons, or make a booking."
    follow_ups = [
        "Compare the top 2 options",
        "Estimate total cost with travel",
        "Show free experiences nearby",
    ]
    return "\n".join([header, "", *bullets, footer]), None, follow_ups


async def run_rag_assistant(
    query: str,
    candidate_listings: list[dict[str, Any]],
    embeddings_map: dict[int, list[float]],
    user_lat: Optional[float] = None,
    user_lng: Optional[float] = None,
) -> dict[str, Any]:
    intent = parse_query_intent(query)
    if intent["is_healthcare_excluded"]:
        reply, breakdown, follow_ups = _compose_fallback_response(query, intent, [])
        return {
            "reply": reply,
            "provider_used": "rule_guardrail",
            "intent": intent,
            "recommendations": [],
            "budget_breakdown": breakdown,
            "follow_up_questions": follow_ups,
        }

    q_vec = compute_local_embedding(intent["normalized_query"] or query)
    scored = []
    for item in candidate_listings:
        s = _score_listing(item, intent, q_vec, embeddings_map.get(item["id"]), user_lat, user_lng)
        scored.append((s, item))
    scored.sort(key=lambda x: -x[0])
    top = [item for s, item in scored[:6] if s > 0.5]
    if not top and scored:
        top = [item for _, item in scored[:4]]

    grounded_facts = "\n".join(
        f"- {x['title']} | Category: {x['category_name']} | Area: {x['area_name']} | Price: {x['price_label']} | Rating: {x['rating']} | Data: {x['data_source']}"
        for x in top
    )
    ollama_reply = await _try_ollama_summary(query, grounded_facts)
    fallback_reply, breakdown, follow_ups = _compose_fallback_response(query, intent, top)

    return {
        "reply": ollama_reply or fallback_reply,
        "provider_used": "ollama" if ollama_reply else "grounded_fallback",
        "intent": intent,
        "recommendations": top,
        "budget_breakdown": breakdown,
        "follow_up_questions": follow_ups,
    }
