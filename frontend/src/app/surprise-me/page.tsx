"use client";

import React, { useState } from "react";
import { Shuffle } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { ListingCard } from "@/components/ListingCard";

export default function SurpriseMePage() {
  const { coords } = useApp();
  const [mood, setMood] = useState("friends-hangout");
  const [budget, setBudget] = useState(1200);
  const [people, setPeople] = useState(2);
  const [mins, setMins] = useState(180);
  const [res, setRes] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const roll = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<any>(
        `/flagship/surprise-me?mood=${mood}&budget=${budget}&people=${people}&available_mins=${mins}&lat=${coords.lat}&lng=${coords.lng}`
      );
      setRes(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <Shuffle className="w-4 h-4" /> Instant Discovery
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink mt-1">Surprise Me, Jaipur!</h1>
        <p className="text-sm text-ink-muted mt-2">
          Tell us your mood, budget & free time. We’ll instantly pick a memorable combination.
        </p>
      </div>

      <div className="p-6 rounded-[24px] bg-surface-subtle border border-surface-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Mood</label>
          <select value={mood} onChange={(e) => setMood(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm">
            <option value="friends-hangout">Friends Hangout</option>
            <option value="date-night">Date Night</option>
            <option value="adventurous">Feeling Adventurous</option>
            <option value="peaceful-evening">Peaceful Evening</option>
            <option value="solo-exploration">Solo Exploration</option>
            <option value="family-outing">Family Outing</option>
            <option value="food-exploration">Food Exploration</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Budget (₹)</label>
          <input type="number" value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">People</label>
          <input type="number" min={1} max={15} value={people} onChange={(e) => setPeople(Number(e.target.value))} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Available Time (mins)</label>
          <input type="number" min={60} max={600} value={mins} onChange={(e) => setMins(Number(e.target.value))} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
        </div>
        <div className="sm:col-span-2 lg:col-span-4 flex justify-center">
          <button
            onClick={roll}
            disabled={loading}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition"
          >
            <Shuffle className="w-4 h-4" />
            {loading ? "Picking..." : res ? "Surprise Me Again" : "Reveal My Surprise"}
          </button>
        </div>
      </div>

      {res && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-ink">Your Curated Picks</h2>
            <span className="text-sm font-bold text-brand">
              Est. combined: {formatINR(res.estimated_experience_cost)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {res.picks?.map((p: any) => (
              <ListingCard key={p.id} item={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
