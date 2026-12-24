from datetime import date, datetime, timezone
import hashlib
import hmac
import secrets
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from backend.app.config import get_settings
from backend.app.database import get_db
from backend.app.models import (
    AvailabilitySlot,
    Booking,
    Coupon,
    Listing,
    Notification,
    Order,
    OrderItem,
    Payment,
    Refund,
    Room,
    User,
)
from backend.app.security import get_current_user

router = APIRouter(tags=["Bookings, Orders & Payments"])
settings = get_settings()


class BookingCreateRequest(BaseModel):
    listing_id: int
    booking_type: str = "table"
    booking_date: date
    checkout_date: Optional[date] = None
    time_slot: Optional[str] = "19:00"
    slot_id: Optional[int] = None
    room_id: Optional[int] = None
    guests: int = Field(2, ge=1, le=100)
    coupon_code: Optional[str] = None
    special_requests: Optional[str] = None
    idempotency_key: Optional[str] = None


class OrderItemIn(BaseModel):
    item_name: str
    unit_price: int = Field(..., ge=0)
    quantity: int = Field(1, ge=1, le=50)


class OrderCreateRequest(BaseModel):
    listing_id: int
    order_type: str = "food_order"
    items: list[OrderItemIn]
    delivery_address: Optional[str] = None
    coupon_code: Optional[str] = None
    notes: Optional[str] = None


class CancelBookingRequest(BaseModel):
    reason: str = "Change of plans"


class RefundRequestIn(BaseModel):
    reason: str = Field(..., min_length=4, max_length=500)


class VerifyPaymentRequest(BaseModel):
    booking_id: int
    provider_order_id: str
    provider_payment_id: str
    provider_signature: str


def _calc_coupon_discount(db: Session, code: Optional[str], base_amount: int) -> tuple[int, Optional[str]]:
    if not code:
        return 0, None
    c = db.query(Coupon).filter(Coupon.code == code.upper().strip(), Coupon.is_active == True).first()
    if not c:
        return 0, None
    if c.valid_until and c.valid_until.replace(tzinfo=None) < datetime.utcnow():
        return 0, None
    if base_amount < (c.min_order_amount or 0):
        return 0, None
    if c.discount_type == "percent":
        disc = int(round(base_amount * (c.discount_value / 100.0)))
        if c.max_discount:
            disc = min(disc, c.max_discount)
    else:
        disc = int(round(c.discount_value))
    return min(disc, base_amount), c.code


def _serialize_booking(b: Booking) -> dict:
    listing = b.listing
    img = None
    if listing and listing.images:
        img = sorted(listing.images, key=lambda x: (0 if x.is_primary else 1, x.display_order))[0].image_url
    return {
        "id": b.id,
        "booking_ref": b.booking_ref,
        "listing_id": b.listing_id,
        "listing_title": listing.title if listing else "Jaipur Venue",
        "listing_slug": listing.slug if listing else "",
        "listing_area": listing.area_name if listing else "Jaipur",
        "listing_image": img or "/images/placeholder-jaipur.svg",
        "booking_type": b.booking_type,
        "status": b.status,
        "booking_date": b.booking_date.isoformat() if b.booking_date else None,
        "checkout_date": b.checkout_date.isoformat() if b.checkout_date else None,
        "time_slot": b.time_slot,
        "guests": b.guests,
        "coupon_code": b.coupon_code,
        "base_amount": b.base_amount,
        "taxes_amount": b.taxes_amount,
        "service_fee": b.service_fee,
        "discount_amount": b.discount_amount,
        "total_amount": b.total_amount,
        "special_requests": b.special_requests,
        "cancellation_reason": b.cancellation_reason,
        "is_demo_sandbox": b.is_demo_sandbox,
        "created_at": b.created_at.isoformat() if b.created_at else None,
    }


@router.get("/coupons/validate")
def validate_coupon(code: str, amount: int = 500, db: Session = Depends(get_db)):
    disc, valid_code = _calc_coupon_discount(db, code, amount)
    if not valid_code:
        raise HTTPException(status_code=404, detail="Coupon is invalid, expired, or minimum order amount not met.")
    return {"valid": True, "code": valid_code, "discount_amount": disc}


@router.post("/bookings", status_code=201)
def create_booking(
    payload: BookingCreateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # Idempotency check
    if payload.idempotency_key:
        existing = db.query(Booking).filter(Booking.idempotency_key == payload.idempotency_key).first()
        if existing:
            return _serialize_booking(existing)

    listing = db.query(Listing).filter(Listing.id == payload.listing_id, Listing.approval_status == "approved").first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")

    try:
        # Atomic slot check to prevent double booking
        slot = None
        if payload.slot_id:
            slot = db.query(AvailabilitySlot).filter(AvailabilitySlot.id == payload.slot_id, AvailabilitySlot.listing_id == listing.id).first()
            if not slot or not slot.is_active:
                raise HTTPException(status_code=404, detail="Selected time slot not found.")
            if slot.booked_count + payload.guests > slot.capacity:
                raise HTTPException(status_code=409, detail="Selected slot does not have enough capacity left.")
            slot.booked_count += payload.guests

        # Calculate base amount
        if payload.room_id:
            room = db.query(Room).filter(Room.id == payload.room_id, Room.listing_id == listing.id).first()
            if not room:
                raise HTTPException(status_code=404, detail="Room option not found.")
            nights = 1
            if payload.checkout_date and payload.checkout_date > payload.booking_date:
                nights = (payload.checkout_date - payload.booking_date).days
            base_amount = room.price_per_night * nights
        elif slot and slot.price_override:
            base_amount = slot.price_override * payload.guests
        else:
            unit = max(0, listing.price_min or 0)
            if payload.booking_type in ("hotel", "villa", "stay"):
                nights = 1
                if payload.checkout_date and payload.checkout_date > payload.booking_date:
                    nights = (payload.checkout_date - payload.booking_date).days
                base_amount = unit * nights
            else:
                base_amount = unit * payload.guests

        taxes = int(round(base_amount * 0.05))
        service_fee = 29 if base_amount > 0 else 0
        discount, applied_code = _calc_coupon_discount(db, payload.coupon_code, base_amount)
        total = max(0, base_amount + taxes + service_fee - discount)

        ref = f"FE-{datetime.utcnow().strftime('%y%m%d')}-{secrets.token_hex(3).upper()}"
        booking = Booking(
            booking_ref=ref,
            user_id=user.id,
            listing_id=listing.id,
            slot_id=slot.id if slot else None,
            room_id=payload.room_id,
            booking_type=payload.booking_type,
            status="pending",
            booking_date=payload.booking_date,
            checkout_date=payload.checkout_date,
            time_slot=payload.time_slot,
            guests=payload.guests,
            coupon_code=applied_code,
            base_amount=base_amount,
            taxes_amount=taxes,
            service_fee=service_fee,
            discount_amount=discount,
            total_amount=total,
            special_requests=payload.special_requests,
            idempotency_key=payload.idempotency_key,
            is_demo_sandbox=True,
        )
        db.add(booking)
        if applied_code:
            c = db.query(Coupon).filter(Coupon.code == applied_code).first()
            if c:
                c.used_count = (c.used_count or 0) + 1
        listing.booking_count = (listing.booking_count or 0) + 1
        db.flush()

        db.add(
            Notification(
                user_id=user.id,
                title=f"Booking Created ({ref})",
                message=f"Complete sandbox checkout for {listing.title} on {payload.booking_date}.",
                type="booking",
                action_url=f"/checkout/{booking.id}",
            )
        )
        db.commit()
        db.refresh(booking)
        return _serialize_booking(booking)
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Booking transaction failed: {exc}")


@router.get("/bookings/mine")
def my_bookings(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(Booking).filter(Booking.user_id == user.id).order_by(Booking.created_at.desc()).all()
    return [_serialize_booking(b) for b in rows]


@router.get("/bookings/{booking_id}")
def get_booking(booking_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    b = db.query(Booking).filter(Booking.id == booking_id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if b.user_id != user.id and user.role_name not in ("merchant", "admin", "super_admin"):
        raise HTTPException(status_code=403, detail="Access denied.")
    payments = db.query(Payment).filter(Payment.booking_id == b.id).all()
    return {
        **_serialize_booking(b),
        "payments": [
            {
                "id": p.id,
                "provider": p.provider,
                "provider_order_id": p.provider_order_id,
                "provider_payment_id": p.provider_payment_id,
                "amount": p.amount,
                "status": p.status,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in payments
        ],
    }


@router.post("/bookings/{booking_id}/cancel")
def cancel_booking(
    booking_id: int,
    payload: CancelBookingRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    b = db.query(Booking).filter(Booking.id == booking_id, Booking.user_id == user.id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if b.status in ("cancelled", "refunded"):
        raise HTTPException(status_code=400, detail="Booking is already cancelled.")
    if b.slot_id:
        slot = db.query(AvailabilitySlot).filter(AvailabilitySlot.id == b.slot_id).first()
        if slot:
            slot.booked_count = max(0, slot.booked_count - b.guests)
    b.status = "cancelled"
    b.cancellation_reason = payload.reason
    db.commit()
    return _serialize_booking(b)


@router.post("/bookings/{booking_id}/refund-request")
def request_refund(
    booking_id: int,
    payload: RefundRequestIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    b = db.query(Booking).filter(Booking.id == booking_id, Booking.user_id == user.id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    pay = db.query(Payment).filter(Payment.booking_id == b.id, Payment.status == "captured").first()
    rf = Refund(
        payment_id=pay.id if pay else None,
        booking_id=b.id,
        user_id=user.id,
        amount=b.total_amount,
        reason=payload.reason,
        status="requested",
    )
    db.add(rf)
    db.commit()
    return {"id": rf.id, "status": rf.status, "amount": rf.amount, "message": "Refund request submitted (demo sandbox)."}


@router.post("/payments/create-order")
def create_payment_order(
    booking_id: int,
    idempotency_key: Optional[str] = Header(default=None, alias="X-Idempotency-Key"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    b = db.query(Booking).filter(Booking.id == booking_id, Booking.user_id == user.id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if idempotency_key:
        existing = db.query(Payment).filter(Payment.idempotency_key == idempotency_key).first()
        if existing:
            return {
                "payment_id": existing.id,
                "provider": existing.provider,
                "order_id": existing.provider_order_id,
                "amount": existing.amount,
                "currency": existing.currency,
                "sandbox_mode": existing.provider == "sandbox",
            }

    provider = "razorpay_test" if settings.is_razorpay_configured else "sandbox"
    order_id = f"order_{secrets.token_hex(8)}"
    pay = Payment(
        booking_id=b.id,
        user_id=user.id,
        provider=provider,
        provider_order_id=order_id,
        amount=b.total_amount,
        currency="INR",
        status="created",
        idempotency_key=idempotency_key,
        metadata_json={"booking_ref": b.booking_ref, "mode": provider},
    )
    db.add(pay)
    db.commit()
    db.refresh(pay)

    return {
        "payment_id": pay.id,
        "provider": provider,
        "key_id": settings.RAZORPAY_KEY_ID or "rzp_sandbox_demo",
        "order_id": order_id,
        "amount": b.total_amount,
        "amount_paise": b.total_amount * 100,
        "currency": "INR",
        "sandbox_mode": provider == "sandbox",
        "note": "Razorpay Test Mode" if provider == "razorpay_test" else "Explicitly labelled SANDBOX CHECKOUT — no real money is charged.",
    }


@router.post("/payments/verify")
def verify_payment(
    payload: VerifyPaymentRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    b = db.query(Booking).filter(Booking.id == payload.booking_id, Booking.user_id == user.id).first()
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    pay = (
        db.query(Payment)
        .filter(Payment.booking_id == b.id, Payment.provider_order_id == payload.provider_order_id)
        .first()
    )
    if not pay:
        raise HTTPException(status_code=404, detail="Payment order not found.")

    if pay.provider == "razorpay_test" and settings.RAZORPAY_KEY_SECRET:
        expected = hmac.new(
            settings.RAZORPAY_KEY_SECRET.encode(),
            f"{payload.provider_order_id}|{payload.provider_payment_id}".encode(),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected, payload.provider_signature):
            pay.status = "failed"
            db.commit()
            raise HTTPException(status_code=400, detail="Payment signature verification failed.")

    pay.provider_payment_id = payload.provider_payment_id
    pay.provider_signature = payload.provider_signature
    pay.status = "captured"
    b.status = "confirmed"
    db.add(
        Notification(
            user_id=user.id,
            title=f"Booking Confirmed — {b.booking_ref}",
            message=f"Simulated sandbox payment of ₹{b.total_amount} succeeded. Your digital receipt is ready.",
            type="booking_confirmed",
            action_url=f"/checkout/{b.id}",
        )
    )
    db.commit()
    return {
        "verified": True,
        "sandbox_mode": pay.provider == "sandbox",
        "booking": _serialize_booking(b),
        "payment_id": pay.provider_payment_id,
    }


@router.post("/payments/webhook")
async def payment_webhook(request: Request, db: Session = Depends(get_db)):
    body = await request.body()
    sig = request.headers.get("X-Razorpay-Signature", "")
    if settings.RAZORPAY_WEBHOOK_SECRET:
        expected = hmac.new(settings.RAZORPAY_WEBHOOK_SECRET.encode(), body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, sig):
            raise HTTPException(status_code=400, detail="Invalid webhook signature.")
    return {"received": True, "mode": "razorpay_webhook" if settings.RAZORPAY_WEBHOOK_SECRET else "sandbox_noop"}


@router.post("/orders", status_code=201)
def create_order(
    payload: OrderCreateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    listing = db.query(Listing).filter(Listing.id == payload.listing_id).first()
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found.")
    if not payload.items:
        raise HTTPException(status_code=400, detail="Add at least one item to your order.")

    subtotal = sum(i.unit_price * i.quantity for i in payload.items)
    taxes = int(round(subtotal * 0.05))
    delivery_fee = 35 if payload.order_type == "food_order" and subtotal < 500 else 0
    discount, _ = _calc_coupon_discount(db, payload.coupon_code, subtotal)
    total = max(0, subtotal + taxes + delivery_fee - discount)

    ref = f"ORD-{datetime.utcnow().strftime('%y%m%d')}-{secrets.token_hex(3).upper()}"
    order = Order(
        order_ref=ref,
        user_id=user.id,
        listing_id=listing.id,
        order_type=payload.order_type,
        status="confirmed",
        subtotal=subtotal,
        taxes_amount=taxes,
        delivery_fee=delivery_fee,
        discount_amount=discount,
        total_amount=total,
        delivery_address=payload.delivery_address,
        notes=payload.notes,
        is_demo_sandbox=True,
    )
    db.add(order)
    db.flush()
    for it in payload.items:
        db.add(
            OrderItem(
                order_id=order.id,
                item_name=it.item_name,
                unit_price=it.unit_price,
                quantity=it.quantity,
                line_total=it.unit_price * it.quantity,
            )
        )
    db.add(
        Notification(
            user_id=user.id,
            title=f"Order Placed ({ref})",
            message=f"Demo order at {listing.title} for ₹{total} confirmed in sandbox mode.",
            type="order",
            action_url="/dashboard?tab=orders",
        )
    )
    db.commit()
    db.refresh(order)
    return {
        "id": order.id,
        "order_ref": order.order_ref,
        "status": order.status,
        "total_amount": order.total_amount,
        "is_demo_sandbox": True,
    }


@router.get("/orders/mine")
def my_orders(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    orders = db.query(Order).filter(Order.user_id == user.id).order_by(Order.created_at.desc()).all()
    return [
        {
            "id": o.id,
            "order_ref": o.order_ref,
            "listing_title": o.listing.title if o.listing else "Jaipur Merchant",
            "order_type": o.order_type,
            "status": o.status,
            "subtotal": o.subtotal,
            "taxes_amount": o.taxes_amount,
            "delivery_fee": o.delivery_fee,
            "discount_amount": o.discount_amount,
            "total_amount": o.total_amount,
            "delivery_address": o.delivery_address,
            "is_demo_sandbox": o.is_demo_sandbox,
            "created_at": o.created_at.isoformat() if o.created_at else None,
            "items": [{"name": i.item_name, "price": i.unit_price, "qty": i.quantity, "total": i.line_total} for i in o.items],
        }
        for o in orders
    ]
