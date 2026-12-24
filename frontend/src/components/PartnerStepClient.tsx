"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  MapPin,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { CinematicSplitLayout } from "@/components/CinematicSplitLayout";
import {
  clearPartnerDraft,
  defaultPartnerDraft,
  JAIPUR_AREAS,
  loadPartnerDraft,
  PARTNER_META,
  savePartnerDraft,
  type PartnerDraft,
  type PartnerFlowType,
} from "@/lib/partnerDraft";

export type StepSlug = "owner" | "business" | "location" | "offerings" | "photos" | "review";

const STEP_ORDER: StepSlug[] = ["owner", "business", "location", "offerings", "photos", "review"];

const STEP_COPY: Record<StepSlug, { label: string; headline: string; subline: string }> = {
  owner: {
    label: "Step 1 · Owner Details",
    headline: "Who’s Behind the Brand?",
    subline: "Start with your full name, date of birth, Gmail, and contact number.",
  },
  business: {
    label: "Step 2 · Business Identity",
    headline: "Name Your Legacy.",
    subline: "Tell Jaipur customers what you’re called and what makes your place unforgettable.",
  },
  location: {
    label: "Step 3 · Location & Hours",
    headline: "Pin Your Territory.",
    subline: "Choose your Jaipur neighborhood so nearby searchers find you immediately.",
  },
  offerings: {
    label: "Step 4 · Pricing & Menu/Rooms",
    headline: "Showcase What You Offer.",
    subline: "Add pricing, amenities, signature menu dishes, or room tariffs.",
  },
  photos: {
    label: "Step 5 · Photos & Verify",
    headline: "Stand Out Visually.",
    subline: "Add photo links and verification details — small shops can skip GST cleanly.",
  },
  review: {
    label: "Step 6 · Final Preview",
    headline: "Ready to Launch?",
    subline: "Inspect your live customer card before sending it to our verification queue.",
  },
};

export function PartnerStepClient({
  partnerType,
  stepSlug,
}: {
  partnerType: PartnerFlowType;
  stepSlug: StepSlug;
}) {
  const router = useRouter();
  const { user, refreshUser, showToast } = useApp();
  const meta = PARTNER_META[partnerType] || PARTNER_META.shop;
  const idx = STEP_ORDER.indexOf(stepSlug);
  const copy = STEP_COPY[stepSlug];

  const [draft, setDraft] = useState<PartnerDraft>(() => defaultPartnerDraft(partnerType));
  const [photoInput, setPhotoInput] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneName, setDoneName] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadPartnerDraft(partnerType);
    if (user) {
      loaded.owner_name = loaded.owner_name || user.full_name || "";
      loaded.owner_email = loaded.owner_email || user.email || "";
      loaded.owner_phone = loaded.owner_phone || user.phone || "";
    }
    setDraft(loaded);
  }, [partnerType, user]);

  const upd = (patch: Partial<PartnerDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      savePartnerDraft(partnerType, patch);
      return next;
    });
  };

  const base = `/list-your-business/register/${partnerType}`;
  const prevHref = idx === 0 ? "/list-your-business" : `${base}/${STEP_ORDER[idx - 1]}`;
  const nextHref = idx < STEP_ORDER.length - 1 ? `${base}/${STEP_ORDER[idx + 1]}` : null;

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (stepSlug === "owner") {
      if (!draft.owner_name.trim() || !draft.owner_dob || !draft.owner_email.includes("@") || !draft.owner_phone.trim()) {
        setErr("Please fill Full Name, Date of Birth, valid Gmail/Email, and Mobile Number.");
        return;
      }
    }
    if (stepSlug === "business" && !draft.display_name.trim()) {
      setErr("Please enter your business name.");
      return;
    }
    if (stepSlug === "location" && !draft.address.trim()) {
      setErr("Please enter your street address / landmark.");
      return;
    }
    savePartnerDraft(partnerType, draft);
    if (nextHref) router.push(nextHref);
  };

  const handleFinalSubmit = async () => {
    setErr(null);
    if (!user) {
      localStorage.setItem("fe_post_login_redirect", `${base}/review`);
      showToast("Please sign in to submit — your complete draft is saved!");
      router.push("/auth/login?intent=business");
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch("/merchant/businesses/register-wizard", {
        method: "POST",
        body: JSON.stringify({
          owner_name: draft.owner_name,
          owner_phone: draft.owner_phone,
          owner_email: draft.owner_email || user.email,
          gst_number: draft.gst_number || null,
          legal_name: draft.legal_name || draft.display_name,
          display_name: draft.display_name,
          business_type: partnerType,
          category_slug: draft.category_slug,
          area_name: draft.area_name,
          address: draft.address,
          latitude: draft.latitude,
          longitude: draft.longitude,
          description: draft.description || `${draft.display_name} in ${draft.area_name}, Jaipur.`,
          photos: draft.photos.filter(Boolean),
          price_min: Number(draft.price_min) || 0,
          price_max: Number(draft.price_max) || Number(draft.price_min) || 0,
          amenities: draft.amenities,
          menu_items: meta.showMenu ? draft.menu_items.filter((m) => m.name.trim()) : [],
          rooms: meta.showRooms ? draft.rooms.filter((r) => r.name.trim()) : [],
          opening_time: draft.opening_time,
          closing_time: draft.closing_time,
          document_type: draft.document_type,
          document_ref: draft.document_ref || "SMALL-SHOP-SELF-DECLARED",
        }),
      });
      const submitted = draft.display_name;
      clearPartnerDraft(partnerType);
      await refreshUser();
      setDoneName(submitted);
      showToast("Business submitted for verification!");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (doneName) {
    return (
      <CinematicSplitLayout
        eyebrow={`${meta.label} · Complete`}
        headline="Welcome Aboard!"
        subline="Your business is now in the verification queue and ready to shine across Jaipur."
        stepCurrent={6}
        stepTotal={6}
        stepLabel="Submitted Successfully"
        backHref="/home"
      >
        <div className="text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-green-50 text-success mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-3xl font-extrabold text-ink">{doneName} Submitted!</h1>
          <p className="text-sm text-ink-muted">
            Admin verification ke baad aapka listing Jaipur search, maps, aur Find AI recommendations me live ho jayega.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/merchant" className="px-6 py-3 rounded-full bg-brand text-white text-sm font-bold shadow-red">
              Open Merchant Studio
            </Link>
            <Link href="/list-your-business" className="px-6 py-3 rounded-full border border-surface-border text-sm font-bold">
              List Another Business
            </Link>
          </div>
        </div>
      </CinematicSplitLayout>
    );
  }

  return (
    <CinematicSplitLayout
      eyebrow={meta.label}
      headline={copy.headline}
      subline={copy.subline}
      stepCurrent={idx + 1}
      stepTotal={STEP_ORDER.length}
      stepLabel={copy.label}
      backHref={prevHref}
      backLabel={idx === 0 ? "All Types" : "Previous Step"}
    >
      <form onSubmit={handleNext} className="space-y-5">
        <div>
          <span className="font-mono text-xs font-bold text-brand uppercase tracking-widest">
            Step 0{idx + 1} / 0{STEP_ORDER.length} · {meta.label}
          </span>
          <h1 className="text-3xl font-extrabold text-ink mt-1">
            {copy.label.split("·")[1]?.trim() || copy.label}
          </h1>
        </div>

        {err && (
          <div className="p-3 rounded-xl bg-brand-soft border border-brand-border text-xs font-bold text-brand">
            {err}
          </div>
        )}

        {/* PAGE 1: OWNER PERSONAL DETAILS */}
        {stepSlug === "owner" && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Full Name *</label>
              <input
                required
                value={draft.owner_name}
                onChange={(e) => upd({ owner_name: e.target.value })}
                placeholder="e.g. Rajesh Verma"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Date of Birth (DOB) *</label>
              <input
                type="date"
                required
                value={draft.owner_dob}
                onChange={(e) => upd({ owner_dob: e.target.value })}
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Gmail / Email Address *</label>
              <input
                type="email"
                required
                value={draft.owner_email}
                onChange={(e) => upd({ owner_email: e.target.value })}
                placeholder="yourname@gmail.com"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Mobile Number *</label>
              <input
                type="tel"
                required
                value={draft.owner_phone}
                onChange={(e) => upd({ owner_phone: e.target.value })}
                placeholder="+91 98XXXXXXXX"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        )}

        {/* PAGE 2: BUSINESS IDENTITY */}
        {stepSlug === "business" && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Business / Shop Name *</label>
              <input
                required
                value={draft.display_name}
                onChange={(e) => upd({ display_name: e.target.value })}
                placeholder="Name customers will see"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm font-semibold focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Legal Name (Optional)</label>
              <input
                value={draft.legal_name}
                onChange={(e) => upd({ legal_name: e.target.value })}
                placeholder="Optional for small shops"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Category</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1.5 max-h-48 overflow-y-auto pr-1">
                {meta.categories.map((c) => (
                  <button
                    type="button"
                    key={c.slug}
                    onClick={() => upd({ category_slug: c.slug })}
                    className={`p-3 rounded-xl border-2 text-left text-xs font-bold transition ${
                      draft.category_slug === c.slug
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-surface-border hover:border-brand/40"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Short Story / Highlight</label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => upd({ description: e.target.value })}
                placeholder="What makes your business special?"
                className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        )}

        {/* PAGE 3: LOCATION & HOURS */}
        {stepSlug === "location" && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Pick Jaipur Area</label>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {Object.keys(JAIPUR_AREAS).map((area) => (
                  <button
                    type="button"
                    key={area}
                    onClick={() =>
                      upd({
                        area_name: area,
                        latitude: JAIPUR_AREAS[area][0],
                        longitude: JAIPUR_AREAS[area][1],
                      })
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                      draft.area_name === area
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
              <label className="text-xs font-bold uppercase text-ink-muted">Full Address & Landmark *</label>
              <input
                required
                value={draft.address}
                onChange={(e) => upd({ address: e.target.value })}
                placeholder="Shop/Plot number, road, nearby landmark"
                className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">
                  {partnerType === "hotel" ? "Check-In" : "Opens"}
                </label>
                <input
                  type="time"
                  value={draft.opening_time}
                  onChange={(e) => upd({ opening_time: e.target.value })}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">
                  {partnerType === "hotel" ? "Check-Out" : "Closes"}
                </label>
                <input
                  type="time"
                  value={draft.closing_time}
                  onChange={(e) => upd({ closing_time: e.target.value })}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* PAGE 4: PRICING, AMENITIES & MENU/ROOMS */}
        {stepSlug === "offerings" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">Min Price (₹)</label>
                <input
                  type="number"
                  value={draft.price_min}
                  onChange={(e) => upd({ price_min: Number(e.target.value) })}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border text-sm font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">Max Price (₹)</label>
                <input
                  type="number"
                  value={draft.price_max}
                  onChange={(e) => upd({ price_max: Number(e.target.value) })}
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Amenities</label>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {meta.amenities.map((am) => {
                  const active = draft.amenities.includes(am.slug);
                  return (
                    <button
                      type="button"
                      key={am.slug}
                      onClick={() =>
                        upd({
                          amenities: active
                            ? draft.amenities.filter((x) => x !== am.slug)
                            : [...draft.amenities, am.slug],
                        })
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                        active ? "bg-brand text-white border-brand" : "bg-white border-surface-border hover:border-brand"
                      }`}
                    >
                      {active ? "✓ " : ""}{am.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {meta.showMenu && (
              <div className="space-y-2 pt-2 border-t border-surface-border">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold uppercase text-ink-muted">Signature Menu</label>
                  <button
                    type="button"
                    onClick={() =>
                      upd({
                        menu_items: [
                          ...draft.menu_items,
                          { name: "", price: 180, is_veg: true, is_bestseller: false },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Dish
                  </button>
                </div>
                {draft.menu_items.map((mi, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      value={mi.name}
                      onChange={(e) => {
                        const next = [...draft.menu_items];
                        next[i].name = e.target.value;
                        upd({ menu_items: next });
                      }}
                      placeholder="Dish / Drink"
                      className="flex-1 px-3 py-2 rounded-xl border border-surface-border text-xs"
                    />
                    <input
                      type="number"
                      value={mi.price}
                      onChange={(e) => {
                        const next = [...draft.menu_items];
                        next[i].price = Number(e.target.value);
                        upd({ menu_items: next });
                      }}
                      className="w-20 px-2 py-2 rounded-xl border border-surface-border text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => upd({ menu_items: draft.menu_items.filter((_, k) => k !== i) })}
                      className="text-ink-muted hover:text-brand"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {meta.showRooms && (
              <div className="space-y-2 pt-2 border-t border-surface-border">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold uppercase text-ink-muted">Room Options</label>
                  <button
                    type="button"
                    onClick={() =>
                      upd({
                        rooms: [
                          ...draft.rooms,
                          { name: "", description: "", price_per_night: 3500, max_guests: 2, total_units: 2 },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Room
                  </button>
                </div>
                {draft.rooms.map((rm, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      value={rm.name}
                      onChange={(e) => {
                        const next = [...draft.rooms];
                        next[i].name = e.target.value;
                        upd({ rooms: next });
                      }}
                      placeholder="Room type"
                      className="flex-1 px-3 py-2 rounded-xl border border-surface-border text-xs"
                    />
                    <input
                      type="number"
                      value={rm.price_per_night}
                      onChange={(e) => {
                        const next = [...draft.rooms];
                        next[i].price_per_night = Number(e.target.value);
                        upd({ rooms: next });
                      }}
                      className="w-24 px-2 py-2 rounded-xl border border-surface-border text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => upd({ rooms: draft.rooms.filter((_, k) => k !== i) })}
                      className="text-ink-muted hover:text-brand"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* PAGE 5: PHOTOS & VERIFICATION */}
        {stepSlug === "photos" && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Add Photo URL</label>
              <div className="flex gap-2 mt-1.5">
                <input
                  value={photoInput}
                  onChange={(e) => setPhotoInput(e.target.value)}
                  placeholder="https://..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-surface-border text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!photoInput.trim()) return;
                    upd({ photos: [...draft.photos, photoInput.trim()] });
                    setPhotoInput("");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-ink text-white text-xs font-bold"
                >
                  Add
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2.5 mt-3">
                {draft.photos.map((url, i) => (
                  <div key={i} className="relative h-20 rounded-xl overflow-hidden border border-surface-border">
                    <img src={url} alt="preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => upd({ photos: draft.photos.filter((_, k) => k !== i) })}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Verification Option</label>
              <select
                value={draft.document_type}
                onChange={(e) => upd({ document_type: e.target.value })}
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm"
              >
                {meta.docChoices.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-ink-muted">Document / GST Ref (Optional)</label>
              <input
                value={draft.document_ref}
                onChange={(e) => upd({ document_ref: e.target.value })}
                placeholder="Skip if small local shop"
                className="mt-1.5 w-full px-4 py-2.5 rounded-xl border border-surface-border text-sm"
              />
            </div>
          </div>
        )}

        {/* PAGE 6: REVIEW & SUBMIT */}
        {stepSlug === "review" && (
          <div className="space-y-4">
            <div className="rounded-[22px] border border-surface-border overflow-hidden shadow-card bg-white">
              <div className="relative h-40 bg-surface-subtle">
                <img src={draft.photos[0] || meta.heroImg} alt="preview" className="w-full h-full object-cover" />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white text-ink text-[11px] font-bold">
                  {meta.label}
                </span>
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-success text-white text-[10px] font-bold">
                  <BadgeCheck className="w-3 h-3" /> Ready
                </span>
              </div>
              <div className="p-4 space-y-1.5">
                <div className="flex justify-between items-start gap-2">
                  <div className="font-extrabold text-ink">{draft.display_name || "Your Business"}</div>
                  <span className="text-xs font-bold text-brand bg-brand-soft px-2 py-0.5 rounded-lg inline-flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-brand" /> New
                  </span>
                </div>
                <div className="text-xs text-ink-muted flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-brand" /> {draft.area_name}, Jaipur
                </div>
                <div className="text-xs font-bold text-ink pt-1.5 border-t border-surface-border flex justify-between">
                  <span>{formatINR(draft.price_min)}–{formatINR(draft.price_max)}</span>
                  <span className="text-ink-muted">{draft.opening_time} – {draft.closing_time}</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-surface-subtle border border-surface-border text-xs space-y-1">
              <div><strong>Owner:</strong> {draft.owner_name} ({draft.owner_dob || "DOB —"})</div>
              <div><strong>Contact:</strong> {draft.owner_email} · {draft.owner_phone}</div>
              <div><strong>Address:</strong> {draft.address}</div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex gap-3 pt-2">
          <Link
            href={prevHref}
            className="inline-flex items-center justify-center gap-1 px-5 py-3.5 rounded-full border border-surface-border text-sm font-bold hover:border-ink transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>

          {stepSlug === "review" ? (
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-bold shadow-red transition disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? "Submitting..." : user ? "Submit Business" : "Sign In & Submit"}
            </button>
          ) : (
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-bold shadow-red transition"
            >
              Next Step <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>
    </CinematicSplitLayout>
  );
}
