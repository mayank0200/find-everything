import React from "react";
import Link from "next/link";

export function InfoPage({
  title,
  eyebrow,
  sections,
}: {
  title: string;
  eyebrow: string;
  sections: { heading: string; body: string }[];
}) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-brand">{eyebrow}</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink mt-1">{title}</h1>
      </div>
      <div className="space-y-6">
        {sections.map((s) => (
          <div key={s.heading} className="p-6 rounded-2xl bg-surface-subtle border border-surface-border">
            <h2 className="font-extrabold text-lg text-ink">{s.heading}</h2>
            <p className="text-sm text-ink-muted mt-2 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
      <Link href="/" className="inline-flex px-6 py-2.5 rounded-full bg-brand text-white text-sm font-bold">
        Back to Home
      </Link>
    </div>
  );
}
