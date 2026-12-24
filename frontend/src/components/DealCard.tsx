"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Flame, Tag } from "lucide-react";
import type { DealOffer } from "@/lib/types";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "./Providers";

export function DealCard({ deal }: { deal: DealOffer }) {
  const { user, showToast } = useApp();
  const [remaining, setRemaining] = useState(deal.remaining_claims);
  const [claiming, setClaiming] = useState(false);
  const [timeLeft, setTimeLeft] = useState("");
  const [imgSrc, setImgSrc] = useState(deal.image_url || "/images/placeholder-jaipur.svg");

  useEffect(() => {
    const update = () => {
      const diff = new Date(deal.expires_at).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft("Expired");
        return;
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      setTimeLeft(`${hrs}h ${mins}m left`);
    };
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, [deal.expires_at]);

  const handleClaim = async () => {
    if (!user) {
      showToast("Sign in to claim this deal coupon.");
      return;
    }
    setClaiming(true);
    try {
      const res = await apiFetch<{ coupon_code: string; remaining: number }>(`/deals/${deal.id}/claim`, {
        method: "POST",
      });
      setRemaining(res.remaining);
      showToast(`Deal claimed! Use code ${res.coupon_code || "AUTO"} at checkout.`);
    } catch (err: any) {
      showToast(err.message);
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="bg-white rounded-[20px] border border-surface-border hover:border-brand/40 shadow-soft hover:shadow-card overflow-hidden transition flex flex-col">
      <div className="relative aspect-[16/9] overflow-hidden bg-surface-subtle">
        <img
          src={imgSrc}
          alt={deal.title}
          onError={() => setImgSrc("/images/placeholder-jaipur.svg")}
          className="w-full h-full object-cover"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand text-white text-xs font-extrabold shadow-sm">
          <Flame className="w-3.5 h-3.5" />
          {deal.discount_percent}% OFF
        </div>
        <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-ink text-[11px] font-bold">
          <Clock className="w-3.5 h-3.5 text-brand" />
          {timeLeft || "Live"}
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <Link
          href={`/listings/${deal.listing_slug}`}
          className="text-xs font-semibold text-brand hover:underline"
        >
          {deal.listing_title} · {deal.area_name}
        </Link>
        <h3 className="font-bold text-ink text-sm mt-1 line-clamp-2">{deal.title}</h3>

        <div className="flex items-baseline gap-2 mt-3">
          <span className="text-lg font-extrabold text-brand">{formatINR(deal.discounted_price)}</span>
          <span className="text-xs text-ink-muted line-through">{formatINR(deal.original_price)}</span>
          {deal.coupon_code && (
            <span className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brand-soft text-brand text-[11px] font-bold">
              <Tag className="w-3 h-3" /> {deal.coupon_code}
            </span>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-surface-border flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted font-medium">
            {remaining} claims left
          </span>
          <button
            onClick={handleClaim}
            disabled={claiming || remaining <= 0}
            className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-bold transition disabled:opacity-50"
          >
            {remaining <= 0 ? "Fully Claimed" : claiming ? "Claiming..." : "Claim Deal"}
          </button>
        </div>
      </div>
    </div>
  );
}
