"use client";

import React, { Suspense } from "react";
import { useUser } from "@/components/providers/UserProvider";
import PublicSeoNavbar from "@/components/PublicSeoNavbar";
import Footer from "@/components/Footer";
import { DashboardChrome } from "@/components/layout/DashboardChrome";

export interface AdaptiveAppShellProps {
  children: React.ReactNode;
  /** Optional footer visibility for public guests (default true) */
  showPublicFooter?: boolean;
  /** Hide top header bar and FinancialTicker in logged-in DashboardChrome */
  hideTopBar?: boolean;
}

/**
 * Single-page shell for FinAI's unified public + workspace pages:
 * - SSR / Googlebot / logged-out visitors: PublicSeoNavbar + exact page + Footer (NO login wall, 100% SSR HTML).
 * - Logged-in users: exact FinAI Dashboard sidebar + top ticker + global search.
 */
export function AdaptiveAppShell({
  children,
  showPublicFooter = true,
  hideTopBar = false,
}: AdaptiveAppShellProps) {
  const { isAuthenticated } = useUser();

  if (isAuthenticated === true) {
    return (
      <Suspense fallback={null}>
        <DashboardChrome requireAuth={false} hideTopBar={hideTopBar}>{children}</DashboardChrome>
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] dark:bg-[#02041A]">
      <PublicSeoNavbar />
      <main className="flex-1 min-w-0">{children}</main>
      {showPublicFooter && <Footer />}
    </div>
  );
}
