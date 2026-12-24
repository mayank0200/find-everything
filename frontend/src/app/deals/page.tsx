"use client";

import React, { useEffect, useState } from "react";
import { Flame, Tag } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { DealOffer } from "@/lib/types";
import { DealCard } from "@/components/DealCard";
import { useApp } from "@/components/Providers";

export default function DealsPage() {
  const { showToast } = useApp();
  const [deals, setDeals] = useState<DealOffer[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<any>("/deals")
      .then((res) => {
        setDeals(res.deals || []);
        setCoupons(res.coupons || []);
      })
      .catch(() => {});
  }, []);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    showToast(`Copied coupon code ${code}!`);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-brand">
          <Flame className="w-4 h-4" /> Limited-Time Offers
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">Live Deals & Coupons in Jaipur</h1>
        <p className="text-sm text-ink-muted mt-1">
          Merchant-created demonstration offers with live expiry countdowns and checkout coupons.
        </p>
      </div>

      {/* Coupons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {coupons.map((c) => (
          <div key={c.code} className="p-5 rounded-2xl bg-brand-soft border border-dashed border-brand flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-brand font-extrabold text-sm">
                <Tag className="w-4 h-4" /> {c.code}
              </div>
              <div className="font-bold text-ink text-sm mt-1">{c.title}</div>
              <p className="text-xs text-ink-muted mt-1">{c.description}</p>
            </div>
            <button
              onClick={() => copyCode(c.code)}
              className="mt-4 py-2 rounded-xl bg-white border border-brand text-brand text-xs font-bold hover:bg-brand hover:text-white transition"
            >
              Copy Code
            </button>
          </div>
        ))}
      </div>

      {/* Live Deals Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {deals.map((d) => (
          <DealCard key={d.id} deal={d} />
        ))}
      </div>
    </div>
  );
}
