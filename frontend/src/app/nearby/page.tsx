"use client";

import React, { useEffect, useState } from "react";
import { Compass, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { ListingCard as ListingCardType } from "@/lib/types";
import { useApp } from "@/components/Providers";
import { LeafletMap } from "@/components/LeafletMap";
import { ListingCard } from "@/components/ListingCard";

export default function NearbyPage() {
  const { coords, locationName, detectLocation } = useApp();
  const [radius, setRadius] = useState(8);
  const [category, setCategory] = useState("");
  const [items, setItems] = useState<ListingCardType[]>([]);

  useEffect(() => {
    const q = new URLSearchParams({
      lat: String(coords.lat),
      lng: String(coords.lng),
      radius_km: String(radius),
      sort: "nearest",
      limit: "40",
    });
    if (category) q.set("category", category);
    apiFetch<any>(`/listings?${q.toString()}`).then((res) => setItems(res.items || []));
  }, [coords.lat, coords.lng, radius, category]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">Hyperlocal Map</span>
          <h1 className="text-3xl font-extrabold text-ink">Nearby in {locationName}</h1>
        </div>
        <button
          onClick={detectLocation}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-bold shadow-red transition"
        >
          <Compass className="w-4 h-4" /> Detect My Location
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-4 p-4 rounded-2xl bg-surface-subtle border border-surface-border">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <MapPin className="w-4 h-4 text-brand" />
          <span>Radius: {radius} km</span>
          <input
            type="range"
            min={2}
            max={25}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="accent-[#E31B23] ml-2"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            ["", "All"],
            ["cafes", "Cafes"],
            ["restaurants", "Restaurants"],
            ["tourist-places", "Tourist"],
            ["gaming-zones", "Gaming"],
            ["hotels", "Hotels"],
            ["electronics-and-repairs", "Repairs"],
          ].map(([slug, label]) => (
            <button
              key={label}
              onClick={() => setCategory(slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                category === slug
                  ? "bg-brand text-white border-brand"
                  : "bg-white text-ink border-surface-border hover:border-brand"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <LeafletMap
        center={[coords.lat, coords.lng]}
        markers={items.map((it) => ({
          id: it.id,
          title: it.title,
          lat: it.latitude,
          lng: it.longitude,
          subtitle: `${it.distance_km} km away · ${it.price_label}`,
          href: `/listings/${it.slug}`,
        }))}
        heightClass="h-[420px]"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((item) => (
          <ListingCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
