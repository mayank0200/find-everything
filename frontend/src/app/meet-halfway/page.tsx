"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Share2, ThumbsUp, Users } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { LeafletMap } from "@/components/LeafletMap";

const AREA_PRESETS: Record<string, [number, number]> = {
  "Malviya Nagar": [26.8549, 75.8056],
  "Mansarovar": [26.8682, 75.7644],
  "Vaishali Nagar": [26.9125, 75.7366],
  "C-Scheme": [26.9065, 75.7988],
  "Raja Park": [26.8926, 75.8294],
  "Jagatpura": [26.8355, 75.8452],
  "Bani Park": [26.9255, 75.7924],
};

export default function MeetHalfwayPage() {
  const { showToast } = useApp();
  const [title, setTitle] = useState("Weekend Jaipur Meetup");
  const [categorySlug, setCategorySlug] = useState("cafes");
  const [participants, setParticipants] = useState([
    { name: "Aarav", area: "Vaishali Nagar", lat: 26.9125, lng: 75.7366 },
    { name: "Riya", area: "Malviya Nagar", lat: 26.8549, lng: 75.8056 },
    { name: "Kabir", area: "Raja Park", lat: 26.8926, lng: 75.8294 },
  ]);
  const [plan, setPlan] = useState<any>(null);
  const [billAmount, setBillAmount] = useState(1800);

  const findMidpoint = async () => {
    const res = await apiFetch<any>("/flagship/meet-halfway", {
      method: "POST",
      body: JSON.stringify({ title, category_slug: categorySlug, participants }),
    });
    setPlan(res);
    showToast("Midpoint calculated! Vote for your favorite spot.");
  };

  const handleVote = async (listingId: number) => {
    if (!plan) return;
    const res = await apiFetch<any>(`/flagship/meet-halfway/${plan.share_token}/vote`, {
      method: "POST",
      body: JSON.stringify({ listing_id: listingId, voter_name: participants[0]?.name || "Friend" }),
    });
    setPlan(res);
    showToast("Vote recorded!");
  };

  const perPersonSplit = Math.round(billAmount / Math.max(1, participants.length));

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <Users className="w-4 h-4" /> Group Coordination
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">Meet Halfway</h1>
        <p className="text-sm text-ink-muted mt-1">
          Find the fairest midpoint in Jaipur for your group, vote on venues & split expenses cleanly.
        </p>
      </div>

      <div className="p-6 rounded-[24px] bg-surface-subtle border border-surface-border space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm font-semibold" />
          <select value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className="px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm">
            <option value="cafes">Cafes</option>
            <option value="restaurants">Restaurants</option>
            <option value="gaming-zones">Gaming Zones</option>
            <option value="parks-and-gardens">Parks & Gardens</option>
            <option value="movies">Movies</option>
          </select>
          <button onClick={findMidpoint} className="py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red">
            Find Halfway Spots
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {participants.map((p, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-white border border-surface-border flex gap-2">
              <input
                value={p.name}
                onChange={(e) => {
                  const next = [...participants];
                  next[idx].name = e.target.value;
                  setParticipants(next);
                }}
                className="w-24 px-2 py-1.5 border border-surface-border rounded-lg text-xs font-bold"
              />
              <select
                value={p.area}
                onChange={(e) => {
                  const a = e.target.value;
                  const [lat, lng] = AREA_PRESETS[a];
                  const next = [...participants];
                  next[idx] = { ...next[idx], area: a, lat, lng };
                  setParticipants(next);
                }}
                className="flex-1 px-2 py-1.5 border border-surface-border rounded-lg text-xs"
              >
                {Object.keys(AREA_PRESETS).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          ))}
        </div>

        {/* Expense Splitter */}
        <div className="pt-3 border-t border-surface-border flex flex-wrap items-center gap-4 text-sm">
          <span className="font-bold">Expense Splitter:</span>
          <input type="number" value={billAmount} onChange={(e) => setBillAmount(Number(e.target.value))} className="w-28 px-3 py-1.5 rounded-xl border border-surface-border bg-white text-sm font-bold" />
          <span className="text-brand font-extrabold">{formatINR(perPersonSplit)} per person</span>
        </div>
      </div>

      {plan && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-ink">Fair Midpoint Suggestions</h2>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(`${window.location.origin}/meet-halfway?token=${plan.share_token}`);
                showToast("Group invite link copied!");
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-brand text-brand text-xs font-bold"
            >
              <Share2 className="w-3.5 h-3.5" /> Share Group Link
            </button>
          </div>
          <LeafletMap
            center={[plan.midpoint.lat, plan.midpoint.lng]}
            heightClass="h-[340px]"
            markers={[
              ...plan.participants.map((p: any, i: number) => ({
                id: `p-${i}`,
                title: `${p.name} (${p.area})`,
                lat: p.lat,
                lng: p.lng,
                color: "#171717",
              })),
              ...plan.suggestions.map((s: any) => ({
                id: s.id,
                title: s.title,
                lat: s.latitude,
                lng: s.longitude,
                subtitle: `${s.price_label} · ${s.votes_count} votes`,
                href: `/listings/${s.slug}`,
              })),
            ]}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {plan.suggestions.map((s: any) => (
              <div key={s.id} className="p-4 rounded-2xl border border-surface-border bg-white shadow-soft space-y-2.5">
                <div className="flex justify-between items-start gap-2">
                  <Link href={`/listings/${s.slug}`} className="font-extrabold text-ink hover:text-brand">{s.title}</Link>
                  <span className="text-xs font-bold text-brand">{s.price_label}</span>
                </div>
                <div className="space-y-1 text-xs text-ink-muted">
                  {s.participant_distances?.map((pd: any) => (
                    <div key={pd.name} className="flex justify-between">
                      <span>{pd.name}</span>
                      <span className="font-semibold text-ink">{pd.km} km (~{pd.est_mins} min)</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => handleVote(s.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-brand-soft text-brand text-xs font-bold hover:bg-red-100"
                >
                  <ThumbsUp className="w-3.5 h-3.5" /> Vote ({s.votes_count})
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
