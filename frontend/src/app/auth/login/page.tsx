"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, Lock, Mail, Smartphone, Store } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { CinematicSplitLayout } from "@/components/CinematicSplitLayout";

function LoginContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const isBusinessIntent = sp.get("intent") === "business";
  const { setUser, showToast } = useApp();

  const [mode, setMode] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const navigateAfterAuth = (role: string) => {
    const savedRedirect =
      typeof window !== "undefined" ? localStorage.getItem("fe_post_login_redirect") : null;
    if (savedRedirect) localStorage.removeItem("fe_post_login_redirect");

    if (isBusinessIntent || savedRedirect === "/list-your-business") {
      router.push("/list-your-business");
      return;
    }
    if (role === "admin" || role === "super_admin") router.push("/admin");
    else if (role === "merchant") router.push("/merchant");
    else router.push("/dashboard");
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await apiFetch<any>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("fe_token", res.access_token);
      setUser(res.user);
      showToast(`Welcome back, ${res.user.full_name.split(" ")[0]}!`);
      navigateAfterAuth(res.user.role);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async () => {
    setErr(null);
    try {
      const res = await apiFetch<any>("/auth/otp/send", {
        method: "POST",
        body: JSON.stringify({ phone }),
      });
      setOtpSent(true);
      showToast(res.message);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      const res = await apiFetch<any>("/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone, otp }),
      });
      localStorage.setItem("fe_token", res.access_token);
      setUser(res.user);
      showToast("Signed in via Demo OTP!");
      navigateAfterAuth(res.user.role);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <CinematicSplitLayout
      eyebrow={isBusinessIntent ? "Partner Access" : "Welcome Back"}
      headline={
        isBusinessIntent
          ? "Power Up Your Jaipur Business."
          : "One Login. Everything Jaipur."
      }
      subline={
        isBusinessIntent
          ? "Sign in to open our dedicated Cafe, Restaurant, Hotel & Small Shop onboarding pages."
          : "Bookings, wishlist, saved AI trip plans, and private deal negotiations — waiting for you."
      }
      backHref="/home"
      backLabel="Back to Home"
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-ink">
            {isBusinessIntent ? "Partner Sign In" : "Log In"}
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {isBusinessIntent
              ? "Sign in to start listing your business."
              : "Access your Find Everything account."}
          </p>
        </div>

        {isBusinessIntent && (
          <div className="p-3.5 rounded-2xl bg-brand-soft border border-brand-border flex items-start gap-2.5 text-xs">
            <Store className="w-4 h-4 text-brand shrink-0 mt-0.5" />
            <span>
              <strong className="text-brand">Business Listing Flow:</strong> Login ke baad seedha dedicated registration pages open honge.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-surface-subtle border border-surface-border text-xs font-bold">
          <button
            onClick={() => setMode("email")}
            className={`py-2 rounded-full transition ${mode === "email" ? "bg-white text-brand shadow-sm" : "text-ink-muted"}`}
          >
            Email & Password
          </button>
          <button
            onClick={() => setMode("otp")}
            className={`py-2 rounded-full transition ${mode === "otp" ? "bg-white text-brand shadow-sm" : "text-ink-muted"}`}
          >
            Mobile OTP (Demo)
          </button>
        </div>

        {err && <div className="p-3 rounded-xl bg-brand-soft border border-brand-border text-xs font-bold text-brand">{err}</div>}

        {mode === "email" ? (
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-ink-muted uppercase">Gmail / Email</label>
              <div className="relative mt-1">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-ink-muted uppercase">Password</label>
                <Link href="/auth/forgot-password" className="text-xs font-bold text-brand hover:underline">
                  Forgot?
                </Link>
              </div>
              <div className="relative mt-1">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm focus:outline-none focus:border-brand"
                />
              </div>
            </div>
            <button type="submit" disabled={busy} className="w-full py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition disabled:opacity-60">
              {busy ? "Signing in..." : isBusinessIntent ? "Sign In & List Business" : "Log In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-ink-muted uppercase">Mobile Number</label>
              <div className="relative mt-1">
                <Smartphone className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9829000101"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm"
                />
              </div>
            </div>
            {!otpSent ? (
              <button type="button" onClick={handleSendOtp} className="w-full py-3.5 rounded-full bg-brand text-white font-bold text-sm shadow-red">
                Send Demo OTP
              </button>
            ) : (
              <>
                <div>
                  <label className="text-xs font-bold text-ink-muted uppercase">OTP Code (demo: 123456)</label>
                  <div className="relative mt-1">
                    <KeyRound className="w-4 h-4 text-ink-muted absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="123456"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-surface-border text-sm"
                    />
                  </div>
                </div>
                <button type="submit" className="w-full py-3.5 rounded-full bg-brand text-white font-bold text-sm shadow-red">
                  Verify & Sign In
                </button>
              </>
            )}
          </form>
        )}

        <p className="text-center text-xs text-ink-muted pt-1">
          New to Find Everything?{" "}
          <Link
            href={isBusinessIntent ? "/auth/register?role=merchant" : "/auth/register"}
            className="text-brand font-extrabold hover:underline"
          >
            {isBusinessIntent ? "Register as Business Owner" : "Create Account (3 Simple Steps)"}
          </Link>
        </p>
      </div>
    </CinematicSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-muted">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
