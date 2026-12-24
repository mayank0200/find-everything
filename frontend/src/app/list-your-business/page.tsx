"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  Coffee,
  Flame,
  Handshake,
  Sparkles,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { formatINR } from "@/lib/api";
import { InteractiveDotGrid } from "@/components/InteractiveDotGrid";

const PARTNER_TYPES = [
  {
    type: "cafe",
    title: "Cafe & Bakery",
    tagline: "Coffee bars, rooftop cafes, chai lounges & bakeries",
    time: "~3 min setup",
    icon: Coffee,
    img: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80",
    perks: ["Menu & bestseller items", "WiFi / rooftop / couple tags", "Direct table bookings"],
  },
  {
    type: "restaurant",
    title: "Restaurant & Dining",
    tagline: "Family dining, thali spots, fine dining & late-night kitchens",
    time: "~4 min setup",
    icon: UtensilsCrossed,
    img: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
    perks: ["Veg/Non-Veg menu builder", "Pre-order & direct orders", "Zero fake reviews"],
  },
  {
    type: "hotel",
    title: "Hotel, Resort & Villa",
    tagline: "Heritage havelis, boutique hotels, resorts & private pool villas",
    time: "~4 min setup",
    icon: Building2,
    img: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80",
    perks: ["Room & tariff builder", "Check-in / out management", "Direct stay inquiries"],
  },
  {
    type: "shop",
    title: "Small Shop & Local Service",
    tagline: "Chai stalls, kirana, repairs, salons, gyms, boutiques & more",
    time: "~2 min express",
    icon: Store,
    img: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=800&q=80",
    perks: ["No GST needed to start", "Offline stock finder ready", "Local pickup reservations"],
  },
];

const FAQS = [
  {
    q: "Can a very small neighborhood shop or chai stall list here without GST?",
    a: "Yes! Choose 'Small Shop & Local Service' for our express 2-minute setup with a simple self-declaration — GST is completely optional.",
  },
  {
    q: "How does listing on Find Everything boost my sales?",
    a: "Your business becomes discoverable across universal search, Hinglish queries, Leaflet maps, Find AI itinerary recommendations, Live Deals, and private customer requests in Find My Deal.",
  },
  {
    q: "How long does business verification take?",
    a: "Submitted listings enter our Admin Verification Queue directly. Once verified by the admin team, your listing goes live immediately across Jaipur.",
  },
  {
    q: "Can I manage multiple cafes, branches, or hotel rooms from one account?",
    a: "Yes — one Business Owner account can register multiple businesses, update menus/rooms, publish flash deals, and track bookings inside the Merchant Dashboard.",
  },
];

export default function ListYourBusinessLanding() {
  const [estType, setEstType] = useState("cafe");
  const [avgBill, setAvgBill] = useState(450);
  const [monthlyOrders, setMonthlyOrders] = useState(60);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const estimatedExtraSales = avgBill * monthlyOrders;

  return (
    <div className="relative min-h-screen bg-transparent">
      <InteractiveDotGrid />

      <div className="relative z-10">
        {/* ================= PARTNER HERO ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-ink text-white text-[11px] font-bold uppercase tracking-widest">
                <span className="w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />
                Find Everything for Business · Jaipur
              </span>
              <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-[-0.03em] leading-[1.03] text-ink">
                From a Small Local Shop to a{" "}
                <span className="text-brand">Flagship Hotel.</span>
                <br />
                Boost Your Sales.
              </h1>
              <p className="text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed bg-white/85 rounded-xl py-1 w-fit">
                Every cafe, restaurant, hotel, villa, and neighborhood shop gets a dedicated registration page, booking tools, AI discovery placement, and live analytics — built to drive real footfall.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="#choose-business"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-brand hover:bg-brand-dark text-white font-bold text-sm shadow-red transition"
                >
                  Choose Business Type <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  href="/merchant"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white border border-surface-border hover:border-ink text-ink font-bold text-sm transition"
                >
                  Open Merchant Studio
                </Link>
              </div>
              <div className="flex flex-wrap gap-6 pt-3 text-xs font-bold text-ink">
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> Free Starter Plan</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> Small Shops Welcome (No GST)</span>
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-success" /> Separate Tailored Flows</span>
              </div>
            </div>

            {/* Opaque framed partner visual — NO dots on image */}
            <div className="lg:col-span-5">
              <div className="p-3 rounded-[28px] bg-white border border-surface-border shadow-float space-y-3">
                <div className="relative h-72 rounded-[20px] overflow-hidden">
                  <img
                    src="https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=1000&q=85"
                    alt="Jaipur Cafe & Hospitality Partner"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <div className="text-[11px] font-mono uppercase tracking-wider opacity-85">Partner Growth Engine</div>
                    <div className="text-lg font-extrabold">List Once. Get Discovered Everywhere.</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-brand-soft border border-brand-border">
                    <div className="font-mono text-[10px] font-bold text-brand uppercase">Express Flow</div>
                    <div className="text-xl font-extrabold text-ink mt-1">2 Min</div>
                    <div className="text-[11px] text-ink-muted">for small local shops</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-ink text-white">
                    <div className="font-mono text-[10px] font-bold text-white/70 uppercase">Commission</div>
                    <div className="text-xl font-extrabold mt-1">0%</div>
                    <div className="text-[11px] text-white/70">on Starter listing tier</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= CHOOSE DEDICATED REGISTRATION PAGE ================= */}
        <section id="choose-business" className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">
                01 / Dedicated Registration Pages
              </span>
              <h2 className="text-3xl font-extrabold text-ink mt-1">
                What Type of Business Are You Listing?
              </h2>
              <p className="text-sm text-ink-muted mt-1">
                Each category opens its own professional, tailored onboarding page.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PARTNER_TYPES.map((pt) => {
              const Icon = pt.icon;
              return (
                <Link
                  key={pt.type}
                  href={`/list-your-business/register/${pt.type}`}
                  className="group rounded-[28px] bg-white border border-surface-border hover:border-brand shadow-card overflow-hidden transition flex flex-col sm:flex-row"
                >
                  <div className="sm:w-52 h-48 sm:h-auto relative overflow-hidden bg-surface-subtle shrink-0">
                    <img
                      src={pt.img}
                      alt={pt.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="w-10 h-10 rounded-xl bg-brand-soft text-brand group-hover:bg-brand group-hover:text-white flex items-center justify-center transition">
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-surface-subtle text-ink-muted">
                          {pt.time}
                        </span>
                      </div>
                      <h3 className="text-xl font-extrabold text-ink group-hover:text-brand transition">
                        {pt.title}
                      </h3>
                      <p className="text-xs text-ink-muted mt-1">{pt.tagline}</p>
                      <ul className="mt-3 space-y-1 text-xs text-ink font-medium">
                        {pt.perks.map((p) => (
                          <li key={p} className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand" /> {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-extrabold text-brand">
                      Start {pt.title} Registration <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* ================= HOW IT WORKS (3-STEP TIMELINE) ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="rounded-[28px] bg-white border border-surface-border shadow-card p-7 sm:p-10">
            <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">
              02 / Simple Onboarding
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-ink mt-1 mb-8">
              Go Live in 3 Clear Steps
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                ["01", "Pick Your Dedicated Page", "Choose Cafe, Restaurant, Hotel/Villa, or Express Small Shop flow with fields tailored to your business."],
                ["02", "Add Photos, Pricing & Menu/Rooms", "Pin your Jaipur area, toggle amenities, preview your exact live customer card, and auto-save drafts."],
                ["03", "Get Verified & Receive Customers", "Once approved in Admin Queue, start accepting table bookings, stays, deals, and direct leads."],
              ].map(([num, title, desc]) => (
                <div key={num} className="p-6 rounded-2xl bg-surface-subtle border border-surface-border">
                  <span className="font-mono text-2xl font-extrabold text-brand">{num}</span>
                  <h3 className="text-lg font-extrabold text-ink mt-2">{title}</h3>
                  <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ================= SALES BOOST TOOLS + ILLUSTRATIVE ESTIMATOR ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { icon: Sparkles, title: "Find AI Placement", desc: "Your verified venue gets recommended automatically inside user evening & trip plans." },
              { icon: Handshake, title: "Find My Deal Leads", desc: "Receive private bulk requests like birthday parties, group villas & custom bookings." },
              { icon: Flame, title: "Flash Live Deals", desc: "Fill off-peak hours using countdown discount passes and track claimed coupons." },
              { icon: BarChart3, title: "Merchant Analytics", desc: "Real-time views, bookings, peak hours, and customer review replies in one studio." },
            ].map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="p-6 rounded-[24px] bg-white border border-surface-border shadow-soft">
                  <div className="w-10 h-10 rounded-xl bg-brand-soft text-brand flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-extrabold text-ink">{b.title}</h3>
                  <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">{b.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 p-7 rounded-[28px] bg-ink text-white shadow-float flex flex-col justify-between space-y-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-brand">
                Illustrative Revenue Estimator
              </span>
              <h3 className="text-2xl font-extrabold mt-1">Estimate Monthly Reach</h3>
              <p className="text-xs text-white/70 mt-1">
                Adjustable projection only — actual sales depend on demand, pricing & service quality.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex gap-2">
                {[["cafe", "Cafe"], ["restaurant", "Restaurant"], ["hotel", "Hotel"], ["shop", "Shop"]].map(([k, l]) => (
                  <button
                    key={k}
                    onClick={() => {
                      setEstType(k);
                      setAvgBill(k === "hotel" ? 3200 : k === "restaurant" ? 850 : k === "shop" ? 350 : 450);
                    }}
                    className={`flex-1 py-2 rounded-full font-bold transition ${
                      estType === k ? "bg-brand text-white" : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Average Bill / Booking</span>
                  <span className="text-brand">{formatINR(avgBill)}</span>
                </div>
                <input type="range" min={100} max={8000} step={50} value={avgBill} onChange={(e) => setAvgBill(Number(e.target.value))} className="w-full accent-[#E31B23]" />
              </div>
              <div>
                <div className="flex justify-between font-bold mb-1">
                  <span>Extra Monthly Customers</span>
                  <span className="text-brand">{monthlyOrders}</span>
                </div>
                <input type="range" min={10} max={300} step={5} value={monthlyOrders} onChange={(e) => setMonthlyOrders(Number(e.target.value))} className="w-full accent-[#E31B23]" />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/10 border border-white/15">
              <div className="text-[11px] uppercase tracking-wider text-white/70 font-bold">
                Projected Monthly Gross Revenue
              </div>
              <div className="text-3xl font-extrabold text-white mt-0.5">
                {formatINR(estimatedExtraSales)}
              </div>
            </div>
          </div>
        </section>

        {/* ================= PARTNER PLANS ================= */}
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center max-w-xl mx-auto mb-8">
            <span className="font-mono text-xs font-bold text-brand tracking-widest uppercase">
              03 / Transparent Plans
            </span>
            <h2 className="text-3xl font-extrabold text-ink mt-1">Plans Built for Every Size</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              { name: "Small Shop Free", price: "₹0", note: "Forever free", features: ["Dedicated listing page", "Appear on Jaipur maps & search", "Hours, photos & contact", "Reviews & replies"], featured: false },
              { name: "Growth Partner", price: "₹1,499", note: "per month (optional)", features: ["Everything in Free", "Direct bookings & live deals", "Find My Deal customer leads", "Recharts analytics studio"], featured: true },
              { name: "Multi-Branch Pro", price: "₹3,999", note: "per month (optional)", features: ["Multiple cafes / hotels", "Priority featured placements", "AI Negotiator automation", "Dedicated onboarding support"], featured: false },
            ].map((pl) => (
              <div
                key={pl.name}
                className={`p-7 rounded-[26px] border shadow-card flex flex-col justify-between ${
                  pl.featured
                    ? "bg-brand text-white border-brand shadow-red"
                    : "bg-white text-ink border-surface-border"
                }`}
              >
                <div>
                  <div className={`font-mono text-xs font-bold uppercase ${pl.featured ? "text-white/80" : "text-brand"}`}>
                    {pl.name}
                  </div>
                  <div className="text-4xl font-extrabold mt-2">{pl.price}</div>
                  <div className={`text-xs mb-5 ${pl.featured ? "text-white/80" : "text-ink-muted"}`}>{pl.note}</div>
                  <ul className="space-y-2.5 text-sm">
                    {pl.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 font-medium">
                        <CheckCircle2 className={`w-4 h-4 shrink-0 ${pl.featured ? "text-white" : "text-success"}`} />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <a
                  href="#choose-business"
                  className={`mt-7 text-center py-3 rounded-full text-sm font-bold transition ${
                    pl.featured
                      ? "bg-white text-brand hover:bg-brand-soft"
                      : "bg-ink text-white hover:bg-brand"
                  }`}
                >
                  Get Started
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* ================= FAQ ================= */}
        <section className="max-w-3xl mx-auto px-4 py-12">
          <h2 className="text-2xl font-extrabold text-ink text-center mb-6">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQS.map((f, idx) => {
              const open = openFaq === idx;
              return (
                <div key={f.q} className="rounded-2xl bg-white border border-surface-border overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left font-bold text-sm text-ink"
                  >
                    <span>{f.q}</span>
                    <ChevronDown className={`w-4 h-4 text-brand transition ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && <div className="px-5 pb-4 text-xs text-ink-muted leading-relaxed">{f.a}</div>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
