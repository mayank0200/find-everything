"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  MapPin,
  Mic,
  MicOff,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "./Providers";

const PLACEHOLDERS = [
  "Best rooftop cafes in Jaipur",
  "Best tourist places near me",
  "Movie tickets under ₹250",
  "Romantic restaurants for couples",
  "Weekend trips from Jaipur",
  "Birthday party venues under ₹5000",
  "Gaming zones near me",
  "Best sunset points in Jaipur",
  "Affordable hotels near Hawa Mahal",
  "Laptop repair shops near me",
];

export function UniversalSearchBar({
  initialQuery = "",
  compact = false,
}: {
  initialQuery?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const { locationName, showToast } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [suggestions, setSuggestions] = useState<{
    listings: { title: string; slug: string; area_name: string }[];
    categories: { name: string; slug: string }[];
    areas: { name: string; slug: string }[];
  } | null>(null);
  const [showSuggest, setShowSuggest] = useState(false);
  const [listening, setListening] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length);
    }, 2800);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setSuggestions(null);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<any>(
          `/search/autocomplete?q=${encodeURIComponent(query.trim())}`
        );
        setSuggestions(res);
        setShowSuggest(true);
      } catch {
        setSuggestions(null);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e?: React.FormEvent, customQ?: string) => {
    if (e) e.preventDefault();
    const target = (customQ ?? query).trim();
    setShowSuggest(false);
    if (!target) {
      router.push("/explore");
      return;
    }
    router.push(`/explore?q=${encodeURIComponent(target)}`);
  };

  const handleVoice = () => {
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast("Voice search isn't supported in this browser.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setQuery(transcript);
      setListening(false);
      if (transcript) handleSubmit(undefined, transcript);
    };
    rec.onerror = () => {
      setListening(false);
      showToast("Voice capture cancelled.");
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div ref={wrapRef} className="relative w-full">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center bg-white border border-surface-border rounded-full shadow-float transition focus-within:ring-2 focus-within:ring-brand/30 focus-within:border-brand ${
          compact ? "p-1.5" : "p-2 sm:p-2.5"
        }`}
      >
        {/* Location Pill */}
        <div className="hidden md:flex items-center gap-1.5 pl-4 pr-3 border-r border-surface-border text-sm font-semibold text-ink shrink-0">
          <MapPin className="w-4 h-4 text-brand" />
          <span className="max-w-[110px] truncate">{locationName}</span>
        </div>

        {/* Input */}
        <div className="flex-1 flex items-center min-w-0 px-3">
          <Search className="w-5 h-5 text-brand shrink-0 mr-2.5 md:hidden" />
          <input
            type="text"
            value={query}
            onFocus={() => suggestions && setShowSuggest(true)}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={PLACEHOLDERS[placeholderIdx]}
            aria-label="Search Jaipur"
            className={`w-full bg-transparent text-ink placeholder:text-ink-muted focus:outline-none truncate ${
              compact ? "text-sm py-1.5" : "text-sm sm:text-base py-2"
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSuggestions(null);
              }}
              className="p-1 text-ink-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Voice / Image / AI */}
        <div className="flex items-center gap-1 sm:gap-1.5 pr-1 shrink-0">
          <button
            type="button"
            onClick={handleVoice}
            title="Voice search"
            aria-label="Voice search"
            className={`p-2 sm:p-2.5 rounded-full transition ${
              listening
                ? "bg-brand text-white animate-pulse"
                : "text-ink-muted hover:bg-surface-subtle hover:text-brand"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <Link
            href="/snap-and-find"
            title="Image search (Snap & Find)"
            aria-label="Image search"
            className="hidden sm:inline-flex p-2.5 rounded-full text-ink-muted hover:bg-surface-subtle hover:text-brand transition"
          >
            <Camera className="w-4 h-4" />
          </Link>
          <Link
            href={`/find-ai${query ? `?q=${encodeURIComponent(query)}` : ""}`}
            title="Ask Find AI"
            aria-label="Ask Find AI"
            className="p-2 sm:p-2.5 rounded-full bg-brand-soft text-brand hover:bg-red-100 transition"
          >
            <Sparkles className="w-4 h-4" />
          </Link>
          <button
            type="submit"
            className={`inline-flex items-center gap-2 rounded-full bg-brand hover:bg-brand-dark text-white font-bold shadow-red transition ${
              compact ? "px-4 py-2 text-xs" : "px-5 sm:px-7 py-2.5 sm:py-3 text-sm"
            }`}
          >
            <Search className="w-4 h-4" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </div>
      </form>

      {/* Autocomplete dropdown */}
      {showSuggest && suggestions && (suggestions.listings.length > 0 || suggestions.categories.length > 0 || suggestions.areas.length > 0) && (
        <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl border border-surface-border shadow-float p-3 z-50 text-left space-y-2">
          {suggestions.categories.length > 0 && (
            <div>
              <div className="px-2 text-[11px] font-bold uppercase text-ink-muted mb-1">Categories</div>
              <div className="flex flex-wrap gap-1.5 px-2">
                {suggestions.categories.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/categories/${c.slug}`}
                    onClick={() => setShowSuggest(false)}
                    className="px-3 py-1 rounded-full bg-brand-soft text-brand text-xs font-semibold hover:bg-red-100"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          )}
          {suggestions.listings.length > 0 && (
            <div>
              <div className="px-2 text-[11px] font-bold uppercase text-ink-muted mb-1">Places & Listings</div>
              {suggestions.listings.map((l) => (
                <Link
                  key={l.slug}
                  href={`/listings/${l.slug}`}
                  onClick={() => setShowSuggest(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-subtle transition"
                >
                  <span className="text-sm font-semibold text-ink">{l.title}</span>
                  <span className="text-xs text-ink-muted">{l.area_name}</span>
                </Link>
              ))}
            </div>
          )}
          {suggestions.areas.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-2 pt-1 border-t border-surface-border">
              {suggestions.areas.map((a) => (
                <button
                  key={a.slug}
                  onClick={() => handleSubmit(undefined, a.name)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-subtle text-xs font-medium text-ink hover:text-brand"
                >
                  <MapPin className="w-3 h-3 text-brand" /> {a.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
