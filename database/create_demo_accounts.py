"""
Find Everything — Secure Local Demo Account Creator.
Creates local Customer, Merchant, and Admin demo accounts ONLY when run explicitly.
Does NOT run automatically in production deployments.
"""
import os
import secrets
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from backend.app.database import Base, SessionLocal, engine
from backend.app.models import BusinessOwner, Notification, Profile, Role, User
from backend.app.security import hash_password


def ensure_roles(db):
    for role_name, desc in [
        ("customer", "Standard explorer account"),
        ("merchant", "Business owner account"),
        ("admin", "Platform administrator (not self-registerable)"),
        ("super_admin", "Super administrator"),
    ]:
        if not db.query(Role).filter(Role.name == role_name).first():
            db.add(Role(name=role_name, description=desc))
    db.commit()


def create_or_update(db, email, full_name, role, password, phone=None):
    u = db.query(User).filter(User.email == email).first()
    if u:
        return u, False
    u = User(
        email=email,
        full_name=full_name,
        role_name=role,
        password_hash=hash_password(password),
        phone=phone,
        is_email_verified=True,
        auth_provider="email",
    )
    db.add(u)
    db.flush()
    db.add(Profile(user_id=u.id, city="Jaipur", preferred_area="C-Scheme"))
    if role == "merchant":
        db.add(BusinessOwner(user_id=u.id, support_email=email, support_phone=phone))
    db.add(
        Notification(
            user_id=u.id,
            title="Welcome to Find Everything (Local Demo)",
            message=f"Signed in as local demo {role}. No real transactions are processed.",
            type="info",
            action_url="/dashboard" if role == "customer" else ("/merchant" if role == "merchant" else "/admin"),
        )
    )
    db.commit()
    return u, True


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        ensure_roles(db)
        env_pass = os.getenv("DEMO_LOCAL_PASSWORD")
        cust_pw = env_pass or "DemoUser@2026"
        merch_pw = env_pass or "DemoMerchant@2026"
        admin_pw = os.getenv("DEMO_ADMIN_PASSWORD") or f"Admin@{secrets.token_hex(4)}"

        _, c_new = create_or_update(db, "customer@findeverything.demo", "Aarav Sharma (Demo)", "customer", cust_pw, "9829000101")
        _, m_new = create_or_update(db, "merchant@findeverything.demo", "Meera Rathore (Demo Merchant)", "merchant", merch_pw, "9829000102")
        _, a_new = create_or_update(db, "admin@findeverything.demo", "Platform Admin (Local)", "admin", admin_pw, "9829000103")

        print("=== Find Everything Local Demo Accounts ===")
        print(f"Customer ({'created' if c_new else 'exists'}): customer@findeverything.demo / {cust_pw if c_new else '(existing password)'}")
        print(f"Merchant ({'created' if m_new else 'exists'}): merchant@findeverything.demo / {merch_pw if m_new else '(existing password)'}")
        print(f"Admin    ({'created' if a_new else 'exists'}): admin@findeverything.demo / {admin_pw if a_new else '(existing password)'}")
        print("Note: Only for local development. Admin registration is disabled publicly.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
