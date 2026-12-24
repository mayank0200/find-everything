"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";

export default function AdminDashboardPage() {
  const { user, authLoading, showToast } = useApp();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState("overview");
  const [commission, setCommission] = useState(10);

  const load = () => {
    if (!user) return;
    apiFetch<any>("/admin/overview")
      .then(setData)
      .catch((e) => showToast(e.message));
  };

  useEffect(() => {
    load();
  }, [user]);

  if (authLoading) return <div className="p-12 text-center text-sm text-ink-muted">Loading...</div>;
  if (!user || !["admin", "super_admin"].includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <ShieldCheck className="w-10 h-10 text-brand mx-auto" />
        <h1 className="text-2xl font-extrabold text-ink">Restricted Admin Console</h1>
        <p className="text-sm text-ink-muted">Admin accounts cannot be self-registered and require explicit local admin credentials.</p>
        <Link href="/auth/login" className="inline-flex px-6 py-2.5 rounded-full bg-brand text-white text-sm font-bold shadow-red">
          Admin Sign In
        </Link>
      </div>
    );
  }

  const verifyBiz = async (id: number, status: string) => {
    await apiFetch(`/admin/businesses/${id}/verify?status=${status}`, { method: "POST" });
    showToast(`Business marked ${status}.`);
    load();
  };

  const modListing = async (id: number, approval_status: string) => {
    await apiFetch(`/admin/listings/${id}/moderate?approval_status=${approval_status}`, { method: "POST" });
    showToast(`Listing ${approval_status}.`);
    load();
  };

  const modReview = async (id: number, status: string) => {
    await apiFetch(`/admin/reviews/${id}/moderate?status=${status}`, { method: "POST" });
    showToast(`Review ${status}.`);
    load();
  };

  const saveCommission = async () => {
    await apiFetch(`/admin/settings/commission?rate_percent=${commission}`, { method: "POST" });
    showToast("Commission setting updated.");
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-brand">Platform Governance</span>
        <h1 className="text-3xl font-extrabold text-ink">Admin Dashboard</h1>
      </div>

      <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1">
        {["overview", "businesses", "listings", "users", "bookings", "reviews", "search", "audit", "settings"].map((t) => (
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Total Users", data.metrics.total_users],
            ["Merchants", data.metrics.total_merchants],
            ["Total Listings", data.metrics.total_listings],
            ["Pending Verifications", data.metrics.pending_businesses],
            ["Bookings", data.metrics.total_bookings],
            ["Orders", data.metrics.total_orders],
            ["Sandbox GMV", formatINR(data.metrics.gmv_inr)],
            ["Open Deal Requests", data.metrics.unfulfilled_deals],
          ].map(([label, val]) => (
            <div key={label as string} className="p-5 rounded-2xl bg-white border border-surface-border shadow-soft">
              <div className="text-xs font-bold uppercase text-ink-muted">{label}</div>
              <div className="text-2xl font-extrabold text-brand mt-1">{val}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "businesses" && (
        <div className="space-y-3">
          {data?.businesses?.length === 0 ? (
            <p className="text-sm text-ink-muted">No pending business submissions yet.</p>
          ) : (
            data?.businesses?.map((b: any) => (
              <div key={b.id} className="p-4 rounded-2xl bg-white border border-surface-border flex flex-wrap justify-between items-center gap-3">
                <div>
                  <div className="font-bold text-ink">{b.display_name}</div>
                  <div className="text-xs text-ink-muted">{b.area_name} · Status: {b.verification_status}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => verifyBiz(b.id, "verified")} className="px-3.5 py-1.5 rounded-full bg-success text-white text-xs font-bold">Verify</button>
                  <button onClick={() => verifyBiz(b.id, "rejected")} className="px-3.5 py-1.5 rounded-full border border-brand text-brand text-xs font-bold">Reject</button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "listings" && (
        <div className="space-y-2">
          {data?.listings?.map((l: any) => (
            <div key={l.id} className="p-3.5 rounded-xl bg-white border border-surface-border flex flex-wrap justify-between items-center gap-2 text-sm">
              <div>
                <span className="font-bold text-ink">{l.title}</span>{" "}
                <span className="text-xs text-ink-muted">({l.area_name} · {l.data_source})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase text-brand">{l.approval_status}</span>
                <button onClick={() => modListing(l.id, "approved")} className="px-3 py-1 rounded-full bg-success text-white text-xs font-bold">Approve</button>
                <button onClick={() => modListing(l.id, "rejected")} className="px-3 py-1 rounded-full border border-brand text-brand text-xs font-bold">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="overflow-x-auto rounded-2xl border border-surface-border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-surface-subtle text-xs uppercase text-ink-muted">
              <tr><th className="p-3 text-left">Name</th><th className="p-3 text-left">Email</th><th className="p-3 text-left">Role</th></tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {data?.users?.map((u: any) => (
                <tr key={u.id}><td className="p-3 font-semibold">{u.full_name}</td><td className="p-3">{u.email}</td><td className="p-3 uppercase text-xs font-bold text-brand">{u.role}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "bookings" && (
        <div className="space-y-2">
          {data?.bookings?.map((b: any) => (
            <div key={b.id} className="p-3.5 rounded-xl bg-white border border-surface-border flex justify-between text-sm">
              <span className="font-bold">{b.booking_ref} · {b.booking_date}</span>
              <span className="font-extrabold text-brand">{formatINR(b.total_amount)} ({b.status})</span>
            </div>
          ))}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-2">
          {data?.reviews?.map((r: any) => (
            <div key={r.id} className="p-4 rounded-xl bg-white border border-surface-border flex justify-between items-center gap-3 text-sm">
              <div><span className="font-bold">{r.title}</span> ({r.rating}★) — <span className="text-xs text-ink-muted">{r.comment}</span></div>
              <button onClick={() => modReview(r.id, "hidden")} className="px-3 py-1 rounded-full border border-brand text-brand text-xs font-bold">Hide</button>
            </div>
          ))}
        </div>
      )}

      {tab === "search" && (
        <div className="space-y-2">
          {data?.search_analytics?.map((s: any) => (
            <div key={s.id} className="p-3 rounded-xl bg-white border border-surface-border flex justify-between text-sm">
              <span>{s.query}</span>
              <span className="text-xs text-ink-muted">Intent: {s.intent} · {s.results_count} results</span>
            </div>
          ))}
        </div>
      )}

      {tab === "audit" && (
        <div className="space-y-2">
          {data?.audit_logs?.map((a: any) => (
            <div key={a.id} className="p-3 rounded-xl bg-white border border-surface-border flex justify-between text-xs">
              <span className="font-bold text-ink">{a.action} ({a.entity_type} #{a.entity_id})</span>
              <span className="text-ink-muted">{a.created_at}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "settings" && (
        <div className="p-6 rounded-2xl bg-white border border-surface-border max-w-md space-y-4">
          <h3 className="font-extrabold text-ink">Platform Commission Settings</h3>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Default Commission (%)</label>
            <input type="number" value={commission} onChange={(e) => setCommission(Number(e.target.value))} className="mt-1 w-full px-3 py-2 rounded-xl border border-surface-border text-sm" />
          </div>
          <button onClick={saveCommission} className="px-6 py-2.5 rounded-full bg-brand text-white text-sm font-bold shadow-red">Save Setting</button>
        </div>
      )}
    </div>
  );
}
