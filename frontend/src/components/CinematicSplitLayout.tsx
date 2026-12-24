"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";

const ANIME_SCENES = [
  {
    src: "/images/anime-hero-jaipur.jpg",
    kicker: "01 · DISCOVER JAIPUR",
    title: "Every Fort. Every Street. One Search.",
    caption: "Find Everything turns the entire Pink City into an instant, intelligent radar.",
  },
  {
    src: "/images/anime-cafe-vibe.jpg",
    kicker: "02 · CURATED VIBES",
    title: "Hidden Rooftops. Unforgettable Nights.",
    caption: "Explore cafes, dining, music, and twilight viewpoints tailored to your budget & mood.",
  },
  {
    src: "/images/anime-business-launch.jpg",
    kicker: "03 · PARTNER LAUNCH",
    title: "From Small Shops to Flagship Hotels.",
    caption: "List once, boost your footfall, and accept bookings directly from local searchers.",
  },
];

const SLIDE_DURATION_MS = 5500;

/**
 * Full-height 50/50 split layout featuring a sleek Anime-Style Commercial Stage
 * powered by custom Google Gemini (Nano Banana) anime advertising key visuals:
 * - Smooth Ken Burns cinematic zoom/pan
 * - Crossfade scene transitions with animated progress bars
 * - Minimalist viewfinder HUD & subtle Electric Red (#FF3038) light sweep
 */
export function CinematicSplitLayout({
  eyebrow = "Find Everything · Jaipur",
  headline,
  subline,
  stepCurrent,
  stepTotal,
  stepLabel,
  backHref = "/home",
  backLabel = "Back to Home",
  children,
}: {
  eyebrow?: string;
  headline?: string;
  subline?: string;
  stepCurrent?: number;
  stepTotal?: number;
  stepLabel?: string;
  backHref?: string;
  backLabel?: string;
  children: React.ReactNode;
}) {
  const [sceneIdx, setSceneIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSceneIdx((i) => (i + 1) % ANIME_SCENES.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, []);

  const activeScene = ANIME_SCENES[sceneIdx];

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-surface">
      {/* ========== LEFT HALF: ANIME ADVERTISING COMMERCIAL STAGE ========== */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#0A0A0C] text-white flex-col justify-between p-8 xl:p-12 sticky top-0 h-screen select-none">
        {/* Animated Anime Visuals with Ken Burns Zoom/Pan */}
        <AnimatePresence mode="sync">
          <motion.img
            key={activeScene.src}
            src={activeScene.src}
            alt={activeScene.title}
            initial={{ opacity: 0, scale: 1.09, x: 12 }}
            animate={{ opacity: 1, scale: 1.0, x: 0 }}
            exit={{ opacity: 0, scale: 1.04, x: -12 }}
            transition={{
              opacity: { duration: 1.1, ease: "easeInOut" },
              scale: { duration: 5.8, ease: "easeOut" },
              x: { duration: 5.8, ease: "easeOut" },
            }}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        </AnimatePresence>

        {/* Subtle Cinematic Vignette & Gradient for Crisp Readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/90 pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-black/35 pointer-events-none" />

        {/* Subtle Electric Red Light Sheen Sweep */}
        <motion.div
          animate={{ x: ["-120%", "140%"] }}
          transition={{ duration: 4.8, repeat: Infinity, repeatDelay: 2.2, ease: "easeInOut" }}
          className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FF3038]/12 to-transparent skew-x-[-18deg] pointer-events-none"
        />

        {/* Minimal Anime Commercial Viewfinder Corner Brackets */}
        <div className="absolute top-6 left-6 w-6 h-6 border-t-2 border-l-2 border-white/50 pointer-events-none" />
        <div className="absolute top-6 right-6 w-6 h-6 border-t-2 border-r-2 border-white/50 pointer-events-none" />
        <div className="absolute bottom-6 left-6 w-6 h-6 border-b-2 border-l-2 border-white/50 pointer-events-none" />
        <div className="absolute bottom-6 right-6 w-6 h-6 border-b-2 border-r-2 border-white/50 pointer-events-none" />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between px-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[11px] font-bold uppercase tracking-[0.2em]">
            <span className="w-2 h-2 rounded-full bg-[#FF3038] animate-pulse" />
            {eyebrow}
          </div>
          {stepCurrent && stepTotal ? (
            <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15">
              STEP {String(stepCurrent).padStart(2, "0")} / {String(stepTotal).padStart(2, "0")}
            </span>
          ) : (
            <span className="font-mono text-[10px] font-bold px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 tracking-widest uppercase">
              JAIPUR · LIVE AD
            </span>
          )}
        </div>

        {/* Bottom Anime Ad Copy & Animated Scene Bars */}
        <div className="relative z-10 space-y-5 px-2 pb-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={sceneIdx}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-2"
            >
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF3038]">
                <span className="w-6 h-[2px] bg-[#FF3038] inline-block" />
                {stepLabel || activeScene.kicker}
              </div>
              <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-[1.08] drop-shadow-md">
                {headline || activeScene.title}
              </h2>
              <p className="text-sm text-white/85 max-w-md leading-relaxed">
                {subline || activeScene.caption}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Interactive Story / Commercial Progress Bars */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            {ANIME_SCENES.map((sc, i) => {
              const isCurrent = i === sceneIdx;
              const isPast = i < sceneIdx;
              return (
                <button
                  key={sc.src}
                  type="button"
                  onClick={() => setSceneIdx(i)}
                  className="text-left space-y-1.5 group focus:outline-none"
                >
                  <div className="h-1 w-full rounded-full bg-white/25 overflow-hidden">
                    {isCurrent ? (
                      <motion.div
                        key={`prog-${sceneIdx}`}
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: SLIDE_DURATION_MS / 1000, ease: "linear" }}
                        className="h-full bg-[#FF3038]"
                      />
                    ) : (
                      <div
                        className={`h-full transition-all ${
                          isPast ? "w-full bg-white/80" : "w-0"
                        }`}
                      />
                    )}
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold tracking-wider uppercase block transition ${
                      isCurrent ? "text-white" : "text-white/55 group-hover:text-white/85"
                    }`}
                  >
                    {sc.kicker.split("·")[0].trim()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ========== RIGHT HALF: CLEAN LUXURY MINIMAL STEP FORM ========== */}
      <div className="lg:col-span-6 flex flex-col justify-between min-h-screen fe-split-right border-l px-5 py-6 sm:px-10 sm:py-8 xl:px-16">
        <div className="flex items-center justify-between gap-4">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-muted hover:text-brand transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> {backLabel}
            </Link>
          </div>
        </div>

        {/* Mobile mini anime banner */}
        <div className="lg:hidden mt-5 relative h-36 rounded-2xl overflow-hidden border border-surface-border">
          <img
            src={activeScene.src}
            alt={activeScene.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <div className="font-mono text-[10px] font-bold text-[#FF3038] uppercase">
              {stepLabel || activeScene.kicker}
            </div>
            <div className="text-sm font-extrabold leading-tight">
              {headline || activeScene.title}
            </div>
          </div>
        </div>

        {/* Step Content */}
        <motion.div
          key={`${stepCurrent}-${stepLabel}`}
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-lg mx-auto my-auto py-8"
        >
          {children}
        </motion.div>

        <div className="text-[11px] text-ink-muted flex items-center justify-between border-t border-surface-border pt-4">
          <span>Find Everything · Jaipur</span>
          <span className="font-mono">
            {stepCurrent && stepTotal ? `Step ${stepCurrent}/${stepTotal}` : "Luxury Minimal"}
          </span>
        </div>
      </div>
    </div>
  );
}
