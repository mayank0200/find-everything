"use client";

import React, { useState } from "react";
import { Camera, Upload } from "lucide-react";
import { API_BASE } from "@/lib/api";
import { ListingCard } from "@/components/ListingCard";

export default function SnapAndFindPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("rooftop cafe sunset jaipur");
  const [res, setRes] = useState<any>(null);
  const [busy, setBusy] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const fd = new FormData();
      if (file) fd.append("file", file);
      fd.append("caption", caption);
      const r = await fetch(`${API_BASE}/flagship/snap-and-find`, {
        method: "POST",
        body: fd,
      });
      setRes(await r.json());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand">
          <Camera className="w-4 h-4" /> Visual Discovery
        </span>
        <h1 className="text-3xl font-extrabold text-ink mt-1">Snap & Find</h1>
        <p className="text-sm text-ink-muted mt-1">
          Upload a photo or screenshot to find matching Jaipur cafes, monuments, stays & spots.
        </p>
      </div>

      <form onSubmit={handleSearch} className="p-6 rounded-[24px] bg-surface-subtle border border-surface-border max-w-2xl space-y-4">
        <label className="flex flex-col items-center justify-center border-2 border-dashed border-brand-border rounded-2xl p-8 bg-white cursor-pointer hover:bg-brand-soft/40 transition">
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-52 rounded-xl object-contain" />
          ) : (
            <>
              <Upload className="w-8 h-8 text-brand mb-2" />
              <span className="text-sm font-bold text-ink">Drop or pick an image</span>
              <span className="text-xs text-ink-muted">PNG, JPG, WebP</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] || null;
              setFile(f);
              if (f) setPreview(URL.createObjectURL(f));
            }}
          />
        </label>

        <div>
          <label className="text-xs font-bold uppercase text-ink-muted">Optional vibe / clue</label>
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="e.g. rooftop cafe, pink fort, private pool villa, laptop charger..."
            className="mt-1 w-full px-4 py-2.5 rounded-xl border border-surface-border bg-white text-sm"
          />
        </div>

        <button type="submit" disabled={busy} className="px-7 py-3 rounded-full bg-brand text-white text-sm font-bold shadow-red">
          {busy ? "Matching..." : "Find Similar Places"}
        </button>
      </form>

      {res && (
        <div className="space-y-4">
          <div className="text-xs text-ink-muted bg-brand-soft/60 border border-brand-border rounded-xl px-4 py-2.5">
            <strong>Mode:</strong> {res.mode} — {res.note}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {res.matches?.map((m: any) => (
              <ListingCard key={m.id} item={m} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
