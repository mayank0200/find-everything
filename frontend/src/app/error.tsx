"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
      <h1 className="text-2xl font-extrabold text-ink">Something went wrong</h1>
      <p className="text-sm text-ink-muted">{error.message || "Unexpected error occurred."}</p>
      <div className="flex justify-center gap-3">
        <button onClick={() => reset()} className="px-5 py-2.5 rounded-full bg-brand text-white text-sm font-bold">
          Try Again
        </button>
        <Link href="/" className="px-5 py-2.5 rounded-full border border-surface-border text-sm font-bold">
          Go Home
        </Link>
      </div>
    </div>
  );
}
