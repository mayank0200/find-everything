"use client";

import React, { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { ListingCard } from "@/components/ListingCard";

export default function TimeFitPage() {
  const { coords } = useApp();
  const [mins, setMins] = useState(120);
  const [category, setCategory] = useState("");
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    const q = new URLSearchParams({
      available_mins: String(mins),
      lat: String(coords.lat),
      lng: String(coords.lng),
    });
    if (category) q.set("category", category);
    apiFetch<any>(`/flagship/timefit?${q.toString()}`).then((res) => setItems(res.items || []));
  }, [mins, category, coords.lat, coords.lng]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <Timer className="w-4 h-4" /> Time-Aware Discovery
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">TimeFit — Places That Fit Your Schedule</h1>
        <p className="text-sm text-ink-muted mt-1">Includes round-trip travel time, visit duration & a 15-minute buffer.</p>
      </div>

      <div className="p-5 rounded-2xl bg-surface-subtle border border-surface-border flex flex-wrap items-center gap-5">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-ink">I have {mins} minutes:</span>
          <input type="range" min={60} max={360} step={30} value={mins} onChange={(e) => setMins(Number(e.target.value))} className="accent-[#E31B23]" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-surface-border bg-white text-sm">
          <option value="">All Categories</option>
          <option value="cafes">Cafes</option>
          <option value="tourist-places">Tourist Places</option>
          <option value="street-food">Street Food</option>
          <option value="parks-and-gardens">Parks & Gardens</option>
          <option value="gaming-zones">Gaming Zones</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div key={item.id} className="space-y-1.5">
            <div className="text-[11px] font-bold text-success px-2">
              Fits! {item.total_time_needed_mins} min total ({item.travel_round_trip_mins}m travel + {item.suggested_stay_mins}m visit)
            </div>
            <ListingCard item={item} />
          </div>
        ))}
      </div>
    </div>
  );
}
