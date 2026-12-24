"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Camera,
  Clock,
  ExternalLink,
  Heart,
  History,
  MapPin,
  Navigation,
  Scale,
  Share2,
  Star,
  Ticket,
  Utensils,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { LeafletMap } from "@/components/LeafletMap";
import { ListingCard } from "@/components/ListingCard";

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = String(params.slug || "");
  const { user, coords, toggleCompare, compareSlugs, showToast } = useApp();

  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);

  // Booking form state
  const today = new Date().toISOString().split("T")[0];
  const [bookingDate, setBookingDate] = useState(today);
  const [checkoutDate, setCheckoutDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [timeSlot, setTimeSlot] = useState("19:00");
  const [guests, setGuests] = useState(2);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [specialReq, setSpecialReq] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);

  // Food cart state
  const [cart, setCart] = useState<Record<number, { name: string; price: number; qty: number }>>({});

  // Review state
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");

  const load = () => {
    setLoading(true);
    apiFetch<any>(`/listings/${encodeURIComponent(slug)}?lat=${coords.lat}&lng=${coords.lng}`)
      .then((res) => {
        setItem(res);
        setWishlisted(res.is_wishlisted);
        if (res.rooms?.length) setSelectedRoomId(res.rooms[0].id);
      })
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [slug, coords.lat, coords.lng]);

  if (loading) {
    return (
      <div className="max-w-[1400px] mx-auto px-4 py-10 space-y-6">
        <div className="h-[380px] rounded-[24px] skeleton" />
        <div className="h-40 rounded-[24px] skeleton" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink">Listing not found</h1>
        <Link href="/explore" className="inline-flex mt-4 px-5 py-2.5 rounded-full bg-brand text-white text-sm font-bold">
          Back to Explore
        </Link>
      </div>
    );
  }

  const isStay = ["hotels", "resorts", "villas"].includes(item.category_slug);
  const isTourist = item.category_slug === "tourist-places" || item.listing_type === "destination";
  const isFood = ["cafes", "restaurants", "street-food"].includes(item.category_slug);
  const imgs = item.images?.length ? item.images : [{ url: item.primary_image, alt: item.title }];

  const handleWishlist = async () => {
    if (!user) {
      showToast("Sign in to save places to your wishlist.");
      return;
    }
    const res = await apiFetch<{ wishlisted: boolean }>(`/customer/wishlist/${item.id}/toggle`, {
      method: "POST",
    });
    setWishlisted(res.wishlisted);
    showToast(res.wishlisted ? "Saved to wishlist." : "Removed from wishlist.");
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast("Link copied to clipboard!");
    }
  };

  const handleBook = async () => {
    if (!user) {
      showToast("Please sign in to complete your booking.");
      router.push("/auth/login");
      return;
    }
    setBookingBusy(true);
    try {
      const booking = await apiFetch<any>("/bookings", {
        method: "POST",
        body: JSON.stringify({
          listing_id: item.id,
          booking_type: isStay ? "stay" : isFood ? "table" : "experience",
          booking_date: bookingDate,
          checkout_date: isStay ? checkoutDate : null,
          time_slot: isStay ? null : timeSlot,
          room_id: isStay ? selectedRoomId : null,
          guests,
          coupon_code: couponCode.trim() || null,
          special_requests: specialReq.trim() || null,
          idempotency_key: `fe-${user.id}-${item.id}-${bookingDate}-${Date.now()}`,
        }),
      });
      router.push(`/checkout/${booking.id}`);
    } catch (e: any) {
      showToast(e.message);
    } finally {
      setBookingBusy(false);
    }
  };

  const handleFoodOrder = async () => {
    if (!user) {
      showToast("Please sign in to place a demo food order.");
      router.push("/auth/login");
      return;
    }
    const lines = Object.values(cart);
    if (!lines.length) {
      showToast("Add at least one menu item first.");
      return;
    }
    try {
      const res = await apiFetch<any>("/orders", {
        method: "POST",
        body: JSON.stringify({
          listing_id: item.id,
          order_type: "food_order",
          items: lines.map((l) => ({ item_name: l.name, unit_price: l.price, quantity: l.qty })),
          notes: "Demo food order from listing detail page",
        }),
      });
      showToast(`Demo order ${res.order_ref} placed (${formatINR(res.total_amount)})!`);
      setCart({});
    } catch (e: any) {
      showToast(e.message);
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Sign in to write a review.");
      return;
    }
    try {
      await apiFetch(`/listings/${item.slug}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating: revRating, title: revTitle, comment: revComment }),
      });
      setRevTitle("");
      setRevComment("");
      showToast("Review submitted! Thank you.");
      load();
    } catch (e: any) {
      showToast(e.message);
    }
  };

  const cartTotal = Object.values(cart).reduce((acc, l) => acc + l.price * l.qty, 0);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-brand mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Explore
      </Link>

      {/* Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 mb-8">
        <div className="lg:col-span-3 relative aspect-[16/9] lg:h-[420px] rounded-[24px] overflow-hidden bg-surface-subtle border border-surface-border">
          <img
            src={imgs[activeImg]?.url || "/images/placeholder-jaipur.svg"}
            alt={item.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full bg-white/95 text-ink text-xs font-bold shadow-sm">
              {item.category_name}
            </span>
            {item.data_source === "verified_info" ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success text-white text-xs font-bold">
                <BadgeCheck className="w-3.5 h-3.5" /> Verified Destination Info
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-ink/80 text-white text-xs font-bold">
                Demonstration Listing
              </span>
            )}
          </div>
        </div>
        <div className="flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto">
          {imgs.map((img: any, i: number) => (
            <button
              key={i}
              onClick={() => setActiveImg(i)}
              className={`shrink-0 w-28 lg:w-full h-20 lg:h-[132px] rounded-2xl overflow-hidden border-2 transition ${
                activeImg === i ? "border-brand" : "border-surface-border opacity-80 hover:opacity-100"
              }`}
            >
              <img src={img.url} alt={img.alt} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Content + Sticky Booking Panel */}
      <div className="flex flex-col lg:flex-row gap-10">
        <div className="flex-1 min-w-0 space-y-8">
          {/* Header Info */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-surface-border">
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-ink">{item.title}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-ink-muted">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-brand-soft text-brand font-bold">
                  <Star className="w-4 h-4 fill-brand text-brand" /> {item.rating.toFixed(1)}
                  {item.review_count > 0 ? ` (${item.review_count} reviews)` : " (heritage guide)"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-brand" /> {item.address}
                </span>
                <span className={item.is_open_now ? "text-success font-semibold" : "text-brand font-semibold"}>
                  {item.is_open_now ? "Open Now" : "Closed"} · {item.opening_time} – {item.closing_time}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleWishlist}
                className={`p-2.5 rounded-full border transition ${
                  wishlisted ? "bg-brand text-white border-brand" : "border-surface-border hover:border-brand"
                }`}
                aria-label="Wishlist"
              >
                <Heart className="w-5 h-5" fill={wishlisted ? "currentColor" : "none"} />
              </button>
              <button
                onClick={() => toggleCompare(item.slug)}
                className={`p-2.5 rounded-full border transition ${
                  compareSlugs.includes(item.slug)
                    ? "bg-brand-soft text-brand border-brand"
                    : "border-surface-border hover:border-brand"
                }`}
                aria-label="Compare"
              >
                <Scale className="w-5 h-5" />
              </button>
              <button
                onClick={handleShare}
                className="p-2.5 rounded-full border border-surface-border hover:border-brand transition"
                aria-label="Share"
              >
                <Share2 className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Description */}
          <section>
            <h2 className="text-xl font-extrabold text-ink mb-2">About</h2>
            <p className="text-ink-muted leading-relaxed">{item.description}</p>
          </section>

          {/* Tourist Destination Specific Info */}
          {isTourist && (
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-brand-soft/60 border border-brand-border">
                <div className="flex items-center gap-2 font-bold text-brand text-sm mb-1">
                  <Clock className="w-4 h-4" /> Best Time & Duration
                </div>
                <p className="text-sm text-ink font-medium">{item.best_time_to_visit || "Morning or Golden Hour"}</p>
                <p className="text-xs text-ink-muted mt-1">Suggested visit: ~{item.visiting_duration_mins} minutes</p>
              </div>
              <div className="p-5 rounded-2xl bg-surface-subtle border border-surface-border">
                <div className="flex items-center gap-2 font-bold text-ink text-sm mb-1">
                  <Ticket className="w-4 h-4 text-brand" /> Entry Fee
                </div>
                <p className="text-sm text-ink font-medium">{item.entry_fee_text || item.price_label}</p>
                {item.official_ticket_url && (
                  <a
                    href={item.official_ticket_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand mt-1 hover:underline"
                  >
                    Official Ticket Portal <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {item.history_text && (
                <div className="p-5 rounded-2xl bg-surface-subtle border border-surface-border">
                  <div className="flex items-center gap-2 font-bold text-ink text-sm mb-1">
                    <History className="w-4 h-4 text-brand" /> History
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">{item.history_text}</p>
                </div>
              )}
              {item.photography_info && (
                <div className="p-5 rounded-2xl bg-surface-subtle border border-surface-border">
                  <div className="flex items-center gap-2 font-bold text-ink text-sm mb-1">
                    <Camera className="w-4 h-4 text-brand" /> Photography Tip
                  </div>
                  <p className="text-xs text-ink-muted leading-relaxed">{item.photography_info}</p>
                </div>
              )}
            </section>
          )}

          {/* Amenities */}
          {item.amenities?.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-ink mb-3">Amenities</h2>
              <div className="flex flex-wrap gap-2">
                {item.amenities.map((a: string) => (
                  <span
                    key={a}
                    className="px-3.5 py-1.5 rounded-full bg-surface-subtle border border-surface-border text-xs font-semibold text-ink"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Menus (Cafes & Restaurants) */}
          {item.menus?.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-ink flex items-center gap-2">
                  <Utensils className="w-5 h-5 text-brand" /> Menu & Pre-Order
                </h2>
                {cartTotal > 0 && (
                  <button
                    onClick={handleFoodOrder}
                    className="px-4 py-2 rounded-full bg-brand text-white text-xs font-bold shadow-red"
                  >
                    Order Food ({formatINR(cartTotal)})
                  </button>
                )}
              </div>
              {item.menus.map((m: any) => (
                <div key={m.id} className="rounded-2xl border border-surface-border divide-y divide-surface-border overflow-hidden">
                  {m.items.map((mi: any) => {
                    const qty = cart[mi.id]?.qty || 0;
                    return (
                      <div key={mi.id} className="p-4 flex items-center justify-between gap-4 bg-white">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2.5 h-2.5 rounded-sm border ${
                                mi.is_veg ? "border-success bg-success" : "border-brand bg-brand"
                              }`}
                            />
                            <span className="font-bold text-sm text-ink">{mi.name}</span>
                            {mi.is_bestseller && (
                              <span className="px-2 py-0.5 rounded-full bg-brand-soft text-brand text-[10px] font-bold">
                                Bestseller
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-ink-muted mt-0.5">{mi.description}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-bold text-sm text-ink">{formatINR(mi.price)}</span>
                          <div className="flex items-center gap-1.5 border border-surface-border rounded-full px-2 py-1">
                            <button
                              onClick={() =>
                                setCart((prev) => {
                                  const next = { ...prev };
                                  if (!next[mi.id]) return prev;
                                  if (next[mi.id].qty <= 1) delete next[mi.id];
                                  else next[mi.id] = { ...next[mi.id], qty: next[mi.id].qty - 1 };
                                  return next;
                                })
                              }
                              className="w-5 h-5 text-brand font-bold"
                            >
                              -
                            </button>
                            <span className="text-xs font-bold w-4 text-center">{qty}</span>
                            <button
                              onClick={() =>
                                setCart((prev) => ({
                                  ...prev,
                                  [mi.id]: { name: mi.name, price: mi.price, qty: (prev[mi.id]?.qty || 0) + 1 },
                                }))
                              }
                              className="w-5 h-5 text-brand font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </section>
          )}

          {/* Partner Price Comparison */}
          {item.partner_links?.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-ink mb-3">Compare Booking & Partner Options</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {item.partner_links.map((p: any, i: number) => (
                  <div key={i} className="p-4 rounded-2xl border border-surface-border bg-white flex flex-col">
                    <div className="font-bold text-sm text-ink">{p.provider}</div>
                    <p className="text-xs text-ink-muted mt-1 flex-1">{p.note}</p>
                    {p.url ? (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                      >
                        Visit External Site <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    ) : (
                      <span className="mt-3 text-xs font-bold text-success">Available right here →</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Offline Store Products */}
          {item.products?.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-ink mb-3">In-Store Product Stock (Demo)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {item.products.map((p: any) => (
                  <div key={p.id} className="p-4 rounded-2xl border border-surface-border bg-white flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-ink">{p.name}</div>
                      <div className="text-xs text-ink-muted">{p.brand} · {p.quantity_available} units (demo)</div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-brand">{formatINR(p.price)}</div>
                      <Link href="/product-finder" className="text-[11px] font-bold text-ink underline">
                        Reserve Pickup
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Interactive Map & How to Reach */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-extrabold text-ink">Location & How to Reach</h2>
              <a
                href={item.google_maps_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-soft text-brand text-xs font-bold hover:bg-red-100 transition"
              >
                <Navigation className="w-3.5 h-3.5" /> Open in Google Maps
              </a>
            </div>
            <LeafletMap
              center={[item.latitude, item.longitude]}
              zoom={14}
              heightClass="h-[300px]"
              markers={[
                { id: item.id, title: item.title, lat: item.latitude, lng: item.longitude, subtitle: item.area_name },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {item.transport_options?.map((t: any) => (
                <a
                  key={t.provider}
                  href={t.deep_link}
                  target="_blank"
                  rel="noreferrer"
                  className="p-4 rounded-2xl border border-surface-border bg-white hover:border-brand transition flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-ink">{t.provider}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-brand" />
                  </div>
                  <div className="text-sm font-extrabold text-brand mt-1">
                    {t.estimated_fare_max === 0
                      ? "Free"
                      : `${formatINR(t.estimated_fare_min)}–${formatINR(t.estimated_fare_max)}`}
                    <span className="text-xs text-ink-muted font-medium ml-2">~{t.estimated_duration_mins} min</span>
                  </div>
                  <span className="text-[11px] text-ink-muted mt-1">{t.label}</span>
                </a>
              ))}
            </div>
          </section>

          {/* FAQs */}
          {item.faqs?.length > 0 && (
            <section>
              <h2 className="text-xl font-extrabold text-ink mb-3">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {item.faqs.map((f: any, idx: number) => (
                  <div key={idx} className="p-4 rounded-2xl bg-surface-subtle border border-surface-border">
                    <div className="font-bold text-sm text-ink">{f.q}</div>
                    <p className="text-xs text-ink-muted mt-1">{f.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Reviews */}
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-ink">Reviews</h2>
            <form onSubmit={handleReview} className="p-5 rounded-2xl bg-surface-subtle border border-surface-border space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold">Your Rating:</span>
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-surface-border bg-white text-sm font-semibold"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{r} Stars</option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Review headline"
                className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm"
              />
              <textarea
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share your honest experience..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-bold transition"
              >
                Post Review
              </button>
            </form>

            {item.reviews?.length ? (
              <div className="space-y-3">
                {item.reviews.map((rv: any) => (
                  <div key={rv.id} className="p-4 rounded-2xl border border-surface-border bg-white">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-ink">{rv.user_name}</span>
                      <span className="text-xs font-bold text-brand">{rv.rating} ★</span>
                    </div>
                    <div className="font-semibold text-sm mt-1">{rv.title}</div>
                    <p className="text-xs text-ink-muted mt-1">{rv.comment}</p>
                    {rv.merchant_reply && (
                      <div className="mt-2 p-2.5 rounded-xl bg-brand-soft text-xs text-ink">
                        <strong className="text-brand">Merchant Reply:</strong> {rv.merchant_reply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-muted">No user reviews submitted yet. We never fabricate reviews for real destinations.</p>
            )}
          </section>
        </div>

        {/* Sticky Booking Panel */}
        <aside className="w-full lg:w-[370px] shrink-0">
          <div className="lg:sticky lg:top-24 p-6 rounded-[24px] bg-white border border-surface-border shadow-card space-y-4">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs text-ink-muted font-semibold uppercase">Estimated Price</div>
                <div className="text-2xl font-extrabold text-brand">{item.price_label}</div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-brand-soft text-brand text-[11px] font-bold">
                Sandbox Mode
              </span>
            </div>

            {isTourist ? (
              <div className="space-y-3">
                <a
                  href={item.official_ticket_url || item.google_maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition"
                >
                  <Ticket className="w-4 h-4" /> Official Ticket Portal
                </a>
                <Link
                  href={`/trip-planner?destination=Jaipur`}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full border border-brand text-brand font-bold text-sm hover:bg-brand-soft transition"
                >
                  <Calendar className="w-4 h-4" /> Add to AI Itinerary
                </Link>
                <a
                  href={item.google_maps_url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full border border-surface-border text-ink font-semibold text-sm hover:border-brand transition"
                >
                  <Navigation className="w-4 h-4 text-brand" /> Get Directions
                </a>
              </div>
            ) : (
              <div className="space-y-3">
                {isStay && item.rooms?.length > 0 && (
                  <div>
                    <label className="text-xs font-bold text-ink-muted uppercase">Room Option</label>
                    <select
                      value={selectedRoomId || ""}
                      onChange={(e) => setSelectedRoomId(Number(e.target.value))}
                      className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border text-sm bg-white"
                    >
                      {item.rooms.map((r: any) => (
                        <option key={r.id} value={r.id}>
                          {r.name} — {formatINR(r.price_per_night)}/night
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-bold text-ink-muted uppercase">
                      {isStay ? "Check In" : "Date"}
                    </label>
                    <input
                      type="date"
                      value={bookingDate}
                      min={today}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border text-xs"
                    />
                  </div>
                  {isStay ? (
                    <div>
                      <label className="text-xs font-bold text-ink-muted uppercase">Check Out</label>
                      <input
                        type="date"
                        value={checkoutDate}
                        min={bookingDate}
                        onChange={(e) => setCheckoutDate(e.target.value)}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border text-xs"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-bold text-ink-muted uppercase">Time Slot</label>
                      <select
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border text-xs bg-white"
                      >
                        {["12:00", "14:00", "17:00", "19:00", "20:30", "21:30"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-bold text-ink-muted uppercase">Guests</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-ink-muted uppercase">Coupon</label>
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="JAIPUR100"
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border text-sm uppercase"
                    />
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={specialReq}
                  onChange={(e) => setSpecialReq(e.target.value)}
                  placeholder="Special requests (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-surface-border text-xs"
                />

                <button
                  onClick={handleBook}
                  disabled={bookingBusy}
                  className="w-full py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition disabled:opacity-60"
                >
                  {bookingBusy ? "Reserving..." : isStay ? "Book Now (Sandbox)" : "Reserve / Book Now"}
                </button>
                <p className="text-[11px] text-ink-muted text-center">
                  Transactional double-booking check enabled. Explicit sandbox checkout — no real money charged.
                </p>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Similar Nearby */}
      {item.similar_nearby?.length > 0 && (
        <section className="mt-16 pt-10 border-t border-surface-border">
          <h2 className="text-2xl font-extrabold text-ink mb-6">Similar Nearby Places</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {item.similar_nearby.slice(0, 4).map((s: any) => (
              <ListingCard key={s.id} item={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
