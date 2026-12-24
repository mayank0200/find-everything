"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Compass, Home, Sparkles, User } from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = [
    { href: "/home", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/find-ai", label: "Find AI", icon: Sparkles, highlight: true },
    { href: "/dashboard?tab=bookings", label: "Bookings", icon: CalendarCheck },
    { href: "/dashboard", label: "Profile", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-surface-border px-2 py-1.5 flex items-center justify-around shadow-float"
    >
      {items.map((item) => {
        const active =
          item.href === "/home" ? pathname === "/home" : pathname.startsWith(item.href.split("?")[0]);
        const Icon = item.icon;
        if (item.highlight) {
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center -mt-4"
            >
              <span className="w-12 h-12 rounded-full bg-brand text-white flex items-center justify-center shadow-red border-4 border-white">
                <Icon className="w-5 h-5" />
              </span>
              <span className="text-[10px] font-bold text-brand mt-0.5">{item.label}</span>
            </Link>
          );
        }
        return (
          <Link
            key={item.label}
            href={item.href}
            className={`flex flex-col items-center py-1 px-2 rounded-xl text-[10px] font-semibold transition ${
              active ? "text-brand" : "text-ink-muted"
            }`}
          >
            <Icon className="w-5 h-5 mb-0.5" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
