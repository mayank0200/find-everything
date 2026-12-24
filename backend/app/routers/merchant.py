from datetime import datetime, timedelta
import secrets
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import (
    Amenity,
    AuditLog,
    Booking,
    Business,
    BusinessOwner,
    BusinessVerification,
    Category,
    City,
    DealRequest,
    Inventory,
    Listing,
    ListingAmenity,
    ListingImage,
    Menu,
    MenuItem,
    MerchantOffer,
    Notification,
    Offer,
    Order,
    Product,
    Review,
    Room,
    Subscription,
    User,
)
from backend.app.security import require_roles
from backend.app.utils import slugify

router = APIRouter(prefix="/merchant", tags=["Merchant Dashboard"])


def _get_or_create_owner(db: Session, user: User) -> BusinessOwner:
    owner = db.query(BusinessOwner).filter(BusinessOwner.user_id == user.id).first()
    if not owner:
        owner = BusinessOwner(user_id=user.id, support_email=user.email, support_phone=user.phone)
        db.add(owner)
        db.flush()
    return owner


class BusinessWizardSubmit(BaseModel):
    # Step 1: Owner info
    owner_name: str
    owner_phone: str
    owner_email: str
    gst_number: Optional[str] = None
    # Step 2: Business details
    legal_name: str
    display_name: str
    business_type: str = "shop"  # cafe | restaurant | hotel | shop
    # Step 3: Category
    category_slug: str
    # Step 4: Location & pin
    area_name: str
    address: str
    latitude: float = 26.9124
    longitude: float = 75.7873
    # Step 5: Photos & description
    description: str
    photos: list[str] = []
    # Step 6: Services, pricing, amenities, menus, rooms
    price_min: int = 200
    price_max: int = 1000
    services_pricing: list[dict] = []
    amenities: list[str] = []
    menu_items: list[dict] = []
    rooms: list[dict] = []
    # Step 7: Opening hours
    opening_time: str = "10:00"
    closing_time: str = "22:00"
    opening_hours: list[dict] = []
    # Step 8: Verification docs (optional for small local shops)
    document_type: str = "No GST / Small Shop Self-Declaration"
    document_ref: str = "PENDING-REVIEW"


@router.post("/businesses/register-wizard", status_code=201)
def register_business_wizard(
    payload: BusinessWizardSubmit,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("merchant", "customer", "admin", "super_admin")),
):
    if user.role_name == "customer":
        user.role_name = "merchant"
    owner = _get_or_create_owner(db, user)
    owner.gst_number = payload.gst_number
    owner.support_email = payload.owner_email
    owner.support_phone = payload.owner_phone

    cat = db.query(Category).filter(Category.slug == payload.category_slug).first()
    city = db.query(City).filter(City.slug == "jaipur").first()
    if not city:
        raise HTTPException(status_code=500, detail="Launch city Jaipur not seeded.")

    base_slug = slugify(payload.display_name)
    slug = f"{base_slug}-{secrets.token_hex(2)}"
    biz = Business(
        owner_id=owner.id,
        legal_name=payload.legal_name,
        display_name=payload.display_name,
        slug=slug,
        category_id=cat.id if cat else None,
        city_id=city.id,
        area_name=payload.area_name,
        address=payload.address,
        latitude=payload.latitude,
        longitude=payload.longitude,
        phone=payload.owner_phone,
        email=payload.owner_email,
        description=payload.description,
        services_pricing_json=payload.services_pricing,
        opening_hours_json=payload.opening_hours,
        photos_json=payload.photos,
        verification_status="pending",
    )
    db.add(biz)
    db.flush()

    db.add(
        BusinessVerification(
            business_id=biz.id,
            document_type=payload.document_type,
            document_ref=payload.document_ref,
            status="pending",
        )
    )

    # Create pending listing awaiting admin approval
    listing = Listing(
        business_id=biz.id,
        city_id=city.id,
        category_id=cat.id if cat else 1,
        title=payload.display_name,
        slug=slug,
        short_description=payload.description[:180],
        description=payload.description,
        listing_type="business",
        area_name=payload.area_name,
        address=payload.address,
        latitude=payload.latitude,
        longitude=payload.longitude,
        price_min=payload.price_min,
        price_max=payload.price_max,
        price_label=f"₹{payload.price_min}–₹{payload.price_max}",
        phone=payload.owner_phone,
        email=payload.owner_email,
        opening_time=payload.opening_time,
        closing_time=payload.closing_time,
        approval_status="pending",
        is_verified=False,
        data_source="merchant_submitted",
    )
    db.add(listing)
    db.flush()
    for idx, url in enumerate(payload.photos[:6]):
        db.add(ListingImage(listing_id=listing.id, image_url=url, alt_text=payload.display_name, is_primary=(idx == 0), display_order=idx))
    # Persist selected amenities
    for am_slug in payload.amenities:
        am = db.query(Amenity).filter(Amenity.slug == am_slug).first()
        if am:
            db.add(ListingAmenity(listing_id=listing.id, amenity_id=am.id))
    # Persist menu items for cafes / restaurants
    if payload.menu_items:
        menu = Menu(listing_id=listing.id, name="Signature Menu", description=f"Submitted by {payload.display_name}")
        db.add(menu)
        db.flush()
        for mi in payload.menu_items[:20]:
            name = (mi.get("name") or "").strip()
            if not name:
                continue
            db.add(
                MenuItem(
                    menu_id=menu.id,
                    name=name,
                    description=(mi.get("description") or "").strip(),
                    price=max(0, int(mi.get("price") or 0)),
                    is_veg=bool(mi.get("is_veg", True)),
                    is_bestseller=bool(mi.get("is_bestseller", False)),
                    category_label=mi.get("category_label") or "Popular",
                )
            )
    # Persist rooms for hotels / resorts / villas
    if payload.rooms:
        for rm in payload.rooms[:10]:
            rname = (rm.get("name") or "").strip()
            if not rname:
                continue
            db.add(
                Room(
                    listing_id=listing.id,
                    name=rname,
                    description=(rm.get("description") or "").strip(),
                    price_per_night=max(0, int(rm.get("price_per_night") or payload.price_min)),
                    max_guests=max(1, int(rm.get("max_guests") or 2)),
                    total_units=max(1, int(rm.get("total_units") or 1)),
                    amenities_json=rm.get("amenities") or [],
                )
            )
    db.add(Subscription(business_id=biz.id, plan_name="Starter Free", monthly_price=0, status="active"))
    db.add(AuditLog(actor_user_id=user.id, action="business_registered", entity_type="business", entity_id=str(biz.id)))
    db.commit()
    return {
        "business_id": biz.id,
        "listing_id": listing.id,
        "slug": biz.slug,
        "verification_status": biz.verification_status,
        "message": "Business submitted for admin verification! You can track status in your Merchant Dashboard.",
    }


@router.get("/dashboard")
def merchant_dashboard(
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("merchant", "admin", "super_admin")),
):
    owner = _get_or_create_owner(db, user)
    businesses = db.query(Business).filter(Business.owner_id == owner.id).all()
    biz_ids = [b.id for b in businesses]
    listings = db.query(Listing).filter(Listing.business_id.in_(biz_ids)).all() if biz_ids else []
    if not listings and user.role_name in ("merchant", "admin", "super_admin"):
        # For demo merchant account show linked listings
        listings = db.query(Listing).filter(Listing.data_source == "demo").limit(6).all()
    listing_ids = [l.id for l in listings]

    bookings = (
        db.query(Booking).filter(Booking.listing_id.in_(listing_ids)).order_by(Booking.created_at.desc()).limit(30).all()
        if listing_ids
        else []
    )
    orders = (
        db.query(Order).filter(Order.listing_id.in_(listing_ids)).order_by(Order.created_at.desc()).limit(20).all()
        if listing_ids
        else []
    )
    reviews = (
        db.query(Review).filter(Review.listing_id.in_(listing_ids)).order_by(Review.created_at.desc()).limit(20).all()
        if listing_ids
        else []
    )
    deal_requests = db.query(DealRequest).order_by(DealRequest.created_at.desc()).limit(15).all()
    deals = db.query(Offer).filter(Offer.listing_id.in_(listing_ids)).all() if listing_ids else []
    products = db.query(Product).filter(Product.listing_id.in_(listing_ids)).all() if listing_ids else []

    total_views = sum(l.view_count or 0 for l in listings)
    total_bookings = len(bookings) + sum(l.booking_count or 0 for l in listings)
    total_revenue = sum(b.total_amount for b in bookings if b.status in ("confirmed", "completed"))

    chart_series = [
        {"day": d, "visitors": 0, "views": 0, "bookings": 0, "revenue": 0}
        for d in ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")
    ]
    peak_hours = [
        {"hour": h, "bookings": 0}
        for h in ("10 AM", "1 PM", "4 PM", "6 PM", "8 PM", "10 PM")
    ]

    return {
        "metrics": {
            "total_businesses": len(businesses) or len(listings),
            "total_listings": len(listings),
            "total_views": total_views,
            "total_bookings": total_bookings,
            "revenue_inr": total_revenue,
            "conversion_rate": round((total_bookings / max(1, total_views)) * 100, 2),
            "open_deal_requests": sum(1 for d in deal_requests if d.status == "open"),
        },
        "charts": {
            "weekly": chart_series,
            "peak_hours": peak_hours,
        },
        "businesses": [
            {
                "id": b.id,
                "display_name": b.display_name,
                "area_name": b.area_name,
                "verification_status": b.verification_status,
                "subscription_plan": b.subscription_plan,
            }
            for b in businesses
        ],
        "listings": [
            {
                "id": l.id,
                "title": l.title,
                "slug": l.slug,
                "area_name": l.area_name,
                "price_label": l.price_label,
                "rating": l.rating,
                "approval_status": l.approval_status,
                "is_verified": l.is_verified,
                "view_count": l.view_count or 0,
                "booking_count": l.booking_count or 0,
            }
            for l in listings
        ],
        "bookings": [
            {
                "id": b.id,
                "booking_ref": b.booking_ref,
                "customer_name": b.user.full_name if b.user else "Guest",
                "listing_title": b.listing.title if b.listing else "",
                "booking_date": b.booking_date.isoformat() if b.booking_date else None,
                "time_slot": b.time_slot,
                "guests": b.guests,
                "total_amount": b.total_amount,
                "status": b.status,
            }
            for b in bookings
        ],
        "orders": [
            {
                "id": o.id,
                "order_ref": o.order_ref,
                "listing_title": o.listing.title if o.listing else "",
                "total_amount": o.total_amount,
                "status": o.status,
            }
            for o in orders
        ],
        "deal_requests": [
            {
                "id": d.id,
                "request_ref": d.request_ref,
                "title": d.title,
                "category_slug": d.category_slug,
                "area_name": d.area_name,
                "budget_max": d.budget_max,
                "people_count": d.people_count,
                "requirements": d.requirements,
                "status": d.status,
            }
            for d in deal_requests
        ],
        "deals": [
            {
                "id": o.id,
                "title": o.title,
                "discount_percent": o.discount_percent,
                "original_price": o.original_price,
                "discounted_price": o.discounted_price,
                "claimed_count": o.claimed_count,
                "total_claims_limit": o.total_claims_limit,
                "expires_at": o.expires_at.isoformat() if o.expires_at else None,
            }
            for o in deals
        ],
        "products": [
            {
                "id": p.id,
                "name": p.name,
                "brand": p.brand,
                "price": p.price,
                "quantity_available": p.inventory.quantity_available if p.inventory else 0,
                "stock_status": p.inventory.stock_status if p.inventory else "in_stock",
            }
            for p in products
        ],
        "reviews": [
            {
                "id": r.id,
                "user_name": r.user.full_name if r.user else "Explorer",
                "rating": r.rating,
                "title": r.title,
                "comment": r.comment,
                "merchant_reply": r.merchant_reply,
            }
            for r in reviews
        ],
    }


@router.post("/bookings/{booking_id}/status")
def update_booking_status(
    booking_id: int,
    status: str = Query(..., pattern="^(confirmed|rejected|completed)$"),
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("merchant", "admin", "super_admin")),
):
    b = db.query(Booking).filter(Booking.id == booking_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    b.status = status
    db.add(
        Notification(
            user_id=b.user_id,
            title=f"Booking {status.title()} — {b.booking_ref}",
            message=f"The merchant updated your booking status at {b.listing.title if b.listing else 'venue'} to {status}.",
            type="booking",
            action_url="/dashboard?tab=bookings",
        )
    )
    db.commit()
    return {"id": b.id, "status": b.status}


class MerchantDealCreate(BaseModel):
    listing_id: int
    title: str
    description: str = ""
    original_price: int = Field(..., ge=10)
    discounted_price: int = Field(..., ge=0)
    coupon_code: Optional[str] = None
    total_claims_limit: int = 50
    valid_hours: int = 48


@router.post("/deals", status_code=201)
def create_merchant_deal(
    payload: MerchantDealCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("merchant", "admin", "super_admin")),
):
    pct = max(1, int(round((1 - payload.discounted_price / max(1, payload.original_price)) * 100)))
    offer = Offer(
        listing_id=payload.listing_id,
        title=payload.title,
        description=payload.description,
        original_price=payload.original_price,
        discounted_price=payload.discounted_price,
        discount_percent=pct,
        coupon_code=payload.coupon_code or f"DEAL{pct}",
        total_claims_limit=payload.total_claims_limit,
        expires_at=datetime.utcnow() + timedelta(hours=payload.valid_hours),
        is_live_deal=True,
        is_active=True,
    )
    db.add(offer)
    db.commit()
    db.refresh(offer)
    return {"id": offer.id, "title": offer.title, "discount_percent": offer.discount_percent, "coupon_code": offer.coupon_code}


class CustomOfferSubmit(BaseModel):
    deal_request_id: int
    listing_id: Optional[int] = None
    offered_price: int = Field(..., ge=50)
    confidential_min_limit: Optional[int] = None
    included_services: str
    terms: str = "Valid for 48 hours."


@router.post("/offers/submit", status_code=201)
def submit_custom_offer(
    payload: CustomOfferSubmit,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("merchant", "admin", "super_admin")),
):
    dr = db.query(DealRequest).filter(DealRequest.id == payload.deal_request_id).first()
    if not dr:
        raise HTTPException(status_code=404, detail="Deal request not found.")
    mo = MerchantOffer(
        deal_request_id=dr.id,
        merchant_user_id=user.id,
        listing_id=payload.listing_id,
        offered_price=payload.offered_price,
        confidential_min_limit=payload.confidential_min_limit,
        included_services=payload.included_services,
        terms=payload.terms,
        expires_at=datetime.utcnow() + timedelta(hours=48),
        status="submitted",
    )
    db.add(mo)
    db.add(
        Notification(
            user_id=dr.user_id,
            title=f"New Offer for {dr.request_ref}",
            message=f"A verified merchant sent an offer of ₹{payload.offered_price} for your request.",
            type="deal",
            action_url="/find-my-deal",
        )
    )
    db.commit()
    return {"id": mo.id, "status": mo.status, "offered_price": mo.offered_price}


class ReviewReplyIn(BaseModel):
    reply: str = Field(..., min_length=2, max_length=800)


@router.post("/reviews/{review_id}/reply")
def reply_to_review(
    review_id: int,
    payload: ReviewReplyIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_roles("merchant", "admin", "super_admin")),
):
    rv = db.query(Review).filter(Review.id == review_id).first()
    if not rv:
        raise HTTPException(status_code=404, detail="Review not found.")
    rv.merchant_reply = payload.reply.strip()
    db.commit()
    return {"id": rv.id, "merchant_reply": rv.merchant_reply}
