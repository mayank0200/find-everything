"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Send, ShieldCheck } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { apiFetch } from "@/lib/api";

export function Footer() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>("/newsletter", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setStatus(res.message);
      setEmail("");
    } catch (err: any) {
      setStatus(err.message || "Could not subscribe.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="relative z-20 bg-surface-subtle border-t border-surface-border mt-16">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2 space-y-4">
            <BrandLogo size="lg" />
            <p className="text-sm text-ink-muted max-w-sm leading-relaxed">
              Everything You Need. One Search. AI-powered hyperlocal discovery,
              price comparison, trip planning, and bookings — launching in Jaipur,
              Rajasthan.
            </p>
            <div className="flex items-center gap-2 text-xs font-medium text-ink-muted">
              <MapPin className="w-4 h-4 text-brand" />
              <span>Jaipur, Rajasthan, India · Non-medical discovery edition</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-ink-muted bg-white border border-surface-border rounded-xl px-3 py-2 max-w-sm">
              <ShieldCheck className="w-4 h-4 text-success shrink-0" />
              <span>Demo listings & sandbox checkouts are clearly labelled.</span>
            </div>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-sm font-bold text-ink mb-4">Company</h4>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li><Link href="/about" className="hover:text-brand transition">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-brand transition">Contact</Link></li>
              <li><Link href="/careers" className="hover:text-brand transition">Careers</Link></li>
              <li><Link href="/list-your-business" className="hover:text-brand transition">List Your Business</Link></li>
              <li><Link href="/list-your-business" className="hover:text-brand transition">Partner With Us</Link></li>
            </ul>
          </div>

          {/* Support & Policies */}
          <div>
            <h4 className="text-sm font-bold text-ink mb-4">Support & Legal</h4>
            <ul className="space-y-2.5 text-sm text-ink-muted">
              <li><Link href="/help" className="hover:text-brand transition">Help Centre</Link></li>
              <li><Link href="/privacy" className="hover:text-brand transition">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-brand transition">Terms & Conditions</Link></li>
              <li><Link href="/cancellation" className="hover:text-brand transition">Cancellation Policy</Link></li>
              <li><Link href="/city-pulse" className="hover:text-brand transition">City Pulse Map</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="text-sm font-bold text-ink mb-4 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-brand" /> Jaipur Digest
            </h4>
            <p className="text-xs text-ink-muted mb-3">
              Weekly hidden gems, weekend getaways & live deals delivered to your inbox.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-surface-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-dark text-white text-sm font-semibold transition disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Subscribing..." : "Subscribe"}
              </button>
              {status && <p className="text-xs text-success font-medium">{status}</p>}
            </form>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} Find Everything. Built for Jaipur, Rajasthan.</p>
          <div className="flex items-center gap-5">
            <Link href="/explore" className="hover:text-brand">Explore</Link>
            <Link href="/find-ai" className="hover:text-brand">Find AI</Link>
            <Link href="/deals" className="hover:text-brand">Live Deals</Link>
            <Link href="/trip-planner" className="hover:text-brand">Trip Planner</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
