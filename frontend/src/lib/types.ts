export interface ListingCard {
  id: number;
  title: string;
  slug: string;
  short_description?: string;
  description?: string;
  listing_type: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  category_icon: string;
  city_name: string;
  city_slug: string;
  area_name: string;
  address: string;
  latitude: number;
  longitude: number;
  distance_km?: number | null;
  price_min: number;
  price_max: number;
  price_label: string;
  price_unit: string;
  rating: number;
  review_count: number;
  is_verified: boolean;
  data_source: string;
  is_featured: boolean;
  is_trending: boolean;
  is_hidden_gem: boolean;
  is_open_now: boolean;
  opening_time?: string;
  closing_time?: string;
  instant_booking: boolean;
  primary_image: string;
  images: { url: string; alt: string }[];
  amenities: string[];
  amenity_slugs: string[];
  mood_tags: string[];
  collection_tags: string[];
  best_time_to_visit?: string;
  visiting_duration_mins: number;
  entry_fee_text?: string;
  is_wishlisted: boolean;
  freshness_updated_at?: string;
  pulse_type?: string;
  pulse_badge?: string;
  travel_round_trip_mins?: number;
  suggested_stay_mins?: number;
  total_time_needed_mins?: number;
  slack_mins?: number;
}

export interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  icon_name: string;
  description: string;
  is_featured: boolean;
  listing_count: number;
  subcategories: { id: number; name: string; slug: string }[];
}

export interface DealOffer {
  id: number;
  listing_id: number;
  listing_title: string;
  listing_slug: string;
  area_name: string;
  image_url: string;
  title: string;
  description: string;
  original_price: number;
  discounted_price: number;
  discount_percent: number;
  coupon_code?: string;
  total_claims_limit: number;
  claimed_count: number;
  remaining_claims: number;
  expires_at: string;
}

export interface CityItem {
  id: number;
  name: string;
  slug: string;
  state: string;
  tagline: string;
  description: string;
  hero_image_url: string;
  latitude: number;
  longitude: number;
  distance_from_jaipur_km: number;
  best_season: string;
}

export interface UserInfo {
  id: number;
  full_name: string;
  email: string;
  phone?: string;
  role: string;
  is_email_verified: boolean;
  is_phone_verified: boolean;
  profile?: {
    bio?: string;
    city?: string;
    preferred_area?: string;
    preferences_json?: Record<string, any>;
    privacy_settings_json?: Record<string, any>;
    saved_addresses_json?: any[];
  };
}
