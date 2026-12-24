"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { PackageSearch, Search, Store } from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";

export default function ProductFinderPage() {
  const { showToast } = useApp();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<any[]>([]);

  const load = (term: string) => {
    apiFetch<any>(`/flagship/product-finder?q=${encodeURIComponent(term)}`)
      .then((res) => setItems(res.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    load("");
  }, []);

  const handleRequest = async (it: any, type: "stock_check" | "reserve_pickup") => {
    try {
      const res = await apiFetch<any>("/flagship/stock-requests", {
        method: "POST",
        body: JSON.stringify({
          listing_id: it.store.id,
          product_id: it.id,
          product_query: it.name,
          request_type: type,
        }),
      });
      showToast(res.message);
    } catch (e: any) {
      showToast(e.message);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <PackageSearch className="w-4 h-4" /> Local Shop Inventory
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">Offline Product Finder</h1>
        <p className="text-sm text-ink-muted mt-1">Search local Jaipur shops for chargers, SSDs & accessories and reserve for pickup (demo stock).</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(q);
        }}
        className="max-w-2xl flex gap-2"
      >
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try: Lenovo laptop charger, HP, Apple, SSD..."
          className="flex-1 px-4 py-3 rounded-full border border-surface-border text-sm focus:outline-none focus:border-brand"
        />
        <button type="submit" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand text-white text-sm font-bold shadow-red">
          <Search className="w-4 h-4" /> Search
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((it) => (
          <div key={it.id} className="p-5 rounded-[20px] border border-surface-border bg-white shadow-soft flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold text-brand uppercase">{it.brand} · {it.category_label}</span>
                <h3 className="font-extrabold text-ink text-base mt-0.5">{it.name}</h3>
              </div>
              <div className="text-right">
                <div className="text-lg font-extrabold text-brand">{formatINR(it.price)}</div>
                {it.mrp && <div className="text-xs text-ink-muted line-through">{formatINR(it.mrp)}</div>}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <Store className="w-4 h-4 text-brand" />
              <Link href={`/listings/${it.store.slug}`} className="font-semibold text-ink hover:text-brand">
                {it.store.title} ({it.store.area_name})
              </Link>
            </div>
            <div className="inline-flex w-fit px-2.5 py-0.5 rounded-full bg-green-50 text-success text-xs font-bold">
              {it.quantity_available} in stock (demo)
            </div>
            <div className="mt-auto pt-2 flex gap-2">
              <button
                onClick={() => handleRequest(it, "stock_check")}
                className="flex-1 py-2 rounded-xl border border-surface-border text-xs font-bold hover:border-brand"
              >
                Confirm Stock
              </button>
              <button
                onClick={() => handleRequest(it, "reserve_pickup")}
                className="flex-1 py-2 rounded-xl bg-brand text-white text-xs font-bold hover:bg-brand-dark"
              >
                Reserve Pickup
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
