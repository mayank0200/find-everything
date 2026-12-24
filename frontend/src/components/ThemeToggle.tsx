"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useApp } from "./Providers";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useApp();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition shrink-0 ${
        isDark
          ? "border-white/15 bg-white/5 text-white hover:bg-white/15 hover:border-brand"
          : "border-black/15 bg-black/5 text-neutral-900 hover:bg-black/10 hover:border-brand"
      } ${className}`}
    >
      {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-neutral-800" />}
    </button>
  );
}
