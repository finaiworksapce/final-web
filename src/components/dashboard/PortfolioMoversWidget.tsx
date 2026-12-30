"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ArrowDownRight, Layers } from "lucide-react";
import { useUser } from "@/components/providers/UserProvider";
import StockLogo from "@/components/StockLogo";

type MoverTab = "gainers" | "losers";

interface MoverItem {
  symbol: string;
  quantity: number;
  avgCost: number;
  currentPrice: number;
  totalValue: number;
  changePercent: number;
  isDailyChange: boolean;
}

const formatPrice = (val: number) =>
  `₺${val.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatTotalTL = (val: number) =>
  `₺${Math.round(val).toLocaleString("tr-TR")}`;

export function PortfolioMoversWidget() {
  const { myAssets = [], prices = {}, isAuthenticated } = useUser();
  const [activeTab, setActiveTab] = useState<MoverTab>("gainers");
  const [dailyQuotes, setDailyQuotes] = useState<
    Record<string, { price: number; changePercent: number }>
  >({});

  // Portföydeki aktif hisseleri sembol bazında grupla (nakit/emtia hariç)
  const groupedStocks = useMemo(() => {
    const map = new Map<
      string,
      { symbol: string; quantity: number; totalCost: number; currentPrice: number }
    >();

    (myAssets || []).forEach((asset: any) => {
      const qty = Number(asset.quantity) || 0;
      if (qty <= 0) return;
      const rawSym = String(asset.symbol || "").toUpperCase().trim();
      const cleanSym = rawSym.replace(/\.IS$/, "");
      if (
        !cleanSym ||
        asset.type === "CASH" ||
        ["NAKİT", "NAKIT", "TRY_CASH", "CASH", "TRY", "TL"].includes(cleanSym)
      ) {
        return;
      }
      // Yalnızca hisse ve fon/emtia dışı borsa varlıklarını önceliklendir (STOCK veya türü belirsiz)
      if (asset.type && asset.type !== "STOCK") return;

      const avgCost = Number(asset.avgCost) || 0;
      const currentPrice =
        prices[rawSym] ??
        prices[cleanSym] ??
        prices[`${cleanSym}.IS`] ??
        avgCost;

      const existing = map.get(cleanSym);
      if (existing) {
        existing.quantity += qty;
        existing.totalCost += qty * avgCost;
        if (currentPrice > 0) existing.currentPrice = currentPrice;
      } else {
        map.set(cleanSym, {
          symbol: cleanSym,
          quantity: qty,
          totalCost: qty * avgCost,
          currentPrice,
        });
      }
    });

    return Array.from(map.values());
  }, [myAssets, prices]);

  const symbolQueryKey = useMemo(
    () => groupedStocks.map((s) => `${s.symbol}.IS`).sort().join(","),
    [groupedStocks]
  );

  // Canlı günlük değişim yüzdelerini çek
  useEffect(() => {
    if (!symbolQueryKey) return;
    let active = true;

    async function fetchDailyChanges() {
      try {
        const res = await fetch(
          `/api/finance?symbols=${encodeURIComponent(symbolQueryKey)}`
        );
        const json = (await res.json()) as any;
        if (!active || !Array.isArray(json?.results)) return;

        const next: Record<string, { price: number; changePercent: number }> = {};
        json.results.forEach((r: any) => {
          if (!r?.symbol) return;
          const clean = String(r.symbol).toUpperCase().replace(/\.IS$/, "").trim();
          const chg = Number(r.regularMarketChangePercent);
          const prc = Number(r.regularMarketPrice);
          if (clean && Number.isFinite(chg)) {
            next[clean] = {
              price: Number.isFinite(prc) && prc > 0 ? prc : 0,
              changePercent: chg,
            };
          }
        });
        setDailyQuotes(next);
      } catch {
        // fallback: maliyet bazlı getiri kullanılır
      }
    }

    fetchDailyChanges();
    return () => {
      active = false;
    };
  }, [symbolQueryKey]);

  const movers: MoverItem[] = useMemo(() => {
    return groupedStocks.map((s) => {
      const avgCost = s.quantity > 0 ? s.totalCost / s.quantity : 0;
      const quote = dailyQuotes[s.symbol];
      const currentPrice = quote?.price && quote.price > 0 ? quote.price : s.currentPrice;
      const totalValue = currentPrice * s.quantity;

      const hasDaily = quote !== undefined && Number.isFinite(quote.changePercent);
      const fallbackReturnPct =
        avgCost > 0 ? ((currentPrice - avgCost) / avgCost) * 100 : 0;

      return {
        symbol: s.symbol,
        quantity: s.quantity,
        avgCost,
        currentPrice,
        totalValue,
        changePercent: hasDaily ? quote.changePercent : fallbackReturnPct,
        isDailyChange: hasDaily,
      };
    });
  }, [groupedStocks, dailyQuotes]);

  const gainers = useMemo(
    () =>
      [...movers]
        .filter((m) => m.changePercent >= 0)
        .sort((a, b) => b.changePercent - a.changePercent)
        .slice(0, 5),
    [movers]
  );

  const losers = useMemo(
    () =>
      [...movers]
        .filter((m) => m.changePercent < 0)
        .sort((a, b) => a.changePercent - b.changePercent)
        .slice(0, 5),
    [movers]
  );

  const displayed = activeTab === "gainers" ? gainers : losers;

  return (
    <div className="bg-transparent py-2 px-1 transition-all duration-300 flex flex-col justify-between h-[250px] min-[360px]:h-[260px] xl:h-[270px] 2xl:h-[280px] group relative overflow-hidden">
      {/* 1. Üst Başlık & Sekmeler */}
      <div className="relative z-10 shrink-0">
        <div className="flex items-center justify-between pb-2 border-b border-[#D6E4FF]/50 dark:border-white/10">
          <h3 className="text-xs sm:text-[13px] clash-subtitle font-[325] text-[#040989] dark:text-[#F5F7FA] tracking-tight">
            Portföy Öne Çıkanlar
          </h3>

          <Link
            href="/dashboard/portfolio"
            className="inline-flex items-center gap-1 text-xs clash-subtitle font-[325] text-[#040989] dark:text-[#93C5FD] hover:text-[#004BFA] transition-colors group/link"
          >
            <span>Portföye Git</span>
            <ArrowRight className="w-3 h-3 transform group-hover/link:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {/* Sekmeler: En Çok Yükselenler | En Çok Düşenler (Kutusuz Editoryal Alt Çizgi) */}
        <div className="flex items-center gap-5 pt-2 border-b border-[#D6E4FF]/50 dark:border-white/10 overflow-x-auto custom-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab("gainers")}
            className={`relative inline-flex items-center gap-1.5 pb-2 text-[11px] min-[360px]:text-xs clash-subtitle tracking-tight transition-colors shrink-0 cursor-pointer ${
              activeTab === "gainers"
                ? "text-[#004BFA] dark:text-[#93C5FD] font-medium"
                : "text-[#040989]/55 dark:text-[#D6E4FF]/55 hover:text-[#040989] dark:hover:text-white font-[325]"
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>En Çok Yükselenler</span>
            {gainers.length > 0 && (
              <span className="text-[10px] font-numbers opacity-70">
                ({gainers.length})
              </span>
            )}
            {activeTab === "gainers" && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#004BFA] dark:bg-[#93C5FD]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("losers")}
            className={`relative inline-flex items-center gap-1.5 pb-2 text-[11px] min-[360px]:text-xs clash-subtitle tracking-tight transition-colors shrink-0 cursor-pointer ${
              activeTab === "losers"
                ? "text-[#004BFA] dark:text-[#93C5FD] font-medium"
                : "text-[#040989]/55 dark:text-[#D6E4FF]/55 hover:text-[#040989] dark:hover:text-white font-[325]"
            }`}
          >
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>En Çok Düşenler</span>
            {losers.length > 0 && (
              <span className="text-[10px] font-numbers opacity-70">
                ({losers.length})
              </span>
            )}
            {activeTab === "losers" && (
              <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#004BFA] dark:bg-[#93C5FD]" />
            )}
          </button>
        </div>
      </div>

      {/* 2. İlk 5 Hisse Listesi */}
      <div className="relative z-10 flex-1 min-h-0 my-1 overflow-y-auto pr-1 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
        {displayed.length > 0 ? (
          <div className="divide-y divide-[#D6E4FF]/40 dark:divide-white/10">
            {displayed.map((item) => {
              const isPos = item.changePercent >= 0;
              return (
                <Link
                  key={item.symbol}
                  href={`/varlik/${item.symbol}`}
                  className="flex items-center justify-between gap-2.5 py-1.5 px-1.5 hover:bg-[#D6E4FF]/25 dark:hover:bg-white/5 rounded-xl transition-colors group/row"
                >
                  {/* Sol: Logo + Sembol + Pozisyon */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StockLogo
                      symbol={item.symbol}
                      className="w-7 h-7 ring-1 ring-slate-200/80 dark:ring-white/15 shadow-xs shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-semibold text-[#040989] dark:text-[#F5F7FA] group-hover/row:text-[#004BFA] dark:group-hover/row:text-[#93C5FD] transition-colors truncate">
                        {item.symbol}
                      </div>
                      <div className="text-[10px] clash-desc font-[225] text-[#040989]/60 dark:text-[#D6E4FF]/60 truncate">
                        {item.quantity.toLocaleString("tr-TR")} adet ·{" "}
                        {formatTotalTL(item.totalValue)}
                      </div>
                    </div>
                  </div>

                  {/* Sağ: Güncel Fiyat + Yüzde Değişim */}
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-numbers font-medium text-[#040989] dark:text-[#F5F7FA] tabular-nums">
                      {formatPrice(item.currentPrice)}
                    </span>
                    <span
                      className={`inline-flex items-center justify-end min-w-[58px] text-xs font-numbers font-semibold tabular-nums ${
                        isPos
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {isPos ? "+" : "-"}%
                      {Math.abs(item.changePercent).toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="py-6 flex flex-col items-center justify-center text-center gap-1 px-4">
            <Layers className="w-4 h-4 text-[#040989]/40 dark:text-white/40 mb-0.5" />
            <p className="text-xs clash-subtitle font-[325] text-[#040989] dark:text-[#F5F7FA]">
              {movers.length === 0
                ? isAuthenticated
                  ? "Portföyünüzde henüz hisse senedi bulunmuyor."
                  : "Portföy hisseleri burada listelenir."
                : activeTab === "gainers"
                ? "Bugün yükselen portföy hisseniz bulunmuyor."
                : "Bugün düşen portföy hisseniz bulunmuyor."}
            </p>
          </div>
        )}
      </div>

      {/* 3. Alt Bilgi */}
      <div className="relative z-10 shrink-0 pt-2 border-t border-[#D6E4FF]/50 dark:border-white/10 flex items-center justify-between text-xs">
        <span className="text-[11px] font-numbers text-[#040989]/70 dark:text-[#D6E4FF]/70 font-normal">
          Portföyünüzdeki {movers.length} hisse izleniyor
        </span>
        <Link
          href="/dashboard/portfolio"
          className="text-[11px] clash-subtitle font-[325] text-[#040989] dark:text-[#93C5FD] hover:text-[#004BFA] transition-colors inline-flex items-center gap-1"
        >
          <span>Tüm Portföy</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
