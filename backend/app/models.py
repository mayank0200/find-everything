from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from backend.app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Role(Base):
    __tablename__ = "roles"
    id = Column(Integer, primary_key=True)
    name = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(Text)
    created_at = Column(DateTime, default=utcnow)


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    phone = Column(String(32), unique=True, nullable=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    role_name = Column(String(50), ForeignKey("roles.name"), nullable=False, default="customer")
    avatar_url = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    is_email_verified = Column(Boolean, default=False)
    is_phone_verified = Column(Boolean, default=False)
    auth_provider = Column(String(30), default="email")
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    profile = relationship("Profile", back_populates="user", uselist=False, cascade="all, delete-orphan")


class Profile(Base):
    __tablename__ = "profiles"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    bio = Column(Text, nullable=True)
    city = Column(String(100), default="Jaipur")
    preferred_area = Column(String(120), nullable=True)
    preferences_json = Column(JSON, default=dict)
    privacy_settings_json = Column(
        JSON,
        default=lambda: {"share_location": False, "hide_contact_on_deals": True, "personalized_ai": True},
    )
    saved_addresses_json = Column(JSON, default=list)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="profile")


class City(Base):
    __tablename__ = "cities"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), unique=True, nullable=False)
    slug = Column(String(120), unique=True, nullable=False, index=True)
    state = Column(String(120), nullable=False)
    country = Column(String(80), default="India")
    tagline = Column(Text)
    description = Column(Text)
    hero_image_url = Column(Text)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    distance_from_jaipur_km = Column(Float, default=0)
    is_launch_city = Column(Boolean, default=False)
    is_weekend_getaway = Column(Boolean, default=False)
    best_season = Column(String(120))
    created_at = Column(DateTime, default=utcnow)


class Location(Base):
    __tablename__ = "locations"
    __table_args__ = (UniqueConstraint("city_id", "slug", name="uq_city_location_slug"),)
    id = Column(Integer, primary_key=True)
    city_id = Column(Integer, ForeignKey("cities.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(150), nullable=False)
    slug = Column(String(150), nullable=False, index=True)
    pincode = Column(String(12))
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    description = Column(Text)


class Category(Base):
    __tablename__ = "categories"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), unique=True, nullable=False)
    slug = Column(String(120), unique=True, nullable=False, index=True)
    icon_name = Column(String(60), nullable=False)
    description = Column(Text)
    display_order = Column(Integer, default=0)
    is_featured = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)

    subcategories = relationship("Subcategory", back_populates="category", cascade="all, delete-orphan")


class Subcategory(Base):
    __tablename__ = "subcategories"
    __table_args__ = (UniqueConstraint("category_id", "slug", name="uq_cat_sub_slug"),)
    id = Column(Integer, primary_key=True)
    category_id = Column(Integer, ForeignKey("categories.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(120), nullable=False)
    slug = Column(String(120), nullable=False)

    category = relationship("Category", back_populates="subcategories")


class BusinessOwner(Base):
    __tablename__ = "business_owners"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    business_pan_masked = Column(String(30))
    gst_number = Column(String(30))
    support_email = Column(String(255))
    support_phone = Column(String(32))
    created_at = Column(DateTime, default=utcnow)


class Business(Base):
    __tablename__ = "businesses"
    id = Column(Integer, primary_key=True)
    owner_id = Column(Integer, ForeignKey("business_owners.id", ondelete="CASCADE"), nullable=False)
    legal_name = Column(String(200), nullable=False)
    display_name = Column(String(200), nullable=False)
    slug = Column(String(220), unique=True, nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=True)
    area_name = Column(String(120))
    address = Column(Text, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    phone = Column(String(32))
    email = Column(String(255))
    website = Column(Text)
    description = Column(Text)
    services_pricing_json = Column(JSON, default=list)
    opening_hours_json = Column(JSON, default=list)
    photos_json = Column(JSON, default=list)
    verification_status = Column(String(30), default="pending", index=True)
    subscription_plan = Column(String(30), default="free")
    commission_rate = Column(Float, default=10.0)
    created_at = Column(DateTime, default=utcnow)


class BusinessVerification(Base):
    __tablename__ = "business_verifications"
    id = Column(Integer, primary_key=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    document_type = Column(String(80), nullable=False)
    document_ref = Column(String(255), nullable=False)
    status = Column(String(30), default="pending")
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewer_notes = Column(Text)
    submitted_at = Column(DateTime, default=utcnow)
    reviewed_at = Column(DateTime, nullable=True)


class Amenity(Base):
    __tablename__ = "amenities"
    id = Column(Integer, primary_key=True)
    name = Column(String(100), unique=True, nullable=False)
    slug = Column(String(100), unique=True, nullable=False, index=True)
    icon_name = Column(String(60), default="Check")


class ListingAmenity(Base):
    __tablename__ = "listing_amenities"
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), primary_key=True)
    amenity_id = Column(Integer, ForeignKey("amenities.id", ondelete="CASCADE"), primary_key=True)


class Listing(Base):
    __tablename__ = "listings"
    __table_args__ = (
        Index("idx_listings_cat_city", "category_id", "city_id"),
        Index("idx_listings_coords", "latitude", "longitude"),
    )
    id = Column(Integer, primary_key=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="SET NULL"), nullable=True)
    city_id = Column(Integer, ForeignKey("cities.id"), nullable=False, index=True)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=True)
    category_id = Column(Integer, ForeignKey("categories.id"), nullable=False, index=True)
    subcategory_id = Column(Integer, ForeignKey("subcategories.id"), nullable=True)
    title = Column(String(220), nullable=False, index=True)
    slug = Column(String(240), unique=True, nullable=False, index=True)
    short_description = Column(String(320))
    description = Column(Text)
    listing_type = Column(String(50), nullable=False, default="place")
    area_name = Column(String(120), nullable=False, index=True)
    address = Column(Text, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    price_min = Column(Integer, default=0, index=True)
    price_max = Column(Integer, default=0)
    price_label = Column(String(80))
    price_unit = Column(String(40), default="person")
    rating = Column(Float, default=0.0, index=True)
    review_count = Column(Integer, default=0)
    is_verified = Column(Boolean, default=False)
    data_source = Column(String(30), default="demo")  # verified_info | demo
    approval_status = Column(String(30), default="approved", index=True)
    is_featured = Column(Boolean, default=False)
    is_trending = Column(Boolean, default=False)
    is_hidden_gem = Column(Boolean, default=False)
    is_open_24h = Column(Boolean, default=False)
    instant_booking = Column(Boolean, default=True)
    phone = Column(String(40), nullable=True)
    email = Column(String(255), nullable=True)
    website = Column(Text, nullable=True)
    official_ticket_url = Column(Text, nullable=True)
    opening_time = Column(String(10), default="09:00")
    closing_time = Column(String(10), default="22:00")
    best_time_to_visit = Column(String(120), nullable=True)
    visiting_duration_mins = Column(Integer, default=90)
    entry_fee_text = Column(String(160), nullable=True)
    history_text = Column(Text, nullable=True)
    photography_info = Column(Text, nullable=True)
    mood_tags_json = Column(JSON, default=list)
    collection_tags_json = Column(JSON, default=list)
    faqs_json = Column(JSON, default=list)
    partner_links_json = Column(JSON, default=list)
    view_count = Column(Integer, default=0)
    wishlist_count = Column(Integer, default=0)
    booking_count = Column(Integer, default=0)
    freshness_updated_at = Column(DateTime, default=utcnow)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    images = relationship("ListingImage", back_populates="listing", cascade="all, delete-orphan")
    category = relationship("Category")
    city = relationship("City")


class ListingImage(Base):
    __tablename__ = "listing_images"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    image_url = Column(Text, nullable=False)
    alt_text = Column(String(255))
    is_primary = Column(Boolean, default=False)
    display_order = Column(Integer, default=0)

    listing = relationship("Listing", back_populates="images")


class OpeningHour(Base):
    __tablename__ = "opening_hours"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    day_of_week = Column(Integer, nullable=False)  # 0=Mon..6=Sun
    open_time = Column(String(10))
    close_time = Column(String(10))
    is_closed = Column(Boolean, default=False)


class Menu(Base):
    __tablename__ = "menus"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    description = Column(Text)
    items = relationship("MenuItem", back_populates="menu", cascade="all, delete-orphan")


class MenuItem(Base):
    __tablename__ = "menu_items"
    id = Column(Integer, primary_key=True)
    menu_id = Column(Integer, ForeignKey("menus.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(160), nullable=False)
    description = Column(Text)
    price = Column(Integer, nullable=False)
    is_veg = Column(Boolean, default=True)
    is_bestseller = Column(Boolean, default=False)
    is_available = Column(Boolean, default=True)
    category_label = Column(String(80))
    menu = relationship("Menu", back_populates="items")


class Room(Base):
    __tablename__ = "rooms"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(160), nullable=False)
    description = Column(Text)
    price_per_night = Column(Integer, nullable=False)
    max_guests = Column(Integer, default=2)
    total_units = Column(Integer, default=1)
    amenities_json = Column(JSON, default=list)


class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(180), nullable=False, index=True)
    sku = Column(String(80))
    brand = Column(String(100))
    category_label = Column(String(100))
    price = Column(Integer, nullable=False)
    mrp = Column(Integer, nullable=True)
    description = Column(Text)
    image_url = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    inventory = relationship("Inventory", back_populates="product", uselist=False, cascade="all, delete-orphan")


class Inventory(Base):
    __tablename__ = "inventory"
    id = Column(Integer, primary_key=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), unique=True, nullable=False)
    quantity_available = Column(Integer, default=0)
    stock_status = Column(String(30), default="in_stock")
    last_confirmed_at = Column(DateTime, default=utcnow)
    product = relationship("Product", back_populates="inventory")


class StockRequest(Base):
    __tablename__ = "stock_requests"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="SET NULL"), nullable=True)
    product_query = Column(String(200), nullable=False)
    request_type = Column(String(30), default="stock_check")  # stock_check | reserve_pickup
    customer_note = Column(Text)
    status = Column(String(30), default="pending")
    merchant_response = Column(Text)
    created_at = Column(DateTime, default=utcnow)


class AvailabilitySlot(Base):
    __tablename__ = "availability_slots"
    __table_args__ = (Index("idx_slot_listing_date", "listing_id", "slot_date"),)
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False)
    slot_date = Column(Date, nullable=False)
    start_time = Column(String(10), nullable=False)
    end_time = Column(String(10), nullable=False)
    capacity = Column(Integer, default=10)
    booked_count = Column(Integer, default=0)
    price_override = Column(Integer, nullable=True)
    is_active = Column(Boolean, default=True)


class Coupon(Base):
    __tablename__ = "coupons"
    id = Column(Integer, primary_key=True)
    code = Column(String(40), unique=True, nullable=False, index=True)
    title = Column(String(160), nullable=False)
    description = Column(Text)
    discount_type = Column(String(20), nullable=False, default="percent")  # percent | flat
    discount_value = Column(Float, nullable=False)
    min_order_amount = Column(Integer, default=0)
    max_discount = Column(Integer, nullable=True)
    valid_until = Column(DateTime, nullable=True)
    usage_limit = Column(Integer, default=1000)
    used_count = Column(Integer, default=0)
    is_active = Column(Boolean, default=True)


class Booking(Base):
    __tablename__ = "bookings"
    id = Column(Integer, primary_key=True)
    booking_ref = Column(String(40), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    listing_id = Column(Integer, ForeignKey("listings.id"), nullable=False, index=True)
    slot_id = Column(Integer, ForeignKey("availability_slots.id"), nullable=True)
    room_id = Column(Integer, ForeignKey("rooms.id"), nullable=True)
    booking_type = Column(String(40), nullable=False, default="table")
    status = Column(String(30), nullable=False, default="pending", index=True)
    booking_date = Column(Date, nullable=False)
    checkout_date = Column(Date, nullable=True)
    time_slot = Column(String(30), nullable=True)
    guests = Column(Integer, default=2)
    coupon_code = Column(String(40), nullable=True)
    base_amount = Column(Integer, nullable=False)
    taxes_amount = Column(Integer, default=0)
    service_fee = Column(Integer, default=0)
    discount_amount = Column(Integer, default=0)
    total_amount = Column(Integer, nullable=False)
    special_requests = Column(Text, nullable=True)
    cancellation_reason = Column(Text, nullable=True)
    idempotency_key = Column(String(120), unique=True, nullable=True)
    is_demo_sandbox = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    listing = relationship("Listing")
    user = relationship("User")


class Order(Base):
    __tablename__ = "orders"
    id = Column(Integer, primary_key=True)
    order_ref = Column(String(40), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    listing_id = Column(Integer, ForeignKey("listings.id"), nullable=False)
    order_type = Column(String(40), default="food_order")
    status = Column(String(30), default="pending", index=True)
    subtotal = Column(Integer, nullable=False)
    taxes_amount = Column(Integer, default=0)
    delivery_fee = Column(Integer, default=0)
    discount_amount = Column(Integer, default=0)
    total_amount = Column(Integer, nullable=False)
    delivery_address = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    is_demo_sandbox = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")
    listing = relationship("Listing")


class OrderItem(Base):
    __tablename__ = "order_items"
    id = Column(Integer, primary_key=True)
    order_id = Column(Integer, ForeignKey("orders.id", ondelete="CASCADE"), nullable=False)
    item_name = Column(String(180), nullable=False)
    unit_price = Column(Integer, nullable=False)
    quantity = Column(Integer, nullable=False)
    line_total = Column(Integer, nullable=False)
    order = relationship("Order", back_populates="items")


class Payment(Base):
    __tablename__ = "payments"
    id = Column(Integer, primary_key=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    provider = Column(String(40), nullable=False, default="sandbox")
    provider_order_id = Column(String(120), nullable=True)
    provider_payment_id = Column(String(120), nullable=True)
    provider_signature = Column(String(255), nullable=True)
    amount = Column(Integer, nullable=False)
    currency = Column(String(10), default="INR")
    status = Column(String(30), default="created")
    idempotency_key = Column(String(120), unique=True, nullable=True)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=utcnow)


class Refund(Base):
    __tablename__ = "refunds"
    id = Column(Integer, primary_key=True)
    payment_id = Column(Integer, ForeignKey("payments.id"), nullable=True)
    booking_id = Column(Integer, ForeignKey("bookings.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Integer, nullable=False)
    reason = Column(Text)
    status = Column(String(30), default="requested")
    admin_notes = Column(Text)
    created_at = Column(DateTime, default=utcnow)
    resolved_at = Column(DateTime, nullable=True)


class Review(Base):
    __tablename__ = "reviews"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    rating = Column(Integer, nullable=False)
    title = Column(String(180))
    comment = Column(Text)
    merchant_reply = Column(Text, nullable=True)
    status = Column(String(30), default="published")
    is_demo = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User")


class Wishlist(Base):
    __tablename__ = "wishlists"
    __table_args__ = (UniqueConstraint("user_id", "listing_id", name="uq_user_wishlist_listing"),)
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False)
    created_at = Column(DateTime, default=utcnow)


class Offer(Base):
    __tablename__ = "offers"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    original_price = Column(Integer, nullable=False)
    discounted_price = Column(Integer, nullable=False)
    discount_percent = Column(Integer, nullable=False)
    coupon_code = Column(String(40), nullable=True)
    total_claims_limit = Column(Integer, default=50)
    claimed_count = Column(Integer, default=0)
    expires_at = Column(DateTime, nullable=False)
    is_live_deal = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    listing = relationship("Listing")


class DealRequest(Base):
    __tablename__ = "deal_requests"
    id = Column(Integer, primary_key=True)
    request_ref = Column(String(40), unique=True, nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    title = Column(String(220), nullable=False)
    category_slug = Column(String(120), nullable=False, index=True)
    area_name = Column(String(120), default="Jaipur")
    budget_max = Column(Integer, nullable=False)
    confidential_max_limit = Column(Integer, nullable=True)
    target_date = Column(Date, nullable=True)
    people_count = Column(Integer, default=2)
    requirements = Column(Text)
    status = Column(String(30), default="open", index=True)
    contact_revealed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)

    offers = relationship("MerchantOffer", back_populates="deal_request", cascade="all, delete-orphan")


class MerchantOffer(Base):
    __tablename__ = "merchant_offers"
    id = Column(Integer, primary_key=True)
    deal_request_id = Column(Integer, ForeignKey("deal_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    merchant_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    listing_id = Column(Integer, ForeignKey("listings.id"), nullable=True)
    offered_price = Column(Integer, nullable=False)
    confidential_min_limit = Column(Integer, nullable=True)
    included_services = Column(Text)
    terms = Column(Text)
    availability_note = Column(String(200))
    photo_url = Column(Text, nullable=True)
    expires_at = Column(DateTime, nullable=True)
    status = Column(String(30), default="submitted")  # submitted | shortlisted | negotiating | accepted | rejected
    created_at = Column(DateTime, default=utcnow)

    deal_request = relationship("DealRequest", back_populates="offers")
    listing = relationship("Listing")


class NegotiationMessage(Base):
    __tablename__ = "negotiation_messages"
    id = Column(Integer, primary_key=True)
    merchant_offer_id = Column(Integer, ForeignKey("merchant_offers.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_role = Column(String(30), nullable=False)  # customer | merchant | ai_negotiator
    proposed_price = Column(Integer, nullable=True)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utcnow)


class Conversation(Base):
    __tablename__ = "conversations"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(200), default="New Find AI Chat")
    is_saved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    messages = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")


class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True)
    conversation_id = Column(Integer, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False)
    content = Column(Text, nullable=False)
    metadata_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=utcnow)

    conversation = relationship("Conversation", back_populates="messages")


class Embedding(Base):
    __tablename__ = "embeddings"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), unique=True, nullable=False)
    content_text = Column(Text, nullable=False)
    vector_json = Column(JSON, nullable=False)
    model_name = Column(String(80), default="local-tfidf-v1")
    updated_at = Column(DateTime, default=utcnow)


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(40), default="info")
    action_url = Column(String(255), nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=utcnow)


class SearchHistory(Base):
    __tablename__ = "search_history"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    query = Column(Text, nullable=False)
    parsed_intent_json = Column(JSON, default=dict)
    results_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=utcnow)


class SavedSearch(Base):
    __tablename__ = "saved_searches"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    label = Column(String(160), nullable=False)
    query = Column(Text, nullable=False)
    filters_json = Column(JSON, default=dict)
    max_budget = Column(Integer, nullable=True)
    alerts_enabled = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)


class Trip(Base):
    __tablename__ = "trips"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    share_token = Column(String(64), unique=True, nullable=False, index=True)
    title = Column(String(200), nullable=False)
    destination = Column(String(120), default="Jaipur")
    start_location = Column(String(150), default="Sindhi Camp, Jaipur")
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    days_count = Column(Integer, default=1)
    people_count = Column(Integer, default=2)
    budget_total = Column(Integer, nullable=False)
    estimated_cost = Column(Integer, default=0)
    transport_pref = Column(String(60), default="cab_auto")
    stay_pref = Column(String(60), default="mid_range")
    interests_json = Column(JSON, default=list)
    is_public = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)

    items = relationship("ItineraryItem", back_populates="trip", cascade="all, delete-orphan")


class ItineraryItem(Base):
    __tablename__ = "itinerary_items"
    id = Column(Integer, primary_key=True)
    trip_id = Column(Integer, ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="SET NULL"), nullable=True)
    day_number = Column(Integer, nullable=False, default=1)
    sort_order = Column(Integer, nullable=False, default=0)
    slot_label = Column(String(60), nullable=False)
    start_time = Column(String(12))
    duration_mins = Column(Integer, default=90)
    title = Column(String(200), nullable=False)
    notes = Column(Text)
    estimated_cost = Column(Integer, default=0)
    travel_distance_km = Column(Float, default=0.0)

    trip = relationship("Trip", back_populates="items")
    listing = relationship("Listing")


class GroupPlan(Base):
    __tablename__ = "group_plans"
    id = Column(Integer, primary_key=True)
    share_token = Column(String(64), unique=True, nullable=False, index=True)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String(200), nullable=False)
    category_slug = Column(String(120), default="cafes")
    participants_json = Column(JSON, default=list)
    midpoint_lat = Column(Float, nullable=True)
    midpoint_lng = Column(Float, nullable=True)
    total_expense = Column(Integer, default=0)
    status = Column(String(30), default="active")
    created_at = Column(DateTime, default=utcnow)


class GroupVote(Base):
    __tablename__ = "group_votes"
    id = Column(Integer, primary_key=True)
    group_plan_id = Column(Integer, ForeignKey("group_plans.id", ondelete="CASCADE"), nullable=False, index=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="CASCADE"), nullable=False)
    voter_name = Column(String(100), nullable=False)
    vote_value = Column(Integer, default=1)
    created_at = Column(DateTime, default=utcnow)


class Advertisement(Base):
    __tablename__ = "advertisements"
    id = Column(Integer, primary_key=True)
    listing_id = Column(Integer, ForeignKey("listings.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(180), nullable=False)
    placement = Column(String(60), default="homepage_featured")
    image_url = Column(Text)
    target_url = Column(Text)
    budget_inr = Column(Integer, default=0)
    status = Column(String(30), default="active")
    created_at = Column(DateTime, default=utcnow)


class Subscription(Base):
    __tablename__ = "subscriptions"
    id = Column(Integer, primary_key=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    plan_name = Column(String(60), nullable=False)
    monthly_price = Column(Integer, nullable=False)
    status = Column(String(30), default="active")
    renews_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=utcnow)


class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True)
    actor_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(120), nullable=False)
    entity_type = Column(String(80))
    entity_id = Column(String(80))
    details_json = Column(JSON, default=dict)
    created_at = Column(DateTime, default=utcnow)


class NewsletterSubscriber(Base):
    __tablename__ = "newsletter_subscribers"
    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    created_at = Column(DateTime, default=utcnow)


class PlatformSetting(Base):
    __tablename__ = "platform_settings"
    id = Column(Integer, primary_key=True)
    key = Column(String(100), unique=True, nullable=False)
    value_json = Column(JSON, default=dict)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)
