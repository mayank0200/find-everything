"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarCheck,
  ChevronDown,
  Compass,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Package,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";
import { useApp } from "./Providers";

const JAIPUR_AREAS = [
  { name: "Jaipur (All Areas)", lat: 26.9124, lng: 75.7873 },
  { name: "Malviya Nagar", lat: 26.8549, lng: 75.8056 },
  { name: "C-Scheme", lat: 26.9065, lng: 75.7988 },
  { name: "Vaishali Nagar", lat: 26.9125, lng: 75.7366 },
  { name: "Mansarovar", lat: 26.8682, lng: 75.7644 },
  { name: "Raja Park", lat: 26.8926, lng: 75.8294 },
  { name: "Amer / Amber", lat: 26.9855, lng: 75.8513 },
  { name: "Kukas", lat: 27.0398, lng: 75.8942 },
  { name: "Johari Bazaar", lat: 26.9195, lng: 75.8266 },
  { name: "MI Road", lat: 26.9163, lng: 75.8141 },
  { name: "Bani Park", lat: 26.9255, lng: 75.7924 },
  { name: "Jagatpura", lat: 26.8355, lng: 75.8452 },
];

const PRIMARY_LINKS = [
  { href: "/home", label: "Home" },
  { href: "/explore", label: "Explore" },
  { href: "/categories", label: "Categories" },
  { href: "/nearby", label: "Nearby" },
  { href: "/deals", label: "Deals" },
  { href: "/find-my-deal", label: "Find Deal" },
  { href: "/trip-planner", label: "Trips" },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout, theme, locationName, setLocation, detectLocation, compareSlugs } = useApp();
  const isDark = theme === "dark";
  const [scrolled, setScrolled] = useState(false);
  const [expandCycle, setExpandCycle] = useState(1);
  const [isExpanding, setIsExpanding] = useState(true);
  const [locOpen, setLocOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    let wasScrolled = window.scrollY > 36;
    setScrolled(wasScrolled);
    const onScroll = () => {
      const nowScrolled = window.scrollY > 36;
      setScrolled(nowScrolled);
      // Replay silky horizontal center-out expand when returning to top
      if (wasScrolled && !nowScrolled) {
        setIsExpanding(true);
        setExpandCycle((c) => c + 1);
      }
      wasScrolled = nowScrolled;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setLocOpen(false);
    setMoreOpen(false);
    setProfileOpen(false);
    setMobileMenu(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href === "/home" ? pathname === "/home" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-50 w-full px-3 sm:px-5 pt-3 pb-1 pointer-events-none flex flex-col items-center">
      {/* Floating Dynamic Island Bar — pure horizontal 2.0s center-out expand (zero vertical bounce) */}
      <motion.div
        key={`island-${expandCycle}`}
        initial={{ width: "140px", opacity: 0.9 }}
        animate={{ width: "100%", opacity: 1 }}
        transition={{ duration: 2.0, ease: [0.16, 1, 0.3, 1] }}
        onAnimationStart={() => setIsExpanding(true)}
        onAnimationComplete={() => setIsExpanding(false)}
        className={`pointer-events-auto mx-auto flex flex-nowrap items-center justify-between gap-2 rounded-full border backdrop-blur-2xl whitespace-nowrap transition-[max-width,height,padding,background-color,box-shadow] duration-300 ${
          isExpanding ? "overflow-hidden" : "overflow-visible"
        } ${
          scrolled
            ? isDark
              ? "max-w-[1140px] h-[54px] px-3 sm:px-4 bg-[#0D0D11]/92 border-white/15 shadow-[0_14px_42px_rgba(0,0,0,0.72)]"
              : "max-w-[1140px] h-[54px] px-3 sm:px-4 bg-white/92 border-black/10 shadow-[0_12px_34px_rgba(0,0,0,0.12)]"
            : isDark
            ? "max-w-[1340px] h-[64px] px-4 sm:px-5 bg-[#121216]/88 border-white/10 shadow-[0_10px_32px_rgba(0,0,0,0.52)]"
            : "max-w-[1340px] h-[64px] px-4 sm:px-5 bg-white/88 border-black/10 shadow-[0_8px_28px_rgba(0,0,0,0.08)]"
        }`}
      >
        {/* Left: Logo + Dynamic Location Pill */}
        <motion.div
          key={`left-${expandCycle}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.85, ease: "easeOut" }}
          className="flex items-center gap-2.5 min-w-0 shrink-0"
        >
          <BrandLogo size={scrolled ? "sm" : "md"} />

          <div className="relative hidden sm:block">
            <button
              onClick={() => {
                setLocOpen(!locOpen);
                setMoreOpen(false);
                setProfileOpen(false);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border hover:border-brand/70 text-xs font-semibold transition ${
                isDark
                  ? "border-white/10 bg-white/5 hover:bg-white/10 text-white"
                  : "border-black/10 bg-black/[0.04] hover:bg-black/[0.08] text-neutral-900"
              }`}
              aria-label="Select location"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-70" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
              </span>
              <span className="max-w-[96px] truncate">{locationName}</span>
              <ChevronDown className="w-3 h-3 text-white/60" />
            </button>

            <AnimatePresence>
              {locOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 mt-3 w-64 bg-[#141419] rounded-2xl border border-white/15 shadow-float p-2 z-50"
                >
                  <button
                    onClick={() => {
                      detectLocation();
                      setLocOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-brand/20 text-brand text-xs font-bold hover:bg-brand hover:text-white transition mb-1"
                  >
                    <Compass className="w-4 h-4" />
                    Detect Live Location
                  </button>
                  <div className="max-h-56 overflow-y-auto space-y-0.5">
                    {JAIPUR_AREAS.map((a) => (
                      <button
                        key={a.name}
                        onClick={() => {
                          setLocation(a.name.replace(" (All Areas)", ""), a.lat, a.lng);
                          setLocOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium hover:bg-white/10 text-white transition flex items-center justify-between"
                      >
                        <span>{a.name}</span>
                        {locationName === a.name.replace(" (All Areas)", "") && (
                          <span className="w-2 h-2 rounded-full bg-brand" />
                        )}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Center: Dynamic Sliding Pill Navigation */}
        <motion.nav
          key={`nav-${expandCycle}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.95, ease: "easeOut" }}
          className={`hidden xl:flex items-center gap-0.5 px-1 py-1 rounded-full border shrink-0 ${
            isDark
              ? "bg-white/[0.04] border-white/[0.07]"
              : "bg-black/[0.03] border-black/[0.06]"
          }`}
        >
          {PRIMARY_LINKS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative px-3 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? "text-white"
                    : isDark
                    ? "text-white/75 hover:text-white"
                    : "text-[#111111] hover:text-[#FF3038]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-brand shadow-red -z-10"
                  />
                )}
                {item.label}
              </Link>
            );
          })}

          <div className="relative">
            <button
              onClick={() => {
                setMoreOpen(!moreOpen);
                setLocOpen(false);
                setProfileOpen(false);
              }}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                isDark ? "text-white/70 hover:text-white" : "text-neutral-700 hover:text-neutral-950"
              }`}
            >
              More <ChevronDown className="w-3 h-3" />
            </button>
            <AnimatePresence>
              {moreOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  onMouseLeave={() => setMoreOpen(false)}
                  className="absolute right-0 mt-3 w-[320px] bg-[#141419] rounded-2xl border border-white/15 shadow-float p-2.5 z-50 grid grid-cols-1 gap-0.5"
                >
                  {[
                    { href: "/surprise-me", label: "Surprise Me", desc: "Instant mood picks" },
                    { href: "/meet-halfway", label: "Meet Halfway", desc: "Group midpoint & voting" },
                    { href: "/city-pulse", label: "City Pulse Map", desc: "Live happenings map" },
                    { href: "/timefit", label: "TimeFit", desc: "Match your free minutes" },
                    { href: "/product-finder", label: "Offline Product Finder", desc: "Local shop stock check" },
                    { href: "/cost-calculator", label: "Real Cost Calculator", desc: "Price + travel + tax" },
                    { href: "/snap-and-find", label: "Snap & Find", desc: "Search using a photo" },
                    { href: "/compare", label: `Compare Places (${compareSlugs.length})`, desc: "Side-by-side matrix" },
                    { href: "/list-your-business", label: "List Your Business", desc: "Partner onboarding hub" },
                  ].map((m) => (
                    <Link
                      key={m.href}
                      href={m.href}
                      onClick={() => setMoreOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-xl hover:bg-white/10 transition"
                    >
                      <span className="text-xs font-bold text-white">{m.label}</span>
                      <span className="text-[10px] text-white/50">{m.desc}</span>
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.nav>

        {/* Right: Dynamic Action Cluster */}
        <motion.div
          key={`right-${expandCycle}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.85, ease: "easeOut" }}
          className="flex items-center gap-1.5 shrink-0"
        >
          <ThemeToggle />
          <Link
            href="/find-ai"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand/15 border border-brand/40 text-brand hover:bg-brand hover:text-white text-xs font-bold transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Find AI</span>
          </Link>

          {compareSlugs.length > 0 && (
            <Link
              href="/compare"
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-white/20 text-white text-xs font-bold hover:border-brand"
            >
              <Scale className="w-3.5 h-3.5 text-brand" />
              {compareSlugs.length}
            </Link>
          )}

          {!user ? (
            <>
              <Link
                href="/auth/login?intent=business"
                className={`hidden lg:inline-flex px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  isDark ? "text-white/80 hover:text-white" : "text-[#111111] hover:text-[#FF3038]"
                }`}
              >
                List Business
              </Link>
              <Link
                href="/auth/login"
                className={`hidden sm:inline-flex px-3.5 py-1.5 rounded-full border text-xs font-bold transition ${
                  isDark
                    ? "border-white/15 bg-white/5 text-white hover:border-white/40"
                    : "border-[#E5E5E5] bg-[#F5F5F5] text-[#111111] hover:border-[#111111]"
                }`}
              >
                Log In
              </Link>
              <Link
                href="/auth/register"
                className="px-4 py-1.5 rounded-full bg-brand hover:bg-brand-dark text-white text-xs font-bold shadow-red transition"
              >
                Sign Up
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-1">
              <Link
                href="/dashboard?tab=notifications"
                className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
              </Link>
              <Link
                href="/dashboard?tab=wishlist"
                className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition hidden sm:inline-flex"
                aria-label="Wishlist"
              >
                <Heart className="w-4 h-4" />
              </Link>
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full border border-white/15 bg-white/5 hover:border-brand transition"
                >
                  <div className="w-7 h-7 rounded-full bg-brand text-white flex items-center justify-center font-bold text-xs">
                    {user.full_name.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden md:inline text-xs font-bold text-white max-w-[85px] truncate">
                    {user.full_name.split(" ")[0]}
                  </span>
                  <ChevronDown className="w-3 h-3 text-white/60" />
                </button>
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-3 w-60 bg-[#141419] rounded-2xl border border-white/15 shadow-float p-2 z-50"
                    >
                      <div className="px-3 py-2 border-b border-white/10 mb-1">
                        <div className="text-xs font-bold text-white truncate">{user.full_name}</div>
                        <div className="text-[11px] text-white/55 truncate">{user.email}</div>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-brand/20 text-brand text-[10px] font-bold uppercase">
                          {user.role}
                        </span>
                      </div>
                      <Link href="/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-white/10 text-white">
                        <User className="w-3.5 h-3.5 text-white/60" /> Dashboard
                      </Link>
                      <Link href="/dashboard?tab=bookings" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-white/10 text-white">
                        <CalendarCheck className="w-3.5 h-3.5 text-white/60" /> My Bookings
                      </Link>
                      <Link href="/dashboard?tab=orders" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-white/10 text-white">
                        <Package className="w-3.5 h-3.5 text-white/60" /> My Orders
                      </Link>
                      {(user.role === "merchant" || user.role === "admin" || user.role === "super_admin") && (
                        <Link href="/merchant" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-brand/20 text-brand font-bold">
                          <Store className="w-3.5 h-3.5" /> Merchant Studio
                        </Link>
                      )}
                      {(user.role === "admin" || user.role === "super_admin") && (
                        <Link href="/admin" className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-brand/20 text-brand font-bold">
                          <ShieldCheck className="w-3.5 h-3.5" /> Admin Console
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          logout();
                          setProfileOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-brand hover:bg-brand/20 mt-1 border-t border-white/10 pt-2"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Logout
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            onClick={() => setMobileMenu(!mobileMenu)}
            className="xl:hidden p-2 rounded-full hover:bg-white/10 text-white"
            aria-label="Toggle menu"
          >
            {mobileMenu ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </motion.div>
      </motion.div>

      {/* Mobile Expanding Dynamic Pill Drawer */}
      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto xl:hidden mx-auto max-w-[680px] mt-2 rounded-3xl bg-[#121216]/95 backdrop-blur-2xl border border-white/15 p-3 shadow-float"
          >
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs font-bold">
              {[
                ["/home", "Home"],
                ["/explore", "Explore"],
                ["/categories", "Categories"],
                ["/nearby", "Nearby"],
                ["/deals", "Live Deals"],
                ["/find-my-deal", "Find My Deal"],
                ["/trip-planner", "Plan a Trip"],
                ["/find-ai", "Find AI"],
                ["/surprise-me", "Surprise Me"],
                ["/meet-halfway", "Meet Halfway"],
                ["/city-pulse", "City Pulse"],
                ["/timefit", "TimeFit"],
                ["/product-finder", "Product Finder"],
                ["/cost-calculator", "Cost Calc"],
                ["/snap-and-find", "Snap & Find"],
                ["/list-your-business", "List Business"],
              ].map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  className={`px-3 py-2.5 rounded-2xl transition ${
                    isActive(href)
                      ? "bg-brand text-white"
                      : "bg-white/5 text-white/85 hover:bg-white/10"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
