"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Scale, Trash2 } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";

export default function ComparePage() {
  const { compareSlugs, toggleCompare, clearCompare, coords } = useApp();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (compareSlugs.length === 0) {
      setItems([]);
      return;
    }
    setLoading(true);
    apiFetch<any>(`/compare?ids=${encodeURIComponent(compareSlugs.join(","))}&lat=${coords.lat}&lng=${coords.lng}`)
      .then((res) => setItems(res.items || []))
      .finally(() => setLoading(false));
  }, [compareSlugs, coords.lat, coords.lng]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1">
            <Scale className="w-4 h-4" /> Comparison Engine
          </span>
          <h1 className="text-3xl font-extrabold text-ink mt-1">Compare up to 4 Places Side-by-Side</h1>
        </div>
        {compareSlugs.length > 0 && (
          <button
            onClick={clearCompare}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-surface-border text-xs font-bold hover:border-brand hover:text-brand"
          >
            <Trash2 className="w-4 h-4" /> Clear All
          </button>
        )}
      </div>

      {items.length === 0 && !loading ? (
        <div className="p-12 rounded-[24px] bg-surface-subtle border border-surface-border text-center space-y-3">
          <Scale className="w-10 h-10 text-brand mx-auto" />
          <h2 className="text-xl font-extrabold text-ink">No places selected yet</h2>
          <p className="text-sm text-ink-muted">Click the scale icon on any listing card to compare prices, travel cost, rating & amenities.</p>
          <Link href="/explore" className="inline-flex px-6 py-2.5 rounded-full bg-brand text-white text-sm font-bold">
            Browse Places
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[24px] border border-surface-border bg-white shadow-soft">
          <table className="w-full text-sm min-w-[680px]">
            <thead>
              <tr className="border-b border-surface-border">
                <th className="p-4 text-left text-xs uppercase text-ink-muted w-44">Criteria</th>
                {items.map((it) => (
                  <th key={it.id} className="p-4 text-left align-top">
                    <img src={it.primary_image} alt={it.title} className="w-full h-32 object-cover rounded-xl mb-2" />
                    <Link href={`/listings/${it.slug}`} className="font-extrabold text-ink hover:text-brand block line-clamp-1">
                      {it.title}
                    </Link>
                    <button
                      onClick={() => toggleCompare(it.slug)}
                      className="text-[11px] font-bold text-brand mt-1 hover:underline"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              <tr>
                <td className="p-4 font-bold text-ink-muted">Category / Area</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4">{it.category_name} · {it.area_name}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-ink-muted">Price</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4 font-bold text-ink">{it.price_label}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-ink-muted">Distance</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4">{it.distance_km ?? "–"} km (~{it.estimated_travel_time_mins} min)</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-ink-muted">Est. Travel Cost (1-way)</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4">{formatINR(it.estimated_travel_cost_one_way)}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-ink-muted">Rating</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4 font-bold text-brand">{it.rating.toFixed(1)} ★</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-ink-muted">Active Discount</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4 text-success font-bold">
                    {it.active_discount > 0 ? `${formatINR(it.active_discount)} off` : "—"}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-ink-muted">Amenities</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4 text-xs">{it.amenities?.join(", ") || "Standard"}</td>
                ))}
              </tr>
              <tr className="bg-brand-soft/40">
                <td className="p-4 font-extrabold text-brand">Final Est. Expense (round-trip)</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4 text-lg font-extrabold text-brand">
                    {formatINR(it.final_estimated_expense)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-ink-muted">Partner Links</td>
                {items.map((it) => (
                  <td key={it.id} className="p-4 space-y-1">
                    {it.partner_links?.filter((p: any) => p.url).map((p: any) => (
                      <a key={p.provider} href={p.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                        {p.provider} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
