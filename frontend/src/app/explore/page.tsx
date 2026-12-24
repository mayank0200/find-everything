"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BellPlus,
  Filter,
  Grid2x2,
  List,
  Map as MapIcon,
  Scale,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { CategoryItem, ListingCard as ListingCardType } from "@/lib/types";
import { useApp } from "@/components/Providers";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { ListingCard } from "@/components/ListingCard";
import { LeafletMap } from "@/components/LeafletMap";

function ExploreContent() {
  const sp = useSearchParams();
  const { coords, compareSlugs, user, showToast } = useApp();

  const [q, setQ] = useState(sp.get("q") || "");
  const [category, setCategory] = useState(sp.get("category") || "");
  const [area, setArea] = useState(sp.get("area") || "");
  const [mood, setMood] = useState(sp.get("mood") || "");
  const [collection, setCollection] = useState(sp.get("collection") || "");
  const [maxPrice, setMaxPrice] = useState(sp.get("max_price") || "");
  const [minPrice, setMinPrice] = useState(sp.get("min_price") || "");
  const [minRating, setMinRating] = useState("");
  const [openNow, setOpenNow] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [instantBooking, setInstantBooking] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sort, setSort] = useState("recommended");
  const [view, setView] = useState<"grid" | "list" | "map">("grid");
  const [hiddenGems] = useState(sp.get("hidden_gems") === "true");
  const [trending] = useState(sp.get("trending") === "true");

  const [items, setItems] = useState<ListingCardType[]>([]);
  const [total, setTotal] = useState(0);
  const [parsedIntent, setParsedIntent] = useState<any>(null);
  const [apiMessage, setApiMessage] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQ(sp.get("q") || "");
    setCategory(sp.get("category") || "");
    setMood(sp.get("mood") || "");
    setCollection(sp.get("collection") || "");
    setMaxPrice(sp.get("max_price") || "");
    setMinPrice(sp.get("min_price") || "");
  }, [sp]);

  useEffect(() => {
    apiFetch<CategoryItem[]>("/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (area) params.set("area", area);
    if (mood) params.set("mood", mood);
    if (collection) params.set("collection", collection);
    if (maxPrice !== "") params.set("max_price", maxPrice);
    if (minPrice !== "") params.set("min_price", minPrice);
    if (minRating) params.set("min_rating", minRating);
    if (openNow) params.set("open_now", "true");
    if (verifiedOnly) params.set("verified_only", "true");
    if (instantBooking) params.set("instant_booking", "true");
    if (hiddenGems) params.set("hidden_gems", "true");
    if (trending) params.set("trending", "true");
    if (selectedAmenities.length > 0) params.set("amenity", selectedAmenities.join(","));
    params.set("sort", sort);
    params.set("lat", String(coords.lat));
    params.set("lng", String(coords.lng));
    params.set("limit", "60");

    apiFetch<any>(`/listings?${params.toString()}`)
      .then((res) => {
        setItems(res.items || []);
        setTotal(res.total || 0);
        setParsedIntent(res.parsed_intent || null);
        setApiMessage(res.message || null);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [q, category, area, mood, collection, maxPrice, minPrice, minRating, openNow, verifiedOnly, instantBooking, selectedAmenities, sort, coords.lat, coords.lng, hiddenGems, trending]);

  const toggleAmenity = (slug: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSaveAlert = async () => {
    if (!user) {
      showToast("Sign in to create a Find It For Me search alert.");
      return;
    }
    try {
      await apiFetch("/customer/saved-searches", {
        method: "POST",
        body: JSON.stringify({
          label: q || category || "Jaipur Alert",
          query: q || category || "Jaipur deals",
          max_budget: maxPrice ? Number(maxPrice) : null,
          alerts_enabled: true,
        }),
      });
      showToast("Saved search alert enabled in your dashboard!");
    } catch (e: any) {
      showToast(e.message);
    }
  };

  const resetFilters = () => {
    setCategory("");
    setArea("");
    setMood("");
    setCollection("");
    setMaxPrice("");
    setMinPrice("");
    setMinRating("");
    setOpenNow(false);
    setVerifiedOnly(false);
    setInstantBooking(false);
    setSelectedAmenities([]);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 max-w-4xl">
        <UniversalSearchBar initialQuery={q} compact />
      </div>

      {/* Parsed NLP Intent Strip */}
      {parsedIntent && parsedIntent.raw_query && (
        <div className="mb-6 p-4 rounded-2xl bg-brand-soft border border-brand-border flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-brand">
            <Sparkles className="w-4 h-4" /> Smart Search Understood:
          </span>
          <span className="px-2.5 py-1 rounded-full bg-white text-ink font-semibold">
            Intent: {parsedIntent.intent}
          </span>
          {parsedIntent.categories?.map((c: string) => (
            <span key={c} className="px-2.5 py-1 rounded-full bg-white text-ink font-semibold">
              Category: {c}
            </span>
          ))}
          {parsedIntent.areas?.map((a: string) => (
            <span key={a} className="px-2.5 py-1 rounded-full bg-white text-ink font-semibold">
              Area: {a}
            </span>
          ))}
          {parsedIntent.budget_max !== null && (
            <span className="px-2.5 py-1 rounded-full bg-white text-brand font-bold">
              Max ₹{parsedIntent.budget_max}
            </span>
          )}
          {parsedIntent.people_count && (
            <span className="px-2.5 py-1 rounded-full bg-white text-ink font-semibold">
              {parsedIntent.people_count} people
            </span>
          )}
          {parsedIntent.duration_mins && (
            <span className="px-2.5 py-1 rounded-full bg-white text-ink font-semibold">
              {parsedIntent.duration_mins} mins
            </span>
          )}
        </div>
      )}

      {apiMessage && (
        <div className="mb-6 p-4 rounded-2xl bg-brand-soft border border-brand-border text-sm text-brand font-semibold">
          {apiMessage}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters Sidebar */}
        <aside className="w-full lg:w-72 shrink-0 space-y-5 bg-surface-subtle p-5 rounded-[22px] border border-surface-border h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-ink flex items-center gap-2">
              <Filter className="w-4 h-4 text-brand" /> Filters
            </h2>
            <button onClick={resetFilters} className="text-xs font-bold text-brand hover:underline">
              Reset
            </button>
          </div>

          <div>
            <label className="text-xs font-bold text-ink-muted uppercase">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
            >
              <option value="">All 30 Categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.listing_count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold text-ink-muted uppercase">Jaipur Area</label>
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Malviya Nagar, C-Scheme"
              className="mt-1.5 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-bold text-ink-muted uppercase">Min ₹</label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="0"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-ink-muted uppercase">Max ₹</label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="5000"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-ink-muted uppercase">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(e.target.value)}
              className="mt-1.5 w-full px-3 py-2 rounded-xl border border-surface-border bg-white text-sm"
            >
              <option value="">Any Rating</option>
              <option value="4.5">4.5+ Stars</option>
              <option value="4.0">4.0+ Stars</option>
              <option value="3.5">3.5+ Stars</option>
            </select>
          </div>

          <div className="space-y-2 text-sm">
            {[
              { label: "Open Now", checked: openNow, set: setOpenNow },
              { label: "Verified Only", checked: verifiedOnly, set: setVerifiedOnly },
              { label: "Instant Booking", checked: instantBooking, set: setInstantBooking },
            ].map((t) => (
              <label key={t.label} className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={t.checked}
                  onChange={(e) => t.set(e.target.checked)}
                  className="accent-[#E31B23] w-4 h-4 rounded"
                />
                <span className="font-medium text-ink">{t.label}</span>
              </label>
            ))}
          </div>

          <div>
            <div className="text-xs font-bold text-ink-muted uppercase mb-2">Amenities</div>
            <div className="flex flex-wrap gap-1.5">
              {[
                ["wifi", "WiFi"],
                ["parking", "Parking"],
                ["ac", "AC"],
                ["outdoor-seating", "Outdoor"],
                ["rooftop", "Rooftop"],
                ["pet-friendly", "Pet Friendly"],
                ["couple-friendly", "Couple"],
                ["family-friendly", "Family"],
                ["student-discount", "Student Disc."],
                ["pool", "Pool"],
              ].map(([slug, label]) => (
                <button
                  key={slug}
                  onClick={() => toggleAmenity(slug)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                    selectedAmenities.includes(slug)
                      ? "bg-brand text-white border-brand"
                      : "bg-white text-ink border-surface-border hover:border-brand"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleSaveAlert}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-brand text-brand hover:bg-brand-soft text-xs font-bold transition"
          >
            <BellPlus className="w-4 h-4" /> Find It For Me Alert
          </button>
        </aside>

        {/* Results */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h1 className="text-2xl font-extrabold text-ink">
                {category
                  ? categories.find((c) => c.slug === category)?.name || category
                  : q
                  ? `Results for "${q}"`
                  : mood
                  ? `${mood.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}`
                  : "Explore Jaipur"}
              </h1>
              <p className="text-xs text-ink-muted mt-0.5">{total} matching places found</p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-2 rounded-xl border border-surface-border bg-white text-xs font-semibold"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="nearest">Nearest</option>
                <option value="highest_rated">Highest Rated</option>
                <option value="lowest_price">Lowest Price</option>
                <option value="best_value">Best Value</option>
                <option value="most_popular">Most Popular</option>
              </select>

              <div className="flex items-center bg-surface-subtle p-1 rounded-xl border border-surface-border">
                {[
                  { key: "grid", icon: Grid2x2, label: "Grid" },
                  { key: "list", icon: List, label: "List" },
                  { key: "map", icon: MapIcon, label: "Map" },
                ].map((v) => {
                  const Icon = v.icon;
                  return (
                    <button
                      key={v.key}
                      onClick={() => setView(v.key as any)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                        view === v.key ? "bg-white text-brand shadow-sm" : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" /> {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {compareSlugs.length > 0 && (
            <div className="mb-4 px-4 py-3 rounded-2xl bg-brand-soft border border-brand-border flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-brand flex items-center gap-2">
                <Scale className="w-4 h-4" /> {compareSlugs.length}/4 places selected for comparison
              </span>
              <Link
                href="/compare"
                className="px-4 py-1.5 rounded-full bg-brand text-white text-xs font-bold hover:bg-brand-dark transition"
              >
                Compare Now
              </Link>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-72 rounded-[20px] skeleton" />
              ))}
            </div>
          ) : view === "map" ? (
            <LeafletMap
              markers={items.map((it) => ({
                id: it.id,
                title: it.title,
                lat: it.latitude,
                lng: it.longitude,
                subtitle: `${it.area_name} · ${it.price_label}`,
                href: `/listings/${it.slug}`,
              }))}
              heightClass="h-[540px]"
            />
          ) : items.length === 0 ? (
            <div className="rounded-[24px] border border-surface-border bg-surface-subtle p-12 text-center">
              <X className="w-10 h-10 text-ink-muted mx-auto mb-3" />
              <h3 className="text-lg font-extrabold text-ink">No exact matches found</h3>
              <p className="text-sm text-ink-muted mt-1">
                Try clearing a filter or submit a custom request on Find My Deal.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <button
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-full border border-surface-border bg-white text-sm font-bold"
                >
                  Clear Filters
                </button>
                <Link
                  href="/find-my-deal"
                  className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-bold"
                >
                  Post on Find My Deal
                </Link>
              </div>
            </div>
          ) : (
            <div
              className={
                view === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                  : "space-y-4"
              }
            >
              {items.map((item) => (
                <ListingCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-muted">Loading explorer...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
