"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { CategoryItem, ListingCard as ListingCardType } from "@/lib/types";
import { ListingCard } from "@/components/ListingCard";

export default function CategoryDetailPage() {
  const params = useParams();
  const slug = String(params.slug || "");
  const [cat, setCat] = useState<CategoryItem | null>(null);
  const [items, setItems] = useState<ListingCardType[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<CategoryItem[]>("/categories").then((cats) => {
      setCat(cats.find((c) => c.slug === slug) || null);
    });
    setLoading(true);
    apiFetch<any>(`/listings?category=${encodeURIComponent(slug)}&limit=60`)
      .then((res) => setItems(res.items || []))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-brand mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> All Categories
      </Link>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-ink">{cat?.name || slug.replace(/-/g, " ")}</h1>
        {cat?.description && <p className="text-sm text-ink-muted mt-1">{cat.description}</p>}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 rounded-[20px] skeleton" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {items.map((item) => (
            <ListingCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
