"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Mail, Smartphone } from "lucide-react";
import { CinematicSplitLayout } from "@/components/CinematicSplitLayout";
import { loadSignupDraft, saveSignupDraft } from "@/lib/partnerDraft";

export default function RegisterContactStep() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Jaipur");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const d = loadSignupDraft();
    setEmail(d.email);
    setPhone(d.phone);
    setCity(d.city || "Jaipur");
  }, []);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) {
      setErr("Please enter a valid Gmail or email address.");
      return;
    }
    saveSignupDraft({ email: email.trim(), phone: phone.trim(), city });
    router.push("/auth/register/security");
  };

  return (
    <CinematicSplitLayout
      eyebrow="Create Account"
      headline="Stay Connected."
      subline="Your Gmail keeps bookings, receipts & Find AI saved trips synced securely."
      stepCurrent={2}
      stepTotal={3}
      stepLabel="Step 2 · Contact Info"
      backHref="/auth/register"
      backLabel="Previous Step"
    >
      <form onSubmit={handleNext} className="space-y-6">
        <div>
          <span className="font-mono text-xs font-bold text-brand uppercase tracking-widest">
            Step 02 of 03
          </span>
          <h1 className="text-3xl font-extrabold text-ink mt-1">Contact Details</h1>
          <p className="text-sm text-ink-muted mt-1">Add your Gmail address, mobile number, and city.</p>
        </div>

        {err && <div className="p-3 rounded-xl bg-brand-soft text-brand text-xs font-bold">{err}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Gmail / Email Address *</label>
            <div className="relative mt-1.5">
              <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Mobile Number (Optional)</label>
            <div className="relative mt-1.5">
              <Smartphone className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98290XXXXX"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <Link
            href="/auth/register"
            className="inline-flex items-center justify-center gap-1 px-5 py-3.5 rounded-full border border-surface-border text-sm font-bold hover:border-ink"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition"
          >
            Next: Secure Account <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </CinematicSplitLayout>
  );
}
