"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Printer,
  Share2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { LeafletMap } from "@/components/LeafletMap";

const INTEREST_OPTIONS = [
  "heritage", "cafes", "food", "shopping", "photography", "adventure", "nightlife", "nature",
];

function TripPlannerContent() {
  const sp = useSearchParams();
  const { showToast } = useApp();

  const [destination, setDestination] = useState(sp.get("destination") || "Jaipur");
  const [startLocation, setStartLocation] = useState("Sindhi Camp, Jaipur");
  const [daysCount, setDaysCount] = useState(2);
  const [peopleCount, setPeopleCount] = useState(2);
  const [budgetTotal, setBudgetTotal] = useState(8000);
  const [transportPref, setTransportPref] = useState("cab_auto");
  const [stayPref, setStayPref] = useState("mid_range");
  const [interests, setInterests] = useState<string[]>(["heritage", "cafes", "food"]);
  const [trip, setTrip] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const toggleInterest = (i: string) =>
    setInterests((prev) => (prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]));

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<any>("/trips/generate", {
        method: "POST",
        body: JSON.stringify({
          destination,
          start_location: startLocation,
          days_count: daysCount,
          people_count: peopleCount,
          budget_total: budgetTotal,
          transport_pref: transportPref,
          stay_pref: stayPref,
          interests,
        }),
      });
      setTrip(res);
      showToast("Day-wise itinerary generated from real Jaipur listings!");
    } catch (err: any) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  const persistItems = async (nextItems: any[]) => {
    if (!trip) return;
    const res = await apiFetch<any>(`/trips/${trip.id}/items`, {
      method: "PUT",
      body: JSON.stringify({ items: nextItems }),
    });
    setTrip(res);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const items = [...trip.items];
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const tmp = items[idx];
    items[idx] = items[target];
    items[target] = tmp;
    persistItems(items);
  };

  const removeItem = (idx: number) => {
    const items = trip.items.filter((_: any, i: number) => i !== idx);
    persistItems(items);
  };

  const handleShare = () => {
    if (!trip) return;
    const url = `${window.location.origin}/trip-planner?share=${trip.share_token}`;
    navigator.clipboard?.writeText(url);
    showToast("Shareable itinerary link copied!");
  };

  const dayGroups: Record<number, any[]> = {};
  trip?.items?.forEach((it: any) => {
    dayGroups[it.day_number] = dayGroups[it.day_number] || [];
    dayGroups[it.day_number].push(it);
  });

  const mapMarkers =
    trip?.items
      ?.filter((i: any) => i.latitude && i.longitude)
      .map((i: any) => ({
        id: i.id,
        title: `${i.slot_label}: ${i.title}`,
        lat: i.latitude,
        lng: i.longitude,
        subtitle: `Day ${i.day_number} · ${formatINR(i.estimated_cost)}`,
        href: i.listing_slug ? `/listings/${i.listing_slug}` : undefined,
      })) || [];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand">
          <CalendarClock className="w-4 h-4" /> AI Trip & Day Planner
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">Plan Your Perfect Trip</h1>
        <p className="text-sm text-ink-muted mt-1">
          Build an editable day-wise itinerary with real distances, estimated expenses, route map & PDF print view.
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleGenerate}
        className="p-6 rounded-[24px] bg-surface-subtle border border-surface-border grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 no-print"
      >
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Destination</label>
          <input value={destination} onChange={(e) => setDestination(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Starting Location</label>
          <input value={startLocation} onChange={(e) => setStartLocation(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Days</label>
            <input type="number" min={1} max={7} value={daysCount} onChange={(e) => setDaysCount(Number(e.target.value))} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">People</label>
            <input type="number" min={1} max={20} value={peopleCount} onChange={(e) => setPeopleCount(Number(e.target.value))} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm" />
          </div>
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Total Budget (₹)</label>
          <input type="number" min={500} step={250} value={budgetTotal} onChange={(e) => setBudgetTotal(Number(e.target.value))} className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm font-bold text-brand" />
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Transport</label>
          <select value={transportPref} onChange={(e) => setTransportPref(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm">
            <option value="cab_auto">Auto / Cab</option>
            <option value="bike">Bike / Scooty</option>
            <option value="public">Public Transport</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Stay Preference</label>
          <select value={stayPref} onChange={(e) => setStayPref(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl border border-surface-border bg-white text-sm">
            <option value="budget">Budget Stay</option>
            <option value="mid_range">Mid-Range Boutique</option>
            <option value="luxury">Luxury Resort / Villa</option>
          </select>
        </div>
        <div className="lg:col-span-2">
          <label className="text-xs font-bold uppercase text-ink-muted">Interests</label>
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {INTEREST_OPTIONS.map((i) => (
              <button
                type="button"
                key={i}
                onClick={() => toggleInterest(i)}
                className={`px-3 py-1 rounded-full text-xs font-bold border capitalize transition ${
                  interests.includes(i) ? "bg-brand text-white border-brand" : "bg-white text-ink border-surface-border"
                }`}
              >
                {i}
              </button>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {loading ? "Building Itinerary..." : "Generate Day-Wise Plan"}
          </button>
        </div>
      </form>

      {trip && (
        <div className="space-y-8">
          {/* Summary Bar */}
          <div className="p-6 rounded-[24px] bg-white border border-surface-border shadow-soft flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-ink">{trip.title}</h2>
              <p className="text-xs text-ink-muted mt-1">
                {trip.days_count} Days · {trip.people_count} People · Total Route: {trip.total_distance_km} km
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-muted">Estimated Expense</div>
                <div className="text-xl font-extrabold text-brand">{formatINR(trip.estimated_cost)}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-muted">Remaining Budget</div>
                <div className={`text-xl font-extrabold ${trip.remaining_budget >= 0 ? "text-success" : "text-brand"}`}>
                  {formatINR(trip.remaining_budget)}
                </div>
              </div>
              <div className="flex gap-2 no-print">
                <button onClick={handleShare} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-surface-border text-xs font-bold hover:border-brand">
                  <Share2 className="w-3.5 h-3.5" /> Share
                </button>
                <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-ink text-white text-xs font-bold">
                  <Printer className="w-3.5 h-3.5" /> Export PDF
                </button>
              </div>
            </div>
          </div>

          {mapMarkers.length > 0 && (
            <LeafletMap
              markers={mapMarkers}
              routePoints={mapMarkers.map((m: any) => [m.lat, m.lng])}
              heightClass="h-[340px]"
            />
          )}

          {/* Day-wise Timeline */}
          {Object.entries(dayGroups).map(([day, items]) => (
            <div key={day} className="space-y-3">
              <h3 className="text-xl font-extrabold text-ink flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-brand text-white text-xs">Day {day}</span>
                Jaipur Experience Schedule
              </h3>
              <div className="space-y-3">
                {items.map((it: any) => {
                  const globalIdx = trip.items.findIndex((x: any) => x.id === it.id);
                  return (
                    <div
                      key={it.id}
                      className="p-4 rounded-2xl bg-white border border-surface-border shadow-soft flex flex-col sm:flex-row items-start sm:items-center gap-4"
                    >
                      <img src={it.image} alt={it.title} className="w-24 h-20 rounded-xl object-cover shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand text-[11px] font-bold">
                            {it.start_time} · {it.slot_label}
                          </span>
                          <span className="text-[11px] text-ink-muted">{it.duration_mins} mins · {it.travel_distance_km} km hop</span>
                        </div>
                        <Link
                          href={it.listing_slug ? `/listings/${it.listing_slug}` : "#"}
                          className="font-extrabold text-ink hover:text-brand block mt-1"
                        >
                          {it.title}
                        </Link>
                        <p className="text-xs text-ink-muted mt-0.5 line-clamp-2">{it.notes}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto justify-between">
                        <span className="font-extrabold text-sm text-brand">{formatINR(it.estimated_cost)}</span>
                        <div className="flex items-center gap-1 no-print">
                          <button onClick={() => moveItem(globalIdx, -1)} className="p-1.5 rounded-lg border border-surface-border hover:border-brand" title="Move up">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => moveItem(globalIdx, 1)} className="p-1.5 rounded-lg border border-surface-border hover:border-brand" title="Move down">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => removeItem(globalIdx)} className="p-1.5 rounded-lg border border-surface-border hover:text-brand" title="Remove">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function TripPlannerPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-muted">Loading Trip Planner...</div>}>
      <TripPlannerContent />
    </Suspense>
  );
}
