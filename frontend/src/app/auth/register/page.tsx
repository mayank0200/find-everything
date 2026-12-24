"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Store, User } from "lucide-react";
import { CinematicSplitLayout } from "@/components/CinematicSplitLayout";
import { loadSignupDraft, saveSignupDraft } from "@/lib/partnerDraft";

function RegisterStep1Content() {
  const router = useRouter();
  const sp = useSearchParams();
  const [accountType, setAccountType] = useState<"customer" | "merchant">("customer");
  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const d = loadSignupDraft();
    setAccountType(sp.get("role") === "merchant" ? "merchant" : d.accountType);
    setFullName(d.fullName);
    setDob(d.dob);
  }, [sp]);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setErr("Please enter your full name.");
      return;
    }
    if (!dob) {
      setErr("Please select your date of birth.");
      return;
    }
    saveSignupDraft({ accountType, fullName: fullName.trim(), dob });
    router.push("/auth/register/contact");
  };

  return (
    <CinematicSplitLayout
      eyebrow="Create Account"
      headline="Start Your Jaipur Journey."
      subline="Simple 3-step signup — fast, clean, and built on separate pages so nothing feels crowded."
      stepCurrent={1}
      stepTotal={3}
      stepLabel="Step 1 · Who You Are"
      backHref="/home"
      backLabel="Back to Home"
    >
      <form onSubmit={handleNext} className="space-y-6">
        <div>
          <span className="font-mono text-xs font-bold text-brand uppercase tracking-widest">
            Step 01 of 03
          </span>
          <h1 className="text-3xl font-extrabold text-ink mt-1">Basic Identity</h1>
          <p className="text-sm text-ink-muted mt-1">Tell us your name, birthday, and account type.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setAccountType("customer")}
            className={`p-4 rounded-2xl border-2 text-left transition ${
              accountType === "customer"
                ? "border-brand bg-brand-soft"
                : "border-surface-border hover:border-brand/40"
            }`}
          >
            <User className="w-5 h-5 text-brand mb-1.5" />
            <div className="font-extrabold text-sm text-ink">Customer</div>
            <div className="text-[11px] text-ink-muted">Explore, compare & book</div>
          </button>
          <button
            type="button"
            onClick={() => setAccountType("merchant")}
            className={`p-4 rounded-2xl border-2 text-left transition ${
              accountType === "merchant"
                ? "border-brand bg-brand-soft"
                : "border-surface-border hover:border-brand/40"
            }`}
          >
            <Store className="w-5 h-5 text-brand mb-1.5" />
            <div className="font-extrabold text-sm text-ink">Business Owner</div>
            <div className="text-[11px] text-ink-muted">List cafes, hotels & shops</div>
          </button>
        </div>

        {err && <div className="p-3 rounded-xl bg-brand-soft text-brand text-xs font-bold">{err}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Full Name *</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Aarav Sharma"
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
            />
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Date of Birth *</label>
            <input
              type="date"
              required
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="mt-1.5 w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition"
        >
          Next: Contact Details <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-center text-xs text-ink-muted">
          Already have an account?{" "}
          <Link href="/auth/login" className="text-brand font-bold hover:underline">
            Log In
          </Link>
        </p>
      </form>
    </CinematicSplitLayout>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-muted">Loading...</div>}>
      <RegisterStep1Content />
    </Suspense>
  );
}
