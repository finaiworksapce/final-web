"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Loader2,
  Star,
  X,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import type { MynetKapItem, KapDetailResult } from "@/lib/kap-mynet-storage";
import KapTablesRenderer from "@/components/kap/KapTablesRenderer";
import StockLogo from "@/components/StockLogo";
import { useWatchlist } from "@/components/providers/WatchlistProvider";
import { NavKapEmblem } from "@/components/layout/SidebarNavIcons";

type KapTab = "all" | "portfolio" | "favorites";

export interface DashboardKapFeedWidgetProps {
  compact?: boolean;
}

export function DashboardKapFeedWidget({
  compact = false,
}: DashboardKapFeedWidgetProps) {
  const {
    watchlistSymbolSet,
    portfolioSymbolSet,
    isFavorited,
    toggleFavorite,
  } = useWatchlist();

  const [activeTab, setActiveTab] = useState<KapTab>("all");
  const [items, setItems] = useState<MynetKapItem[]>([]);
  const [totalMaterial, setTotalMaterial] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selected, setSelected] = useState<MynetKapItem | null>(null);
  const [detail, setDetail] = useState<KapDetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchFeed = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const url = `/api/finai/kap-feed?onlyMaterial=true&limit=25&page=1${
        forceRefresh ? "&refresh=1" : ""
      }`;
      const res = await fetch(url);
      const json = (await res.json()) as any;
      if (json?.success) {
        setItems(json.data || []);
        setTotalMaterial(
          json.meta?.archive?.totalMaterialCount || json.meta?.total || 0
        );
      }
    } catch {
      // graceful fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed(false);
  }, [fetchFeed]);

  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    async function fetchDetail(id: string) {
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/finai/kap-feed/${id}?v=8`);
        const json = (await res.json()) as any;
        if (!cancelled && json?.success) setDetail(json.data);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }
    fetchDetail(selected.id);
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const handleToggleFav = useCallback(
    async (symbol: string, e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const clean = symbol.toUpperCase().replace(/\.IS$/, "").trim();
      if (!clean || clean === "BIST") return;
      await toggleFavorite(clean);
    },
    [toggleFavorite]
  );

  const portfolioMatchCount = useMemo(
    () =>
      portfolioSymbolSet.size > 0
        ? items.filter((item) =>
            item.symbols?.some((s) =>
              portfolioSymbolSet.has(s.toUpperCase().replace(/\.IS$/, "").trim())
            )
          ).length
        : 0,
    [items, portfolioSymbolSet]
  );

  const favoriteMatchCount = useMemo(
    () =>
      watchlistSymbolSet.size > 0
        ? items.filter((item) =>
            item.symbols?.some((s) =>
              watchlistSymbolSet.has(s.toUpperCase().replace(/\.IS$/, "").trim())
            )
          ).length
        : 0,
    [items, watchlistSymbolSet]
  );

  const filteredItems = useMemo(() => {
    if (activeTab === "all") return items;
    if (activeTab === "portfolio") {
      if (portfolioSymbolSet.size === 0) return [];
      return items.filter((item) =>
        item.symbols?.some((s) =>
          portfolioSymbolSet.has(s.toUpperCase().replace(/\.IS$/, "").trim())
        )
      );
    }
    if (activeTab === "favorites") {
      if (watchlistSymbolSet.size === 0) return [];
      return items.filter((item) =>
        item.symbols?.some((s) =>
          watchlistSymbolSet.has(s.toUpperCase().replace(/\.IS$/, "").trim())
        )
      );
    }
    return items;
  }, [items, activeTab, portfolioSymbolSet, watchlistSymbolSet]);

  const tabs: { id: KapTab; label: string; count?: number }[] = [
    { id: "all", label: "Önemli KAP" },
    {
      id: "portfolio",
      label: "Portföyüm",
      count: portfolioMatchCount > 0 ? portfolioMatchCount : undefined,
    },
    {
      id: "favorites",
      label: "Favorilerim",
      count:
        favoriteMatchCount > 0
          ? favoriteMatchCount
          : watchlistSymbolSet.size > 0
          ? watchlistSymbolSet.size
          : undefined,
    },
  ];

  return (
    <div
      className={`bg-transparent py-2 px-1 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden ${
        compact
          ? "h-[250px] min-[360px]:h-[260px] xl:h-[270px] 2xl:h-[280px]"
          : "h-[380px] min-[360px]:h-[395px] xl:h-[420px] 2xl:h-[450px]"
      }`}
    >
      {/* 1. Üst Başlık & Sekmeler */}
      <div className="relative z-10 shrink-0">
        <div className="flex items-center justify-between pb-2.5 border-b border-[#D6E4FF]/50 dark:border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#D6E4FF]/30 dark:bg-white/10 border border-[#D6E4FF]/60 dark:border-white/15 flex items-center justify-center text-[#040989] dark:text-[#93C5FD] shrink-0">
              <NavKapEmblem className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-[13px] clash-subtitle font-[325] text-[#040989] dark:text-[#F5F7FA] tracking-tight">
                KAP Haber Akışı & Takip
              </h3>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Canlı
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => fetchFeed(true)}
              disabled={refreshing}
              title="KAP akışını yenile"
              className="p-1 rounded-lg text-[#040989]/60 dark:text-[#D6E4FF]/60 hover:text-[#004BFA] hover:bg-[#D6E4FF]/30 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/kap-haberleri"
              className="inline-flex items-center gap-1 text-xs clash-subtitle font-[325] text-[#040989] dark:text-[#93C5FD] hover:text-[#004BFA] transition-colors group/link"
            >
              <span>Tümünü Gör</span>
              <ArrowRight className="w-3 h-3 transform group-hover/link:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Filtre Sekmeleri: Önemli KAP | Portföyüm | Favorilerim */}
        <div className={`flex items-center gap-1 min-[360px]:gap-1.5 overflow-x-auto custom-scrollbar ${compact ? "py-1.5" : "py-2 min-[360px]:py-2.5"}`}>
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 min-[360px]:px-3 py-1 text-[11px] min-[360px]:text-xs clash-subtitle font-[325] rounded-lg transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-[#004BFA] text-white shadow-xs"
                    : "bg-[#D6E4FF]/30 dark:bg-white/10 text-[#040989]/75 dark:text-[#D6E4FF]/80 hover:bg-slate-200/80 dark:hover:bg-white/15"
                }`}
              >
                {tab.id === "favorites" && (
                  <Star
                    className={`w-3 h-3 ${
                      isActive
                        ? "fill-amber-300 text-amber-300"
                        : "text-amber-500"
                    }`}
                  />
                )}
                <span>{tab.label}</span>
                {typeof tab.count === "number" && tab.count > 0 && (
                  <span
                    className={`text-[10px] font-numbers px-1.5 py-0.2 rounded-full ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#040989]/10 dark:bg-white/15 text-[#040989] dark:text-white"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. KAP Bildirim Satırları */}
      <div className="relative z-10 flex-1 min-h-0 my-1.5 overflow-y-auto pr-1.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
            <Loader2 className="w-5 h-5 text-[#040989] dark:text-[#93C5FD] animate-spin" />
            <span className="text-xs clash-desc font-[225] text-[#040989]/60 dark:text-[#D6E4FF]/60">
              Resmi KAP bildirimleri yükleniyor...
            </span>
          </div>
        ) : filteredItems.length > 0 ? (
          <div className="divide-y divide-[#D6E4FF]/40 dark:divide-white/10 space-y-0.5">
            {filteredItems.map((item) => {
              const primarySymbol = item.symbols?.[0] || "BIST";
              const isInPortfolio = portfolioSymbolSet.has(
                primarySymbol.toUpperCase().replace(/\.IS$/, "").trim()
              );
              const isFav = isFavorited(primarySymbol);

              return (
                <div
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className={`flex items-center justify-between gap-2 px-1.5 hover:bg-[#D6E4FF]/25 dark:hover:bg-white/5 rounded-xl transition-colors cursor-pointer group/row ${
                    compact ? "py-1.5" : "py-2"
                  }`}
                >
                  {/* Sol: Logo */}
                  <div className="flex items-center gap-2 shrink-0">
                    <StockLogo
                      symbol={primarySymbol}
                      className={`${
                        compact ? "w-7 h-7" : "w-8 h-8"
                      } ring-1 ring-slate-200/80 dark:ring-white/15 shadow-xs shrink-0`}
                    />
                  </div>

                  {/* Orta: Sembol/Kategori + Başlık */}
                  <div className="flex-1 min-w-0 pr-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-mono font-semibold text-[#004BFA] dark:text-[#93C5FD] shrink-0">
                        {primarySymbol}
                      </span>
                      <span className="text-[10px] text-[#040989]/40 dark:text-white/30">
                        •
                      </span>
                      <span className="text-[10px] clash-desc font-[225] text-[#040989]/65 dark:text-[#D6E4FF]/70 truncate">
                        {item.category}
                      </span>
                    </div>
                    <p className="text-xs clash-subtitle font-[325] text-[#040989] dark:text-[#F5F7FA] truncate mt-0.5 group-hover/row:text-[#004BFA] dark:group-hover/row:text-[#93C5FD] transition-colors">
                      {item.header}
                    </p>
                  </div>

                  {/* Sağ: Tarih + Favori Yıldız (Portföyde olmayan hisseler için) */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline-block text-[10px] font-numbers text-[#040989]/55 dark:text-[#D6E4FF]/55 tabular-nums whitespace-nowrap">
                      {item.dateTr}
                    </span>
                    {!isInPortfolio && primarySymbol !== "BIST" && (
                      <button
                        type="button"
                        onClick={(e) => handleToggleFav(primarySymbol, e)}
                        title={
                          isFav
                            ? `${primarySymbol} favorilerden çıkar`
                            : `${primarySymbol} favorilere ekle`
                        }
                        aria-label={
                          isFav
                            ? `${primarySymbol} favorilerden çıkar`
                            : `${primarySymbol} favorilere ekle`
                        }
                        className="p-1.5 rounded-lg hover:bg-[#D6E4FF]/40 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-3.5 h-3.5 transition-colors ${
                            isFav
                              ? "fill-amber-400 text-amber-500"
                              : "text-[#040989]/35 dark:text-white/30 hover:text-amber-500"
                          }`}
                        />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Boş Durum */
          <div className="py-10 flex flex-col items-center justify-center text-center gap-1.5 px-4">
            <div className="w-8 h-8 rounded-xl bg-[#D6E4FF]/25 dark:bg-white/10 border border-[#D6E4FF]/60 dark:border-white/15 flex items-center justify-center text-[#040989]/60 dark:text-[#93C5FD] mb-1">
              {activeTab === "favorites" ? (
                <Star className="w-4 h-4 text-amber-500" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
            </div>
            <p className="text-xs clash-subtitle font-[325] text-[#040989] dark:text-[#F5F7FA]">
              {activeTab === "favorites"
                ? watchlistSymbolSet.size === 0
                  ? "Henüz favori hisse eklemediniz."
                  : "Favori hisselerinize ait güncel önemli KAP bildirimi bulunmuyor."
                : activeTab === "portfolio"
                ? "Portföyünüzdeki hisselere ait güncel önemli KAP bildirimi bulunmuyor."
                : "Şu an gösterilecek KAP bildirimi bulunmuyor."}
            </p>
            <p className="text-[10px] clash-desc font-[225] text-[#040989]/60 dark:text-[#D6E4FF]/60 max-w-[260px]">
              {activeTab === "favorites"
                ? "Yıldız ikonuna basarak veya Favorilerim sayfasından eklediğiniz hisselerin resmi KAP bildirimlerini buradan takip edebilirsiniz."
                : "Tüm şirket bildirimleri ve geçmiş arşiv için KAP Akışı sayfasını inceleyebilirsiniz."}
            </p>
          </div>
        )}
      </div>

      {/* 3. Alt Bilgi & Yönlendirme */}
      <div className="relative z-10 shrink-0 pt-2.5 border-t border-[#D6E4FF]/50 dark:border-white/10 flex items-center justify-between text-xs">
        <span className="text-[11px] font-numbers text-[#040989]/70 dark:text-[#D6E4FF]/70 font-normal">
          {totalMaterial > 0
            ? `${totalMaterial.toLocaleString("tr-TR")} önemli bildirim arşivde`
            : "Resmi KAP Bildirim Akışı"}
        </span>

        <Link
          href="/kap-haberleri"
          className="text-[11px] clash-subtitle font-[325] text-[#040989] dark:text-[#93C5FD] hover:text-[#004BFA] transition-colors inline-flex items-center gap-1"
        >
          <span>Tüm KAP Akışı</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* 4. KAP Detay Okuma Modalı */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#0B122B] border border-slate-200 dark:border-white/15 rounded-2xl max-w-4xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#004BFA] dark:text-[#93C5FD]">
                    {selected.category}
                  </span>
                  <span className="text-slate-400 font-mono">· {selected.dateTr}</span>
                </div>
                <h3 className="text-lg font-semibold text-[#0E1E38] dark:text-white leading-snug">
                  {selected.header}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selected.companyTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#004BFA]" />
                <span>Resmi KAP metni getiriliyor...</span>
              </div>
            ) : detail ? (
              <div className="space-y-5">
                {detail.summaryInfo && (
                  <p className="text-sm font-medium text-[#0E1E38] dark:text-slate-100 leading-relaxed">
                    {detail.summaryInfo}
                  </p>
                )}
                <KapTablesRenderer tables={detail.tables} maxInitialRows={20} />
                {detail.keyValues.length > 0 && (
                  <dl className="divide-y divide-slate-100 dark:divide-white/10 text-xs">
                    {detail.keyValues.slice(0, 12).map((kv, i) => (
                      <div key={i} className="py-2 grid grid-cols-12 gap-2">
                        <dt className="col-span-5 text-slate-500 font-medium">
                          {kv.label}
                        </dt>
                        <dd className="col-span-7 text-[#0E1E38] dark:text-slate-200">
                          {kv.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {detail.paragraphs.length > 0 && (
                  <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {detail.paragraphs.slice(0, 8).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                {selected.symbols.slice(0, 3).map((sym) => (
                  <Link
                    key={sym}
                    href={`/varlik/${sym}#kap`}
                    prefetch={false}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-[#0E1E38] dark:text-slate-100 font-mono font-semibold hover:bg-[#004BFA] hover:text-white transition-colors"
                  >
                    {sym} Sayfası →
                  </Link>
                ))}
              </div>
              <Link
                href={`/kap-haberleri?kap=${encodeURIComponent(selected.id)}`}
                className="inline-flex items-center gap-1 font-semibold text-[#004BFA] dark:text-[#93C5FD] hover:underline"
              >
                <span>KAP Sayfasında Aç</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
