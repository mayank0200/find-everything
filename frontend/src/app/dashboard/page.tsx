"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  CalendarCheck,
  CreditCard,
  Handshake,
  Heart,
  History,
  LayoutDashboard,
  MapPin,
  Package,
  Settings,
  Sparkles,
  Star,
  Tag,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { ListingCard } from "@/components/ListingCard";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "bookings", label: "My Bookings", icon: CalendarCheck },
  { key: "orders", label: "My Orders", icon: Package },
  { key: "wishlist", label: "Wishlist", icon: Heart },
  { key: "trips", label: "My Trips", icon: MapPin },
  { key: "deals", label: "Deal Requests", icon: Handshake },
  { key: "alerts", label: "Search Alerts", icon: Bookmark },
  { key: "history", label: "Search History", icon: History },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "reviews", label: "Reviews", icon: Star },
  { key: "payments", label: "Payments", icon: CreditCard },
  { key: "coupons", label: "Coupons", icon: Tag },
  { key: "ai", label: "AI Chats", icon: Sparkles },
  { key: "settings", label: "Settings", icon: Settings },
];

function DashboardContent() {
  const sp = useSearchParams();
  const { user, authLoading, refreshUser, showToast } = useApp();
  const [tab, setTab] = useState(sp.get("tab") || "overview");
  const [dash, setDash] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [fullName, setFullName] = useState("");
  const [preferredArea, setPreferredArea] = useState("");

  useEffect(() => {
    const t = sp.get("tab");
    if (t) setTab(t);
  }, [sp]);

  const loadAll = () => {
    if (!user) return;
    setFullName(user.full_name || "");
    setPreferredArea(user.profile?.preferred_area || "");
    apiFetch<any>("/customer/dashboard").then(setDash).catch(() => {});
    apiFetch<any[]>("/bookings/mine").then(setBookings).catch(() => {});
    apiFetch<any[]>("/orders/mine").then(setOrders).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, [user]);

  if (authLoading) return <div className="p-12 text-center text-sm text-ink-muted">Loading dashboard...</div>;
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-ink">Sign in to view your dashboard</h1>
        <p className="text-sm text-ink-muted">Manage bookings, wishlist, saved trips, AI chats, and deal requests.</p>
        <Link href="/auth/login" className="inline-flex px-6 py-3 rounded-full bg-brand text-white font-bold text-sm shadow-red">
          Log In
        </Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/auth/profile", {
      method: "PUT",
      body: JSON.stringify({ full_name: fullName, preferred_area: preferredArea }),
    });
    await refreshUser();
    showToast("Profile updated!");
  };

  const handleCancelBooking = async (id: number) => {
    await apiFetch(`/bookings/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason: "Cancelled by user from dashboard" }),
    });
    showToast("Booking cancelled.");
    loadAll();
  };

  const handleReadAll = async () => {
    await apiFetch("/customer/notifications/read-all", { method: "POST" });
    showToast("All notifications marked read.");
    loadAll();
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-64 shrink-0 space-y-1 bg-surface-subtle p-3 rounded-[24px] border border-surface-border h-fit">
          <div className="p-3 border-b border-surface-border mb-2">
            <div className="font-extrabold text-ink truncate">{user.full_name}</div>
            <div className="text-xs text-ink-muted truncate">{user.email}</div>
          </div>
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold transition ${
                  tab === t.key ? "bg-brand text-white shadow-sm" : "text-ink hover:bg-white"
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </aside>

        <div className="flex-1 min-w-0 space-y-6">
          {tab === "overview" && (
            <>
              <h1 className="text-2xl font-extrabold text-ink">Welcome back, {user.full_name.split(" ")[0]}!</h1>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  ["Bookings", dash?.counts?.bookings ?? 0],
                  ["Orders", dash?.counts?.orders ?? 0],
                  ["Wishlist", dash?.counts?.wishlist ?? 0],
                  ["Trips", dash?.counts?.trips ?? 0],
                ].map(([label, val]) => (
                  <div key={label as string} className="p-5 rounded-2xl bg-white border border-surface-border shadow-soft">
                    <div className="text-xs font-bold uppercase text-ink-muted">{label}</div>
                    <div className="text-3xl font-extrabold text-brand mt-1">{val}</div>
                  </div>
                ))}
              </div>
              <div className="p-5 rounded-2xl bg-brand-soft border border-brand-border flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-bold text-ink">Ready for your next Jaipur plan?</div>
                <div className="flex gap-2">
                  <Link href="/find-ai" className="px-4 py-2 rounded-full bg-brand text-white text-xs font-bold">Ask Find AI</Link>
                  <Link href="/trip-planner" className="px-4 py-2 rounded-full bg-white border border-brand text-brand text-xs font-bold">Plan a Trip</Link>
                </div>
              </div>
            </>
          )}

          {tab === "bookings" && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-ink">My Bookings</h2>
              {bookings.length === 0 ? (
                <p className="text-sm text-ink-muted">No bookings yet. Explore Jaipur places to make a sandbox reservation.</p>
              ) : (
                bookings.map((b) => (
                  <div key={b.id} className="p-5 rounded-2xl bg-white border border-surface-border shadow-soft flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-brand bg-brand-soft px-2 py-0.5 rounded-full">{b.booking_ref}</span>
                        <span className="text-xs font-bold uppercase text-ink-muted">{b.status}</span>
                      </div>
                      <Link href={`/listings/${b.listing_slug}`} className="font-extrabold text-ink hover:text-brand block mt-1">{b.listing_title}</Link>
                      <p className="text-xs text-ink-muted">{b.booking_date} · {b.time_slot || "Full Stay"} · {b.guests} guests</p>
                    </div>
                    <div className="text-right space-y-2">
                      <div className="text-lg font-extrabold text-brand">{formatINR(b.total_amount)}</div>
                      <div className="flex gap-2">
                        <Link href={`/checkout/${b.id}`} className="px-3 py-1.5 rounded-full bg-ink text-white text-xs font-bold">
                          {b.status === "pending" ? "Checkout" : "Receipt"}
                        </Link>
                        {b.status !== "cancelled" && b.status !== "refunded" && (
                          <button onClick={() => handleCancelBooking(b.id)} className="px-3 py-1.5 rounded-full border border-surface-border text-xs font-bold text-brand">
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-ink">My Orders</h2>
              {orders.length === 0 ? (
                <p className="text-sm text-ink-muted">No food or pickup orders yet.</p>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="p-5 rounded-2xl bg-white border border-surface-border space-y-2">
                    <div className="flex justify-between">
                      <span className="font-extrabold text-ink">{o.order_ref} — {o.listing_title}</span>
                      <span className="font-extrabold text-brand">{formatINR(o.total_amount)}</span>
                    </div>
                    <div className="text-xs text-ink-muted">{o.items.map((i: any) => `${i.qty}× ${i.name}`).join(", ")}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "wishlist" && (
            <div className="space-y-4">
              <h2 className="text-2xl font-extrabold text-ink">Saved Wishlist</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {dash?.wishlist?.map((w: any) => <ListingCard key={w.id} item={w} />)}
              </div>
            </div>
          )}

          {tab === "trips" && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-ink">My Trips</h2>
              {dash?.trips?.map((t: any) => (
                <div key={t.id} className="p-4 rounded-2xl bg-white border border-surface-border flex justify-between items-center">
                  <div>
                    <div className="font-bold text-ink">{t.title}</div>
                    <div className="text-xs text-ink-muted">{t.days_count} days · Budget {formatINR(t.budget_total)}</div>
                  </div>
                  <Link href={`/trip-planner?share=${t.share_token}`} className="text-xs font-bold text-brand hover:underline">Open Plan</Link>
                </div>
              ))}
            </div>
          )}

          {tab === "deals" && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-ink">My Deal Requests</h2>
              <Link href="/find-my-deal" className="inline-flex px-4 py-2 rounded-full bg-brand text-white text-xs font-bold">Open Find My Deal</Link>
              {dash?.deal_requests?.map((d: any) => (
                <div key={d.id} className="p-4 rounded-2xl bg-white border border-surface-border flex justify-between">
                  <div>
                    <div className="font-bold text-sm text-ink">{d.title}</div>
                    <div className="text-xs text-ink-muted">{d.request_ref} · Budget {formatINR(d.budget_max)} · {d.offers_count} offers</div>
                  </div>
                  <span className="text-xs font-bold uppercase text-brand">{d.status}</span>
                </div>
              ))}
            </div>
          )}

          {tab === "alerts" && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-ink">Find It For Me — Saved Search Alerts</h2>
              {dash?.saved_searches?.map((s: any) => (
                <div key={s.id} className="p-4 rounded-2xl bg-white border border-surface-border flex justify-between">
                  <div>
                    <div className="font-bold text-ink text-sm">{s.label}</div>
                    <div className="text-xs text-ink-muted">Query: {s.query}</div>
                  </div>
                  <span className="text-xs font-bold text-success">Alerts On</span>
                </div>
              ))}
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-ink">Search History</h2>
              {dash?.search_history?.map((h: any) => (
                <Link key={h.id} href={`/explore?q=${encodeURIComponent(h.query)}`} className="block p-3 rounded-xl bg-white border border-surface-border hover:border-brand text-sm font-medium">
                  {h.query} <span className="text-xs text-ink-muted ml-2">({h.results_count} results)</span>
                </Link>
              ))}
            </div>
          )}

          {tab === "notifications" && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-extrabold text-ink">Notifications</h2>
                <button onClick={handleReadAll} className="text-xs font-bold text-brand hover:underline">Mark all read</button>
              </div>
              {dash?.notifications?.map((n: any) => (
                <div key={n.id} className={`p-4 rounded-2xl border ${n.is_read ? "bg-white border-surface-border" : "bg-brand-soft/60 border-brand-border"}`}>
                  <div className="font-bold text-sm text-ink">{n.title}</div>
                  <p className="text-xs text-ink-muted mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "reviews" && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-ink">My Reviews</h2>
              {dash?.reviews?.map((r: any) => (
                <div key={r.id} className="p-4 rounded-2xl bg-white border border-surface-border">
                  <div className="font-bold text-sm">{r.title} <span className="text-brand">({r.rating}★)</span></div>
                  <p className="text-xs text-ink-muted mt-1">{r.comment}</p>
                </div>
              ))}
            </div>
          )}

          {tab === "payments" && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-ink">Payment History (Sandbox)</h2>
              {dash?.payments?.map((p: any) => (
                <div key={p.id} className="p-4 rounded-2xl bg-white border border-surface-border flex justify-between text-sm">
                  <div>
                    <div className="font-bold">{p.provider_order_id}</div>
                    <div className="text-xs text-ink-muted">{p.provider} · {p.status}</div>
                  </div>
                  <div className="font-extrabold text-brand">{formatINR(p.amount)}</div>
                </div>
              ))}
            </div>
          )}

          {tab === "coupons" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {dash?.coupons?.map((c: any) => (
                <div key={c.code} className="p-4 rounded-2xl bg-brand-soft border border-dashed border-brand">
                  <div className="font-extrabold text-brand">{c.code}</div>
                  <div className="font-bold text-sm text-ink">{c.title}</div>
                  <div className="text-xs text-ink-muted mt-1">{c.description}</div>
                </div>
              ))}
            </div>
          )}

          {tab === "ai" && (
            <div className="space-y-3">
              <h2 className="text-2xl font-extrabold text-ink">Saved AI Conversations</h2>
              {dash?.ai_conversations?.map((c: any) => (
                <Link key={c.id} href="/find-ai" className="block p-4 rounded-2xl bg-white border border-surface-border hover:border-brand">
                  <div className="font-bold text-sm text-ink">{c.title}</div>
                  <div className="text-xs text-ink-muted">{c.message_count} messages</div>
                </Link>
              ))}
            </div>
          )}

          {tab === "settings" && (
            <form onSubmit={handleSaveProfile} className="p-6 rounded-2xl bg-white border border-surface-border space-y-4 max-w-lg">
              <h2 className="text-xl font-extrabold text-ink">Profile & Privacy Settings</h2>
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">Full Name</label>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm" />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-ink-muted">Preferred Jaipur Area</label>
                <input value={preferredArea} onChange={(e) => setPreferredArea(e.target.value)} placeholder="e.g. C-Scheme" className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border text-sm" />
              </div>
              <button type="submit" className="px-6 py-2.5 rounded-full bg-brand text-white font-bold text-sm shadow-red">
                Save Changes
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-muted">Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
