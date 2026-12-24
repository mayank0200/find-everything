"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { MobileBottomNav } from "./MobileBottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isEntryScreen = pathname === "/";
  const isAuthSplit = pathname.startsWith("/auth/");
  const isPartnerStepFlow =
    pathname.startsWith("/list-your-business/register/") &&
    pathname.split("/").filter(Boolean).length >= 3;

  if (isEntryScreen || isAuthSplit || isPartnerStepFlow) {
    return <main className="min-h-screen">{children}</main>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1 pb-20 md:pb-0">{children}</main>
      <Footer />
      <MobileBottomNav />
    </>
  );
}
