"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Handshake, Lock, Send, Sparkles } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";

export default function FindMyDealPage() {
  const { user, showToast } = useApp();
  const [requests, setRequests] = useState<any[]>([]);
  const [publicPreview, setPublicPreview] = useState<any[]>([]);

  const [title, setTitle] = useState("Birthday party for 15 people with pool and music");
  const [categorySlug, setCategorySlug] = useState("party-venues");
  const [areaName, setAreaName] = useState("Malviya Nagar");
  const [budgetMax, setBudgetMax] = useState(8000);
  const [confidentialMax, setConfidentialMax] = useState(8500);
  const [peopleCount, setPeopleCount] = useState(15);
  const [targetDate, setTargetDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0]);
  const [requirements, setRequirements] = useState("Music system, decoration option, Veg snacks");
  const [counterPrices, setCounterPrices] = useState<Record<number, string>>({});

  const load = () => {
    apiFetch<any[]>("/deal-requests/public-preview").then(setPublicPreview).catch(() => {});
    if (user) {
      apiFetch<any[]>("/deal-requests/mine").then(setRequests).catch(() => {});
    }
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Sign in as a customer to post your requirement.");
      return;
    }
    try {
      await apiFetch("/deal-requests", {
        method: "POST",
        body: JSON.stringify({
          title,
          category_slug: categorySlug,
          area_name: areaName,
          budget_max: budgetMax,
          confidential_max_limit: confidentialMax,
          target_date: targetDate,
          people_count: peopleCount,
          requirements,
        }),
      });
      showToast("Requirement posted! A matching demo merchant responded so you can test AI Negotiation.");
      load();
    } catch (err: any) {
      showToast(err.message);
    }
  };

  const handleAction = async (offerId: number, action: "shortlist" | "accept" | "reject") => {
    try {
      await apiFetch(`/merchant-offers/${offerId}/action?action=${action}`, { method: "POST" });
      showToast(`Offer ${action}ed!`);
      load();
    } catch (e: any) {
      showToast(e.message);
    }
  };

  const handleNegotiate = async (offerId: number) => {
    const val = Number(counterPrices[offerId] || 0);
    if (!val) return showToast("Enter your counter-offer amount in ₹.");
    try {
      const res = await apiFetch<any>(`/merchant-offers/${offerId}/negotiate`, {
        method: "POST",
        body: JSON.stringify({ proposed_price: val, message: `Can you do ₹${val}?` }),
      });
      showToast(res.message);
      load();
    } catch (e: any) {
      showToast(e.message);
    }
  };

  const handleConfirmNegotiated = async (offerId: number, price: number) => {
    try {
      await apiFetch(`/merchant-offers/${offerId}/confirm-price?agreed_price=${price}`, { method: "POST" });
      showToast(`Confirmed deal at ${formatINR(price)}!`);
      load();
    } catch (e: any) {
      showToast(e.message);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <Handshake className="w-4 h-4" /> Reverse Marketplace + AI Negotiator
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">Find My Deal</h1>
        <p className="text-sm text-ink-muted mt-1 max-w-2xl">
          Describe what you need and let verified Jaipur businesses send custom offers. Your contact info stays private until you accept an offer, and private negotiation limits are never revealed.
        </p>
      </div>

      {/* Create Request Form */}
      <form onSubmit={handleSubmit} className="p-6 rounded-[24px] bg-surface-subtle border border-surface-border space-y-4">
        <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
          <Send className="w-4 h-4 text-brand" /> Submit Your Requirement
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="text-xs font-bold uppercase text-ink-muted">What do you need?</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Category</label>
            <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm">
              <option value="party-venues">Party Venues</option>
              <option value="villas">Private Pool Villas</option>
              <option value="cafes">Cafes</option>
              <option value="restaurants">Restaurants</option>
              <option value="hotels">Hotels</option>
              <option value="electronics-and-repairs">Electronics & Repairs</option>
              <option value="home-services">Home Services</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Preferred Area</label>
            <input value={areaName} onChange={(e) => setAreaName(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Visible Max Budget (₹)</label>
            <input type="number" required value={budgetMax} onChange={(e) => setBudgetMax(Number(e.target.value))} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm font-bold" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-brand flex items-center gap-1">
              <Lock className="w-3 h-3" /> Confidential Max Limit (₹)
            </label>
            <input type="number" value={confidentialMax} onChange={(e) => setConfidentialMax(Number(e.target.value))} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-brand-border bg-white text-sm font-bold text-brand" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Date</label>
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">People</label>
            <input type="number" min={1} value={peopleCount} onChange={(e) => setPeopleCount(Number(e.target.value))} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
          <div className="lg:col-span-3">
            <label className="text-xs font-bold uppercase text-ink-muted">Special Requirements</label>
            <input value={requirements} onChange={(e) => setRequirements(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
          <div className="flex items-end">
            <button type="submit" className="w-full py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition">
              Post Request
            </button>
          </div>
        </div>
        {!user && (
          <p className="text-xs text-brand font-semibold">
            <Link href="/auth/login" className="underline">Sign in</Link> to submit requests and unlock private AI negotiation.
          </p>
        )}
      </form>

      {/* Customer's Requests & Offers */}
      {requests.length > 0 && (
        <div className="space-y-6">
          <h2 className="text-2xl font-extrabold text-ink">My Deal Requests & Received Offers</h2>
          {requests.map((dr) => (
            <div key={dr.id} className="p-6 rounded-[24px] bg-white border border-surface-border shadow-soft space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-brand bg-brand-soft px-2.5 py-0.5 rounded-full">{dr.request_ref}</span>
                    <span className="text-xs font-bold uppercase text-ink-muted">{dr.status}</span>
                    {!dr.contact_revealed && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success">
                        <Lock className="w-3 h-3" /> Contact Hidden
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-extrabold text-ink mt-1">{dr.title}</h3>
                  <p className="text-xs text-ink-muted">
                    {dr.area_name} · {dr.people_count} guests · Visible Budget: {formatINR(dr.budget_max)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {dr.offers?.map((of: any) => {
                  const lastAi = [...(of.negotiations || [])].reverse().find((m: any) => m.sender_role === "ai_negotiator");
                  return (
                    <div key={of.id} className="p-4 rounded-2xl bg-surface-subtle border border-surface-border space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-extrabold text-ink text-sm">{of.listing_title}</div>
                          <div className="text-xs text-ink-muted">{of.area_name} · {of.availability_note}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-extrabold text-brand">{formatINR(of.offered_price)}</div>
                          <span className="text-[10px] font-bold uppercase text-ink-muted">{of.status}</span>
                        </div>
                      </div>
                      <p className="text-xs text-ink">{of.included_services}</p>

                      {of.negotiations?.length > 0 && (
                        <div className="space-y-1.5 bg-white p-3 rounded-xl border border-surface-border max-h-40 overflow-y-auto">
                          {of.negotiations.map((nm: any) => (
                            <div key={nm.id} className="text-xs">
                              <strong className={nm.sender_role === "ai_negotiator" ? "text-brand" : "text-ink"}>
                                {nm.sender_role === "ai_negotiator" ? "AI Negotiator" : "You"}:
                              </strong>{" "}
                              {nm.message}
                            </div>
                          ))}
                        </div>
                      )}

                      {of.status !== "accepted" && of.status !== "rejected" && (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="number"
                              placeholder="Counter ₹..."
                              value={counterPrices[of.id] || ""}
                              onChange={(e) => setCounterPrices((p) => ({ ...p, [of.id]: e.target.value }))}
                              className="flex-1 px-3 py-1.5 rounded-xl border border-surface-border bg-white text-xs"
                            />
                            <button
                              onClick={() => handleNegotiate(of.id)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-soft text-brand text-xs font-bold hover:bg-red-100"
                            >
                              <Sparkles className="w-3.5 h-3.5" /> Negotiate
                            </button>
                          </div>
                          {lastAi?.proposed_price && (
                            <button
                              onClick={() => handleConfirmNegotiated(of.id, lastAi.proposed_price)}
                              className="w-full py-2 rounded-xl bg-success text-white text-xs font-bold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                              Confirm AI Suggested Price ({formatINR(lastAi.proposed_price)})
                            </button>
                          )}
                          <div className="flex gap-2">
                            <button onClick={() => handleAction(of.id, "shortlist")} className="flex-1 py-1.5 rounded-xl border border-surface-border bg-white text-xs font-bold">
                              Shortlist
                            </button>
                            <button onClick={() => handleAction(of.id, "accept")} className="flex-1 py-1.5 rounded-xl bg-brand text-white text-xs font-bold">
                              Accept Deal
                            </button>
                            <button onClick={() => handleAction(of.id, "reject")} className="flex-1 py-1.5 rounded-xl border border-surface-border bg-white text-xs font-bold text-brand">
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {publicPreview.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-extrabold text-ink">Recent Anonymized Requests in Jaipur</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {publicPreview.slice(0, 6).map((p) => (
              <div key={p.id} className="p-4 rounded-2xl border border-surface-border bg-white">
                <div className="text-xs font-bold text-brand">{p.category_slug} · {p.area_name}</div>
                <div className="font-bold text-sm text-ink mt-1">{p.title}</div>
                <div className="text-xs text-ink-muted mt-1">Budget {formatINR(p.budget_max)} · {p.offers_count} offers</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
