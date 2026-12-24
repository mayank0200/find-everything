from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session

from backend.app.config import get_settings
from backend.app.database import get_db
from backend.app.models import BusinessOwner, Notification, Profile, Role, User
from backend.app.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])
settings = get_settings()


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: Optional[str] = Field(None, max_length=20)
    city: str = "Jaipur"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class DemoOtpSendRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)


class DemoOtpVerifyRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=15)
    otp: str = Field(..., min_length=4, max_length=6)
    full_name: Optional[str] = "Jaipur Explorer"


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    city: Optional[str] = None
    preferred_area: Optional[str] = None
    preferences_json: Optional[dict] = None
    privacy_settings_json: Optional[dict] = None
    saved_addresses_json: Optional[list] = None


def _ensure_role(db: Session, role_name: str):
    if not db.query(Role).filter(Role.name == role_name).first():
        db.add(Role(name=role_name, description=f"{role_name.title()} role"))
        db.flush()


def _serialize_user(user: User) -> dict:
    p = user.profile
    return {
        "id": user.id,
        "full_name": user.full_name,
        "email": user.email,
        "phone": user.phone,
        "role": user.role_name,
        "avatar_url": user.avatar_url,
        "is_email_verified": bool(user.is_email_verified),
        "is_phone_verified": bool(user.is_phone_verified),
        "auth_provider": user.auth_provider,
        "created_at": user.created_at.isoformat() if user.created_at else None,
        "profile": {
            "bio": p.bio if p else "",
            "city": p.city if p else "Jaipur",
            "preferred_area": p.preferred_area if p else "",
            "preferences_json": p.preferences_json if p else {},
            "privacy_settings_json": p.privacy_settings_json if p else {"share_location": False, "hide_contact_on_deals": True, "personalized_ai": True},
            "saved_addresses_json": p.saved_addresses_json if p else [],
        },
    }


def _set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="fe_access_token",
        value=token,
        httponly=True,
        samesite="lax",
        secure=(settings.APP_ENV == "production"),
        max_age=settings.JWT_EXPIRE_MINUTES * 60,
    )


@router.post("/register/customer", status_code=status.HTTP_201_CREATED)
def register_customer(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    if payload.phone and db.query(User).filter(User.phone == payload.phone).first():
        raise HTTPException(status_code=400, detail="This phone number is already registered.")

    _ensure_role(db, "customer")
    user = User(
        email=email,
        phone=payload.phone or None,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role_name="customer",
        auth_provider="email",
    )
    db.add(user)
    db.flush()
    db.add(Profile(user_id=user.id, city=payload.city))
    db.add(
        Notification(
            user_id=user.id,
            title="Welcome to Find Everything!",
            message="Discover Jaipur's best cafes, tourist places, deals, and AI trip plans — all in one place.",
            type="welcome",
            action_url="/explore",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role_name, user.email)
    _set_auth_cookie(response, token)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/register/merchant", status_code=status.HTTP_201_CREATED)
def register_merchant(payload: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    _ensure_role(db, "merchant")
    user = User(
        email=email,
        phone=payload.phone or None,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        role_name="merchant",
        auth_provider="email",
    )
    db.add(user)
    db.flush()
    db.add(Profile(user_id=user.id, city=payload.city))
    db.add(BusinessOwner(user_id=user.id, support_email=email, support_phone=payload.phone))
    db.add(
        Notification(
            user_id=user.id,
            title="Business Account Created",
            message="Complete the 9-step business registration wizard to get your business discovered in Jaipur.",
            type="merchant",
            action_url="/list-your-business",
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role_name, user.email)
    _set_auth_cookie(response, token)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/login")
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account has been deactivated.")

    token = create_access_token(user.id, user.role_name, user.email)
    _set_auth_cookie(response, token)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("fe_access_token")
    return {"message": "Logged out successfully."}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


@router.put("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone.strip() or None
    profile = current_user.profile
    if not profile:
        profile = Profile(user_id=current_user.id)
        db.add(profile)
        db.flush()
    if payload.bio is not None:
        profile.bio = payload.bio
    if payload.city is not None:
        profile.city = payload.city
    if payload.preferred_area is not None:
        profile.preferred_area = payload.preferred_area
    if payload.preferences_json is not None:
        profile.preferences_json = payload.preferences_json
    if payload.privacy_settings_json is not None:
        profile.privacy_settings_json = payload.privacy_settings_json
    if payload.saved_addresses_json is not None:
        profile.saved_addresses_json = payload.saved_addresses_json
    current_user.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    return {
        "message": "If an account exists for that email, a password reset link has been queued (demo mode: email provider not configured).",
        "mode": "demo",
    }


@router.post("/verify-email")
def verify_email_demo(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.is_email_verified = True
    db.commit()
    return {"message": "Email marked verified in local sandbox mode.", "is_email_verified": True}


@router.post("/otp/send")
def send_mobile_otp(payload: DemoOtpSendRequest):
    return {
        "message": "OTP generated (DEMO MODE: SMS provider unconfigured — use code 123456 to test).",
        "provider": settings.SMS_OTP_PROVIDER,
        "demo_mode": True,
        "phone": payload.phone,
    }


@router.post("/otp/verify")
def verify_mobile_otp(payload: DemoOtpVerifyRequest, response: Response, db: Session = Depends(get_db)):
    if settings.SMS_OTP_PROVIDER == "demo" and payload.otp != "123456":
        raise HTTPException(status_code=400, detail="Invalid OTP. In demo mode, enter 123456.")
    phone = payload.phone.strip()
    user = db.query(User).filter(User.phone == phone).first()
    if not user:
        _ensure_role(db, "customer")
        user = User(
            email=f"otp_{phone[-6:]}@demo.findeverything.local",
            phone=phone,
            password_hash=hash_password(f"otp-{phone}-demo-unused"),
            full_name=payload.full_name or "Jaipur Explorer",
            role_name="customer",
            is_phone_verified=True,
            auth_provider="otp_demo",
        )
        db.add(user)
        db.flush()
        db.add(Profile(user_id=user.id, city="Jaipur"))
        db.commit()
        db.refresh(user)
    token = create_access_token(user.id, user.role_name, user.email)
    _set_auth_cookie(response, token)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user), "demo_mode": True}


@router.post("/google/demo-status")
def google_oauth_status():
    configured = bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)
    return {
        "configured": configured,
        "message": "Google OAuth is ready." if configured else "Google OAuth client keys are not configured in this local environment. Please continue with Email/Password or Demo OTP.",
    }
