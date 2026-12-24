"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  LocateFixed,
  MapPin,
  Search,
  Store,
} from "lucide-react";
import { InteractiveDotGrid } from "@/components/InteractiveDotGrid";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useApp } from "@/components/Providers";

export default function AnimatedEntryGatePage() {
  const router = useRouter();
  const { detectLocation } = useApp();
  const [locating, setLocating] = useState(false);

  const handleSearchNearby = async () => {
    setLocating(true);
    try {
      await detectLocation();
      try {
        localStorage.setItem("fe_entry_mode", "nearby");
      } catch {}
      router.push("/home?mode=nearby");
    } finally {
      setLocating(false);
    }
  };

  const handleListBusiness = () => {
    try {
      localStorage.setItem("fe_post_login_redirect", "/list-your-business");
      localStorage.setItem("fe_entry_mode", "business");
    } catch {}
    router.push("/auth/login?intent=business");
  };

  const handleBrowse = () => {
    try {
      localStorage.setItem("fe_entry_mode", "browse");
    } catch {}
    router.push("/home");
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden fe-entry-bg flex flex-col items-center justify-center px-4 py-12">
      <div className="fixed top-4 right-4 z-30">
        <ThemeToggle />
      </div>
      {/* Interactive small dots — move subtly upward on cursor hover */}
      <InteractiveDotGrid />

      <div className="relative z-10 w-full max-w-4xl mx-auto text-center space-y-10">
        {/* Animated Brand Mark Reveal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.72, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center gap-4"
        >
          <motion.svg
            width={78}
            height={78}
            viewBox="0 0 48 48"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            initial={{ rotate: -12 }}
            animate={{ rotate: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="drop-shadow-[0_14px_30px_rgba(255,48,56,0.32)]"
          >
            <path
              d="M22 4C12.06 4 4 12.06 4 22C4 34.4 22 44.5 22 44.5C22 44.5 40 34.4 40 22C40 12.06 31.94 4 22 4Z"
              fill="#FF3038"
            />
            <circle cx="22" cy="20.5" r="11.5" fill="#FFFFFF" />
            <path
              d="M18.2 14.8H26.4V17.4H21.1V19.6H25.3V22.1H21.1V26.4H18.2V14.8Z"
              fill="#FF3038"
            />
            <path
              d="M31.5 30.5L41.5 40.5"
              stroke="#111111"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            <path
              d="M31.5 30.5L41.5 40.5"
              stroke="#FF3038"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </motion.svg>

          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-ink text-white text-[11px] font-bold uppercase tracking-[0.2em]">
            <MapPin className="w-3 h-3 text-brand" /> Jaipur · Launch Edition
          </span>
        </motion.div>

        {/* Kinetic Brand Title */}
        <div className="space-y-3">
          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="text-5xl sm:text-7xl lg:text-[84px] font-extrabold tracking-[-0.04em] leading-none select-none"
          >
            <span className="text-brand">Find</span>{" "}
            <span className="text-ink">Everything</span>
            <motion.span
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.55, type: "spring", stiffness: 260 }}
              className="inline-block text-brand"
            >
              .
            </motion.span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.32 }}
            className="text-sm sm:text-lg text-ink-muted font-medium max-w-xl mx-auto bg-white/80 rounded-full px-4 py-1 w-fit"
          >
            Everything You Need. One Search. How would you like to begin?
          </motion.p>
        </div>

        {/* 3 Distinct Action Cards */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 pt-2 text-left"
        >
          {/* Option 1: Search Nearby Things */}
          <button
            onClick={handleSearchNearby}
            disabled={locating}
            className="group p-6 rounded-[26px] bg-brand text-white border-2 border-brand shadow-red hover:bg-brand-dark hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[220px] disabled:opacity-75"
          >
            <div className="flex items-center justify-between w-full">
              <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                {locating ? (
                  <LocateFixed className="w-6 h-6 animate-pulse" />
                ) : (
                  <Search className="w-6 h-6" />
                )}
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-80">
                01
              </span>
            </div>
            <div className="mt-8 space-y-1.5">
              <h2 className="text-xl font-extrabold leading-tight">
                {locating ? "Detecting Location..." : "Search Nearby Things"}
              </h2>
              <p className="text-xs text-white/85 leading-relaxed">
                Uses your location to show cafes, restaurants, hotels & shops near you right on the home bar.
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold pt-2">
                {locating ? "Please allow location" : "Find Near Me"}
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </div>
          </button>

          {/* Option 2: List Your Business -> Login Flow */}
          <button
            onClick={handleListBusiness}
            className="group p-6 rounded-[26px] bg-ink text-white border-2 border-ink shadow-float hover:border-brand hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[220px]"
          >
            <div className="flex items-center justify-between w-full">
              <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center group-hover:bg-brand transition">
                <Store className="w-6 h-6" />
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest opacity-60">
                02
              </span>
            </div>
            <div className="mt-8 space-y-1.5">
              <h2 className="text-xl font-extrabold leading-tight">List Your Business</h2>
              <p className="text-xs text-white/75 leading-relaxed">
                Sign in or register as a partner to list your cafe, restaurant, hotel, or small shop & boost sales.
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand pt-2">
                Partner Login <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </div>
          </button>

          {/* Option 3: Continue Browsing Normally */}
          <button
            onClick={handleBrowse}
            className="group p-6 rounded-[26px] bg-white text-ink border-2 border-surface-border shadow-card hover:border-ink hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between min-h-[220px]"
          >
            <div className="flex items-center justify-between w-full">
              <span className="w-12 h-12 rounded-2xl bg-brand-soft text-brand flex items-center justify-center group-hover:bg-ink group-hover:text-white transition">
                <Compass className="w-6 h-6" />
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-ink-muted">
                03
              </span>
            </div>
            <div className="mt-8 space-y-1.5">
              <h2 className="text-xl font-extrabold leading-tight">Continue Browsing</h2>
              <p className="text-xs text-ink-muted leading-relaxed">
                Skip straight to the full platform — explore categories, AI tools, deals & trip planner normally.
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink pt-2">
                Explore Website <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition" />
              </span>
            </div>
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75 }}
          className="text-[11px] text-ink-muted font-medium flex flex-wrap items-center justify-center gap-4"
        >
          <span>Move your cursor over the background dots</span>
          <span>·</span>
          <Link href="/home" className="hover:text-brand underline">
            Go straight to home
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
