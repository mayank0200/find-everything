"use client";

import React, { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { CinematicSplitLayout } from "@/components/CinematicSplitLayout";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<any>("/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    setMsg(res.message);
  };

  return (
    <CinematicSplitLayout
      eyebrow="Account Recovery"
      headline="Recover Access Safely."
      subline="Enter your registered email and we’ll queue a reset link right away."
      backHref="/auth/login"
      backLabel="Back to Login"
    >
      <div className="space-y-5">
        <div>
          <h1 className="text-3xl font-extrabold text-ink">Reset Password</h1>
          <p className="text-sm text-ink-muted mt-1">We’ll send recovery instructions to your inbox.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@gmail.com"
            className="w-full px-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
          />
          <button type="submit" className="w-full py-3.5 rounded-full bg-brand text-white font-bold text-sm shadow-red">
            Send Reset Link
          </button>
        </form>
        {msg && <p className="text-xs font-bold text-success">{msg}</p>}
        <Link href="/auth/login" className="block text-center text-xs font-bold text-brand hover:underline">
          Back to Login
        </Link>
      </div>
    </CinematicSplitLayout>
  );
}
