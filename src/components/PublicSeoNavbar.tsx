"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarClock, FileText, GraduationCap, Layers, Menu, Newspaper, PieChart, Sparkles, X } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export interface PublicSeoNavbarProps {
  /** Sağdaki birincil CTA buton metni (varsayılan: "Ücretsiz Başla") */
  ctaLabel?: string;
  /** Sağdaki birincil CTA hedef adresi (varsayılan: "/login?tab=register") */
  ctaHref?: string;
}

const NAV_LINKS = [
  {
    href: "/varlik",
    label: "Hisseler",
    icon: BarChart3,
    match: (p: string) => p === "/varlik" || (p.startsWith("/varlik/") && !p.startsWith("/varlik/sektor")),
  },
  {
    href: "/sektorler",
    label: "Sektörler",
    icon: Layers,
    match: (p: string) => p === "/sektorler" || p.startsWith("/sektorler/") || p.startsWith("/varlik/sektor"),
  },
  {
    href: "/takvim",
    label: "Takvim",
    icon: CalendarClock,
    match: (p: string) => p === "/takvim" || p.startsWith("/takvim/"),
  },
  {
    href: "/haberler",
    label: "Haberler",
    icon: Newspaper,
    match: (p: string) => p === "/haberler" || p.startsWith("/haberler/"),
  },
  {
    href: "/kap-haberleri",
    label: "KAP Akışı",
    icon: FileText,
    match: (p: string) => p === "/kap-haberleri" || p.startsWith("/kap-haberleri/"),
  },
  {
    href: "/akademi",
    label: "Akademi",
    icon: GraduationCap,
    match: (p: string) => p === "/akademi" || p.startsWith("/akademi/"),
  },
  {
    href: "/ornek-portfoy",
    label: "Örnek Portföy",
    icon: PieChart,
    match: (p: string) => p === "/ornek-portfoy",
  },
] as const;

export default function PublicSeoNavbar({
  ctaLabel = "Ücretsiz Başla",
  ctaHref = "/login?tab=register",
}: PublicSeoNavbarProps) {
  const pathname = usePathname() || "";
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  return (
    <>
    <header className="sticky top-0 z-40 w-full max-w-full overflow-x-clip bg-white/90 dark:bg-[#050B1E]/90 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/90 pt-[env(safe-area-inset-top,0px)] md:pt-0">
      <div className="max-w-7xl mx-auto h-16 px-3 sm:px-5 xl:px-6 flex items-center justify-between gap-2 min-w-0">
        {/* Sol: FinAI Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 py-2 md:py-0 shrink-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-xl"
          aria-label="FinAI Ana Sayfa"
        >
          <Image
            src="/logo.svg"
            alt="FinAI Logo"
            width={32}
            height={32}
            className="h-7 w-7 sm:h-8 sm:w-8 object-contain shrink-0 transition-transform duration-200 group-hover:scale-105"
            priority
          />
          <span className="text-[#040989] dark:text-white font-semibold text-xl sm:text-2xl tracking-tight leading-none font-clash">
            FinAi
          </span>
        </Link>

        {/* Orta: Public SEO Menü Linkleri (Desktop) */}
        <nav aria-label="Ana gezinme" className="hidden xl:flex items-center gap-0.5 2xl:gap-1 min-w-0">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const isActive = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`inline-flex items-center gap-1 2xl:gap-1.5 px-2.5 2xl:px-3.5 py-2 rounded-xl text-[11px] 2xl:text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-[#0E1E38] text-white dark:bg-blue-600/20 dark:text-blue-200 dark:border dark:border-blue-500/30 shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white hover:bg-slate-100/90 dark:hover:bg-slate-800/70"
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sağ: Tema + Giriş Yap + Ücretsiz Başla */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle />

          <Link
            href="/login"
            className="hidden sm:inline-flex items-center px-3 xl:px-3.5 py-2 rounded-xl text-xs font-semibold text-[#0E1E38] dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Giriş Yap
          </Link>

          <Link
            href={ctaHref}
            className="inline-flex items-center gap-1.5 px-3 xl:px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0E1E38] to-[#1D4ED8] hover:from-[#13294B] hover:to-[#2563EB] shadow-sm transition-all whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0 hidden 2xl:inline" />
            <span>{ctaLabel}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={mobileOpen}
            className="xl:hidden inline-flex items-center justify-center w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-[#0E1E38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobil Açılır Menü */}
      {mobileOpen && (
        <div className="xl:hidden border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#050B1E]/95 backdrop-blur-xl px-4 py-3 shadow-lg">
          <nav aria-label="Mobil gezinme" className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const isActive = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-[#0E1E38] text-white dark:bg-blue-600/20 dark:text-blue-200"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-3.5 py-2 rounded-xl text-xs font-semibold text-[#0E1E38] dark:text-slate-200 border border-slate-200 dark:border-slate-700"
              >
                Giriş Yap
              </Link>
              <Link
                href={ctaHref}
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[#0E1E38] dark:bg-blue-600"
              >
                {ctaLabel}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
    {mobileOpen && (
      <div
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
        className="xl:hidden fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-xs"
      />
    )}
    </>
  );
}
