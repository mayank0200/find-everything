"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Image as ImageIcon,
  MapPin,
  Plus,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";

export type PartnerType = "cafe" | "restaurant" | "hotel" | "shop";

interface PartnerConfig {
  type: PartnerType;
  title: string;
  subtitle: string;
  estMinutes: string;
  defaultCategory: string;
  categories: { slug: string; label: string }[];
  icon: any;
  heroImg: string;
  amenityChoices: { slug: string; label: string }[];
  steps: string[];
  priceLabel: string;
  samplePlaceholder: string;
  docChoices: string[];
  showMenuBuilder?: boolean;
  showRoomBuilder?: boolean;
}

const PARTNER_CONFIGS: Record<PartnerType, PartnerConfig> = {
  cafe: {
    type: "cafe",
    title: "Register Your Cafe or Bakery",
    subtitle: "Boost walk-ins, table bookings, and aesthetic cafe discovery across Jaipur.",
    estMinutes: "~3 min",
    defaultCategory: "cafes",
    icon: Coffee,
    heroImg: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "cafes", label: "Cafe / Coffee Bar" },
      { slug: "street-food", label: "Chai & Snacks Stall" },
      { slug: "coworking-spaces", label: "Study / Work Cafe" },
    ],
    amenityChoices: [
      { slug: "wifi", label: "Free WiFi" },
      { slug: "ac", label: "AC Seating" },
      { slug: "rooftop", label: "Rooftop View" },
      { slug: "outdoor-seating", label: "Outdoor Seating" },
      { slug: "couple-friendly", label: "Couple Friendly" },
      { slug: "pet-friendly", label: "Pet Friendly" },
      { slug: "student-discount", label: "Student Discount" },
      { slug: "music", label: "Live Music" },
      { slug: "parking", label: "Parking" },
      { slug: "late-night", label: "Late Night" },
    ],
    steps: ["Cafe Identity", "Location & Hours", "Menu & Amenities", "Photos & Owner", "Verification & Preview"],
    priceLabel: "Average spend per person (₹)",
    samplePlaceholder: "e.g. Tapri Rooftop, Roast House Jaipur...",
    docChoices: ["No GST / Small Cafe Self-Declaration", "FSSAI Registration", "GST / Shop Act Certificate"],
    showMenuBuilder: true,
  },
  restaurant: {
    type: "restaurant",
    title: "Register Your Restaurant",
    subtitle: "Get discovered by Jaipur foodies, families, and couples — accept direct table bookings & orders.",
    estMinutes: "~4 min",
    defaultCategory: "restaurants",
    icon: UtensilsCrossed,
    heroImg: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "restaurants", label: "Restaurant / Dining" },
      { slug: "street-food", label: "Street Food / Dhaba" },
      { slug: "nightlife", label: "Lounge / Rooftop Bar" },
      { slug: "party-venues", label: "Banquet & Dining Venue" },
    ],
    amenityChoices: [
      { slug: "family-friendly", label: "Family Friendly" },
      { slug: "couple-friendly", label: "Couple Friendly" },
      { slug: "ac", label: "Air Conditioned" },
      { slug: "parking", label: "Valet / Parking" },
      { slug: "rooftop", label: "Rooftop Dining" },
      { slug: "outdoor-seating", label: "Outdoor Lawn" },
      { slug: "music", label: "Live Music" },
      { slug: "late-night", label: "Late Night Open" },
      { slug: "wheelchair-access", label: "Wheelchair Access" },
    ],
    steps: ["Restaurant Info", "Location & Hours", "Menu & Facilities", "Photos & Owner", "Verification & Preview"],
    priceLabel: "Average meal cost per person (₹)",
    samplePlaceholder: "e.g. Saffron Courtyard Dining, Royal Thali House...",
    docChoices: ["FSSAI License / Registration", "GST / Shop Act Certificate", "Small Eatery Self-Declaration"],
    showMenuBuilder: true,
  },
  hotel: {
    type: "hotel",
    title: "List Your Hotel, Resort or Villa",
    subtitle: "Reach Jaipur tourists, weekend travelers, and group staycation seekers directly.",
    estMinutes: "~4 min",
    defaultCategory: "hotels",
    icon: Building2,
    heroImg: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "hotels", label: "Hotel / Heritage Haveli" },
      { slug: "resorts", label: "Resort & Retreat" },
      { slug: "villas", label: "Private Pool Villa / Farmhouse" },
      { slug: "pg-and-rental-properties", label: "Homestay / PG / Rental" },
    ],
    amenityChoices: [
      { slug: "wifi", label: "Free WiFi" },
      { slug: "ac", label: "AC Rooms" },
      { slug: "pool", label: "Swimming Pool" },
      { slug: "parking", label: "Free Parking" },
      { slug: "family-friendly", label: "Family Friendly" },
      { slug: "couple-friendly", label: "Couple Friendly" },
      { slug: "pet-friendly", label: "Pet Friendly" },
      { slug: "rooftop", label: "Rooftop View" },
      { slug: "music", label: "Events / Music Allowed" },
      { slug: "wheelchair-access", label: "Accessible" },
    ],
    steps: ["Property Details", "Location & Check-In", "Rooms & Amenities", "Photos & Owner", "Verification & Preview"],
    priceLabel: "Starting tariff per night (₹)",
    samplePlaceholder: "e.g. Pink Arch Heritage Haveli, Casa Rosa Villa...",
    docChoices: ["GST / Hotel Registration", "Trade / Tourism License", "Homestay Self-Declaration"],
    showRoomBuilder: true,
  },
  shop: {
    type: "shop",
    title: "Register Your Small Shop or Service",
    subtitle: "Express setup for local Jaipur shops, stalls, salons, repairs, gyms, and neighborhood services — no GST required!",
    estMinutes: "~2 min",
    defaultCategory: "local-markets",
    icon: Store,
    heroImg: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=900&q=80",
    categories: [
      { slug: "local-markets", label: "Local Shop / Kirana / Handicrafts" },
      { slug: "shopping", label: "Boutique / Clothing / Retail" },
      { slug: "electronics-and-repairs", label: "Mobile / Laptop Repair & Tech" },
      { slug: "salons-and-spas", label: "Salon / Barber / Spa" },
      { slug: "gyms-and-fitness", label: "Gym / Yoga / Fitness" },
      { slug: "home-services", label: "Home Services (AC, Electric, etc.)" },
      { slug: "sports-and-turf", label: "Sports Turf / Box Cricket" },
      { slug: "gaming-zones", label: "Gaming Zone / Arcade" },
      { slug: "education-and-libraries", label: "Library / Reading Room" },
      { slug: "transportation", label: "Bike / Car Rental / Auto" },
      { slug: "pet-services", label: "Pet Grooming / Supplies (No Vet)" },
    ],
    amenityChoices: [
      { slug: "parking", label: "Parking" },
      { slug: "ac", label: "AC" },
      { slug: "wifi", label: "WiFi" },
      { slug: "student-discount", label: "Student Discount" },
      { slug: "family-friendly", label: "Family Friendly" },
      { slug: "late-night", label: "Late Hours" },
    ],
    steps: ["Shop Info", "Location & Hours", "Pricing & Services", "Photos & Owner", "Confirm & Go Live Queue"],
    priceLabel: "Starting price (₹)",
    samplePlaceholder: "e.g. Sharma Chai Corner, ByteCare Repairs, StyleHub Salon...",
    docChoices: ["No GST Needed (Small Shop Self-Declaration)", "Shop Act / Udyam Certificate", "GST Number (Optional)"],
  },
};

const JAIPUR_AREAS: Record<string, [number, number]> = {
  "Malviya Nagar": [26.8549, 75.8056],
  "Mansarovar": [26.8682, 75.7644],
  "Vaishali Nagar": [26.9125, 75.7366],
  "C-Scheme": [26.9065, 75.7988],
  "Raja Park": [26.8926, 75.8294],
  "Jagatpura": [26.8355, 75.8452],
  "Sitapura": [26.7824, 75.8270],
  "Kukas": [27.0398, 75.8942],
  "Amer": [26.9855, 75.8513],
  "Civil Lines": [26.9069, 75.7755],
  "Bani Park": [26.9255, 75.7924],
  "Tonk Road": [26.8617, 75.7963],
  "MI Road": [26.9163, 75.8141],
  "Johari Bazaar": [26.9195, 75.8266],
  "Bapu Bazaar": [26.9182, 75.8224],
};

export function PartnerRegisterWizard({ partnerType }: { partnerType: PartnerType }) {
  const cfg = PARTNER_CONFIGS[partnerType] || PARTNER_CONFIGS.shop;
  const Icon = cfg.icon;
  const router = useRouter();
  const { user, refreshUser, showToast } = useApp();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedSlug, setSubmittedSlug] = useState<string | null>(null);

  const [form, setForm] = useState({
    display_name: "",
    legal_name: "",
    category_slug: cfg.defaultCategory,
    description: "",
    area_name: "Malviya Nagar",
    address: "",
    latitude: 26.8549,
    longitude: 75.8056,
    opening_time: partnerType === "hotel" ? "12:00" : "09:30",
    closing_time: partnerType === "hotel" ? "11:00" : "22:30",
    price_min: partnerType === "hotel" ? 2500 : partnerType === "shop" ? 100 : 250,
    price_max: partnerType === "hotel" ? 6500 : partnerType === "shop" ? 500 : 750,
    amenities: [] as string[],
    photos: [cfg.heroImg],
    newPhotoUrl: "",
    owner_name: "",
    owner_phone: "",
    owner_email: "",
    gst_number: "",
    document_type: cfg.docChoices[0],
    document_ref: "",
    menu_items: [
      { name: partnerType === "cafe" ? "Cold Coffee / Signature Latte" : "Special Thali / House Starter", price: 220, is_veg: true, is_bestseller: true },
    ],
    rooms: [
      { name: "Deluxe AC Room", description: "Comfortable double room with WiFi", price_per_night: 2800, max_guests: 2, total_units: 4 },
    ],
  });

  // Hydrate owner details & local draft
  useEffect(() => {
    const draftKey = `fe_partner_draft_${partnerType}`;
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed }));
      }
    } catch {}
  }, [partnerType]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        owner_name: prev.owner_name || user.full_name || "",
        owner_email: prev.owner_email || user.email || "",
        owner_phone: prev.owner_phone || user.phone || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(`fe_partner_draft_${partnerType}`, JSON.stringify(form));
    } catch {}
  }, [form, partnerType]);

  const upd = (key: string, val: any) => setForm((p) => ({ ...p, [key]: val }));

  const toggleAmenity = (slug: string) => {
    setForm((p) => ({
      ...p,
      amenities: p.amenities.includes(slug)
        ? p.amenities.filter((x) => x !== slug)
        : [...p.amenities, slug],
    }));
  };

  const selectArea = (area: string) => {
    const coords = JAIPUR_AREAS[area];
    setForm((p) => ({
      ...p,
      area_name: area,
      latitude: coords ? coords[0] : p.latitude,
      longitude: coords ? coords[1] : p.longitude,
    }));
  };

  const addPhoto = () => {
    const u = form.newPhotoUrl.trim();
    if (!u) return;
    setForm((p) => ({ ...p, photos: [...p.photos, u], newPhotoUrl: "" }));
  };

  const validateStep = (): string | null => {
    if (step === 0 && !form.display_name.trim()) return "Please enter your business or shop name.";
    if (step === 1 && !form.address.trim()) return "Please enter your street address / landmark.";
    if (step === 3 && (!form.owner_name.trim() || !form.owner_phone.trim()))
      return "Please enter owner name and contact mobile number.";
    return null;
  };

  const next = () => {
    const err = validateStep();
    if (err) {
      setErrorMsg(err);
      return;
    }
    setErrorMsg(null);
    setStep((s) => Math.min(cfg.steps.length - 1, s + 1));
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!user) {
      showToast("Please sign in or register first — your draft is saved safely!");
      router.push("/auth/register");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<any>("/merchant/businesses/register-wizard", {
        method: "POST",
        body: JSON.stringify({
          owner_name: form.owner_name,
          owner_phone: form.owner_phone,
          owner_email: form.owner_email || user.email,
          gst_number: form.gst_number || null,
          legal_name: form.legal_name || form.display_name,
          display_name: form.display_name,
          business_type: cfg.type,
          category_slug: form.category_slug,
          area_name: form.area_name,
          address: form.address,
          latitude: form.latitude,
          longitude: form.longitude,
          description: form.description || `${form.display_name} in ${form.area_name}, Jaipur.`,
          photos: form.photos.filter(Boolean),
          price_min: Number(form.price_min) || 0,
          price_max: Number(form.price_max) || Number(form.price_min) || 0,
          amenities: form.amenities,
          menu_items: cfg.showMenuBuilder ? form.menu_items.filter((m) => m.name.trim()) : [],
          rooms: cfg.showRoomBuilder ? form.rooms.filter((r) => r.name.trim()) : [],
          opening_time: form.opening_time,
          closing_time: form.closing_time,
          document_type: form.document_type,
          document_ref: form.document_ref || "SMALL-SHOP-SELF-DECLARED",
        }),
      });
      localStorage.removeItem(`fe_partner_draft_${partnerType}`);
      await refreshUser();
      setSubmittedSlug(res.slug);
      showToast("Submitted successfully! Your business is in the verification queue.");
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedSlug) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-green-50 text-success mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-extrabold text-ink">
          Congratulations! {form.display_name} is Submitted
        </h1>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          Your {cfg.type} listing is now inside the Admin Verification Queue. Once approved, it will immediately appear in Jaipur search, maps, and Find AI recommendations!
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/merchant"
            className="px-6 py-3 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition"
          >
            Open Merchant Dashboard
          </Link>
          <Link
            href="/list-your-business"
            className="px-6 py-3 rounded-full border border-surface-border text-ink font-bold text-sm hover:border-ink transition"
          >
            List Another Business
          </Link>
        </div>
      </div>
    );
  }

  const pct = Math.round(((step + 1) / cfg.steps.length) * 100);

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href="/list-your-business"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-brand"
        >
          <ArrowLeft className="w-4 h-4" /> All Business Types
        </Link>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-soft text-brand text-xs font-bold">
          <Clock className="w-3.5 h-3.5" /> {cfg.estMinutes} · Auto-saved draft
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT STICKY PROGRESS RAIL */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
          <div className="p-6 rounded-[26px] bg-white border border-surface-border shadow-card space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand text-white flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-extrabold text-lg text-ink leading-tight">{cfg.title}</h1>
                <p className="text-xs text-ink-muted mt-0.5">{cfg.subtitle}</p>
              </div>
            </div>

            {/* Progress bar */}
            <div>
              <div className="flex justify-between text-xs font-bold mb-1.5">
                <span className="text-ink-muted">Progress</span>
                <span className="text-brand font-mono">{pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                <div
                  className="h-full bg-brand rounded-full transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            {/* Vertical Stepper */}
            <ol className="space-y-2">
              {cfg.steps.map((label, idx) => {
                const active = idx === step;
                const done = idx < step;
                return (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => idx <= step && setStep(idx)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold transition ${
                        active
                          ? "bg-brand-soft text-brand font-bold"
                          : done
                          ? "text-ink hover:bg-surface-subtle"
                          : "text-ink-muted"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                          done
                            ? "bg-success text-white"
                            : active
                            ? "bg-brand text-white"
                            : "bg-surface-subtle text-ink-muted"
                        }`}
                      >
                        {done ? "✓" : idx + 1}
                      </span>
                      <span>{label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {/* Small photo trust banner */}
            <div className="rounded-2xl overflow-hidden border border-surface-border relative h-32">
              <img src={cfg.heroImg} alt={cfg.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 text-white text-[11px] font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-green-400" />
                Free to start · No hidden charges
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT FORM WORKSPACE */}
        <div className="lg:col-span-8 bg-white rounded-[28px] border border-surface-border shadow-card p-6 sm:p-9 space-y-6">
          <div className="border-b border-surface-border pb-4 flex items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold text-brand uppercase tracking-wider">
                Step {step + 1} of {cfg.steps.length}
              </span>
              <h2 className="text-2xl font-extrabold text-ink mt-0.5">{cfg.steps[step]}</h2>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-brand-soft border border-brand-border text-xs font-bold text-brand">
              {errorMsg}
            </div>
          )}

          {/* STEP 0: Identity */}
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">
                  Public Name (Customers see this) *
                </label>
                <input
                  value={form.display_name}
                  onChange={(e) => upd("display_name", e.target.value)}
                  placeholder={cfg.samplePlaceholder}
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm font-semibold focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">
                  Registered / Legal Name (Optional for small shops)
                </label>
                <input
                  value={form.legal_name}
                  onChange={(e) => upd("legal_name", e.target.value)}
                  placeholder="Same as public name if unregistered"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">Category *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
                  {cfg.categories.map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => upd("category_slug", c.slug)}
                      className={`p-3.5 rounded-2xl border-2 text-left text-sm font-bold transition ${
                        form.category_slug === c.slug
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-surface-border text-ink hover:border-brand/40"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">
                  Short Story / Highlights
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => upd("description", e.target.value)}
                  placeholder="Tell Jaipur customers what makes your place special..."
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
                />
              </div>
            </div>
          )}

          {/* STEP 1: Location & Hours */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">
                  Select Jaipur Area (auto-pins coordinates)
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {Object.keys(JAIPUR_AREAS).map((area) => (
                    <button
                      type="button"
                      key={area}
                      onClick={() => selectArea(area)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                        form.area_name === area
                          ? "bg-ink text-white border-ink"
                          : "bg-white text-ink border-surface-border hover:border-brand"
                      }`}
                    >
                      {area}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">
                  Full Street Address & Landmark *
                </label>
                <input
                  value={form.address}
                  onChange={(e) => upd("address", e.target.value)}
                  placeholder="e.g. Shop 12, Near Gaurav Tower, Malviya Nagar, Jaipur"
                  className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">Latitude</label>
                  <input type="number" step="0.0001" value={form.latitude} onChange={(e) => upd("latitude", Number(e.target.value))} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border text-xs font-mono" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">Longitude</label>
                  <input type="number" step="0.0001" value={form.longitude} onChange={(e) => upd("longitude", Number(e.target.value))} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border text-xs font-mono" />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-surface-border">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase text-ink-muted">
                    {partnerType === "hotel" ? "Check-In / Check-Out Times" : "Opening & Closing Hours"}
                  </label>
                  <div className="flex gap-1.5">
                    {[
                      ["09:00", "22:00", "9–10 PM"],
                      ["11:00", "23:30", "11–11:30"],
                      ["00:00", "23:59", "24 Hours"],
                    ].map(([o, c, lbl]) => (
                      <button
                        type="button"
                        key={lbl}
                        onClick={() => setForm((p) => ({ ...p, opening_time: o, closing_time: c }))}
                        className="px-2.5 py-1 rounded-full bg-surface-subtle hover:bg-brand-soft hover:text-brand text-[11px] font-bold"
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input type="time" value={form.opening_time} onChange={(e) => upd("opening_time", e.target.value)} className="px-3 py-2.5 rounded-xl border border-surface-border text-sm" />
                  <input type="time" value={form.closing_time} onChange={(e) => upd("closing_time", e.target.value)} className="px-3 py-2.5 rounded-xl border border-surface-border text-sm" />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Pricing, Amenities, Menu / Room Builder */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">{cfg.priceLabel}</label>
                  <input type="number" min={0} value={form.price_min} onChange={(e) => upd("price_min", Number(e.target.value))} className="mt-1 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm font-bold" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">Upper / Premium Price (₹)</label>
                  <input type="number" min={0} value={form.price_max} onChange={(e) => upd("price_max", Number(e.target.value))} className="mt-1 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm font-bold" />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">Amenities & Highlights</label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {cfg.amenityChoices.map((am) => (
                    <button
                      type="button"
                      key={am.slug}
                      onClick={() => toggleAmenity(am.slug)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                        form.amenities.includes(am.slug)
                          ? "bg-brand text-white border-brand"
                          : "bg-white text-ink border-surface-border hover:border-brand"
                      }`}
                    >
                      {form.amenities.includes(am.slug) ? "✓ " : ""}{am.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tailored Menu Builder for Cafes / Restaurants */}
              {cfg.showMenuBuilder && (
                <div className="space-y-3 pt-4 border-t border-surface-border">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase text-ink-muted">Signature Menu Items (Optional)</label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          menu_items: [...p.menu_items, { name: "", price: 150, is_veg: true, is_bestseller: false }],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Item
                    </button>
                  </div>
                  {form.menu_items.map((mi, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        value={mi.name}
                        onChange={(e) => {
                          const next = [...form.menu_items];
                          next[idx].name = e.target.value;
                          upd("menu_items", next);
                        }}
                        placeholder="Item name"
                        className="col-span-6 px-3 py-2 rounded-xl border border-surface-border text-sm"
                      />
                      <input
                        type="number"
                        value={mi.price}
                        onChange={(e) => {
                          const next = [...form.menu_items];
                          next[idx].price = Number(e.target.value);
                          upd("menu_items", next);
                        }}
                        placeholder="₹"
                        className="col-span-3 px-3 py-2 rounded-xl border border-surface-border text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...form.menu_items];
                          next[idx].is_veg = !next[idx].is_veg;
                          upd("menu_items", next);
                        }}
                        className={`col-span-2 py-2 rounded-xl text-[11px] font-bold border ${
                          mi.is_veg ? "border-success text-success bg-green-50" : "border-brand text-brand bg-brand-soft"
                        }`}
                      >
                        {mi.is_veg ? "Veg" : "Non-Veg"}
                      </button>
                      <button
                        type="button"
                        onClick={() => upd("menu_items", form.menu_items.filter((_, i) => i !== idx))}
                        className="col-span-1 flex justify-center text-ink-muted hover:text-brand"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Tailored Room Builder for Hotels / Resorts / Villas */}
              {cfg.showRoomBuilder && (
                <div className="space-y-3 pt-4 border-t border-surface-border">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase text-ink-muted">Room / Villa Options</label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          rooms: [...p.rooms, { name: "", description: "", price_per_night: 3500, max_guests: 2, total_units: 2 }],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Room Type
                    </button>
                  </div>
                  {form.rooms.map((rm, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-surface-subtle border border-surface-border grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        value={rm.name}
                        onChange={(e) => {
                          const next = [...form.rooms];
                          next[idx].name = e.target.value;
                          upd("rooms", next);
                        }}
                        placeholder="Room name (e.g. Royal Suite)"
                        className="sm:col-span-5 px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
                      />
                      <input
                        type="number"
                        value={rm.price_per_night}
                        onChange={(e) => {
                          const next = [...form.rooms];
                          next[idx].price_per_night = Number(e.target.value);
                          upd("rooms", next);
                        }}
                        placeholder="₹/night"
                        className="sm:col-span-3 px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        value={rm.max_guests}
                        onChange={(e) => {
                          const next = [...form.rooms];
                          next[idx].max_guests = Number(e.target.value);
                          upd("rooms", next);
                        }}
                        placeholder="Guests"
                        className="sm:col-span-3 px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => upd("rooms", form.rooms.filter((_, i) => i !== idx))}
                        className="sm:col-span-1 flex items-center justify-center text-ink-muted hover:text-brand"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: Photos & Owner Info */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase text-ink-muted flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-brand" /> Business Photos (URL preview)
                </label>
                <div className="flex gap-2">
                  <input
                    value={form.newPhotoUrl}
                    onChange={(e) => upd("newPhotoUrl", e.target.value)}
                    placeholder="Paste high-resolution photo URL..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-surface-border text-sm"
                  />
                  <button type="button" onClick={addPhoto} className="px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-bold">
                    Add
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {form.photos.map((url, idx) => (
                    <div key={idx} className="relative h-28 rounded-2xl overflow-hidden border border-surface-border bg-surface-subtle group">
                      <img src={url} alt="Business preview" className="w-full h-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-brand text-white text-[10px] font-bold">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => upd("photos", form.photos.filter((_, i) => i !== idx))}
                        className="absolute top-2 right-2 p-1 rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-surface-border">
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">Owner Name *</label>
                  <input value={form.owner_name} onChange={(e) => upd("owner_name", e.target.value)} className="mt-1 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">Mobile Number *</label>
                  <input value={form.owner_phone} onChange={(e) => upd("owner_phone", e.target.value)} placeholder="+91 98XXXXXXXX" className="mt-1 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold uppercase text-ink-muted">Business Email</label>
                  <input type="email" value={form.owner_email} onChange={(e) => upd("owner_email", e.target.value)} className="mt-1 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm" />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Verification & Live Customer Card Preview */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">Verification Option</label>
                  <select value={form.document_type} onChange={(e) => upd("document_type", e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm">
                    {cfg.docChoices.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-ink-muted">Document / GST Ref (Optional)</label>
                  <input value={form.document_ref} onChange={(e) => upd("document_ref", e.target.value)} placeholder="Optional for small shops" className="mt-1 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm" />
                </div>
              </div>

              {/* LIVE PREVIEW OF HOW CUSTOMERS SEE THIS LISTING */}
              <div className="pt-4 border-t border-surface-border space-y-3">
                <div className="text-xs font-bold uppercase text-brand tracking-wider">
                  Live Customer Card Preview
                </div>
                <div className="max-w-sm rounded-[22px] border border-surface-border overflow-hidden shadow-card bg-white">
                  <div className="relative h-44 bg-surface-subtle">
                    <img src={form.photos[0] || cfg.heroImg} alt="Preview" className="w-full h-full object-cover" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white text-ink text-[11px] font-bold">
                      {cfg.categories.find((c) => c.slug === form.category_slug)?.label || cfg.type}
                    </span>
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-success text-white text-[10px] font-bold">
                      <BadgeCheck className="w-3 h-3" /> Pending Verify
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="font-extrabold text-ink text-base truncate">
                        {form.display_name || "Your Business Name"}
                      </div>
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-brand bg-brand-soft px-2 py-0.5 rounded-lg">
                        <Star className="w-3 h-3 fill-brand" /> New
                      </span>
                    </div>
                    <div className="text-xs text-ink-muted flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-brand" /> {form.area_name}, Jaipur
                    </div>
                    <div className="pt-2 border-t border-surface-border flex justify-between items-center text-xs">
                      <span className="font-bold text-ink">
                        {formatINR(form.price_min)}–{formatINR(form.price_max)}
                      </span>
                      <span className="text-ink-muted">{form.opening_time} – {form.closing_time}</span>
                    </div>
                  </div>
                </div>
              </div>

              {!user && (
                <div className="p-4 rounded-2xl bg-brand-soft border border-brand-border text-xs text-ink">
                  <strong className="text-brand">Almost done!</strong> Your form draft is auto-saved.{" "}
                  <Link href="/auth/register" className="underline font-bold text-brand">
                    Sign in / Register as Business Owner
                  </Link>{" "}
                  to submit live for admin approval.
                </div>
              )}
            </div>
          )}

          {/* Navigation Controls */}
          <div className="pt-5 border-t border-surface-border flex items-center justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => s - 1)}
              className="inline-flex items-center gap-1 px-5 py-2.5 rounded-full border border-surface-border text-sm font-bold disabled:opacity-40 hover:border-ink transition"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            {step < cfg.steps.length - 1 ? (
              <button
                type="button"
                onClick={next}
                className="inline-flex items-center gap-1 px-7 py-3 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-bold shadow-red transition"
              >
                Continue <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-bold shadow-red transition disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit for Verification"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
