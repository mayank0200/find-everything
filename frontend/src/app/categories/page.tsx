"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { CategoryItem } from "@/lib/types";
import { CategoryIcon } from "@/components/CategoryIcon";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);

  useEffect(() => {
    apiFetch<CategoryItem[]>("/categories").then(setCategories).catch(() => {});
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-brand">Jaipur Directory</span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">All 30 Categories</h1>
        <p className="text-sm text-ink-muted mt-1">
          Discover cafes, heritage sites, stays, events, local markets, services & more. Healthcare and medical services are excluded in this version.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="group p-5 rounded-[20px] bg-white border border-surface-border hover:border-brand/40 shadow-soft hover:shadow-card transition flex items-start gap-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white flex items-center justify-center shrink-0 transition">
              <CategoryIcon name={cat.icon_name} className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-ink group-hover:text-brand truncate">{cat.name}</h2>
                <ChevronRight className="w-4 h-4 text-ink-muted group-hover:text-brand shrink-0" />
              </div>
              <p className="text-xs text-ink-muted mt-1 line-clamp-2">{cat.description}</p>
              <span className="inline-block mt-2 text-xs font-semibold text-brand">
                {cat.listing_count} listings
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
