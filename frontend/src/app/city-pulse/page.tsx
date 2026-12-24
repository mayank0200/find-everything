"use client";

import React, { useEffect, useState } from "react";
import { Activity, Clock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { LeafletMap } from "@/components/LeafletMap";
import { DealCard } from "@/components/DealCard";

export default function CityPulsePage() {
  const [data, setData] = useState<any>(null);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    apiFetch<any>("/flagship/city-pulse").then(setData).catch(() => {});
  }, []);

  const markers =
    data?.markers?.filter((m: any) => filter === "all" || m.pulse_type === filter) || [];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
            <Activity className="w-4 h-4" /> Live Activity Map
          </span>
          <h1 className="text-3xl font-extrabold text-ink mt-1">Jaipur City Pulse</h1>
        </div>
        {data?.generated_at && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-subtle border border-surface-border text-xs font-semibold text-ink-muted">
            <Clock className="w-3.5 h-3.5 text-success" />
            Refreshed: {new Date(data.generated_at).toLocaleTimeString()}
          </span>
        )}
      </div>

      <p className="text-xs text-ink-muted bg-brand-soft/60 border border-brand-border rounded-xl px-4 py-2.5">
        {data?.freshness_note || "Showing events, deals, popular destinations, and demo last-minute stays across Jaipur."}
      </p>

      <div className="flex flex-wrap gap-2">
        {[
          ["all", "All Signals"],
          ["event", "Events"],
          ["popular", "Popular Now"],
          ["stay", "Last-Minute Stays"],
          ["new", "Recently Updated"],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition ${
              filter === k ? "bg-brand text-white border-brand" : "bg-white text-ink border-surface-border hover:border-brand"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <LeafletMap
        heightClass="h-[460px]"
        markers={markers.map((m: any) => ({
          id: m.id,
          title: `${m.title}`,
          lat: m.latitude,
          lng: m.longitude,
          subtitle: `${m.pulse_badge} · ${m.area_name}`,
          href: `/listings/${m.slug}`,
          color: m.pulse_type === "event" ? "#E31B23" : m.pulse_type === "stay" ? "#171717" : "#16A34A",
        }))}
      />

      {data?.active_deals?.length > 0 && (
        <div className="pt-4">
          <h2 className="text-xl font-extrabold text-ink mb-4">Active Live Deals</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {data.active_deals.slice(0, 4).map((d: any) => (
              <DealCard key={d.id} deal={d} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
