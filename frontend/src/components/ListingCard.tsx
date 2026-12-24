"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Heart, MapPin, Scale, Star } from "lucide-react";
import type { ListingCard as ListingCardType } from "@/lib/types";
import { apiFetch } from "@/lib/api";
import { useApp } from "./Providers";

export function ListingCard({
  item,
  compact = false,
}: {
  item: ListingCardType;
  compact?: boolean;
}) {
  const { user, toggleCompare, compareSlugs, showToast } = useApp();
  const [wishlisted, setWishlisted] = useState(item.is_wishlisted);
  const [imgSrc, setImgSrc] = useState(item.primary_image || "/images/placeholder-jaipur.svg");
  const isCompared = compareSlugs.includes(item.slug);

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      showToast("Sign in to save places to your wishlist.");
      return;
    }
    try {
      const res = await apiFetch<{ wishlisted: boolean }>(`/customer/wishlist/${item.id}/toggle`, {
        method: "POST",
      });
      setWishlisted(res.wishlisted);
      showToast(res.wishlisted ? "Saved to wishlist!" : "Removed from wishlist.");
    } catch (err: any) {
      showToast(err.message);
    }
  };

  return (
    <div
      className={`group bg-white rounded-[20px] border border-surface-border hover:border-brand/30 shadow-soft hover:shadow-card transition-all duration-300 overflow-hidden flex flex-col ${
        compact ? "min-w-[270px] max-w-[290px]" : ""
      }`}
    >
      {/* Image */}
      <Link href={`/listings/${item.slug}`} className="relative block aspect-[16/10] overflow-hidden bg-surface-subtle">
        <img
          src={imgSrc}
          alt={item.title}
          onError={() => setImgSrc("/images/placeholder-jaipur.svg")}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full bg-white/95 text-ink text-[11px] font-semibold shadow-sm">
            {item.category_name}
          </span>
          {item.data_source === "verified_info" ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-success text-white text-[11px] font-semibold">
              <BadgeCheck className="w-3 h-3" /> Verified Info
            </span>
          ) : (
            <span className="px-2 py-1 rounded-full bg-ink/75 text-white text-[10px] font-semibold">
              Demo
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          onClick={handleWishlist}
          aria-label="Toggle wishlist"
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition ${
            wishlisted ? "bg-brand text-white" : "bg-white/95 text-ink hover:text-brand"
          }`}
        >
          <Heart className="w-4 h-4" fill={wishlisted ? "currentColor" : "none"} />
        </button>

        {/* Open / Closed */}
        <div className="absolute bottom-3 left-3">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              item.is_open_now ? "bg-white/95 text-success" : "bg-white/95 text-brand"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                item.is_open_now ? "bg-success" : "bg-brand"
              }`}
            />
            {item.is_open_now ? "Open Now" : "Closed"}
          </span>
        </div>
      </Link>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/listings/${item.slug}`}
            className="font-bold text-ink text-[15px] leading-snug line-clamp-1 group-hover:text-brand transition"
          >
            {item.title}
          </Link>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-brand-soft text-brand text-xs font-bold shrink-0">
            <Star className="w-3 h-3 fill-brand text-brand" />
            {item.rating.toFixed(1)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-ink-muted mt-1.5">
          <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
          <span className="truncate">{item.area_name}</span>
          {item.distance_km !== null && item.distance_km !== undefined && (
            <>
              <span>·</span>
              <span className="font-medium text-ink shrink-0">{item.distance_km} km</span>
            </>
          )}
          {item.review_count > 0 && (
            <>
              <span>·</span>
              <span className="shrink-0">({item.review_count})</span>
            </>
          )}
        </div>

        {!compact && item.short_description && (
          <p className="text-xs text-ink-muted mt-2 line-clamp-2 leading-relaxed">
            {item.short_description}
          </p>
        )}

        <div className="mt-auto pt-3.5 flex items-center justify-between gap-2 border-t border-surface-border/70">
          <div>
            <div className="text-[10px] uppercase tracking-wide text-ink-muted font-semibold">
              Estimated
            </div>
            <div className="text-sm font-bold text-ink">{item.price_label}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => toggleCompare(item.slug)}
              title="Add to compare"
              className={`p-2 rounded-xl border transition ${
                isCompared
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-surface-border text-ink-muted hover:border-brand hover:text-brand"
              }`}
            >
              <Scale className="w-4 h-4" />
            </button>
            <Link
              href={`/listings/${item.slug}`}
              className="px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-dark text-white text-xs font-semibold transition whitespace-nowrap"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
