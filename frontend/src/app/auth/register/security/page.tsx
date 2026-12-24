"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { CinematicSplitLayout } from "@/components/CinematicSplitLayout";
import { clearSignupDraft, loadSignupDraft, type SignupDraft } from "@/lib/partnerDraft";

export default function RegisterSecurityStep() {
  const router = useRouter();
  const { setUser, showToast } = useApp();
  const [draft, setDraft] = useState<SignupDraft | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const d = loadSignupDraft();
    setDraft(d);
    if (!d.fullName || !d.email) {
      router.replace("/auth/register");
    }
  }, [router]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (password.length < 8) {
      setErr("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErr("Passwords do not match.");
      return;
    }
    setErr(null);
    setBusy(true);
    try {
      const endpoint =
        draft.accountType === "merchant"
          ? "/auth/register/merchant"
          : "/auth/register/customer";
      const res = await apiFetch<any>(endpoint, {
        method: "POST",
        body: JSON.stringify({
          full_name: draft.fullName,
          email: draft.email,
          phone: draft.phone || null,
          password,
          city: draft.city || "Jaipur",
        }),
      });
      localStorage.setItem("fe_token", res.access_token);
      setUser(res.user);
      clearSignupDraft();
      showToast("Account created! Welcome to Find Everything.");
      router.push(draft.accountType === "merchant" ? "/list-your-business" : "/home");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <CinematicSplitLayout
      eyebrow="Final Step"
      headline="Lock It Down."
      subline="Your password is encrypted securely using bcrypt hashing on our server."
      stepCurrent={3}
      stepTotal={3}
      stepLabel="Step 3 · Security & Finish"
      backHref="/auth/register/contact"
      backLabel="Previous Step"
    >
      <form onSubmit={handleCreate} className="space-y-6">
        <div>
          <span className="font-mono text-xs font-bold text-brand uppercase tracking-widest">
            Step 03 of 03
          </span>
          <h1 className="text-3xl font-extrabold text-ink mt-1">Create Password</h1>
          <p className="text-sm text-ink-muted mt-1">Review your details and set a strong password.</p>
        </div>

        {draft && (
          <div className="p-4 rounded-2xl bg-surface-subtle border border-surface-border text-xs space-y-1">
            <div className="font-bold text-ink">{draft.fullName} · <span className="text-brand uppercase">{draft.accountType}</span></div>
            <div className="text-ink-muted">{draft.email} {draft.dob ? `· DOB: ${draft.dob}` : ""}</div>
          </div>
        )}

        {err && <div className="p-3 rounded-xl bg-brand-soft text-brand text-xs font-bold">{err}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Password (min 8 chars) *</label>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-ink-muted">Confirm Password *</label>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Link
            href="/auth/register/contact"
            className="inline-flex items-center justify-center gap-1 px-5 py-3.5 rounded-full border border-surface-border text-sm font-bold hover:border-ink"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <button
            type="submit"
            disabled={busy}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            {busy ? "Creating Account..." : "Complete Sign Up"}
          </button>
        </div>
      </form>
    </CinematicSplitLayout>
  );
}
