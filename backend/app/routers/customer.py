from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import (
    Booking,
    Conversation,
    Coupon,
    DealRequest,
    Listing,
    Notification,
    Order,
    Payment,
    Review,
    SavedSearch,
    SearchHistory,
    Trip,
    User,
    Wishlist,
)
from backend.app.security import get_current_user
from backend.app.serializers import serialize_listing_card

router = APIRouter(prefix="/customer", tags=["Customer Dashboard"])


@router.get("/dashboard")
def customer_dashboard_summary(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    bookings = db.query(Booking).filter(Booking.user_id == user.id).order_by(Booking.created_at.desc()).limit(20).all()
    orders = db.query(Order).filter(Order.user_id == user.id).order_by(Order.created_at.desc()).limit(20).all()
    wish_rows = db.query(Wishlist).filter(Wishlist.user_id == user.id).order_by(Wishlist.created_at.desc()).all()
    wishlist_items = []
    for w in wish_rows:
        l = db.query(Listing).filter(Listing.id == w.listing_id).first()
        if l:
            wishlist_items.append(serialize_listing_card(db, l, wishlist_ids={l.id}))
    notifications = db.query(Notification).filter(Notification.user_id == user.id).order_by(Notification.created_at.desc()).limit(30).all()
    history = db.query(SearchHistory).filter(SearchHistory.user_id == user.id).order_by(SearchHistory.created_at.desc()).limit(20).all()
    saved_searches = db.query(SavedSearch).filter(SavedSearch.user_id == user.id).order_by(SavedSearch.created_at.desc()).all()
    reviews = db.query(Review).filter(Review.user_id == user.id).order_by(Review.created_at.desc()).all()
    payments = db.query(Payment).filter(Payment.user_id == user.id).order_by(Payment.created_at.desc()).all()
    coupons = db.query(Coupon).filter(Coupon.is_active == True).all()
    trips = db.query(Trip).filter(Trip.user_id == user.id).order_by(Trip.created_at.desc()).all()
    deals = db.query(DealRequest).filter(DealRequest.user_id == user.id).order_by(DealRequest.created_at.desc()).all()
    convs = db.query(Conversation).filter(Conversation.user_id == user.id).order_by(Conversation.updated_at.desc()).limit(15).all()

    return {
        "counts": {
            "bookings": len(bookings),
            "orders": len(orders),
            "wishlist": len(wishlist_items),
            "trips": len(trips),
            "deal_requests": len(deals),
            "unread_notifications": sum(1 for n in notifications if not n.is_read),
            "reviews": len(reviews),
        },
        "wishlist": wishlist_items,
        "notifications": [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "type": n.type,
                "action_url": n.action_url,
                "is_read": n.is_read,
                "created_at": n.created_at.isoformat() if n.created_at else None,
            }
            for n in notifications
        ],
        "search_history": [
            {"id": h.id, "query": h.query, "results_count": h.results_count, "created_at": h.created_at.isoformat()}
            for h in history
        ],
        "saved_searches": [
            {"id": s.id, "label": s.label, "query": s.query, "max_budget": s.max_budget, "alerts_enabled": s.alerts_enabled}
            for s in saved_searches
        ],
        "reviews": [
            {
                "id": r.id,
                "listing_id": r.listing_id,
                "rating": r.rating,
                "title": r.title,
                "comment": r.comment,
                "merchant_reply": r.merchant_reply,
                "created_at": r.created_at.isoformat(),
            }
            for r in reviews
        ],
        "payments": [
            {
                "id": p.id,
                "provider": p.provider,
                "provider_order_id": p.provider_order_id,
                "provider_payment_id": p.provider_payment_id,
                "amount": p.amount,
                "status": p.status,
                "created_at": p.created_at.isoformat(),
            }
            for p in payments
        ],
        "coupons": [
            {
                "code": c.code,
                "title": c.title,
                "description": c.description,
                "min_order_amount": c.min_order_amount,
            }
            for c in coupons
        ],
        "trips": [
            {
                "id": t.id,
                "share_token": t.share_token,
                "title": t.title,
                "destination": t.destination,
                "days_count": t.days_count,
                "budget_total": t.budget_total,
                "estimated_cost": t.estimated_cost,
            }
            for t in trips
        ],
        "deal_requests": [
            {
                "id": d.id,
                "request_ref": d.request_ref,
                "title": d.title,
                "budget_max": d.budget_max,
                "status": d.status,
                "offers_count": len(d.offers),
            }
            for d in deals
        ],
        "ai_conversations": [
            {"id": c.id, "title": c.title, "is_saved": c.is_saved, "message_count": len(c.messages)}
            for c in convs
        ],
    }


@router.post("/wishlist/{listing_id}/toggle")
def toggle_wishlist(listing_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    listing = db.query(Listing).filter(Listing.id == listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    existing = db.query(Wishlist).filter(Wishlist.user_id == user.id, Wishlist.listing_id == listing_id).first()
    if existing:
        db.delete(existing)
        listing.wishlist_count = max(0, (listing.wishlist_count or 1) - 1)
        db.commit()
        return {"wishlisted": False, "listing_id": listing_id}
    db.add(Wishlist(user_id=user.id, listing_id=listing_id))
    listing.wishlist_count = (listing.wishlist_count or 0) + 1
    db.commit()
    return {"wishlisted": True, "listing_id": listing_id}


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    n = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return {"id": n.id, "is_read": True}


@router.post("/notifications/read-all")
def mark_all_read(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read == False).update({"is_read": True})
    db.commit()
    return {"message": "All notifications marked read."}


class SavedSearchCreate(BaseModel):
    label: str = Field(..., min_length=2, max_length=120)
    query: str = Field(..., min_length=2, max_length=300)
    max_budget: Optional[int] = None
    alerts_enabled: bool = True


@router.post("/saved-searches", status_code=201)
def create_saved_search(payload: SavedSearchCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ss = SavedSearch(
        user_id=user.id,
        label=payload.label.strip(),
        query=payload.query.strip(),
        max_budget=payload.max_budget,
        alerts_enabled=payload.alerts_enabled,
    )
    db.add(ss)
    db.commit()
    db.refresh(ss)
    return {"id": ss.id, "label": ss.label, "query": ss.query, "alerts_enabled": ss.alerts_enabled, "message": "Saved search alert created!"}


@router.delete("/saved-searches/{search_id}")
def delete_saved_search(search_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ss = db.query(SavedSearch).filter(SavedSearch.id == search_id, SavedSearch.user_id == user.id).first()
    if not ss:
        raise HTTPException(status_code=404, detail="Saved search not found.")
    db.delete(ss)
    db.commit()
    return {"deleted": True}
