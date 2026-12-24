"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Plus, Store } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";

export default function MerchantDashboardPage() {
  const { user, authLoading, showToast } = useApp();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState("overview");
  const [replyMap, setReplyMap] = useState<Record<number, string>>({});
  const [dealForm, setDealForm] = useState({ listing_id: 0, title: "", original_price: 1000, discounted_price: 699 });
  const [offerForm, setOfferForm] = useState({ deal_request_id: 0, offered_price: 5000, included_services: "" });

  const load = () => {
    if (!user) return;
    apiFetch<any>("/merchant/dashboard")
      .then((res) => {
        setData(res);
        if (res.listings?.[0] && !dealForm.listing_id) {
          setDealForm((p) => ({ ...p, listing_id: res.listings[0].id }));
        }
      })
      .catch((e) => showToast(e.message));
  };

  useEffect(() => {
    load();
  }, [user]);

  if (authLoading) return <div className="p-12 text-center text-sm text-ink-muted">Loading...</div>;
  if (!user || !["merchant", "admin", "super_admin"].includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <Store className="w-10 h-10 text-brand mx-auto" />
        <h1 className="text-2xl font-extrabold text-ink">Merchant Access Required</h1>
        <p className="text-sm text-ink-muted">Sign in with a Business Owner account or register your business.</p>
        <div className="flex justify-center gap-3">
          <Link href="/auth/login" className="px-5 py-2.5 rounded-full border border-surface-border text-sm font-bold">Log In</Link>
          <Link href="/list-your-business" className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-bold shadow-red">Register Business</Link>
        </div>
      </div>
    );
  }

  const updateBooking = async (id: number, status: string) => {
    await apiFetch(`/merchant/bookings/${id}/status?status=${status}`, { method: "POST" });
    showToast(`Booking ${status}!`);
    load();
  };

  const createDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/merchant/deals", { method: "POST", body: JSON.stringify(dealForm) });
    showToast("Live deal published!");
    setDealForm((p) => ({ ...p, title: "" }));
    load();
  };

  const replyReview = async (id: number) => {
    const reply = replyMap[id];
    if (!reply) return;
    await apiFetch(`/merchant/reviews/${id}/reply`, { method: "POST", body: JSON.stringify({ reply }) });
    showToast("Reply posted!");
    load();
  };

  const sendOffer = async (reqId: number) => {
    await apiFetch("/merchant/offers/submit", {
      method: "POST",
      body: JSON.stringify({
        deal_request_id: reqId,
        listing_id: data?.listings?.[0]?.id,
        offered_price: offerForm.offered_price,
        included_services: offerForm.included_services || "Custom package tailored for your event.",
      }),
    });
    showToast("Custom offer sent to customer!");
    load();
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Merchant Studio</span>
          <h1 className="text-3xl font-extrabold text-ink">Business Dashboard</h1>
        </div>
        <Link href="/list-your-business" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-brand text-white text-sm font-bold shadow-red">
          <Plus className="w-4 h-4" /> Add Another Business
        </Link>
      </div>

      <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1">
        {["overview", "listings", "bookings", "deals", "requests", "inventory", "reviews", "plans"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-full text-xs font-bold capitalize border transition whitespace-nowrap ${
              tab === t ? "bg-brand text-white border-brand" : "bg-white text-ink border-surface-border hover:border-brand"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              ["Listing Views", data.metrics.total_views],
              ["Total Bookings", data.metrics.total_bookings],
              ["Confirmed Revenue", formatINR(data.metrics.revenue_inr)],
              ["Conversion Rate", `${data.metrics.conversion_rate}%`],
            ].map(([label, val]) => (
              <div key={label as string} className="p-5 rounded-2xl bg-white border border-surface-border shadow-soft">
                <div className="text-xs font-bold uppercase text-ink-muted">{label}</div>
                <div className="text-2xl font-extrabold text-brand mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 rounded-[24px] bg-white border border-surface-border shadow-soft">
              <h3 className="font-extrabold text-ink mb-4">Weekly Visitors & Revenue</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.weekly}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="views" stroke="#E31B23" strokeWidth={3} />
                    <Line type="monotone" dataKey="visitors" stroke="#171717" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 rounded-[24px] bg-white border border-surface-border shadow-soft">
              <h3 className="font-extrabold text-ink mb-4">Peak Booking Hours</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.peak_hours}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="bookings" fill="#E31B23" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "listings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data?.listings?.map((l: any) => (
            <div key={l.id} className="p-5 rounded-2xl bg-white border border-surface-border flex justify-between items-center">
              <div>
                <Link href={`/listings/${l.slug}`} className="font-extrabold text-ink hover:text-brand">{l.title}</Link>
                <div className="text-xs text-ink-muted">{l.area_name} · {l.price_label} · {l.view_count} views</div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-brand-soft text-brand text-[11px] font-bold uppercase">{l.approval_status}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "bookings" && (
        <div className="space-y-3">
          {data?.bookings?.length === 0 ? (
            <p className="text-sm text-ink-muted">No bookings yet.</p>
          ) : (
            data?.bookings?.map((b: any) => (
              <div key={b.id} className="p-4 rounded-2xl bg-white border border-surface-border flex flex-wrap justify-between items-center gap-3">
                <div>
                  <div className="font-extrabold text-sm">{b.booking_ref} — {b.customer_name}</div>
                  <div className="text-xs text-ink-muted">{b.listing_title} · {b.booking_date} {b.time_slot} · {b.guests} guests</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-brand mr-2">{formatINR(b.total_amount)}</span>
                  <button onClick={() => updateBooking(b.id, "confirmed")} className="px-3 py-1.5 rounded-full bg-success text-white text-xs font-bold">Accept</button>
                  <button onClick={() => updateBooking(b.id, "rejected")} className="px-3 py-1.5 rounded-full border border-brand text-brand text-xs font-bold">Reject</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "deals" && (
        <div className="space-y-6">
          <form onSubmit={createDeal} className="p-5 rounded-2xl bg-surface-subtle border border-surface-border grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input required value={dealForm.title} onChange={(e) => setDealForm((p) => ({ ...p, title: e.target.value }))} placeholder="Deal headline (e.g. 30% Off Rooftop Combo)" className="sm:col-span-2 px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            <input type="number" value={dealForm.original_price} onChange={(e) => setDealForm((p) => ({ ...p, original_price: Number(e.target.value) }))} placeholder="Original ₹" className="px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            <input type="number" value={dealForm.discounted_price} onChange={(e) => setDealForm((p) => ({ ...p, discounted_price: Number(e.target.value) }))} placeholder="Deal ₹" className="px-3 py-2 rounded-xl border border-surface-border bg-white text-sm" />
            <button type="submit" className="sm:col-span-4 py-2.5 rounded-full bg-brand text-white text-sm font-bold shadow-red">Publish Live Deal</button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data?.deals?.map((d: any) => (
              <div key={d.id} className="p-4 rounded-2xl bg-white border border-surface-border">
                <div className="font-bold text-ink">{d.title}</div>
                <div className="text-xs text-brand font-bold">{d.discount_percent}% OFF · {d.claimed_count}/{d.total_claims_limit} claimed</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "requests" && (
        <div className="space-y-4">
          {data?.deal_requests?.map((dr: any) => (
            <div key={dr.id} className="p-5 rounded-2xl bg-white border border-surface-border space-y-3">
              <div className="flex justify-between">
                <div>
                  <div className="text-xs font-bold text-brand">{dr.request_ref} · {dr.category_slug}</div>
                  <div className="font-extrabold text-ink">{dr.title}</div>
                  <div className="text-xs text-ink-muted">{dr.area_name} · {dr.people_count} guests · Max Budget {formatINR(dr.budget_max)}</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input type="number" placeholder="Your offer ₹" onChange={(e) => setOfferForm((p) => ({ ...p, offered_price: Number(e.target.value) }))} className="px-3 py-1.5 rounded-xl border border-surface-border text-xs w-32" />
                <input placeholder="Included services..." onChange={(e) => setOfferForm((p) => ({ ...p, included_services: e.target.value }))} className="flex-1 px-3 py-1.5 rounded-xl border border-surface-border text-xs" />
                <button onClick={() => sendOffer(dr.id)} className="px-4 py-1.5 rounded-full bg-brand text-white text-xs font-bold">Send Custom Offer</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "inventory" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data?.products?.length ? (
            data.products.map((p: any) => (
              <div key={p.id} className="p-4 rounded-2xl bg-white border border-surface-border flex justify-between">
                <div>
                  <div className="font-bold text-ink">{p.name}</div>
                  <div className="text-xs text-ink-muted">{p.brand} · {formatINR(p.price)}</div>
                </div>
                <span className="text-xs font-bold text-success">{p.quantity_available} in stock</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-ink-muted">No product inventory attached to your current listings.</p>
          )}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {data?.reviews?.map((r: any) => (
            <div key={r.id} className="p-4 rounded-2xl bg-white border border-surface-border space-y-2">
              <div className="font-bold text-sm">{r.user_name} · <span className="text-brand">{r.rating}★</span></div>
              <div className="text-xs text-ink-muted">{r.comment}</div>
              {r.merchant_reply ? (
                <div className="text-xs text-success font-semibold">Replied: {r.merchant_reply}</div>
              ) : (
                <div className="flex gap-2">
                  <input value={replyMap[r.id] || ""} onChange={(e) => setReplyMap((p) => ({ ...p, [r.id]: e.target.value }))} placeholder="Write a polite reply..." className="flex-1 px-3 py-1.5 rounded-xl border border-surface-border text-xs" />
                  <button onClick={() => replyReview(r.id)} className="px-4 py-1.5 rounded-full bg-brand text-white text-xs font-bold">Reply</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "plans" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            ["Starter Free", "₹0/mo", "1 listing, standard discovery & reviews"],
            ["Growth Partner", "₹1,499/mo", "Featured badge, live deals, analytics & Find My Deal leads"],
            ["Pro Enterprise", "₹3,999/mo", "Multiple branches, AI Negotiator & priority placement"],
          ].map(([name, price, desc]) => (
            <div key={name} className="p-6 rounded-[24px] bg-white border border-surface-border shadow-soft space-y-2">
              <div className="font-extrabold text-lg text-ink">{name}</div>
              <div className="text-2xl font-extrabold text-brand">{price}</div>
              <p className="text-xs text-ink-muted">{desc}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
