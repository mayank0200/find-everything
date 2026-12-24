"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { UserInfo } from "@/lib/types";

interface AppContextType {
  user: UserInfo | null;
  authLoading: boolean;
  setUser: (u: UserInfo | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  theme: "dark" | "light";
  toggleTheme: () => void;
  locationName: string;
  coords: { lat: number; lng: number };
  setLocation: (name: string, lat: number, lng: number) => void;
  detectLocation: () => Promise<{ lat: number; lng: number; granted: boolean }>;
  compareSlugs: string[];
  toggleCompare: (slug: string) => void;
  clearCompare: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 30000, retry: 1 } } })
  );
  const [user, setUser] = useState<UserInfo | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("light");
  const [locationName, setLocationName] = useState("Jaipur");
  const [coords, setCoords] = useState({ lat: 26.9124, lng: 75.7873 });
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("fe_theme_v2");
      const next: "dark" | "light" = savedTheme === "dark" ? "dark" : "light";
      setTheme(next);
      document.documentElement.setAttribute("data-theme", next);
    } catch {
      document.documentElement.setAttribute("data-theme", "light");
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: "dark" | "light" = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("fe_theme_v2", next);
      } catch {}
      document.documentElement.setAttribute("data-theme", next);
      return next;
    });
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const refreshUser = async () => {
    const tok = typeof window !== "undefined" ? localStorage.getItem("fe_token") : null;
    if (!tok) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const me = await apiFetch<UserInfo>("/auth/me");
      setUser(me);
    } catch {
      localStorage.removeItem("fe_token");
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    try {
      const savedCmp = localStorage.getItem("fe_compare");
      if (savedCmp) setCompareSlugs(JSON.parse(savedCmp));
      const savedLoc = localStorage.getItem("fe_location");
      if (savedLoc) {
        const parsed = JSON.parse(savedLoc);
        if (parsed?.lat && parsed?.lng) {
          setCoords({ lat: parsed.lat, lng: parsed.lng });
          setLocationName(parsed.name || "Near Me");
        }
      }
    } catch {}
  }, []);

  const logout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("fe_token");
    setUser(null);
    showToast("Signed out safely.");
  };

  const setLocation = (name: string, lat: number, lng: number) => {
    setLocationName(name);
    setCoords({ lat, lng });
    try {
      localStorage.setItem("fe_location", JSON.stringify({ name, lat, lng }));
    } catch {}
    showToast(`Location updated to ${name}`);
  };

  const detectLocation = (): Promise<{ lat: number; lng: number; granted: boolean }> => {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        showToast("Geolocation unavailable — using Jaipur center.");
        resolve({ lat: 26.9124, lng: 75.7873, granted: false });
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setCoords(next);
          setLocationName("Near Me");
          try {
            localStorage.setItem("fe_location", JSON.stringify({ name: "Near Me", ...next }));
          } catch {}
          showToast("Showing places around your live location!");
          resolve({ ...next, granted: true });
        },
        () => {
          showToast("Location access denied — showing Jaipur center.");
          resolve({ lat: 26.9124, lng: 75.7873, granted: false });
        },
        { enableHighAccuracy: true, timeout: 7000 }
      );
    });
  };

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      let next: string[];
      if (prev.includes(slug)) {
        next = prev.filter((s) => s !== slug);
        showToast("Removed from comparison.");
      } else if (prev.length >= 4) {
        showToast("You can compare up to 4 places at once.");
        return prev;
      } else {
        next = [...prev, slug];
        showToast(`Added to compare (${next.length}/4).`);
      }
      localStorage.setItem("fe_compare", JSON.stringify(next));
      return next;
    });
  };

  const clearCompare = () => {
    setCompareSlugs([]);
    localStorage.removeItem("fe_compare");
  };

  return (
    <QueryClientProvider client={queryClient}>
      <AppContext.Provider
        value={{
          user,
          authLoading,
          setUser,
          refreshUser,
          logout,
          theme,
          toggleTheme,
          locationName,
          coords,
          setLocation,
          detectLocation,
          compareSlugs,
          toggleCompare,
          clearCompare,
          toast,
          showToast,
        }}
      >
        {children}
        {toast && (
          <div className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-[100] bg-ink text-white px-5 py-3 rounded-2xl shadow-float text-sm font-medium flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-brand inline-block" />
            {toast}
          </div>
        )}
      </AppContext.Provider>
    </QueryClientProvider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside Providers");
  return ctx;
}
