from typing import Optional
from sqlalchemy.orm import Session
from backend.app.models import (
    Amenity,
    Category,
    City,
    Listing,
    ListingAmenity,
    ListingImage,
    Offer,
)
from backend.app.utils import haversine_km, is_open_now


def serialize_listing_card(
    db: Session,
    listing: Listing,
    user_lat: Optional[float] = None,
    user_lng: Optional[float] = None,
    wishlist_ids: Optional[set[int]] = None,
) -> dict:
    imgs = sorted(listing.images, key=lambda x: (0 if x.is_primary else 1, x.display_order))
    primary_img = imgs[0].image_url if imgs else "/images/placeholder-jaipur.svg"
    amenity_rows = (
        db.query(Amenity)
        .join(ListingAmenity, ListingAmenity.amenity_id == Amenity.id)
        .filter(ListingAmenity.listing_id == listing.id)
        .all()
    )
    distance_km = None
    if user_lat is not None and user_lng is not None:
        distance_km = haversine_km(user_lat, user_lng, listing.latitude, listing.longitude)

    cat = listing.category or db.query(Category).filter(Category.id == listing.category_id).first()
    city = listing.city or db.query(City).filter(City.id == listing.city_id).first()

    return {
        "id": listing.id,
        "title": listing.title,
        "slug": listing.slug,
        "short_description": listing.short_description,
        "description": listing.description,
        "listing_type": listing.listing_type,
        "category_id": listing.category_id,
        "category_name": cat.name if cat else "General",
        "category_slug": cat.slug if cat else "general",
        "category_icon": cat.icon_name if cat else "MapPin",
        "city_name": city.name if city else "Jaipur",
        "city_slug": city.slug if city else "jaipur",
        "area_name": listing.area_name,
        "address": listing.address,
        "latitude": listing.latitude,
        "longitude": listing.longitude,
        "distance_km": distance_km,
        "price_min": listing.price_min,
        "price_max": listing.price_max,
        "price_label": listing.price_label or (f"₹{listing.price_min}" if listing.price_min else "Free"),
        "price_unit": listing.price_unit,
        "rating": round(listing.rating or 0.0, 1),
        "review_count": listing.review_count or 0,
        "is_verified": bool(listing.is_verified),
        "data_source": listing.data_source or "demo",
        "approval_status": listing.approval_status,
        "is_featured": bool(listing.is_featured),
        "is_trending": bool(listing.is_trending),
        "is_hidden_gem": bool(listing.is_hidden_gem),
        "is_open_now": is_open_now(listing.opening_time, listing.closing_time, listing.is_open_24h),
        "opening_time": listing.opening_time,
        "closing_time": listing.closing_time,
        "instant_booking": bool(listing.instant_booking),
        "primary_image": primary_img,
        "images": [{"url": i.image_url, "alt": i.alt_text or listing.title} for i in imgs],
        "amenities": [a.name for a in amenity_rows],
        "amenity_slugs": [a.slug for a in amenity_rows],
        "mood_tags": listing.mood_tags_json or [],
        "collection_tags": listing.collection_tags_json or [],
        "best_time_to_visit": listing.best_time_to_visit,
        "visiting_duration_mins": listing.visiting_duration_mins or 90,
        "entry_fee_text": listing.entry_fee_text,
        "is_wishlisted": (listing.id in wishlist_ids) if wishlist_ids else False,
        "freshness_updated_at": listing.freshness_updated_at.isoformat() if listing.freshness_updated_at else None,
        "view_count": listing.view_count or 0,
        "booking_count": listing.booking_count or 0,
    }


def serialize_offer(db: Session, offer: Offer) -> dict:
    listing = offer.listing or db.query(Listing).filter(Listing.id == offer.listing_id).first()
    primary_img = None
    if listing and listing.images:
        primary_img = sorted(listing.images, key=lambda x: (0 if x.is_primary else 1, x.display_order))[0].image_url
    return {
        "id": offer.id,
        "listing_id": offer.listing_id,
        "listing_title": listing.title if listing else "Jaipur Venue",
        "listing_slug": listing.slug if listing else "",
        "area_name": listing.area_name if listing else "Jaipur",
        "image_url": primary_img or "/images/placeholder-jaipur.svg",
        "title": offer.title,
        "description": offer.description,
        "original_price": offer.original_price,
        "discounted_price": offer.discounted_price,
        "discount_percent": offer.discount_percent,
        "coupon_code": offer.coupon_code,
        "total_claims_limit": offer.total_claims_limit,
        "claimed_count": offer.claimed_count,
        "remaining_claims": max(0, (offer.total_claims_limit or 0) - (offer.claimed_count or 0)),
        "expires_at": offer.expires_at.isoformat() if offer.expires_at else None,
        "is_live_deal": offer.is_live_deal,
    }
