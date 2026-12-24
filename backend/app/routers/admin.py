from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import (
    Advertisement,
    AuditLog,
    Booking,
    Business,
    Category,
    City,
    Coupon,
    DealRequest,
    Listing,
    Order,
    Payment,
    PlatformSetting,
    Refund,
    Review,
    SearchHistory,
    User,
)
from backend.app.security import require_roles

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/overview")
def admin_overview(
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin", "super_admin")),
):
    total_users = db.query(User).count()
    total_merchants = db.query(User).filter(User.role_name == "merchant").count()
    total_listings = db.query(Listing).count()
    pending_listings = db.query(Listing).filter(Listing.approval_status == "pending").count()
    pending_businesses = db.query(Business).filter(Business.verification_status == "pending").count()
    total_bookings = db.query(Booking).count()
    total_orders = db.query(Order).count()
    gmv = db.query(func.coalesce(func.sum(Booking.total_amount), 0)).scalar() or 0
    refunds_pending = db.query(Refund).filter(Refund.status == "requested").count()
    unfulfilled_deals = db.query(DealRequest).filter(DealRequest.status == "open").count()

    users = db.query(User).order_by(User.created_at.desc()).limit(50).all()
    businesses = db.query(Business).order_by(Business.created_at.desc()).limit(50).all()
    listings = db.query(Listing).order_by(Listing.created_at.desc()).limit(60).all()
    bookings = db.query(Booking).order_by(Booking.created_at.desc()).limit(40).all()
    payments = db.query(Payment).order_by(Payment.created_at.desc()).limit(40).all()
    refunds = db.query(Refund).order_by(Refund.created_at.desc()).limit(30).all()
    reviews = db.query(Review).order_by(Review.created_at.desc()).limit(40).all()
    searches = db.query(SearchHistory).order_by(SearchHistory.created_at.desc()).limit(30).all()
    deal_requests = db.query(DealRequest).order_by(DealRequest.created_at.desc()).limit(30).all()
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(40).all()
    coupons = db.query(Coupon).all()
    ads = db.query(Advertisement).all()
    categories = db.query(Category).order_by(Category.display_order).all()
    cities = db.query(City).all()

    return {
        "metrics": {
            "total_users": total_users,
            "total_merchants": total_merchants,
            "total_listings": total_listings,
            "pending_listings": pending_listings,
            "pending_businesses": pending_businesses,
            "total_bookings": total_bookings,
            "total_orders": total_orders,
            "gmv_inr": int(gmv),
            "refunds_pending": refunds_pending,
            "unfulfilled_deals": unfulfilled_deals,
        },
        "users": [
            {"id": u.id, "full_name": u.full_name, "email": u.email, "role": u.role_name, "is_active": u.is_active}
            for u in users
        ],
        "businesses": [
            {
                "id": b.id,
                "display_name": b.display_name,
                "area_name": b.area_name,
                "verification_status": b.verification_status,
                "commission_rate": b.commission_rate,
            }
            for b in businesses
        ],
        "listings": [
            {
                "id": l.id,
                "title": l.title,
                "slug": l.slug,
                "area_name": l.area_name,
                "data_source": l.data_source,
                "approval_status": l.approval_status,
                "is_featured": l.is_featured,
                "is_verified": l.is_verified,
            }
            for l in listings
        ],
        "bookings": [
            {
                "id": b.id,
                "booking_ref": b.booking_ref,
                "status": b.status,
                "total_amount": b.total_amount,
                "booking_date": b.booking_date.isoformat() if b.booking_date else None,
            }
            for b in bookings
        ],
        "payments": [
            {
                "id": p.id,
                "provider": p.provider,
                "amount": p.amount,
                "status": p.status,
                "created_at": p.created_at.isoformat(),
            }
            for p in payments
        ],
        "refunds": [
            {"id": r.id, "booking_id": r.booking_id, "amount": r.amount, "reason": r.reason, "status": r.status}
            for r in refunds
        ],
        "reviews": [
            {
                "id": r.id,
                "listing_id": r.listing_id,
                "rating": r.rating,
                "title": r.title,
                "comment": r.comment,
                "status": r.status,
            }
            for r in reviews
        ],
        "search_analytics": [
            {"id": s.id, "query": s.query, "results_count": s.results_count, "intent": (s.parsed_intent_json or {}).get("intent")}
            for s in searches
        ],
        "unfulfilled_requests": [
            {"id": d.id, "request_ref": d.request_ref, "title": d.title, "budget_max": d.budget_max, "status": d.status, "offers_count": len(d.offers)}
            for d in deal_requests
        ],
        "audit_logs": [
            {"id": a.id, "action": a.action, "entity_type": a.entity_type, "entity_id": a.entity_id, "created_at": a.created_at.isoformat()}
            for a in logs
        ],
        "coupons": [
            {"id": c.id, "code": c.code, "title": c.title, "discount_value": c.discount_value, "discount_type": c.discount_type, "is_active": c.is_active}
            for c in coupons
        ],
        "ads": [{"id": a.id, "title": a.title, "placement": a.placement, "status": a.status} for a in ads],
        "categories_count": len(categories),
        "cities_count": len(cities),
    }


@router.post("/businesses/{business_id}/verify")
def verify_business(
    business_id: int,
    status: str = Query(..., pattern="^(verified|rejected|pending)$"),
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin", "super_admin")),
):
    biz = db.query(Business).filter(Business.id == business_id).first()
    if not biz:
        raise HTTPException(status_code=404, detail="Business not found.")
    biz.verification_status = status
    if status == "verified":
        db.query(Listing).filter(Listing.business_id == biz.id).update({"is_verified": True, "approval_status": "approved"})
    db.add(AuditLog(actor_user_id=admin.id, action=f"business_{status}", entity_type="business", entity_id=str(biz.id)))
    db.commit()
    return {"id": biz.id, "verification_status": status}


@router.post("/listings/{listing_id}/moderate")
def moderate_listing(
    listing_id: int,
    approval_status: str = Query(..., pattern="^(approved|rejected|pending)$"),
    is_featured: Optional[bool] = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin", "super_admin")),
):
    l = db.query(Listing).filter(Listing.id == listing_id).first()
    if not l:
        raise HTTPException(status_code=404, detail="Listing not found.")
    l.approval_status = approval_status
    if is_featured is not None:
        l.is_featured = is_featured
    db.add(AuditLog(actor_user_id=admin.id, action=f"listing_{approval_status}", entity_type="listing", entity_id=str(l.id)))
    db.commit()
    return {"id": l.id, "approval_status": l.approval_status, "is_featured": l.is_featured}


@router.post("/reviews/{review_id}/moderate")
def moderate_review(
    review_id: int,
    status: str = Query(..., pattern="^(published|hidden|removed)$"),
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin", "super_admin")),
):
    rv = db.query(Review).filter(Review.id == review_id).first()
    if not rv:
        raise HTTPException(status_code=404, detail="Review not found.")
    rv.status = status
    db.add(AuditLog(actor_user_id=admin.id, action=f"review_{status}", entity_type="review", entity_id=str(rv.id)))
    db.commit()
    return {"id": rv.id, "status": status}


@router.post("/refunds/{refund_id}/resolve")
def resolve_refund(
    refund_id: int,
    status: str = Query(..., pattern="^(approved|rejected)$"),
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin", "super_admin")),
):
    rf = db.query(Refund).filter(Refund.id == refund_id).first()
    if not rf:
        raise HTTPException(status_code=404, detail="Refund not found.")
    rf.status = status
    rf.resolved_at = datetime.utcnow()
    if status == "approved" and rf.booking_id:
        b = db.query(Booking).filter(Booking.id == rf.booking_id).first()
        if b:
            b.status = "refunded"
    db.add(AuditLog(actor_user_id=admin.id, action=f"refund_{status}", entity_type="refund", entity_id=str(rf.id)))
    db.commit()
    return {"id": rf.id, "status": status}


class CouponCreateIn(BaseModel):
    code: str
    title: str
    discount_type: str = "percent"
    discount_value: float
    min_order_amount: int = 0
    max_discount: Optional[int] = 500


@router.post("/coupons", status_code=201)
def admin_create_coupon(
    payload: CouponCreateIn,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin", "super_admin")),
):
    c = Coupon(
        code=payload.code.upper().strip(),
        title=payload.title,
        discount_type=payload.discount_type,
        discount_value=payload.discount_value,
        min_order_amount=payload.min_order_amount,
        max_discount=payload.max_discount,
        is_active=True,
    )
    db.add(c)
    db.add(AuditLog(actor_user_id=admin.id, action="coupon_created", entity_type="coupon", entity_id=c.code))
    db.commit()
    return {"id": c.id, "code": c.code}


@router.post("/settings/commission")
def update_commission(
    rate_percent: float = Query(..., ge=0, le=50),
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles("admin", "super_admin")),
):
    setting = db.query(PlatformSetting).filter(PlatformSetting.key == "default_commission").first()
    if not setting:
        setting = PlatformSetting(key="default_commission", value_json={"rate_percent": rate_percent})
        db.add(setting)
    else:
        setting.value_json = {"rate_percent": rate_percent}
    db.add(AuditLog(actor_user_id=admin.id, action="commission_updated", entity_type="setting", entity_id="default_commission", details_json={"rate_percent": rate_percent}))
    db.commit()
    return {"rate_percent": rate_percent}
