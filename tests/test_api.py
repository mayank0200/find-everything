"""
Automated end-to-end API tests for Find Everything.
Covers: health, catalog (30 non-medical categories, 100+ Jaipur listings),
Hinglish search, healthcare exclusion guardrail, customer auth, booking +
sandbox payment + idempotency + cancellation, merchant wizard + dashboard,
Find AI RAG chat, Trip Planner, Find My Deal + AI Negotiator, Real Cost,
TimeFit, Meet Halfway, Product Finder, and RBAC protection on Admin endpoints.
"""
from datetime import date, timedelta
import secrets
import sys
from pathlib import Path
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.app.main import app

client = TestClient(app)


def test_health_and_seeded_catalog():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert data["listings_seeded"] >= 100

    cats = client.get("/api/v1/categories")
    assert cats.status_code == 200
    cat_list = cats.json()
    assert len(cat_list) == 30
    slugs = [c["slug"] for c in cat_list]
    for banned in ("hospital", "pharmacy", "doctor", "ambulance", "medical", "healthcare"):
        assert banned not in slugs


def test_homepage_and_jaipur_destinations():
    r = client.get("/api/v1/homepage")
    assert r.status_code == 200
    d = r.json()
    assert len(d["tourist_places"]) >= 16
    assert len(d["weekend_getaways"]) == 10
    assert len(d["live_deals"]) >= 4


def test_hinglish_search_and_healthcare_guardrail():
    r = client.get("/api/v1/listings?q=Jaipur%20mein%20500%20ke%20andar%20best%20cafe")
    assert r.status_code == 200
    body = r.json()
    assert body["parsed_intent"]["budget_max"] == 500
    assert "cafes" in body["parsed_intent"]["categories"]
    assert body["total"] > 0

    blocked = client.get("/api/v1/listings?q=nearest%20hospital%20and%20ambulance")
    assert blocked.status_code == 200
    assert blocked.json()["parsed_intent"]["is_healthcare_excluded"] is True
    assert blocked.json()["total"] == 0


def test_find_ai_rag_grounded():
    r = client.post(
        "/api/v1/ai/chat",
        json={"message": "I have ₹1500, plan an evening in Jaipur for two people"},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["budget_breakdown"] is not None
    assert data["budget_breakdown"]["budget_total"] == 1500
    assert len(data["recommendations"]) > 0


def test_full_customer_booking_payment_and_cancel_flow():
    email = f"cust_{secrets.token_hex(4)}@example.com"
    reg = client.post(
        "/api/v1/auth/register/customer",
        json={"full_name": "Test Explorer", "email": email, "password": "Password@123", "city": "Jaipur"},
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Verify customer CANNOT access admin overview
    admin_check = client.get("/api/v1/admin/overview", headers=headers)
    assert admin_check.status_code == 403

    # Fetch a bookable cafe listing
    listings = client.get("/api/v1/listings?category=cafes&limit=5").json()["items"]
    assert len(listings) > 0
    listing = listings[0]

    # Create booking with coupon
    idem_key = f"idem-{secrets.token_hex(6)}"
    b_res = client.post(
        "/api/v1/bookings",
        headers=headers,
        json={
            "listing_id": listing["id"],
            "booking_type": "table",
            "booking_date": (date.today() + timedelta(days=1)).isoformat(),
            "time_slot": "19:00",
            "guests": 2,
            "coupon_code": "JAIPUR100",
            "idempotency_key": idem_key,
        },
    )
    assert b_res.status_code == 201
    booking = b_res.json()
    assert booking["status"] == "pending"
    assert booking["is_demo_sandbox"] is True

    # Idempotency check returns same booking
    b_dup = client.post(
        "/api/v1/bookings",
        headers=headers,
        json={
            "listing_id": listing["id"],
            "booking_type": "table",
            "booking_date": (date.today() + timedelta(days=1)).isoformat(),
            "time_slot": "19:00",
            "guests": 2,
            "idempotency_key": idem_key,
        },
    )
    assert b_dup.json()["id"] == booking["id"]

    # Create & verify sandbox payment
    p_ord = client.post(f"/api/v1/payments/create-order?booking_id={booking['id']}", headers=headers)
    assert p_ord.status_code == 200
    assert p_ord.json()["sandbox_mode"] is True

    p_ver = client.post(
        "/api/v1/payments/verify",
        headers=headers,
        json={
            "booking_id": booking["id"],
            "provider_order_id": p_ord.json()["order_id"],
            "provider_payment_id": "pay_test_12345",
            "provider_signature": "sandbox_sig",
        },
    )
    assert p_ver.status_code == 200
    assert p_ver.json()["booking"]["status"] == "confirmed"

    # Cancel booking
    c_res = client.post(f"/api/v1/bookings/{booking['id']}/cancel", headers=headers, json={"reason": "Test cleanup"})
    assert c_res.status_code == 200
    assert c_res.json()["status"] == "cancelled"

    # Wishlist toggle
    wl = client.post(f"/api/v1/customer/wishlist/{listing['id']}/toggle", headers=headers)
    assert wl.status_code == 200
    assert wl.json()["wishlisted"] is True


def test_merchant_wizard_and_deal_negotiation():
    email = f"merch_{secrets.token_hex(4)}@example.com"
    reg = client.post(
        "/api/v1/auth/register/merchant",
        json={"full_name": "Demo Owner", "email": email, "password": "Password@123", "city": "Jaipur"},
    )
    assert reg.status_code == 201
    m_headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    wiz = client.post(
        "/api/v1/merchant/businesses/register-wizard",
        headers=m_headers,
        json={
            "owner_name": "Demo Owner",
            "owner_phone": "9829000999",
            "owner_email": email,
            "legal_name": "Jaipur Ruby Test Cafe Pvt Ltd",
            "display_name": "Ruby Test Cafe",
            "category_slug": "cafes",
            "area_name": "C-Scheme",
            "address": "Test Road, C-Scheme, Jaipur",
            "description": "Test submission from pytest.",
            "price_min": 250,
            "price_max": 600,
        },
    )
    assert wiz.status_code == 201
    assert wiz.json()["verification_status"] == "pending"

    dash = client.get("/api/v1/merchant/dashboard", headers=m_headers)
    assert dash.status_code == 200
    assert "charts" in dash.json()

    # Reverse marketplace + AI negotiator
    dr = client.post(
        "/api/v1/deal-requests",
        headers=m_headers,
        json={
            "title": "Birthday party for 15 people",
            "category_slug": "party-venues",
            "area_name": "Malviya Nagar",
            "budget_max": 8000,
            "confidential_max_limit": 8200,
            "people_count": 15,
            "requirements": "Pool & music",
        },
    )
    assert dr.status_code == 201
    offers = dr.json()["offers"]
    assert len(offers) >= 1

    neg = client.post(
        f"/api/v1/merchant-offers/{offers[0]['id']}/negotiate",
        headers=m_headers,
        json={"proposed_price": 7500, "message": "Can we do 7500?"},
    )
    assert neg.status_code == 200
    assert neg.json()["requires_customer_confirmation"] is True


def test_flagship_endpoints():
    # Trip Planner
    trip = client.post(
        "/api/v1/trips/generate",
        json={"destination": "Jaipur", "days_count": 2, "people_count": 2, "budget_total": 7000, "interests": ["heritage", "cafes"]},
    )
    assert trip.status_code == 201
    assert len(trip.json()["items"]) >= 8

    # Surprise Me
    surp = client.get("/api/v1/flagship/surprise-me?mood=date-night&budget=1500&people=2")
    assert surp.status_code == 200
    assert len(surp.json()["picks"]) >= 1

    # Meet Halfway
    mh = client.post(
        "/api/v1/flagship/meet-halfway",
        json={
            "title": "Friends Meetup",
            "category_slug": "cafes",
            "participants": [
                {"name": "A", "area": "Vaishali Nagar", "lat": 26.9125, "lng": 75.7366},
                {"name": "B", "area": "Malviya Nagar", "lat": 26.8549, "lng": 75.8056},
            ],
        },
    )
    assert mh.status_code == 201
    assert len(mh.json()["suggestions"]) >= 1

    # Real Cost Calculator
    rc = client.post("/api/v1/flagship/real-cost", json={"base_price": 500, "people": 2, "distance_km": 6, "transport_mode": "auto"})
    assert rc.status_code == 200
    assert rc.json()["total_estimated_cost"] > 1000

    # TimeFit
    tf = client.get("/api/v1/flagship/timefit?available_mins=150")
    assert tf.status_code == 200

    # City Pulse
    cp = client.get("/api/v1/flagship/city-pulse")
    assert cp.status_code == 200
    assert len(cp.json()["markers"]) > 0

    # Offline Product Finder
    pf = client.get("/api/v1/flagship/product-finder?q=Lenovo")
    assert pf.status_code == 200
    assert pf.json()["total"] >= 1

    # Compare
    l1 = client.get("/api/v1/listings?limit=2").json()["items"]
    comp = client.get(f"/api/v1/compare?ids={l1[0]['slug']},{l1[1]['slug']}")
    assert comp.status_code == 200
    assert len(comp.json()["items"]) == 2
