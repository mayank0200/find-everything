from datetime import date, datetime, timedelta
import secrets
import sys
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

ROOT_DIR = Path(__file__).resolve().parents[3]
if str(ROOT_DIR / "ai-engine") not in sys.path:
    sys.path.insert(0, str(ROOT_DIR / "ai-engine"))

from negotiator import compute_bounded_counter_offer
from rag_pipeline import run_rag_assistant
from snap_finder import match_snap_query
from trip_planner import generate_day_wise_itinerary

from backend.app.database import get_db
from backend.app.models import (
    Category,
    Conversation,
    DealRequest,
    Embedding,
    GroupPlan,
    GroupVote,
    ItineraryItem,
    Listing,
    MerchantOffer,
    Message,
    NegotiationMessage,
    Notification,
    Offer,
    Product,
    StockRequest,
    Trip,
    User,
)
from backend.app.security import get_current_user, get_current_user_optional
from backend.app.serializers import serialize_listing_card, serialize_offer
from backend.app.utils import haversine_km

router = APIRouter(tags=["AI & Flagship Features"])

DEFAULT_LAT = 26.9124
DEFAULT_LNG = 75.7873


# ------------------ FIND AI ASSISTANT ------------------
class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1200)
    conversation_id: Optional[int] = None
    lat: float = DEFAULT_LAT
    lng: float = DEFAULT_LNG


@router.post("/ai/chat")
async def ai_chat(
    payload: AIChatRequest,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    conv = None
    if payload.conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == payload.conversation_id).first()
    if not conv:
        conv = Conversation(
            user_id=user.id if user else None,
            title=payload.message[:64],
        )
        db.add(conv)
        db.flush()

    db.add(Message(conversation_id=conv.id, role="user", content=payload.message))
    db.flush()

    listings = db.query(Listing).filter(Listing.approval_status == "approved").all()
    candidates = [serialize_listing_card(db, x, payload.lat, payload.lng) for x in listings]
    emb_map = {e.listing_id: e.vector_json for e in db.query(Embedding).all()}

    result = await run_rag_assistant(payload.message, candidates, emb_map, payload.lat, payload.lng)

    db.add(
        Message(
            conversation_id=conv.id,
            role="assistant",
            content=result["reply"],
            metadata_json={
                "intent": result["intent"],
                "recommendations": [r["slug"] for r in result["recommendations"]],
                "budget_breakdown": result["budget_breakdown"],
                "follow_up_questions": result["follow_up_questions"],
                "provider_used": result["provider_used"],
            },
        )
    )
    conv.updated_at = datetime.utcnow()
    db.commit()

    return {"conversation_id": conv.id, **result}


@router.get("/ai/conversations")
def list_conversations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    convs = db.query(Conversation).filter(Conversation.user_id == user.id).order_by(Conversation.updated_at.desc()).limit(30).all()
    return [
        {
            "id": c.id,
            "title": c.title,
            "is_saved": c.is_saved,
            "updated_at": c.updated_at.isoformat() if c.updated_at else None,
            "message_count": len(c.messages),
        }
        for c in convs
    ]


@router.get("/ai/conversations/{conv_id}")
def get_conversation(conv_id: int, db: Session = Depends(get_db), user: Optional[User] = Depends(get_current_user_optional)):
    conv = db.query(Conversation).filter(Conversation.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if conv.user_id and (not user or (conv.user_id != user.id and user.role_name not in ("admin", "super_admin"))):
        raise HTTPException(status_code=403, detail="Access denied.")
    return {
        "id": conv.id,
        "title": conv.title,
        "is_saved": conv.is_saved,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "metadata": m.metadata_json or {},
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in sorted(conv.messages, key=lambda x: x.id)
        ],
    }


@router.post("/ai/conversations/{conv_id}/save")
def toggle_save_conversation(conv_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    conv = db.query(Conversation).filter(Conversation.id == conv_id, Conversation.user_id == user.id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    conv.is_saved = not conv.is_saved
    db.commit()
    return {"id": conv.id, "is_saved": conv.is_saved}


# ------------------ FIND MY DEAL (REVERSE MARKETPLACE + AI NEGOTIATOR) ------------------
class DealRequestCreate(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    category_slug: str = "party-venues"
    area_name: str = "Jaipur"
    budget_max: int = Field(..., ge=100, le=1000000)
    confidential_max_limit: Optional[int] = None
    target_date: Optional[date] = None
    people_count: int = Field(2, ge=1, le=500)
    requirements: str = ""


class NegotiateIn(BaseModel):
    proposed_price: int = Field(..., ge=50)
    message: Optional[str] = "Would you consider this budget?"


@router.post("/deal-requests", status_code=201)
def create_deal_request(
    payload: DealRequestCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    ref = f"DR-{secrets.token_hex(3).upper()}"
    dr = DealRequest(
        request_ref=ref,
        user_id=user.id,
        title=payload.title.strip(),
        category_slug=payload.category_slug,
        area_name=payload.area_name,
        budget_max=payload.budget_max,
        confidential_max_limit=payload.confidential_max_limit,
        target_date=payload.target_date,
        people_count=payload.people_count,
        requirements=payload.requirements,
        status="open",
        contact_revealed=False,
    )
    db.add(dr)
    db.flush()

    # Auto-seed 1 illustrative demo merchant offer so customers can immediately test compare & negotiate
    matching = (
        db.query(Listing)
        .join(Category, Listing.category_id == Category.id)
        .filter(Category.slug == payload.category_slug, Listing.approval_status == "approved")
        .first()
    )
    if matching:
        demo_merchant = db.query(User).filter(User.role_name == "merchant").first()
        if demo_merchant:
            db.add(
                MerchantOffer(
                    deal_request_id=dr.id,
                    merchant_user_id=demo_merchant.id,
                    listing_id=matching.id,
                    offered_price=int(round(payload.budget_max * 1.05 / 50) * 50),
                    confidential_min_limit=int(round(payload.budget_max * 0.85 / 50) * 50),
                    included_services=f"Package tailored for {payload.people_count} guests at {matching.title} ({matching.area_name}). Includes basic setup & assistance.",
                    terms="Demo merchant response for workflow preview. Valid for 48 hours.",
                    availability_note="Available on requested date (demo)",
                    expires_at=datetime.utcnow() + timedelta(hours=48),
                    status="submitted",
                )
            )
    db.commit()
    db.refresh(dr)
    return _serialize_deal_request(db, dr, include_private=True)


def _serialize_deal_request(db: Session, dr: DealRequest, include_private: bool = False) -> dict:
    offers_out = []
    for o in dr.offers:
        msgs = db.query(NegotiationMessage).filter(NegotiationMessage.merchant_offer_id == o.id).order_by(NegotiationMessage.id).all()
        offers_out.append(
            {
                "id": o.id,
                "listing_id": o.listing_id,
                "listing_title": o.listing.title if o.listing else "Jaipur Partner Business",
                "listing_slug": o.listing.slug if o.listing else "",
                "area_name": o.listing.area_name if o.listing else "Jaipur",
                "offered_price": o.offered_price,
                "included_services": o.included_services,
                "terms": o.terms,
                "availability_note": o.availability_note,
                "expires_at": o.expires_at.isoformat() if o.expires_at else None,
                "status": o.status,
                "negotiations": [
                    {"id": m.id, "sender_role": m.sender_role, "proposed_price": m.proposed_price, "message": m.message, "created_at": m.created_at.isoformat()}
                    for m in msgs
                ],
            }
        )
    data = {
        "id": dr.id,
        "request_ref": dr.request_ref,
        "title": dr.title,
        "category_slug": dr.category_slug,
        "area_name": dr.area_name,
        "budget_max": dr.budget_max,
        "target_date": dr.target_date.isoformat() if dr.target_date else None,
        "people_count": dr.people_count,
        "requirements": dr.requirements,
        "status": dr.status,
        "contact_revealed": dr.contact_revealed,
        "created_at": dr.created_at.isoformat() if dr.created_at else None,
        "offers": offers_out,
    }
    if include_private:
        data["has_confidential_limit"] = dr.confidential_max_limit is not None
    return data


@router.get("/deal-requests/mine")
def my_deal_requests(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = db.query(DealRequest).filter(DealRequest.user_id == user.id).order_by(DealRequest.created_at.desc()).all()
    return [_serialize_deal_request(db, r, include_private=True) for r in rows]


@router.get("/deal-requests/public-preview")
def public_deal_requests(db: Session = Depends(get_db)):
    rows = db.query(DealRequest).order_by(DealRequest.created_at.desc()).limit(10).all()
    return [
        {
            "id": r.id,
            "request_ref": r.request_ref,
            "title": r.title,
            "category_slug": r.category_slug,
            "area_name": r.area_name,
            "budget_max": r.budget_max,
            "people_count": r.people_count,
            "status": r.status,
            "offers_count": len(r.offers),
        }
        for r in rows
    ]


@router.post("/merchant-offers/{offer_id}/action")
def customer_offer_action(
    offer_id: int,
    action: str = Query(..., pattern="^(shortlist|accept|reject)$"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    offer = db.query(MerchantOffer).filter(MerchantOffer.id == offer_id).first()
    if not offer or offer.deal_request.user_id != user.id:
        raise HTTPException(status_code=404, detail="Offer not found.")
    if action == "shortlist":
        offer.status = "shortlisted"
    elif action == "reject":
        offer.status = "rejected"
    elif action == "accept":
        offer.status = "accepted"
        offer.deal_request.status = "accepted"
        offer.deal_request.contact_revealed = True
        db.add(
            Notification(
                user_id=user.id,
                title=f"Deal Accepted: {offer.deal_request.request_ref}",
                message=f"Offer of ₹{offer.offered_price} accepted. Contact details are now unlocked for both parties.",
                type="deal",
                action_url="/find-my-deal",
            )
        )
    db.commit()
    return {"id": offer.id, "status": offer.status, "contact_revealed": offer.deal_request.contact_revealed}


@router.post("/merchant-offers/{offer_id}/negotiate")
def ai_negotiate(
    offer_id: int,
    payload: NegotiateIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    offer = db.query(MerchantOffer).filter(MerchantOffer.id == offer_id).first()
    if not offer or offer.deal_request.user_id != user.id:
        raise HTTPException(status_code=404, detail="Offer not found.")
    dr = offer.deal_request
    offer.status = "negotiating"
    db.add(
        NegotiationMessage(
            merchant_offer_id=offer.id,
            sender_role="customer",
            proposed_price=payload.proposed_price,
            message=payload.message or f"Counter-offer: ₹{payload.proposed_price}",
        )
    )
    ai_res = compute_bounded_counter_offer(
        merchant_listed_price=offer.offered_price,
        customer_proposed_price=payload.proposed_price,
        customer_confidential_max=dr.confidential_max_limit,
        merchant_confidential_min=offer.confidential_min_limit,
    )
    db.add(
        NegotiationMessage(
            merchant_offer_id=offer.id,
            sender_role="ai_negotiator",
            proposed_price=ai_res["suggested_price"],
            message=ai_res["message"],
        )
    )
    db.commit()
    return ai_res


@router.post("/merchant-offers/{offer_id}/confirm-price")
def confirm_negotiated_price(
    offer_id: int,
    agreed_price: int = Query(..., ge=50),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    offer = db.query(MerchantOffer).filter(MerchantOffer.id == offer_id).first()
    if not offer or offer.deal_request.user_id != user.id:
        raise HTTPException(status_code=404, detail="Offer not found.")
    offer.offered_price = agreed_price
    offer.status = "accepted"
    offer.deal_request.status = "accepted"
    offer.deal_request.contact_revealed = True
    db.commit()
    return {"id": offer.id, "agreed_price": agreed_price, "status": "accepted"}


# ------------------ AI TRIP & DAY PLANNER ------------------
class TripGenerateRequest(BaseModel):
    title: Optional[str] = None
    destination: str = "Jaipur"
    start_location: str = "Sindhi Camp, Jaipur"
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    days_count: int = Field(2, ge=1, le=7)
    people_count: int = Field(2, ge=1, le=20)
    budget_total: int = Field(6000, ge=200, le=500000)
    transport_pref: str = "cab_auto"
    stay_pref: str = "mid_range"
    interests: list[str] = []


class TripUpdateItemsRequest(BaseModel):
    items: list[dict]


@router.post("/trips/generate", status_code=201)
def generate_trip(
    payload: TripGenerateRequest,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    listings = db.query(Listing).filter(Listing.approval_status == "approved").all()
    serialized = [serialize_listing_card(db, x) for x in listings]
    plan = generate_day_wise_itinerary(
        serialized,
        days_count=payload.days_count,
        people_count=payload.people_count,
        budget_total=payload.budget_total,
        interests=payload.interests,
        stay_pref=payload.stay_pref,
        transport_pref=payload.transport_pref,
    )
    trip = Trip(
        user_id=user.id if user else None,
        share_token=secrets.token_urlsafe(8),
        title=payload.title or f"{payload.days_count}-Day {payload.destination} Plan",
        destination=payload.destination,
        start_location=payload.start_location,
        start_date=payload.start_date,
        end_date=payload.end_date,
        days_count=payload.days_count,
        people_count=payload.people_count,
        budget_total=payload.budget_total,
        estimated_cost=plan["estimated_cost"],
        transport_pref=payload.transport_pref,
        stay_pref=payload.stay_pref,
        interests_json=payload.interests,
    )
    db.add(trip)
    db.flush()
    for it in plan["items"]:
        db.add(ItineraryItem(trip_id=trip.id, **it))
    db.commit()
    db.refresh(trip)
    return _serialize_trip(db, trip)


def _serialize_trip(db: Session, trip: Trip) -> dict:
    items = sorted(trip.items, key=lambda x: (x.day_number, x.sort_order))
    total_dist = sum(i.travel_distance_km or 0 for i in items)
    return {
        "id": trip.id,
        "share_token": trip.share_token,
        "title": trip.title,
        "destination": trip.destination,
        "start_location": trip.start_location,
        "start_date": trip.start_date.isoformat() if trip.start_date else None,
        "end_date": trip.end_date.isoformat() if trip.end_date else None,
        "days_count": trip.days_count,
        "people_count": trip.people_count,
        "budget_total": trip.budget_total,
        "estimated_cost": trip.estimated_cost,
        "remaining_budget": trip.budget_total - trip.estimated_cost,
        "total_distance_km": round(total_dist, 2),
        "transport_pref": trip.transport_pref,
        "stay_pref": trip.stay_pref,
        "interests": trip.interests_json or [],
        "items": [
            {
                "id": i.id,
                "day_number": i.day_number,
                "sort_order": i.sort_order,
                "slot_label": i.slot_label,
                "start_time": i.start_time,
                "duration_mins": i.duration_mins,
                "listing_id": i.listing_id,
                "listing_slug": i.listing.slug if i.listing else None,
                "area_name": i.listing.area_name if i.listing else trip.destination,
                "latitude": i.listing.latitude if i.listing else None,
                "longitude": i.listing.longitude if i.listing else None,
                "image": (
                    sorted(i.listing.images, key=lambda x: (0 if x.is_primary else 1, x.display_order))[0].image_url
                    if i.listing and i.listing.images
                    else "/images/placeholder-jaipur.svg"
                ),
                "title": i.title,
                "notes": i.notes,
                "estimated_cost": i.estimated_cost,
                "travel_distance_km": i.travel_distance_km,
            }
            for i in items
        ],
    }


@router.get("/trips/mine")
def my_trips(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    trips = db.query(Trip).filter(Trip.user_id == user.id).order_by(Trip.created_at.desc()).all()
    return [_serialize_trip(db, t) for t in trips]


@router.get("/trips/{trip_ref}")
def get_trip(trip_ref: str, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.id == int(trip_ref)).first() if trip_ref.isdigit() else db.query(Trip).filter(Trip.share_token == trip_ref).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    return _serialize_trip(db, trip)


@router.put("/trips/{trip_id}/items")
def update_trip_items(trip_id: int, payload: TripUpdateItemsRequest, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.id == trip_id).first()
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    db.query(ItineraryItem).filter(ItineraryItem.trip_id == trip.id).delete()
    total = 0
    for idx, it in enumerate(payload.items):
        cost = int(it.get("estimated_cost") or 0)
        total += cost
        db.add(
            ItineraryItem(
                trip_id=trip.id,
                listing_id=it.get("listing_id"),
                day_number=int(it.get("day_number") or 1),
                sort_order=idx + 1,
                slot_label=it.get("slot_label") or "Activity",
                start_time=it.get("start_time") or "10:00",
                duration_mins=int(it.get("duration_mins") or 90),
                title=it.get("title") or "Jaipur Stop",
                notes=it.get("notes") or "",
                estimated_cost=cost,
                travel_distance_km=float(it.get("travel_distance_km") or 0.0),
            )
        )
    trip.estimated_cost = total
    db.commit()
    db.refresh(trip)
    return _serialize_trip(db, trip)


# ------------------ SURPRISE ME ------------------
@router.get("/flagship/surprise-me")
def surprise_me(
    mood: str = "friends-hangout",
    budget: int = 1000,
    people: int = 2,
    available_mins: int = 180,
    lat: float = DEFAULT_LAT,
    lng: float = DEFAULT_LNG,
    db: Session = Depends(get_db),
):
    listings = db.query(Listing).filter(Listing.approval_status == "approved").all()
    cards = [serialize_listing_card(db, x, lat, lng) for x in listings]
    scored = []
    per_person = max(100, budget / max(1, people))
    for c in cards:
        score = c["rating"]
        if mood.lower() in [m.lower() for m in c["mood_tags"]]:
            score += 4.0
        if c["price_min"] <= per_person:
            score += 3.0
        if c["visiting_duration_mins"] <= available_mins:
            score += 1.5
        if c["is_hidden_gem"]:
            score += 1.2
        scored.append((score, c))
    scored.sort(key=lambda x: -x[0])
    import random
    top_pool = [c for _, c in scored[:12]]
    picks = random.sample(top_pool, min(3, len(top_pool))) if len(top_pool) > 3 else top_pool
    est = sum(p["price_min"] * people for p in picks[:2])
    return {
        "mood": mood,
        "budget": budget,
        "people": people,
        "estimated_experience_cost": est,
        "picks": picks,
    }


# ------------------ MEET HALFWAY ------------------
class MeetHalfwayRequest(BaseModel):
    title: str = "Friends Jaipur Meetup"
    category_slug: str = "cafes"
    participants: list[dict]  # [{name, area, lat, lng}]


class VoteRequest(BaseModel):
    listing_id: int
    voter_name: str


@router.post("/flagship/meet-halfway", status_code=201)
def create_meet_halfway(
    payload: MeetHalfwayRequest,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    if not payload.participants:
        raise HTTPException(status_code=400, detail="Add at least 2 participants with locations.")
    mid_lat = sum(float(p["lat"]) for p in payload.participants) / len(payload.participants)
    mid_lng = sum(float(p["lng"]) for p in payload.participants) / len(payload.participants)

    gp = GroupPlan(
        share_token=secrets.token_urlsafe(6),
        creator_id=user.id if user else None,
        title=payload.title,
        category_slug=payload.category_slug,
        participants_json=payload.participants,
        midpoint_lat=round(mid_lat, 6),
        midpoint_lng=round(mid_lng, 6),
    )
    db.add(gp)
    db.commit()
    db.refresh(gp)
    return _serialize_meet_halfway(db, gp)


def _serialize_meet_halfway(db: Session, gp: GroupPlan) -> dict:
    q = db.query(Listing).filter(Listing.approval_status == "approved")
    if gp.category_slug and gp.category_slug != "all":
        q = q.join(Category).filter(Category.slug == gp.category_slug)
    candidates = q.all() or db.query(Listing).filter(Listing.approval_status == "approved").all()
    ranked = []
    for c in candidates:
        d = haversine_km(gp.midpoint_lat, gp.midpoint_lng, c.latitude, c.longitude)
        card = serialize_listing_card(db, c, gp.midpoint_lat, gp.midpoint_lng)
        card["participant_distances"] = [
            {
                "name": p["name"],
                "km": haversine_km(float(p["lat"]), float(p["lng"]), c.latitude, c.longitude),
                "est_mins": max(5, int(round(haversine_km(float(p["lat"]), float(p["lng"]), c.latitude, c.longitude) * 3.1))),
            }
            for p in (gp.participants_json or [])
        ]
        votes = db.query(GroupVote).filter(GroupVote.group_plan_id == gp.id, GroupVote.listing_id == c.id).all()
        card["votes_count"] = len(votes)
        card["voters"] = [v.voter_name for v in votes]
        ranked.append((d, card))
    ranked.sort(key=lambda x: x[0])
    return {
        "id": gp.id,
        "share_token": gp.share_token,
        "title": gp.title,
        "category_slug": gp.category_slug,
        "participants": gp.participants_json,
        "midpoint": {"lat": gp.midpoint_lat, "lng": gp.midpoint_lng},
        "suggestions": [r[1] for r in ranked[:6]],
    }


@router.get("/flagship/meet-halfway/{token}")
def get_meet_halfway(token: str, db: Session = Depends(get_db)):
    gp = db.query(GroupPlan).filter(GroupPlan.share_token == token).first()
    if not gp:
        raise HTTPException(status_code=404, detail="Group plan not found.")
    return _serialize_meet_halfway(db, gp)


@router.post("/flagship/meet-halfway/{token}/vote")
def vote_meet_halfway(token: str, payload: VoteRequest, db: Session = Depends(get_db)):
    gp = db.query(GroupPlan).filter(GroupPlan.share_token == token).first()
    if not gp:
        raise HTTPException(status_code=404, detail="Group plan not found.")
    db.add(GroupVote(group_plan_id=gp.id, listing_id=payload.listing_id, voter_name=payload.voter_name))
    db.commit()
    return _serialize_meet_halfway(db, gp)


# ------------------ REAL COST CALCULATOR ------------------
class CostCalcRequest(BaseModel):
    base_price: int = Field(..., ge=0)
    people: int = Field(1, ge=1, le=100)
    distance_km: float = Field(5.0, ge=0, le=500)
    transport_mode: str = "auto"  # bike | auto | cab | transit | walk | drive
    tax_percent: float = 5.0
    service_charge: int = 29
    discount_amount: int = 0
    include_return: bool = True


@router.post("/flagship/real-cost")
def real_cost_calc(payload: CostCalcRequest):
    rate_map = {"bike": 8, "auto": 12.5, "cab": 18, "transit": 4, "walk": 0, "drive": 7.5}
    one_way = 0 if payload.transport_mode == "walk" else int(round(max(20, 20 + payload.distance_km * rate_map.get(payload.transport_mode, 12))))
    if payload.transport_mode == "transit":
        one_way = min(50, max(10, int(round(payload.distance_km * 4)))) * payload.people
    transport_total = one_way * (2 if payload.include_return else 1)
    subtotal = payload.base_price * payload.people
    taxes = int(round(subtotal * (payload.tax_percent / 100.0)))
    total = max(0, subtotal + taxes + payload.service_charge + transport_total - payload.discount_amount)
    return {
        "subtotal": subtotal,
        "taxes": taxes,
        "service_charge": payload.service_charge,
        "transport_one_way": one_way,
        "transport_total": transport_total,
        "discount": payload.discount_amount,
        "total_estimated_cost": total,
        "per_person_cost": int(round(total / payload.people)),
        "note": "Approximate cost estimate. Confirm live ride fares and venue taxes before booking.",
    }


# ------------------ TIMEFIT ------------------
@router.get("/flagship/timefit")
def timefit(
    available_mins: int = Query(120, ge=30, le=720),
    category: Optional[str] = None,
    lat: float = DEFAULT_LAT,
    lng: float = DEFAULT_LNG,
    db: Session = Depends(get_db),
):
    q = db.query(Listing).filter(Listing.approval_status == "approved")
    if category:
        q = q.join(Category).filter(Category.slug == category)
    rows = q.all()
    fits = []
    for r in rows:
        dist = haversine_km(lat, lng, r.latitude, r.longitude)
        travel_round_trip = max(10, int(round(dist * 3.2 * 2)))
        visit_mins = r.visiting_duration_mins or 60
        buffer_mins = 15
        total_needed = travel_round_trip + visit_mins + buffer_mins
        if total_needed <= available_mins:
            card = serialize_listing_card(db, r, lat, lng)
            card.update(
                {
                    "travel_round_trip_mins": travel_round_trip,
                    "suggested_stay_mins": visit_mins,
                    "buffer_mins": buffer_mins,
                    "total_time_needed_mins": total_needed,
                    "slack_mins": available_mins - total_needed,
                }
            )
            fits.append(card)
    fits.sort(key=lambda x: (-x["rating"], x["total_time_needed_mins"]))
    return {"available_mins": available_mins, "items": fits[:18]}


# ------------------ CITY PULSE ------------------
@router.get("/flagship/city-pulse")
def city_pulse(db: Session = Depends(get_db)):
    events = db.query(Listing).join(Category).filter(Category.slug.in_(["events", "nightlife", "gaming-zones"])).limit(10).all()
    fresh = db.query(Listing).filter(Listing.approval_status == "approved").order_by(Listing.freshness_updated_at.desc()).limit(10).all()
    deals = db.query(Offer).filter(Offer.is_active == True).limit(10).all()
    popular = db.query(Listing).filter(Listing.is_trending == True).limit(10).all()
    last_min_stays = db.query(Listing).join(Category).filter(Category.slug.in_(["hotels", "resorts", "villas"])).limit(8).all()

    def pulse_item(l: Listing, pulse_type: str, badge: str):
        card = serialize_listing_card(db, l)
        return {**card, "pulse_type": pulse_type, "pulse_badge": badge}

    markers = (
        [pulse_item(l, "event", "Event / Happening") for l in events]
        + [pulse_item(l, "popular", "Popular Now") for l in popular]
        + [pulse_item(l, "stay", "Last-Minute Stay (Demo)") for l in last_min_stays]
        + [pulse_item(l, "new", "Recently Updated") for l in fresh[:6]]
    )
    # Deduplicate by id
    seen = set()
    unique_markers = []
    for m in markers:
        if m["id"] not in seen:
            seen.add(m["id"])
            unique_markers.append(m)

    return {
        "city": "Jaipur",
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "freshness_note": "Availability & last-minute tags reflect merchant-confirmed or demonstration seed timestamps.",
        "markers": unique_markers,
        "active_deals": [serialize_offer(db, o) for o in deals],
    }


# ------------------ SNAP AND FIND ------------------
@router.post("/flagship/snap-and-find")
async def snap_and_find(
    file: Optional[UploadFile] = File(default=None),
    caption: str = Form(default=""),
    db: Session = Depends(get_db),
):
    filename = file.filename if file else ""
    listings = db.query(Listing).filter(Listing.approval_status == "approved").all()
    serialized = [serialize_listing_card(db, x) for x in listings]
    return match_snap_query(filename, caption, serialized)


# ------------------ OFFLINE PRODUCT FINDER ------------------
@router.get("/flagship/product-finder")
def product_finder(q: str = Query(""), db: Session = Depends(get_db)):
    term = f"%{q.strip()}%"
    pq = db.query(Product).filter(Product.is_active == True)
    if q.strip():
        pq = pq.filter(
            Product.name.ilike(term) | Product.brand.ilike(term) | Product.category_label.ilike(term) | Product.description.ilike(term)
        )
    products = pq.limit(40).all()
    results = []
    for p in products:
        listing = db.query(Listing).filter(Listing.id == p.listing_id).first()
        if not listing:
            continue
        results.append(
            {
                "id": p.id,
                "name": p.name,
                "brand": p.brand,
                "category_label": p.category_label,
                "price": p.price,
                "mrp": p.mrp,
                "description": p.description,
                "quantity_available": p.inventory.quantity_available if p.inventory else 0,
                "stock_status": p.inventory.stock_status if p.inventory else "confirm_with_store",
                "last_confirmed_at": p.inventory.last_confirmed_at.isoformat() if p.inventory and p.inventory.last_confirmed_at else None,
                "store": {
                    "id": listing.id,
                    "title": listing.title,
                    "slug": listing.slug,
                    "area_name": listing.area_name,
                    "address": listing.address,
                    "latitude": listing.latitude,
                    "longitude": listing.longitude,
                    "phone": listing.phone,
                    "data_source": listing.data_source,
                },
            }
        )
    return {"items": results, "total": len(results)}


class StockRequestCreate(BaseModel):
    listing_id: int
    product_id: Optional[int] = None
    product_query: str
    request_type: str = "stock_check"  # stock_check | reserve_pickup
    customer_note: Optional[str] = ""


@router.post("/flagship/stock-requests", status_code=201)
def create_stock_request(
    payload: StockRequestCreate,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    sr = StockRequest(
        user_id=user.id if user else None,
        listing_id=payload.listing_id,
        product_id=payload.product_id,
        product_query=payload.product_query,
        request_type=payload.request_type,
        customer_note=payload.customer_note,
        status="pending",
    )
    db.add(sr)
    db.commit()
    return {
        "id": sr.id,
        "status": sr.status,
        "message": "Request sent to local store (demo workflow). You'll be notified once the merchant confirms stock/pickup.",
    }
