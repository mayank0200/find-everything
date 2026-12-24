from datetime import datetime, timezone
from typing import Optional
import sys
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

ROOT_DIR = Path(__file__).resolve().parents[3]
if str(ROOT_DIR / "ai-engine") not in sys.path:
    sys.path.insert(0, str(ROOT_DIR / "ai-engine"))

from intent_parser import parse_query_intent
from embeddings import compute_local_embedding, cosine_similarity

from backend.app.database import get_db
from backend.app.models import (
    Amenity,
    AvailabilitySlot,
    Category,
    City,
    Coupon,
    Embedding,
    Listing,
    ListingAmenity,
    Location,
    Menu,
    NewsletterSubscriber,
    Notification,
    Offer,
    Product,
    Review,
    Room,
    SearchHistory,
    User,
    Wishlist,
)
from backend.app.security import get_current_user, get_current_user_optional
from backend.app.serializers import serialize_listing_card, serialize_offer
from backend.app.utils import estimate_transport_options, haversine_km

router = APIRouter(tags=["Catalog & Discovery"])

# Jaipur center default (Hawa Mahal / MI Road area)
DEFAULT_LAT = 26.9124
DEFAULT_LNG = 75.7873


def _wishlist_ids(db: Session, user: Optional[User]) -> set[int]:
    if not user:
        return set()
    rows = db.query(Wishlist.listing_id).filter(Wishlist.user_id == user.id).all()
    return {r[0] for r in rows}


@router.get("/categories")
def list_categories(db: Session = Depends(get_db)):
    cats = db.query(Category).filter(Category.is_active == True).order_by(Category.display_order, Category.name).all()
    counts = dict(
        db.query(Listing.category_id, func.count(Listing.id))
        .filter(Listing.approval_status == "approved")
        .group_by(Listing.category_id)
        .all()
    )
    return [
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "icon_name": c.icon_name,
            "description": c.description,
            "is_featured": c.is_featured,
            "listing_count": counts.get(c.id, 0),
            "subcategories": [{"id": s.id, "name": s.name, "slug": s.slug} for s in c.subcategories],
        }
        for c in cats
    ]


@router.get("/cities")
def list_cities(weekend_only: bool = False, db: Session = Depends(get_db)):
    q = db.query(City)
    if weekend_only:
        q = q.filter(City.is_weekend_getaway == True)
    cities = q.order_by(City.distance_from_jaipur_km).all()
    return [
        {
            "id": c.id,
            "name": c.name,
            "slug": c.slug,
            "state": c.state,
            "tagline": c.tagline,
            "description": c.description,
            "hero_image_url": c.hero_image_url,
            "latitude": c.latitude,
            "longitude": c.longitude,
            "distance_from_jaipur_km": c.distance_from_jaipur_km,
            "is_launch_city": c.is_launch_city,
            "is_weekend_getaway": c.is_weekend_getaway,
            "best_season": c.best_season,
        }
        for c in cities
    ]


@router.get("/locations")
def list_locations(city_slug: str = "jaipur", db: Session = Depends(get_db)):
    city = db.query(City).filter(City.slug == city_slug).first()
    if not city:
        return []
    locs = db.query(Location).filter(Location.city_id == city.id).order_by(Location.name).all()
    return [
        {"id": l.id, "name": l.name, "slug": l.slug, "pincode": l.pincode, "latitude": l.latitude, "longitude": l.longitude}
        for l in locs
    ]


@router.get("/amenities")
def list_amenities(db: Session = Depends(get_db)):
    rows = db.query(Amenity).order_by(Amenity.name).all()
    return [{"id": a.id, "name": a.name, "slug": a.slug, "icon_name": a.icon_name} for a in rows]


@router.get("/homepage")
def get_homepage_data(
    lat: float = Query(DEFAULT_LAT),
    lng: float = Query(DEFAULT_LNG),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    wids = _wishlist_ids(db, user)
    cats = list_categories(db)
    base_q = db.query(Listing).filter(Listing.approval_status == "approved")

    trending = [serialize_listing_card(db, x, lat, lng, wids) for x in base_q.filter(Listing.is_trending == True).order_by(Listing.rating.desc()).limit(12).all()]
    tourist = [serialize_listing_card(db, x, lat, lng, wids) for x in base_q.join(Category).filter(Category.slug == "tourist-places").order_by(Listing.is_featured.desc(), Listing.rating.desc()).limit(16).all()]
    cafes_rest = [serialize_listing_card(db, x, lat, lng, wids) for x in base_q.join(Category).filter(Category.slug.in_(["cafes", "restaurants", "street-food"])).order_by(Listing.rating.desc()).limit(18).all()]
    hidden_gems = [serialize_listing_card(db, x, lat, lng, wids) for x in base_q.filter(Listing.is_hidden_gem == True).order_by(Listing.rating.desc()).limit(8).all()]
    deals = [serialize_offer(db, o) for o in db.query(Offer).filter(Offer.is_active == True, Offer.is_live_deal == True).order_by(Offer.discount_percent.desc()).limit(8).all()]
    getaways = list_cities(weekend_only=True, db=db)

    total_listings = base_q.count()
    return {
        "stats": {
            "total_listings": total_listings,
            "categories_count": len(cats),
            "verified_destinations": base_q.filter(Listing.data_source == "verified_info").count(),
            "live_deals_count": len(deals),
        },
        "categories": cats,
        "trending": trending,
        "tourist_places": tourist,
        "cafes_and_restaurants": cafes_rest,
        "hidden_gems": hidden_gems,
        "live_deals": deals,
        "weekend_getaways": getaways,
    }


@router.get("/search/autocomplete")
def autocomplete(q: str = Query("", min_length=1), db: Session = Depends(get_db)):
    term = f"%{q.strip()}%"
    listings = (
        db.query(Listing)
        .filter(Listing.approval_status == "approved", or_(Listing.title.ilike(term), Listing.area_name.ilike(term), Listing.short_description.ilike(term)))
        .limit(6)
        .all()
    )
    cats = db.query(Category).filter(Category.name.ilike(term)).limit(4).all()
    locs = db.query(Location).filter(Location.name.ilike(term)).limit(4).all()
    return {
        "listings": [{"title": l.title, "slug": l.slug, "area_name": l.area_name, "type": "listing"} for l in listings],
        "categories": [{"name": c.name, "slug": c.slug, "type": "category"} for c in cats],
        "areas": [{"name": a.name, "slug": a.slug, "type": "area"} for a in locs],
    }


@router.get("/search/trending")
def trending_searches(db: Session = Depends(get_db)):
    return {
        "queries": [
            "Best rooftop cafes in Jaipur",
            "Jaipur mein ₹500 ke andar best cafe",
            "Romantic restaurants for couples",
            "Best sunset points in Jaipur",
            "Friends ke saath ghumne ki jagah",
            "Movie and dinner under ₹1000",
            "Private pool villa for 10 people",
            "2 ghante mein kaha ghum sakta hu",
            "College ke paas affordable PG",
            "Lenovo laptop charger available near me",
        ]
    }


@router.get("/listings")
def search_listings(
    q: Optional[str] = None,
    category: Optional[str] = None,
    city: Optional[str] = None,
    area: Optional[str] = None,
    mood: Optional[str] = None,
    collection: Optional[str] = None,
    min_price: Optional[int] = None,
    max_price: Optional[int] = None,
    min_rating: Optional[float] = None,
    open_now: bool = False,
    verified_only: bool = False,
    instant_booking: bool = False,
    amenity: Optional[str] = None,
    radius_km: Optional[float] = None,
    hidden_gems: bool = False,
    trending: bool = False,
    sort: str = "recommended",
    lat: float = Query(DEFAULT_LAT),
    lng: float = Query(DEFAULT_LNG),
    page: int = Query(1, ge=1),
    limit: int = Query(24, ge=1, le=120),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    parsed = parse_query_intent(q or "") if q else None
    if parsed and parsed["is_healthcare_excluded"]:
        return {
            "items": [],
            "total": 0,
            "page": page,
            "limit": limit,
            "parsed_intent": parsed,
            "message": "Healthcare, hospitals, pharmacies, doctors, ambulances, and veterinary services are excluded from this version of Find Everything.",
        }

    query_obj = db.query(Listing).filter(Listing.approval_status == "approved")

    if city:
        query_obj = query_obj.join(City, Listing.city_id == City.id).filter(City.slug == city.lower())
    if category:
        query_obj = query_obj.join(Category, Listing.category_id == Category.id).filter(Category.slug == category.lower())
    if area:
        query_obj = query_obj.filter(Listing.area_name.ilike(f"%{area}%"))
    if min_price is not None:
        query_obj = query_obj.filter(Listing.price_min >= min_price)
    if max_price is not None:
        query_obj = query_obj.filter(Listing.price_min <= max_price)
    if min_rating is not None:
        query_obj = query_obj.filter(Listing.rating >= min_rating)
    if verified_only:
        query_obj = query_obj.filter(Listing.is_verified == True)
    if instant_booking:
        query_obj = query_obj.filter(Listing.instant_booking == True)
    if hidden_gems:
        query_obj = query_obj.filter(Listing.is_hidden_gem == True)
    if trending:
        query_obj = query_obj.filter(Listing.is_trending == True)

    all_rows = query_obj.all()
    wids = _wishlist_ids(db, user)
    emb_map = {e.listing_id: e.vector_json for e in db.query(Embedding).all()} if q else {}
    q_vec = compute_local_embedding(parsed["normalized_query"] or q) if (q and parsed) else None

    results = []
    for row in all_rows:
        card = serialize_listing_card(db, row, lat, lng, wids)

        if open_now and not card["is_open_now"]:
            continue
        if mood and mood.lower() not in [m.lower() for m in card["mood_tags"]]:
            continue
        if collection and collection.lower() not in [c.lower() for c in card["collection_tags"]]:
            continue
        if amenity:
            req_ams = [a.strip().lower() for a in amenity.split(",") if a.strip()]
            if not all(ra in card["amenity_slugs"] for ra in req_ams):
                continue
        if radius_km is not None and card["distance_km"] is not None and card["distance_km"] > radius_km:
            continue

        score = card["rating"] * 0.5 + (0.6 if card["is_featured"] else 0) + (0.4 if card["is_verified"] else 0)
        if q and parsed:
            hay = f"{card['title']} {card['short_description'] or ''} {card['area_name']} {card['category_name']} {' '.join(card['mood_tags'])} {' '.join(card['collection_tags'])} {' '.join(card['amenities'])}".lower()
            matched_kw = False
            if q.lower().strip() in hay:
                score += 6.0
                matched_kw = True
            for kw in parsed["keywords"]:
                if kw in hay:
                    score += 2.2
                    matched_kw = True
            if parsed["categories"] and card["category_slug"] in parsed["categories"]:
                score += 3.5
                matched_kw = True
            for a in parsed["areas"]:
                if a in card["area_name"].lower() or a in card["city_name"].lower():
                    score += 3.0
                    matched_kw = True
            for m in parsed["moods"]:
                if m in card["mood_tags"]:
                    score += 2.0
                    matched_kw = True
            if parsed["budget_max"] is not None:
                if card["price_min"] <= parsed["budget_max"]:
                    score += 2.0
                else:
                    score -= 3.5
            vec = emb_map.get(row.id)
            sim = cosine_similarity(q_vec, vec) if (q_vec and vec) else 0.0
            score += max(0.0, sim) * 3.0
            if not matched_kw and sim < 0.12:
                continue

        card["_score"] = round(score, 3)
        results.append(card)

    if sort == "nearest":
        results.sort(key=lambda x: x["distance_km"] if x["distance_km"] is not None else 9999)
    elif sort == "highest_rated":
        results.sort(key=lambda x: (-x["rating"], -x["review_count"]))
    elif sort == "lowest_price":
        results.sort(key=lambda x: (x["price_min"], -x["rating"]))
    elif sort == "best_value":
        results.sort(key=lambda x: -(x["rating"] / max(1, (x["price_min"] / 500.0))))
    elif sort == "most_popular":
        results.sort(key=lambda x: -(x["booking_count"] + x["review_count"] + x["view_count"]))
    else:
        results.sort(key=lambda x: -x["_score"])

    total = len(results)
    start = (page - 1) * limit
    page_items = results[start : start + limit]
    for it in page_items:
        it.pop("_score", None)

    if q and user:
        db.add(SearchHistory(user_id=user.id, query=q, parsed_intent_json=parsed or {}, results_count=total))
        db.commit()

    return {
        "items": page_items,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": max(1, (total + limit - 1) // limit),
        "parsed_intent": parsed,
    }


@router.get("/listings/{slug}")
def get_listing_detail(
    slug: str,
    lat: float = Query(DEFAULT_LAT),
    lng: float = Query(DEFAULT_LNG),
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    if slug.isdigit():
        listing = db.query(Listing).filter(Listing.id == int(slug)).first()
    else:
        listing = db.query(Listing).filter(Listing.slug == slug).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")

    listing.view_count = (listing.view_count or 0) + 1
    db.commit()

    wids = _wishlist_ids(db, user)
    card = serialize_listing_card(db, listing, lat, lng, wids)

    menus = db.query(Menu).filter(Menu.listing_id == listing.id).all()
    rooms = db.query(Room).filter(Room.listing_id == listing.id).all()
    products = db.query(Product).filter(Product.listing_id == listing.id, Product.is_active == True).all()
    offers = [serialize_offer(db, o) for o in db.query(Offer).filter(Offer.listing_id == listing.id, Offer.is_active == True).all()]
    reviews = (
        db.query(Review)
        .filter(Review.listing_id == listing.id, Review.status == "published")
        .order_by(Review.created_at.desc())
        .all()
    )
    slots = (
        db.query(AvailabilitySlot)
        .filter(AvailabilitySlot.listing_id == listing.id, AvailabilitySlot.is_active == True)
        .order_by(AvailabilitySlot.slot_date, AvailabilitySlot.start_time)
        .limit(24)
        .all()
    )

    # Similar nearby places
    others = (
        db.query(Listing)
        .filter(Listing.approval_status == "approved", Listing.id != listing.id)
        .all()
    )
    similar = []
    for o in others:
        d = haversine_km(listing.latitude, listing.longitude, o.latitude, o.longitude)
        if o.category_id == listing.category_id or d <= 5.0:
            sc = serialize_listing_card(db, o, lat, lng, wids)
            sc["distance_from_this_km"] = d
            similar.append((0 if o.category_id == listing.category_id else 1, d, sc))
    similar.sort(key=lambda x: (x[0], x[1]))

    dist = card["distance_km"] if card["distance_km"] is not None else 3.5
    transport = estimate_transport_options(dist, listing.latitude, listing.longitude, listing.title, lat, lng)

    # Partner comparison links (authorized referral links only — no scraping)
    partner_links = listing.partner_links_json or _default_partner_links(card["category_slug"], listing.title)

    return {
        **card,
        "phone": listing.phone,
        "email": listing.email,
        "website": listing.website,
        "official_ticket_url": listing.official_ticket_url,
        "history_text": listing.history_text,
        "photography_info": listing.photography_info,
        "faqs": listing.faqs_json or [],
        "menus": [
            {
                "id": m.id,
                "name": m.name,
                "description": m.description,
                "items": [
                    {
                        "id": it.id,
                        "name": it.name,
                        "description": it.description,
                        "price": it.price,
                        "is_veg": it.is_veg,
                        "is_bestseller": it.is_bestseller,
                        "is_available": it.is_available,
                        "category_label": it.category_label,
                    }
                    for it in m.items
                ],
            }
            for m in menus
        ],
        "rooms": [
            {
                "id": r.id,
                "name": r.name,
                "description": r.description,
                "price_per_night": r.price_per_night,
                "max_guests": r.max_guests,
                "total_units": r.total_units,
                "amenities": r.amenities_json or [],
            }
            for r in rooms
        ],
        "products": [
            {
                "id": p.id,
                "name": p.name,
                "brand": p.brand,
                "price": p.price,
                "mrp": p.mrp,
                "category_label": p.category_label,
                "description": p.description,
                "quantity_available": p.inventory.quantity_available if p.inventory else 0,
                "stock_status": p.inventory.stock_status if p.inventory else "confirm_with_store",
                "last_confirmed_at": p.inventory.last_confirmed_at.isoformat() if p.inventory and p.inventory.last_confirmed_at else None,
            }
            for p in products
        ],
        "offers": offers,
        "reviews": [
            {
                "id": rv.id,
                "user_name": rv.user.full_name if rv.user else "Explorer",
                "rating": rv.rating,
                "title": rv.title,
                "comment": rv.comment,
                "merchant_reply": rv.merchant_reply,
                "is_demo": rv.is_demo,
                "created_at": rv.created_at.isoformat() if rv.created_at else None,
            }
            for rv in reviews
        ],
        "availability_slots": [
            {
                "id": s.id,
                "slot_date": s.slot_date.isoformat(),
                "start_time": s.start_time,
                "end_time": s.end_time,
                "remaining": max(0, s.capacity - s.booked_count),
                "price_override": s.price_override,
            }
            for s in slots
        ],
        "transport_options": transport,
        "google_maps_url": f"https://www.google.com/maps/dir/?api=1&destination={listing.latitude},{listing.longitude}",
        "partner_links": partner_links,
        "similar_nearby": [x[2] for x in similar[:6]],
    }


def _default_partner_links(cat_slug: str, title: str) -> list[dict]:
    q = title.replace(" ", "+")
    if cat_slug == "movies":
        return [
            {"provider": "Direct Partner Booking", "type": "direct", "note": "Instant sandbox checkout on Find Everything", "url": None, "price_hint": "Lowest platform fee"},
            {"provider": "BookMyShow", "type": "external_referral", "note": "External partner link — verify live ticket price", "url": f"https://in.bookmyshow.com/explore/home/jaipur"},
            {"provider": "District", "type": "external_referral", "note": "External partner link — verify live showtimes", "url": f"https://www.district.in/"},
        ]
    if cat_slug in ("cafes", "restaurants", "street-food"):
        return [
            {"provider": "Direct Restaurant", "type": "direct", "note": "Zero aggregator markup on direct booking", "url": None},
            {"provider": "Swiggy", "type": "external_referral", "note": "External delivery link — check live menu price", "url": f"https://www.swiggy.com/search?query={q}+Jaipur"},
            {"provider": "Zomato", "type": "external_referral", "note": "External dining/delivery link — check live offers", "url": f"https://www.zomato.com/jaipur"},
        ]
    if cat_slug in ("hotels", "resorts", "villas"):
        return [
            {"provider": "Direct Stay Booking", "type": "direct", "note": "Book directly via Find Everything sandbox", "url": None},
            {"provider": "MakeMyTrip", "type": "external_referral", "note": "External partner — compare live room tariffs", "url": f"https://www.makemytrip.com/hotels/"},
            {"provider": "Agoda", "type": "external_referral", "note": "External partner — compare member rates", "url": f"https://www.agoda.com/"},
        ]
    if cat_slug in ("shopping", "electronics-and-repairs", "local-markets"):
        return [
            {"provider": "Nearby Store Pickup", "type": "direct", "note": "Reserve offline pickup & inspect before paying", "url": None},
            {"provider": "Amazon India", "type": "external_referral", "note": "External comparison — check delivery ETA", "url": f"https://www.amazon.in/s?k={q}"},
            {"provider": "Flipkart", "type": "external_referral", "note": "External comparison — check live price", "url": f"https://www.flipkart.com/search?q={q}"},
        ]
    return []


class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    title: str = Field(..., min_length=2, max_length=150)
    comment: str = Field(..., min_length=5, max_length=1500)


@router.post("/listings/{slug}/reviews", status_code=201)
def create_review(
    slug: str,
    payload: ReviewCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    listing = db.query(Listing).filter(Listing.slug == slug).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    rv = Review(
        listing_id=listing.id,
        user_id=user.id,
        rating=payload.rating,
        title=payload.title.strip(),
        comment=payload.comment.strip(),
        is_demo=False,
    )
    db.add(rv)
    db.flush()
    stats = db.query(func.avg(Review.rating), func.count(Review.id)).filter(Review.listing_id == listing.id, Review.status == "published").first()
    if stats and stats[1]:
        listing.rating = round(float(stats[0]), 2)
        listing.review_count = int(stats[1])
    db.commit()
    return {"id": rv.id, "message": "Review published.", "new_rating": listing.rating, "review_count": listing.review_count}


@router.get("/compare")
def compare_listings(
    ids: str = Query(..., description="Comma-separated listing IDs or slugs (up to 4)"),
    lat: float = Query(DEFAULT_LAT),
    lng: float = Query(DEFAULT_LNG),
    db: Session = Depends(get_db),
):
    parts = [p.strip() for p in ids.split(",") if p.strip()][:4]
    if not parts:
        raise HTTPException(status_code=400, detail="Provide at least one listing ID or slug.")
    items = []
    for p in parts:
        row = db.query(Listing).filter(Listing.id == int(p)).first() if p.isdigit() else db.query(Listing).filter(Listing.slug == p).first()
        if not row:
            continue
        card = serialize_listing_card(db, row, lat, lng)
        dist = card["distance_km"] or 4.0
        travel_cost = int(round(max(30, 25 + dist * 12)))
        travel_time = max(8, int(round(dist * 3.2)))
        offer = db.query(Offer).filter(Offer.listing_id == row.id, Offer.is_active == True).first()
        discount = offer.original_price - offer.discounted_price if offer else 0
        final_est = max(0, (card["price_min"] or 0) + travel_cost * 2 - discount)
        card.update(
            {
                "estimated_travel_cost_one_way": travel_cost,
                "estimated_travel_time_mins": travel_time,
                "active_discount": discount,
                "active_offer_title": offer.title if offer else None,
                "final_estimated_expense": final_est,
                "partner_links": row.partner_links_json or _default_partner_links(card["category_slug"], row.title),
            }
        )
        items.append(card)
    return {"items": items, "note": "Travel costs and times are approximate estimates for Jaipur. External partner links open official sites directly."}


@router.get("/deals")
def list_live_deals(db: Session = Depends(get_db)):
    offers = db.query(Offer).filter(Offer.is_active == True).order_by(Offer.discount_percent.desc()).all()
    coupons = db.query(Coupon).filter(Coupon.is_active == True).all()
    return {
        "deals": [serialize_offer(db, o) for o in offers],
        "coupons": [
            {
                "id": c.id,
                "code": c.code,
                "title": c.title,
                "description": c.description,
                "discount_type": c.discount_type,
                "discount_value": c.discount_value,
                "min_order_amount": c.min_order_amount,
                "max_discount": c.max_discount,
                "valid_until": c.valid_until.isoformat() if c.valid_until else None,
            }
            for c in coupons
        ],
    }


@router.post("/deals/{offer_id}/claim")
def claim_deal(offer_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    offer = db.query(Offer).filter(Offer.id == offer_id, Offer.is_active == True).first()
    if not offer:
        raise HTTPException(status_code=404, detail="Deal not found.")
    if offer.claimed_count >= offer.total_claims_limit:
        raise HTTPException(status_code=409, detail="This deal is fully claimed.")
    offer.claimed_count += 1
    db.add(
        Notification(
            user_id=user.id,
            title=f"Deal Claimed: {offer.title}",
            message=f"Use code {offer.coupon_code or 'AUTO'} at checkout. Claimed in sandbox demo mode.",
            type="deal",
            action_url=f"/listings/{offer.listing.slug}" if offer.listing else "/deals",
        )
    )
    db.commit()
    return {"message": "Deal claimed!", "coupon_code": offer.coupon_code, "claimed_count": offer.claimed_count, "remaining": offer.total_claims_limit - offer.claimed_count}


@router.get("/transport/estimate")
def transport_estimate(
    dest_lat: float,
    dest_lng: float,
    dest_name: str = "Destination",
    origin_lat: float = DEFAULT_LAT,
    origin_lng: float = DEFAULT_LNG,
):
    d = haversine_km(origin_lat, origin_lng, dest_lat, dest_lng)
    return {
        "distance_km": d,
        "options": estimate_transport_options(d, dest_lat, dest_lng, dest_name, origin_lat, origin_lng),
        "disclaimer": "Fares and arrival times are approximate estimates. Live ride availability and confirmed fares must be checked directly in the transport provider's app.",
    }


class NewsletterRequest(BaseModel):
    email: EmailStr


@router.post("/newsletter")
def subscribe_newsletter(payload: NewsletterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    existing = db.query(NewsletterSubscriber).filter(NewsletterSubscriber.email == email).first()
    if existing:
        return {"message": "You're already subscribed to Jaipur discoveries & live deals!"}
    db.add(NewsletterSubscriber(email=email))
    db.commit()
    return {"message": "Subscribed! Watch out for curated Jaipur weekend guides and live deals."}
