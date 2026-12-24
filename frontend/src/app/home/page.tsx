"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Compass,
  Flame,
  Handshake,
  LocateFixed,
  MapPin,
  PackageSearch,
  Plus,
  Search,
  Shuffle,
  Sparkles,
  Store,
  Timer,
  Users,
  Wallet,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import type {
  CategoryItem,
  CityItem,
  DealOffer,
  ListingCard as ListingCardType,
} from "@/lib/types";
import { useApp } from "@/components/Providers";
import { InteractiveDotGrid } from "@/components/InteractiveDotGrid";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import { CategoryIcon } from "@/components/CategoryIcon";
import { ListingCard } from "@/components/ListingCard";
import { DealCard } from "@/components/DealCard";

interface HomeData {
  stats: {
    total_listings: number;
    categories_count: number;
    verified_destinations: number;
    live_deals_count: number;
  };
  categories: CategoryItem[];
  trending: ListingCardType[];
  tourist_places: ListingCardType[];
  cafes_and_restaurants: ListingCardType[];
  hidden_gems: ListingCardType[];
  live_deals: DealOffer[];
  weekend_getaways: CityItem[];
}

const MOOD_CHIPS = [
  { slug: "date-night", label: "Date Night" },
  { slug: "friends-hangout", label: "Friends Hangout" },
  { slug: "adventurous", label: "Adventurous" },
  { slug: "family-outing", label: "Family Outing" },
  { slug: "solo-exploration", label: "Solo Exploration" },
  { slug: "peaceful-evening", label: "Peaceful Evening" },
  { slug: "birthday-celebration", label: "Birthday" },
  { slug: "study-and-work", label: "Study & Work" },
  { slug: "shopping-mood", label: "Shopping" },
  { slug: "food-exploration", label: "Foodie Trail" },
];

const BUDGET_TICKETS = [
  { code: "00", label: "Free", href: "/explore?max_price=0" },
  { code: "01", label: "Under ₹200", href: "/explore?max_price=200" },
  { code: "02", label: "Under ₹500", href: "/explore?max_price=500" },
  { code: "03", label: "Under ₹1000", href: "/explore?max_price=1000" },
  { code: "04", label: "Under ₹2000", href: "/explore?max_price=2000" },
  { code: "05", label: "Luxury", href: "/explore?min_price=3500" },
];

function HomePageContent() {
  const sp = useSearchParams();
  const isNearbyMode = sp.get("mode") === "nearby";
  const { coords, locationName, detectLocation } = useApp();

  const [data, setData] = useState<HomeData | null>(null);
  const [nearbyItems, setNearbyItems] = useState<ListingCardType[]>([]);
  const [nearbyRadius, setNearbyRadius] = useState(5);
  const [catFilter, setCatFilter] = useState("");
  const [showAllCats, setShowAllCats] = useState(false);

  useEffect(() => {
    apiFetch<HomeData>(`/homepage?lat=${coords.lat}&lng=${coords.lng}`)
      .then(setData)
      .catch(() => {});
  }, [coords.lat, coords.lng]);

  useEffect(() => {
    if (!isNearbyMode && locationName !== "Near Me") return;
    apiFetch<any>(
      `/listings?lat=${coords.lat}&lng=${coords.lng}&radius_km=${nearbyRadius}&sort=nearest&limit=8`
    )
      .then((res) => setNearbyItems(res.items || []))
      .catch(() => setNearbyItems([]));
  }, [isNearbyMode, locationName, coords.lat, coords.lng, nearbyRadius]);

  const filteredCategories = useMemo(() => {
    const list = data?.categories || [];
    const matched = catFilter.trim()
      ? list.filter((c) =>
          c.name.toLowerCase().includes(catFilter.trim().toLowerCase())
        )
      : list;
    return showAllCats || catFilter.trim() ? matched : matched.slice(0, 12);
  }, [data?.categories, catFilter, showAllCats]);

  const hasListings = (data?.stats?.total_listings ?? 0) > 0;
  const featuredItems = useMemo(() => {
    if (!data) return [];
    const merged = [
      ...data.trending,
      ...data.tourist_places,
      ...data.cafes_and_restaurants,
    ];
    const seen = new Set<number>();
    return merged.filter((x) => {
      if (seen.has(x.id)) return false;
      seen.add(x.id);
      return true;
    });
  }, [data]);

  return (
    <div className="relative min-h-screen bg-transparent">
      <InteractiveDotGrid />

      <div className="relative z-10">
        {/* ================= LOCATION-AWARE NEARBY HOME BAR ================= */}
        {(isNearbyMode || locationName === "Near Me") && (
          <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="p-5 sm:p-6 rounded-[24px] bg-white border-2 border-brand shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-brand text-white flex items-center justify-center shrink-0">
                    <LocateFixed className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-brand">
                      Live Location Feed Active
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-ink">
                      Things Near You ({locationName} · {coords.lat.toFixed(3)}, {coords.lng.toFixed(3)})
                    </h2>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {[2, 5, 10, 25].map((r) => (
                    <button
                      key={r}
                      onClick={() => setNearbyRadius(r)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                        nearbyRadius === r
                          ? "bg-brand text-white border-brand"
                          : "bg-surface-subtle text-ink border-surface-border hover:border-brand"
                      }`}
                    >
                      {r} km
                    </button>
                  ))}
                  <button
                    onClick={() => detectLocation()}
                    className="px-3.5 py-1.5 rounded-full bg-ink text-white text-xs font-bold hover:bg-brand transition"
                  >
                    Refresh GPS
                  </button>
                </div>
              </div>

              {nearbyItems.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {nearbyItems.slice(0, 4).map((item) => (
                    <ListingCard key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-brand-soft/60 border border-brand-border flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-ink font-medium">
                    No places listed within <strong>{nearbyRadius} km</strong> yet because raw demo data is cleared. As soon as shops, cafes, or hotels register near you, they’ll show up right here automatically!
                  </span>
                  <Link
                    href="/list-your-business"
                    className="px-4 py-2 rounded-full bg-brand text-white font-bold shrink-0"
                  >
                    Add First Place Nearby
                  </Link>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ================= ASYMMETRIC EDITORIAL HERO ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-7">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="flex flex-wrap items-center gap-3"
              >
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-ink text-white text-[11px] font-bold tracking-widest uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />
                  Jaipur · Launch Edition
                </span>
                <span className="px-3 py-1.5 rounded-full bg-white border border-surface-border text-xs font-semibold text-ink-muted font-mono">
                  {data ? `${data.stats.categories_count} CATS · ${data.stats.total_listings} LIVE` : "LOCAL INDEX"}
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.04 }}
                className="text-5xl sm:text-6xl xl:text-[72px] font-extrabold tracking-[-0.035em] leading-[0.98] text-ink"
              >
                One City.
                <br />
                <span className="text-brand">Zero Clutter.</span>
                <br />
                Find Everything.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.09 }}
                className="text-base sm:text-lg text-ink-muted max-w-xl leading-relaxed font-medium bg-white/80 rounded-xl py-1 pr-2 w-fit"
              >
                Discover places, compare real costs, negotiate deals privately,
                and plan your Jaipur day with grounded AI — all in one sharp
                interface.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14 }}
                className="max-w-2xl"
              >
                <UniversalSearchBar />
              </motion.div>

              <div className="flex flex-wrap gap-2">
                {[
                  { href: "/nearby", label: "Near Me", icon: Compass },
                  { href: "/find-ai", label: "Find AI", icon: Sparkles },
                  { href: "/find-my-deal", label: "Find My Deal", icon: Handshake },
                  { href: "/meet-halfway", label: "Meet Halfway", icon: Users },
                  { href: "/surprise-me", label: "Surprise Me", icon: Shuffle },
                  { href: "/trip-planner", label: "Plan Day", icon: CalendarClock },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-surface-border hover:border-ink hover:bg-ink hover:text-white text-xs font-bold text-ink transition shadow-soft group"
                    >
                      <Icon className="w-3.5 h-3.5 text-brand group-hover:text-white transition" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.1 }}
              className="lg:col-span-5 relative z-20"
            >
              <div className="grid grid-cols-12 gap-3 p-3 rounded-[28px] bg-white border border-surface-border shadow-float">
                <Link
                  href="/explore"
                  className="col-span-12 relative h-64 sm:h-72 rounded-[20px] overflow-hidden bg-surface-subtle group"
                >
                  <img
                    src="https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=85"
                    alt="Hawa Mahal, Jaipur"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <div className="text-[10px] font-mono uppercase tracking-widest opacity-85">
                        26.9239° N · 75.8267° E
                      </div>
                      <div className="text-lg font-extrabold leading-tight">
                        Pink City, Reimagined
                      </div>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-brand text-white flex items-center justify-center shrink-0">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>

                <Link
                  href="/categories/tourist-places"
                  className="col-span-7 relative h-36 rounded-[18px] overflow-hidden bg-surface-subtle group"
                >
                  <img
                    src="https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80"
                    alt="Amber Fort, Jaipur"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                  <span className="absolute bottom-3 left-3 text-xs font-extrabold text-white">
                    Forts & Heritage
                  </span>
                </Link>

                <Link
                  href="/list-your-business"
                  className="col-span-5 h-36 rounded-[18px] bg-brand hover:bg-brand-dark text-white p-4 flex flex-col justify-between transition"
                >
                  <Store className="w-5 h-5 opacity-90" />
                  <div>
                    <div className="text-xs font-bold leading-snug">
                      Add Your
                      <br />
                      Business
                    </div>
                    <div className="text-[10px] opacity-80 mt-0.5 flex items-center gap-1">
                      Dedicated flows <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ================= 01 / INTERACTIVE CATEGORY INDEX ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="rounded-[28px] bg-white border border-surface-border shadow-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-surface-border pb-5">
              <div>
                <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">
                  01 / Directory Index
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">
                  30 Categories, One Command Surface
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value)}
                    placeholder="Filter categories..."
                    className="pl-8 pr-3 py-2 rounded-full border border-surface-border text-xs font-medium focus:outline-none focus:border-brand w-48"
                  />
                </div>
                <button
                  onClick={() => setShowAllCats(!showAllCats)}
                  className="px-4 py-2 rounded-full bg-ink text-white text-xs font-bold hover:bg-brand transition"
                >
                  {showAllCats ? "Compact View" : "Expand All 30"}
                </button>
              </div>
            </div>

            {!data ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-2xl skeleton" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {filteredCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="group flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border border-surface-border hover:border-brand hover:bg-brand-soft/40 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-surface-subtle group-hover:bg-brand group-hover:text-white text-ink flex items-center justify-center shrink-0 transition">
                        <CategoryIcon name={cat.icon_name} className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-bold text-ink truncate group-hover:text-brand transition">
                        {cat.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-ink-muted shrink-0">
                      {String(cat.listing_count).padStart(2, "0")}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ================= 02 / LIVE DISCOVERY FEED ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex items-end justify-between gap-4 mb-6">
            <div>
              <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">
                02 / Curated Feed
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">
                {hasListings ? "Latest Across Jaipur" : "Fresh Canvas — Ready for Your Data"}
              </h2>
            </div>
            {hasListings && (
              <Link href="/explore" className="text-sm font-bold text-brand hover:underline inline-flex items-center gap-1">
                Explore All <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {hasListings ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {featuredItems.slice(0, 8).map((item) => (
                <div key={item.id} className="bg-white rounded-[20px]">
                  <ListingCard item={item} />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Link
                href="/list-your-business"
                className="group p-7 rounded-[26px] bg-ink text-white shadow-card hover:bg-brand transition-colors duration-300 flex flex-col justify-between min-h-[210px]"
              >
                <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
                  <Plus className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-widest opacity-70">Step 01 · Onboard</div>
                  <h3 className="text-xl font-extrabold mt-1">Add First Listing</h3>
                  <p className="text-xs text-white/80 mt-1.5">Choose Cafe, Restaurant, Hotel, or Express Small Shop registration.</p>
                </div>
              </Link>
              <Link
                href="/admin"
                className="group p-7 rounded-[26px] bg-white border border-surface-border hover:border-ink shadow-card flex flex-col justify-between min-h-[210px] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">Step 02 · Approve</div>
                  <h3 className="text-xl font-extrabold text-ink mt-1">Manage in Admin</h3>
                  <p className="text-xs text-ink-muted mt-1.5">Verify businesses, approve listings, and monitor searches directly from Admin Console.</p>
                </div>
              </Link>
              <Link
                href="/find-ai"
                className="group p-7 rounded-[26px] bg-white border border-surface-border hover:border-brand shadow-card flex flex-col justify-between min-h-[210px] transition"
              >
                <div className="w-11 h-11 rounded-2xl bg-brand-soft text-brand flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">Step 03 · Discover</div>
                  <h3 className="text-xl font-extrabold text-ink mt-1">Grounded Find AI</h3>
                  <p className="text-xs text-ink-muted mt-1.5">Every place you add immediately powers semantic search, comparisons & AI trip plans.</p>
                </div>
              </Link>
            </div>
          )}
        </section>

        {/* ================= 03 / SIGNATURE BENTO TOOLS ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="mb-6">
            <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">03 / Built Different</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">Tools You Won’t Find Elsewhere</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <Link
              href="/find-my-deal"
              className="md:col-span-3 p-7 rounded-[26px] bg-white border border-surface-border hover:border-brand shadow-card transition flex flex-col justify-between min-h-[220px] group"
            >
              <div className="flex items-center justify-between">
                <span className="w-11 h-11 rounded-2xl bg-brand text-white flex items-center justify-center">
                  <Handshake className="w-5 h-5" />
                </span>
                <span className="font-mono text-xs font-bold text-ink-muted">REVERSE MARKET</span>
              </div>
              <div>
                <h3 className="text-2xl font-extrabold text-ink group-hover:text-brand transition">Find My Deal + AI Negotiator</h3>
                <p className="text-sm text-ink-muted mt-1.5">Post what you need & budget once. Verified businesses compete with private offers while confidential limits stay hidden.</p>
              </div>
            </Link>

            <Link
              href="/timefit"
              className="md:col-span-3 p-7 rounded-[26px] bg-brand-soft border border-brand-border hover:border-brand shadow-soft transition flex flex-col justify-between min-h-[220px] group"
            >
              <div className="flex items-center justify-between">
                <span className="w-11 h-11 rounded-2xl bg-white text-brand flex items-center justify-center shadow-sm">
                  <Timer className="w-5 h-5" />
                </span>
                <span className="font-mono text-xs font-bold text-brand">TIME-AWARE</span>
              </div>
              <div>
                <h3 className="text-2xl font-extrabold text-ink">TimeFit & Real Cost</h3>
                <p className="text-sm text-ink-muted mt-1.5">Enter free minutes or calculate total trip spend including round-trip rides, taxes, and discounts.</p>
              </div>
            </Link>

            <Link href="/meet-halfway" className="md:col-span-2 p-6 rounded-[24px] bg-white border border-surface-border hover:border-ink shadow-soft transition">
              <Users className="w-6 h-6 text-brand mb-4" />
              <h3 className="text-lg font-extrabold text-ink">Meet Halfway</h3>
              <p className="text-xs text-ink-muted mt-1">Fair midpoint finder, friend voting & bill splitting.</p>
            </Link>

            <Link href="/product-finder" className="md:col-span-2 p-6 rounded-[24px] bg-white border border-surface-border hover:border-ink shadow-soft transition">
              <PackageSearch className="w-6 h-6 text-brand mb-4" />
              <h3 className="text-lg font-extrabold text-ink">Offline Product Finder</h3>
              <p className="text-xs text-ink-muted mt-1">Check real-time stock at nearby Jaipur stores & reserve pickup.</p>
            </Link>

            <Link href="/city-pulse" className="md:col-span-2 p-6 rounded-[24px] bg-white border border-surface-border hover:border-ink shadow-soft transition">
              <Flame className="w-6 h-6 text-brand mb-4" />
              <h3 className="text-lg font-extrabold text-ink">City Pulse Map</h3>
              <p className="text-xs text-ink-muted mt-1">Live events, deals, and freshly updated spots on Leaflet OSM.</p>
            </Link>
          </div>
        </section>

        {data && data.live_deals.length > 0 && (
          <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">04 / Flash Offers</span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">Live Deals</h2>
              </div>
              <Link href="/deals" className="text-sm font-bold text-brand hover:underline">View All →</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {data.live_deals.slice(0, 4).map((d) => <DealCard key={d.id} deal={d} />)}
            </div>
          </section>
        )}

        {/* ================= MOOD & BUDGET TICKET RAIL ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="rounded-[28px] bg-white border border-surface-border shadow-card p-6 sm:p-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">Quick Filters</span>
                <h2 className="text-2xl font-extrabold text-ink mt-0.5">Pick a Mood or Budget Ticket</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {MOOD_CHIPS.map((m) => (
                  <Link
                    key={m.slug}
                    href={`/explore?mood=${m.slug}`}
                    className="px-3.5 py-1.5 rounded-full bg-surface-subtle border border-surface-border hover:border-brand hover:bg-brand-soft hover:text-brand text-xs font-semibold text-ink transition"
                  >
                    {m.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-surface-border">
              {BUDGET_TICKETS.map((b) => (
                <Link
                  key={b.label}
                  href={b.href}
                  className="group p-4 rounded-2xl border border-dashed border-surface-border hover:border-brand hover:bg-brand-soft/40 transition flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted">
                    <span>#{b.code}</span>
                    <Wallet className="w-3.5 h-3.5 text-brand" />
                  </div>
                  <div className="text-sm font-extrabold text-ink mt-3 group-hover:text-brand">{b.label}</div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ================= WEEKEND RADAR ================= */}
        {data && data.weekend_getaways.length > 0 && (
          <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">Weekend Radar</span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-1">Escapes From Jaipur</h2>
              </div>
              <Link href="/trip-planner" className="text-sm font-bold text-brand hover:underline inline-flex items-center gap-1">
                Plan Route <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {data.weekend_getaways.slice(0, 5).map((city) => (
                <Link
                  key={city.id}
                  href={`/trip-planner?destination=${encodeURIComponent(city.name)}`}
                  className="group rounded-[22px] bg-white border border-surface-border hover:border-ink shadow-soft overflow-hidden transition"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-surface-subtle">
                    <img src={city.hero_image_url} alt={city.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                  </div>
                  <div className="p-3.5 flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-ink truncate group-hover:text-brand">{city.name}</div>
                      <div className="text-[11px] text-ink-muted">{city.best_season}</div>
                    </div>
                    <span className="font-mono text-[11px] font-bold text-brand bg-brand-soft px-2 py-0.5 rounded-full shrink-0">
                      {city.distance_from_jaipur_km}km
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ================= EDITORIAL MERCHANT CTA ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="rounded-[32px] bg-ink text-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-float">
            <div className="lg:col-span-8 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
              <span className="inline-flex w-fit items-center gap-1.5 px-3 py-1 rounded-full bg-brand text-white text-[11px] font-bold uppercase tracking-wider">
                <MapPin className="w-3.5 h-3.5" /> Jaipur Partner Program
              </span>
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06]">
                Own a Business?
                <br />
                <span className="text-brand">Claim Your Spot.</span>
              </h2>
              <p className="text-white/75 text-sm sm:text-base max-w-xl">
                Skip noisy listing directories. Manage bookings, launch live deals, and receive private customer inquiries on Find Everything.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link href="/list-your-business" className="px-6 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition">
                  Register Your Business
                </Link>
                <Link href="/auth/login?intent=business" className="px-6 py-3.5 rounded-full border border-white/25 hover:border-white text-white font-bold text-sm transition">
                  Partner Login
                </Link>
              </div>
            </div>
            <div className="lg:col-span-4 bg-brand p-8 sm:p-10 flex flex-col justify-between">
              <div className="font-mono text-xs uppercase tracking-widest text-white/80">Built For Speed</div>
              <div className="space-y-4 my-6">
                {[
                  ["01", "Dedicated Cafe / Hotel / Shop flows"],
                  ["02", "Zero fake reviews policy"],
                  ["03", "Real-time booking & analytics"],
                ].map(([num, label]) => (
                  <div key={num} className="flex items-center gap-3 border-b border-white/20 pb-3">
                    <span className="font-mono text-sm font-bold text-white/80">{num}</span>
                    <span className="text-sm font-bold text-white">{label}</span>
                  </div>
                ))}
              </div>
              <span className="text-xs font-semibold text-white/80">Jaipur Launch Edition</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-muted">Loading Jaipur home...</div>}>
      <HomePageContent />
    </Suspense>
  );
}
