export type PartnerFlowType = "cafe" | "restaurant" | "hotel" | "shop";

export interface SignupDraft {
  accountType: "customer" | "merchant";
  fullName: string;
  dob: string;
  email: string;
  phone: string;
  city: string;
}

export interface PartnerDraft {
  // Step 1: Owner Personal Info
  owner_name: string;
  owner_dob: string;
  owner_email: string;
  owner_phone: string;
  // Step 2: Business Identity
  display_name: string;
  legal_name: string;
  category_slug: string;
  description: string;
  // Step 3: Location & Hours
  area_name: string;
  address: string;
  latitude: number;
  longitude: number;
  opening_time: string;
  closing_time: string;
  // Step 4: Pricing, Amenities, Menu/Rooms
  price_min: number;
  price_max: number;
  amenities: string[];
  menu_items: { name: string; price: number; is_veg: boolean; is_bestseller: boolean }[];
  rooms: { name: string; description: string; price_per_night: number; max_guests: number; total_units: number }[];
  // Step 5: Photos & Verification
  photos: string[];
  document_type: string;
  document_ref: string;
  gst_number: string;
}

export const PARTNER_META: Record<
  PartnerFlowType,
  {
    label: string;
    defaultCategory: string;
    heroImg: string;
    categories: { slug: string; label: string }[];
    amenities: { slug: string; label: string }[];
    docChoices: string[];
    showMenu?: boolean;
    showRooms?: boolean;
  }
> = {
  cafe: {
    label: "Cafe & Bakery",
    defaultCategory: "cafes",
    heroImg: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "cafes", label: "Cafe / Coffee Bar" },
      { slug: "street-food", label: "Chai & Snacks Stall" },
      { slug: "coworking-spaces", label: "Study / Work Cafe" },
    ],
    amenities: [
      { slug: "wifi", label: "Free WiFi" },
      { slug: "ac", label: "AC Seating" },
      { slug: "rooftop", label: "Rooftop View" },
      { slug: "outdoor-seating", label: "Outdoor Seating" },
      { slug: "couple-friendly", label: "Couple Friendly" },
      { slug: "pet-friendly", label: "Pet Friendly" },
      { slug: "student-discount", label: "Student Discount" },
      { slug: "music", label: "Live Music" },
      { slug: "parking", label: "Parking" },
    ],
    docChoices: ["No GST / Small Cafe Self-Declaration", "FSSAI Registration", "GST / Shop Act Certificate"],
    showMenu: true,
  },
  restaurant: {
    label: "Restaurant & Dining",
    defaultCategory: "restaurants",
    heroImg: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "restaurants", label: "Restaurant / Dining" },
      { slug: "street-food", label: "Street Food / Dhaba" },
      { slug: "nightlife", label: "Lounge / Rooftop Bar" },
      { slug: "party-venues", label: "Banquet & Dining Venue" },
    ],
    amenities: [
      { slug: "family-friendly", label: "Family Friendly" },
      { slug: "couple-friendly", label: "Couple Friendly" },
      { slug: "ac", label: "AC" },
      { slug: "parking", label: "Valet / Parking" },
      { slug: "rooftop", label: "Rooftop Dining" },
      { slug: "outdoor-seating", label: "Outdoor Lawn" },
      { slug: "music", label: "Live Music" },
      { slug: "late-night", label: "Late Night" },
    ],
    docChoices: ["FSSAI License / Registration", "GST / Shop Act Certificate", "Small Eatery Self-Declaration"],
    showMenu: true,
  },
  hotel: {
    label: "Hotel, Resort & Villa",
    defaultCategory: "hotels",
    heroImg: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "hotels", label: "Hotel / Heritage Haveli" },
      { slug: "resorts", label: "Resort & Retreat" },
      { slug: "villas", label: "Private Pool Villa / Farmhouse" },
      { slug: "pg-and-rental-properties", label: "Homestay / PG / Rental" },
    ],
    amenities: [
      { slug: "wifi", label: "Free WiFi" },
      { slug: "ac", label: "AC Rooms" },
      { slug: "pool", label: "Swimming Pool" },
      { slug: "parking", label: "Free Parking" },
      { slug: "family-friendly", label: "Family Friendly" },
      { slug: "couple-friendly", label: "Couple Friendly" },
      { slug: "pet-friendly", label: "Pet Friendly" },
      { slug: "rooftop", label: "Rooftop View" },
      { slug: "music", label: "Events / Music" },
    ],
    docChoices: ["GST / Hotel Registration", "Trade / Tourism License", "Homestay Self-Declaration"],
    showRooms: true,
  },
  shop: {
    label: "Small Shop & Service",
    defaultCategory: "local-markets",
    heroImg: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "local-markets", label: "Local Shop / Kirana / Handicrafts" },
      { slug: "shopping", label: "Boutique / Clothing / Retail" },
      { slug: "electronics-and-repairs", label: "Mobile / Laptop Repair" },
      { slug: "salons-and-spas", label: "Salon / Barber / Spa" },
      { slug: "gyms-and-fitness", label: "Gym / Yoga / Fitness" },
      { slug: "home-services", label: "Home Services" },
      { slug: "gaming-zones", label: "Gaming Zone / Arcade" },
      { slug: "sports-and-turf", label: "Sports Turf / Cricket" },
      { slug: "education-and-libraries", label: "Library / Reading Room" },
      { slug: "transportation", label: "Bike / Car Rental" },
      { slug: "pet-services", label: "Pet Grooming (No Vet)" },
    ],
    amenities: [
      { slug: "parking", label: "Parking" },
      { slug: "ac", label: "AC" },
      { slug: "wifi", label: "WiFi" },
      { slug: "student-discount", label: "Student Discount" },
      { slug: "family-friendly", label: "Family Friendly" },
    ],
    docChoices: ["No GST Needed (Small Shop Self-Declaration)", "Shop Act / Udyam Certificate", "GST Number (Optional)"],
  },
};

export const JAIPUR_AREAS: Record<string, [number, number]> = {
  "Malviya Nagar": [26.8549, 75.8056],
  Mansarovar: [26.8682, 75.7644],
  "Vaishali Nagar": [26.9125, 75.7366],
  "C-Scheme": [26.9065, 75.7988],
  "Raja Park": [26.8926, 75.8294],
  Jagatpura: [26.8355, 75.8452],
  Sitapura: [26.7824, 75.827],
  Kukas: [27.0398, 75.8942],
  Amer: [26.9855, 75.8513],
  "Civil Lines": [26.9069, 75.7755],
  "Bani Park": [26.9255, 75.7924],
  "Tonk Road": [26.8617, 75.7963],
  "MI Road": [26.9163, 75.8141],
  "Johari Bazaar": [26.9195, 75.8266],
  "Bapu Bazaar": [26.9182, 75.8224],
};

export function defaultPartnerDraft(type: PartnerFlowType): PartnerDraft {
  const meta = PARTNER_META[type] || PARTNER_META.shop;
  return {
    owner_name: "",
    owner_dob: "",
    owner_email: "",
    owner_phone: "",
    display_name: "",
    legal_name: "",
    category_slug: meta.defaultCategory,
    description: "",
    area_name: "Malviya Nagar",
    address: "",
    latitude: 26.8549,
    longitude: 75.8056,
    opening_time: type === "hotel" ? "12:00" : "09:30",
    closing_time: type === "hotel" ? "11:00" : "22:30",
    price_min: type === "hotel" ? 2500 : type === "shop" ? 100 : 250,
    price_max: type === "hotel" ? 6500 : type === "shop" ? 500 : 750,
    amenities: [],
    menu_items: [
      {
        name: type === "cafe" ? "Cold Coffee / Signature Latte" : "Special House Thali",
        price: 220,
        is_veg: true,
        is_bestseller: true,
      },
    ],
    rooms: [
      {
        name: "Deluxe AC Room",
        description: "Comfortable room with WiFi",
        price_per_night: 2800,
        max_guests: 2,
        total_units: 4,
      },
    ],
    photos: [meta.heroImg],
    document_type: meta.docChoices[0],
    document_ref: "",
    gst_number: "",
  };
}

export function loadPartnerDraft(type: PartnerFlowType): PartnerDraft {
  const fallback = defaultPartnerDraft(type);
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(`fe_pf_v2_${type}`);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function savePartnerDraft(type: PartnerFlowType, patch: Partial<PartnerDraft>) {
  if (typeof window === "undefined") return;
  try {
    const cur = loadPartnerDraft(type);
    localStorage.setItem(`fe_pf_v2_${type}`, JSON.stringify({ ...cur, ...patch }));
  } catch {}
}

export function clearPartnerDraft(type: PartnerFlowType) {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(`fe_pf_v2_${type}`);
  } catch {}
}

export function loadSignupDraft(): SignupDraft {
  const fb: SignupDraft = {
    accountType: "customer",
    fullName: "",
    dob: "",
    email: "",
    phone: "",
    city: "Jaipur",
  };
  if (typeof window === "undefined") return fb;
  try {
    const raw = localStorage.getItem("fe_signup_draft");
    if (!raw) return fb;
    return { ...fb, ...JSON.parse(raw) };
  } catch {
    return fb;
  }
}

export function saveSignupDraft(patch: Partial<SignupDraft>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("fe_signup_draft", JSON.stringify({ ...loadSignupDraft(), ...patch }));
  } catch {}
}

export function clearSignupDraft() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("fe_signup_draft");
  } catch {}
}
