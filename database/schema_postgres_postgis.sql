-- =====================================================================
-- Find Everything — Production PostgreSQL + PostGIS + pgvector Schema
-- Launch City: Jaipur, Rajasthan, India
-- Excludes healthcare, hospitals, pharmacies, doctors, ambulances & vet
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS vector;

-- Roles
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(32) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role_name VARCHAR(50) NOT NULL DEFAULT 'customer' REFERENCES roles(name),
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    is_phone_verified BOOLEAN DEFAULT FALSE,
    auth_provider VARCHAR(30) DEFAULT 'email',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Profiles
CREATE TABLE IF NOT EXISTS profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    bio TEXT,
    city VARCHAR(100) DEFAULT 'Jaipur',
    preferred_area VARCHAR(120),
    preferences_json JSONB DEFAULT '{}'::jsonb,
    privacy_settings_json JSONB DEFAULT '{"share_location": false, "hide_contact_on_deals": true, "personalized_ai": true}'::jsonb,
    saved_addresses_json JSONB DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cities
CREATE TABLE IF NOT EXISTS cities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) UNIQUE NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    state VARCHAR(120) NOT NULL,
    country VARCHAR(80) DEFAULT 'India',
    tagline TEXT,
    description TEXT,
    hero_image_url TEXT,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geom GEOGRAPHY(Point, 4326),
    distance_from_jaipur_km DOUBLE PRECISION DEFAULT 0,
    is_launch_city BOOLEAN DEFAULT FALSE,
    is_weekend_getaway BOOLEAN DEFAULT FALSE,
    best_season VARCHAR(120),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cities_geom ON cities USING GIST(geom);

-- Locations / Neighborhoods
CREATE TABLE IF NOT EXISTS locations (
    id SERIAL PRIMARY KEY,
    city_id INTEGER NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(150) NOT NULL,
    pincode VARCHAR(12),
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geom GEOGRAPHY(Point, 4326),
    description TEXT,
    UNIQUE(city_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_locations_geom ON locations USING GIST(geom);

-- Categories & Subcategories (30 non-medical categories)
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) UNIQUE NOT NULL,
    slug VARCHAR(120) UNIQUE NOT NULL,
    icon_name VARCHAR(60) NOT NULL,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    is_featured BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS subcategories (
    id SERIAL PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    slug VARCHAR(120) NOT NULL,
    UNIQUE(category_id, slug)
);

-- Business Owners & Businesses
CREATE TABLE IF NOT EXISTS business_owners (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    business_pan_masked VARCHAR(30),
    gst_number VARCHAR(30),
    support_email VARCHAR(255),
    support_phone VARCHAR(32),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS businesses (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES business_owners(id) ON DELETE CASCADE,
    legal_name VARCHAR(200) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    slug VARCHAR(220) UNIQUE NOT NULL,
    category_id INTEGER REFERENCES categories(id),
    city_id INTEGER REFERENCES cities(id),
    area_name VARCHAR(120),
    address TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    geom GEOGRAPHY(Point, 4326),
    phone VARCHAR(32),
    email VARCHAR(255),
    website TEXT,
    description TEXT,
    verification_status VARCHAR(30) DEFAULT 'pending',
    subscription_plan VARCHAR(30) DEFAULT 'free',
    commission_rate DOUBLE PRECISION DEFAULT 10.0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS business_verifications (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    document_type VARCHAR(80) NOT NULL,
    document_ref VARCHAR(255) NOT NULL,
    status VARCHAR(30) DEFAULT 'pending',
    reviewer_id INTEGER REFERENCES users(id),
    reviewer_notes TEXT,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ
);

-- Listings
CREATE TABLE IF NOT EXISTS listings (
    id SERIAL PRIMARY KEY,
    business_id INTEGER REFERENCES businesses(id) ON DELETE SET NULL,
    city_id INTEGER NOT NULL REFERENCES cities(id),
    location_id INTEGER REFERENCES locations(id),
    category_id INTEGER NOT NULL REFERENCES categories(id),
    subcategory_id INTEGER REFERENCES subcategories(id),
    title VARCHAR(220) NOT NULL,
    slug VARCHAR(240) UNIQUE NOT NULL,
    short_description VARCHAR(320),
    description TEXT,
    listing_type VARCHAR(50) NOT NULL DEFAULT 'place',
    area_name VARCHAR(120) NOT NULL,
    address TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geom GEOGRAPHY(Point, 4326),
    price_min INTEGER DEFAULT 0,
    price_max INTEGER DEFAULT 0,
    price_label VARCHAR(80),
    price_unit VARCHAR(40) DEFAULT 'person',
    rating DOUBLE PRECISION DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    is_verified BOOLEAN DEFAULT FALSE,
    data_source VARCHAR(30) DEFAULT 'demo',
    approval_status VARCHAR(30) DEFAULT 'approved',
    is_featured BOOLEAN DEFAULT FALSE,
    is_trending BOOLEAN DEFAULT FALSE,
    is_hidden_gem BOOLEAN DEFAULT FALSE,
    is_open_24h BOOLEAN DEFAULT FALSE,
    instant_booking BOOLEAN DEFAULT TRUE,
    phone VARCHAR(40),
    email VARCHAR(255),
    website TEXT,
    official_ticket_url TEXT,
    opening_time VARCHAR(10) DEFAULT '09:00',
    closing_time VARCHAR(10) DEFAULT '22:00',
    best_time_to_visit VARCHAR(120),
    visiting_duration_mins INTEGER DEFAULT 90,
    entry_fee_text VARCHAR(160),
    history_text TEXT,
    photography_info TEXT,
    mood_tags_json JSONB DEFAULT '[]'::jsonb,
    collection_tags_json JSONB DEFAULT '[]'::jsonb,
    faqs_json JSONB DEFAULT '[]'::jsonb,
    view_count INTEGER DEFAULT 0,
    wishlist_count INTEGER DEFAULT 0,
    booking_count INTEGER DEFAULT 0,
    freshness_updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_listings_geom ON listings USING GIST(geom);
CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category_id);
CREATE INDEX IF NOT EXISTS idx_listings_city ON listings(city_id);
CREATE INDEX IF NOT EXISTS idx_listings_rating ON listings(rating DESC);
CREATE INDEX IF NOT EXISTS idx_listings_price ON listings(price_min, price_max);

-- Listing Images, Amenities, Opening Hours
CREATE TABLE IF NOT EXISTS listing_images (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    alt_text VARCHAR(255),
    is_primary BOOLEAN DEFAULT FALSE,
    display_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS amenities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    icon_name VARCHAR(60)
);

CREATE TABLE IF NOT EXISTS listing_amenities (
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    amenity_id INTEGER NOT NULL REFERENCES amenities(id) ON DELETE CASCADE,
    PRIMARY KEY (listing_id, amenity_id)
);

CREATE TABLE IF NOT EXISTS opening_hours (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL,
    open_time VARCHAR(10),
    close_time VARCHAR(10),
    is_closed BOOLEAN DEFAULT FALSE
);

-- Menus, Rooms, Products, Inventory, Availability Slots
CREATE TABLE IF NOT EXISTS menus (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS menu_items (
    id SERIAL PRIMARY KEY,
    menu_id INTEGER NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
    name VARCHAR(160) NOT NULL,
    description TEXT,
    price INTEGER NOT NULL,
    is_veg BOOLEAN DEFAULT TRUE,
    is_bestseller BOOLEAN DEFAULT FALSE,
    is_available BOOLEAN DEFAULT TRUE,
    category_label VARCHAR(80)
);

CREATE TABLE IF NOT EXISTS rooms (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    name VARCHAR(160) NOT NULL,
    description TEXT,
    price_per_night INTEGER NOT NULL,
    max_guests INTEGER DEFAULT 2,
    total_units INTEGER DEFAULT 1,
    amenities_json JSONB DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    name VARCHAR(180) NOT NULL,
    sku VARCHAR(80),
    brand VARCHAR(100),
    category_label VARCHAR(100),
    price INTEGER NOT NULL,
    mrp INTEGER,
    description TEXT,
    image_url TEXT,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS inventory (
    id SERIAL PRIMARY KEY,
    product_id INTEGER UNIQUE NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity_available INTEGER DEFAULT 0,
    stock_status VARCHAR(30) DEFAULT 'in_stock',
    last_confirmed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS availability_slots (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    slot_date DATE NOT NULL,
    start_time VARCHAR(10) NOT NULL,
    end_time VARCHAR(10) NOT NULL,
    capacity INTEGER DEFAULT 10,
    booked_count INTEGER DEFAULT 0,
    price_override INTEGER,
    is_active BOOLEAN DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS idx_slots_listing_date ON availability_slots(listing_id, slot_date);

-- Bookings, Orders, Payments, Refunds
CREATE TABLE IF NOT EXISTS coupons (
    id SERIAL PRIMARY KEY,
    code VARCHAR(40) UNIQUE NOT NULL,
    title VARCHAR(160) NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) NOT NULL DEFAULT 'percent',
    discount_value DOUBLE PRECISION NOT NULL,
    min_order_amount INTEGER DEFAULT 0,
    max_discount INTEGER,
    valid_until TIMESTAMPTZ,
    usage_limit INTEGER DEFAULT 1000,
    used_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    booking_ref VARCHAR(40) UNIQUE NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id),
    listing_id INTEGER NOT NULL REFERENCES listings(id),
    slot_id INTEGER REFERENCES availability_slots(id),
    room_id INTEGER REFERENCES rooms(id),
    booking_type VARCHAR(40) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    booking_date DATE NOT NULL,
    checkout_date DATE,
    time_slot VARCHAR(30),
    guests INTEGER DEFAULT 2,
    coupon_code VARCHAR(40),
    base_amount INTEGER NOT NULL,
    taxes_amount INTEGER DEFAULT 0,
    service_fee INTEGER DEFAULT 0,
    discount_amount INTEGER DEFAULT 0,
    total_amount INTEGER NOT NULL,
    special_requests TEXT,
    cancellation_reason TEXT,
    idempotency_key VARCHAR(120) UNIQUE,
    is_demo_sandbox BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_ref VARCHAR(40) UNIQUE NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id),
    listing_id INTEGER NOT NULL REFERENCES listings(id),
    order_type VARCHAR(40) DEFAULT 'food_order',
    status VARCHAR(30) DEFAULT 'pending',
    subtotal INTEGER NOT NULL,
    taxes_amount INTEGER DEFAULT 0,
    delivery_fee INTEGER DEFAULT 0,
    discount_amount INTEGER DEFAULT 0,
    total_amount INTEGER NOT NULL,
    delivery_address TEXT,
    notes TEXT,
    is_demo_sandbox BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    item_name VARCHAR(180) NOT NULL,
    unit_price INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    line_total INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER REFERENCES bookings(id),
    order_id INTEGER REFERENCES orders(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    provider VARCHAR(40) NOT NULL DEFAULT 'sandbox',
    provider_order_id VARCHAR(120),
    provider_payment_id VARCHAR(120),
    provider_signature VARCHAR(255),
    amount INTEGER NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    status VARCHAR(30) DEFAULT 'created',
    idempotency_key VARCHAR(120) UNIQUE,
    metadata_json JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refunds (
    id SERIAL PRIMARY KEY,
    payment_id INTEGER REFERENCES payments(id),
    booking_id INTEGER REFERENCES bookings(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    amount INTEGER NOT NULL,
    reason TEXT,
    status VARCHAR(30) DEFAULT 'requested',
    admin_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- Reviews, Wishlists, Offers
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title VARCHAR(180),
    comment TEXT,
    merchant_reply TEXT,
    status VARCHAR(30) DEFAULT 'published',
    is_demo BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wishlists (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS offers (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    original_price INTEGER NOT NULL,
    discounted_price INTEGER NOT NULL,
    discount_percent INTEGER NOT NULL,
    coupon_code VARCHAR(40),
    total_claims_limit INTEGER DEFAULT 50,
    claimed_count INTEGER DEFAULT 0,
    expires_at TIMESTAMPTZ NOT NULL,
    is_live_deal BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reverse Marketplace (Find My Deal)
CREATE TABLE IF NOT EXISTS deal_requests (
    id SERIAL PRIMARY KEY,
    request_ref VARCHAR(40) UNIQUE NOT NULL,
    user_id INTEGER NOT NULL REFERENCES users(id),
    title VARCHAR(220) NOT NULL,
    category_slug VARCHAR(120) NOT NULL,
    area_name VARCHAR(120) DEFAULT 'Jaipur',
    budget_max INTEGER NOT NULL,
    confidential_max_limit INTEGER,
    target_date DATE,
    people_count INTEGER DEFAULT 2,
    requirements TEXT,
    status VARCHAR(30) DEFAULT 'open',
    contact_revealed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS merchant_offers (
    id SERIAL PRIMARY KEY,
    deal_request_id INTEGER NOT NULL REFERENCES deal_requests(id) ON DELETE CASCADE,
    merchant_user_id INTEGER NOT NULL REFERENCES users(id),
    listing_id INTEGER REFERENCES listings(id),
    offered_price INTEGER NOT NULL,
    confidential_min_limit INTEGER,
    included_services TEXT,
    terms TEXT,
    availability_note VARCHAR(200),
    photo_url TEXT,
    expires_at TIMESTAMPTZ,
    status VARCHAR(30) DEFAULT 'submitted',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Find AI Conversations & Vector Embeddings
CREATE TABLE IF NOT EXISTS conversations (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title VARCHAR(200) DEFAULT 'New Find AI Chat',
    is_saved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    metadata_json JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS embeddings (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER UNIQUE NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    content_text TEXT NOT NULL,
    embedding VECTOR(128),
    model_name VARCHAR(80) DEFAULT 'local-tfidf-v1',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_embeddings_vec ON embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 10);

-- Notifications, Searches, Trips, Group Plans
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(40) DEFAULT 'info',
    action_url VARCHAR(255),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS search_history (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    query TEXT NOT NULL,
    parsed_intent_json JSONB DEFAULT '{}'::jsonb,
    results_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_searches (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label VARCHAR(160) NOT NULL,
    query TEXT NOT NULL,
    filters_json JSONB DEFAULT '{}'::jsonb,
    max_budget INTEGER,
    alerts_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS trips (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    share_token VARCHAR(64) UNIQUE NOT NULL,
    title VARCHAR(200) NOT NULL,
    destination VARCHAR(120) DEFAULT 'Jaipur',
    start_location VARCHAR(150) DEFAULT 'Sindhi Camp, Jaipur',
    start_date DATE,
    end_date DATE,
    days_count INTEGER DEFAULT 1,
    people_count INTEGER DEFAULT 2,
    budget_total INTEGER NOT NULL,
    estimated_cost INTEGER DEFAULT 0,
    transport_pref VARCHAR(60) DEFAULT 'cab_auto',
    stay_pref VARCHAR(60) DEFAULT 'mid_range',
    interests_json JSONB DEFAULT '[]'::jsonb,
    is_public BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS itinerary_items (
    id SERIAL PRIMARY KEY,
    trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL,
    day_number INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    slot_label VARCHAR(60) NOT NULL,
    start_time VARCHAR(12),
    duration_mins INTEGER DEFAULT 90,
    title VARCHAR(200) NOT NULL,
    notes TEXT,
    estimated_cost INTEGER DEFAULT 0,
    travel_distance_km DOUBLE PRECISION DEFAULT 0
);

CREATE TABLE IF NOT EXISTS group_plans (
    id SERIAL PRIMARY KEY,
    share_token VARCHAR(64) UNIQUE NOT NULL,
    creator_id INTEGER REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    category_slug VARCHAR(120) DEFAULT 'cafes',
    participants_json JSONB DEFAULT '[]'::jsonb,
    midpoint_lat DOUBLE PRECISION,
    midpoint_lng DOUBLE PRECISION,
    total_expense INTEGER DEFAULT 0,
    status VARCHAR(30) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS group_votes (
    id SERIAL PRIMARY KEY,
    group_plan_id INTEGER NOT NULL REFERENCES group_plans(id) ON DELETE CASCADE,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    voter_name VARCHAR(100) NOT NULL,
    vote_value INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ads, Subscriptions, Audit Logs
CREATE TABLE IF NOT EXISTS advertisements (
    id SERIAL PRIMARY KEY,
    listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL,
    title VARCHAR(180) NOT NULL,
    placement VARCHAR(60) DEFAULT 'homepage_featured',
    image_url TEXT,
    target_url TEXT,
    budget_inr INTEGER DEFAULT 0,
    status VARCHAR(30) DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
    id SERIAL PRIMARY KEY,
    business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
    plan_name VARCHAR(60) NOT NULL,
    monthly_price INTEGER NOT NULL,
    status VARCHAR(30) DEFAULT 'active',
    renews_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_user_id INTEGER REFERENCES users(id),
    action VARCHAR(120) NOT NULL,
    entity_type VARCHAR(80),
    entity_id VARCHAR(80),
    details_json JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
