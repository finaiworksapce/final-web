"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronRight,
  Coins,
  Flame,
  Globe,
  Scale,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import StockLogo from "@/components/StockLogo";
import type {
  SectorDetailResponse,
  SectorDetailStockItem
} from "@/lib/services/all-sectors.service";

interface SectorDetailClientProps {
  data: SectorDetailResponse;
  periodShort: string;
}

type TopEnlerTab = "gainers" | "losers" | "volume";
type TableTab = "live" | "valuation" | "bilanco";

type LiveSortKey = "price" | "change1D" | "perf1W" | "perf1M" | "perfYTD" | "perf1Y" | "volumeTL" | "marketCap";
type ValSortKey = "marketCap" | "pe" | "pb" | "evEbitda" | "roe" | "netMargin" | "dividendYield" | "foreignRatio";
type BilancoSortKey = "netProfit" | "revenue" | "equity" | "revenueGrowth" | "netIncomeGrowth";

const WEIGHT_COLORS = [
  "#02041A",
  "#040989",
  "#1D4ED8",
  "#0284C7",
  "#0D9488",
  "#4F46E5",
  "#D97706",
  "#94A3B8"
];

function fmtCompactTL(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs >= 1_000_000_000_000) {
    return `${sign}₺${(abs / 1_000_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Tr`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}₺${(abs / 1_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    })} Mr`;
  }
  if (abs >= 1_000_000) {
    return `${sign}₺${(abs / 1_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })} Mn`;
  }
  return `${sign}₺${Math.round(abs).toLocaleString("tr-TR")}`;
}

function fmtPrice(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return `₺${val.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function fmtPct(val: number | null, signed = false, digits = 1): string {
  if (val === null || !Number.isFinite(val)) return "—";
  const sign = signed ? (val > 0 ? "+" : val < 0 ? "-" : "") : val < 0 ? "-" : "";
  return `${sign}%${Math.abs(val).toLocaleString("tr-TR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })}`;
}

function fmtMult(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return `${val.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}x`;
}

export default function SectorDetailClient({
  data,
  periodShort
}: SectorDetailClientProps) {
  const { sector, stocks, bistAvgPE, bistAvgPB } = data;

  // Widget 2: Hover state on stock market cap donut
  const [hoveredWeightKey, setHoveredWeightKey] = useState<string | null>(null);

  // Widget 3: Sector Günün Enleri tab
  const [activeTopTab, setActiveTopTab] = useState<TopEnlerTab>("gainers");

  // Widget 5: Unified table tabs, search & sort
  const [tableTab, setTableTab] = useState<TableTab>("live");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [liveSortKey, setLiveSortKey] = useState<LiveSortKey>("marketCap");
  const [liveSortDir, setLiveSortDir] = useState<"asc" | "desc">("desc");

  const [valSortKey, setValSortKey] = useState<ValSortKey>("marketCap");
  const [valSortDir, setValSortDir] = useState<"asc" | "desc">("desc");

  const [bilancoSortKey, setBilancoSortKey] = useState<BilancoSortKey>("netProfit");
  const [bilancoSortDir, setBilancoSortDir] = useState<"asc" | "desc">("desc");

  // Widget 8: 1v1 stock comparison inside sector
  const [stockASym, setStockASym] = useState<string>(stocks[0]?.symbol || "");
  const [stockBSym, setStockBSym] = useState<string>(stocks[1]?.symbol || stocks[0]?.symbol || "");

  // Widget 2: Intra-sector market cap distribution (top 7 + others)
  const weightItems = useMemo(() => {
    const valid = stocks.filter((s) => (s.marketCap ?? 0) > 0);
    const total = valid.reduce((acc, s) => acc + (s.marketCap ?? 0), 0) || 1;
    const sorted = [...valid].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
    const top7 = sorted.slice(0, 7);
    const others = sorted.slice(7);
    const othersMcap = others.reduce((acc, s) => acc + (s.marketCap ?? 0), 0);

    const list = [
      ...top7.map((s) => ({
        key: s.symbol,
        label: s.symbol,
        subLabel: s.name,
        symbol: s.symbol,
        mcap: s.marketCap ?? 0,
        share: ((s.marketCap ?? 0) / total) * 100,
        change1D: s.change1D,
        price: s.price
      })),
      ...(others.length > 0 && othersMcap > 0
        ? [
            {
              key: "OTHERS",
              label: `Diğer ${others.length} Hisse`,
              subLabel: "Sektörün kalan şirketleri",
              symbol: "",
              mcap: othersMcap,
              share: (othersMcap / total) * 100,
              change1D: null,
              price: null
            }
          ]
        : [])
    ];

    const r = 74;
    const c = 2 * Math.PI * r;
    let offset = 0;
    return list.map((item, idx) => {
      const len = (item.share / 100) * c;
      const sliceOffset = offset;
      offset += len;
      return {
        ...item,
        color: WEIGHT_COLORS[idx % WEIGHT_COLORS.length],
        len,
        c,
        sliceOffset
      };
    });
  }, [stocks]);

  const activeWeight = useMemo(
    () => weightItems.find((w) => w.key === hoveredWeightKey) || null,
    [weightItems, hoveredWeightKey]
  );

  // Widget 4: Top 5 Monthly Return Stocks in this sector (live 1M)
  const top5Monthly = useMemo(() => {
    return [...stocks]
      .filter((s) => s.perf1M !== null && Number.isFinite(s.perf1M))
      .sort((a, b) => (b.perf1M as number) - (a.perf1M as number))
      .slice(0, 5);
  }, [stocks]);

  const monthlyMaxScale = useMemo(() => {
    const maxVal = Math.max(...top5Monthly.map((s) => Math.max(0, s.perf1M ?? 0)), 10);
    return Math.ceil(maxVal / 10) * 10;
  }, [top5Monthly]);

  // Widget 3: Sector Günün Enleri (top 5 gainers / losers / volume)
  const { top5Gainers, top5Losers, top5Volume } = useMemo(() => {
    const withChg = stocks.filter((s) => s.change1D !== null && Number.isFinite(s.change1D));
    return {
      top5Gainers: [...withChg]
        .sort((a, b) => (b.change1D as number) - (a.change1D as number))
        .slice(0, 5),
      top5Losers: [...withChg]
        .sort((a, b) => (a.change1D as number) - (b.change1D as number))
        .slice(0, 5),
      top5Volume: [...stocks]
        .sort((a, b) => (b.volumeTL ?? 0) - (a.volumeTL ?? 0))
        .slice(0, 5)
    };
  }, [stocks]);

  const activeTopList =
    activeTopTab === "gainers"
      ? top5Gainers
      : activeTopTab === "losers"
      ? top5Losers
      : top5Volume;

  // Widget 5: Unified table filtering & sorting
  const filteredStocks = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return stocks;
    return stocks.filter(
      (s) =>
        s.symbol.toLocaleLowerCase("tr-TR").includes(q) ||
        s.name.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [stocks, searchQuery]);

  const sortedLive = useMemo(() => {
    return [...filteredStocks].sort((a, b) => {
      const av = a[liveSortKey];
      const bv = b[liveSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return liveSortDir === "asc" ? av - bv : bv - av;
    });
  }, [filteredStocks, liveSortKey, liveSortDir]);

  const sortedVal = useMemo(() => {
    return [...filteredStocks].sort((a, b) => {
      const av = a[valSortKey];
      const bv = b[valSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return valSortDir === "asc" ? av - bv : bv - av;
    });
  }, [filteredStocks, valSortKey, valSortDir]);

  const sortedBilanco = useMemo(() => {
    return [...filteredStocks].sort((a, b) => {
      const av = a[bilancoSortKey];
      const bv = b[bilancoSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return bilancoSortDir === "asc" ? av - bv : bv - av;
    });
  }, [filteredStocks, bilancoSortKey, bilancoSortDir]);

  // Widget 6: Cheapest & Most Profitable inside sector
  const cheapestPE = useMemo(
    () =>
      [...stocks]
        .filter((s) => s.pe !== null && s.pe > 0 && s.pe < 200)
        .sort((a, b) => (a.pe as number) - (b.pe as number))
        .slice(0, 5),
    [stocks]
  );

  const cheapestPB = useMemo(
    () =>
      [...stocks]
        .filter((s) => s.pb !== null && s.pb > 0 && s.pb < 50)
        .sort((a, b) => (a.pb as number) - (b.pb as number))
        .slice(0, 5),
    [stocks]
  );

  const highestROE = useMemo(
    () =>
      [...stocks]
        .filter((s) => s.roe !== null && Number.isFinite(s.roe))
        .sort((a, b) => (b.roe as number) - (a.roe as number))
        .slice(0, 5),
    [stocks]
  );

  // Widget 7: Dividend & Foreign Ownership leaders
  const dividendLeaders = useMemo(
    () =>
      [...stocks]
        .filter((s) => s.dividendYield !== null && s.dividendYield > 0)
        .sort((a, b) => (b.dividendYield as number) - (a.dividendYield as number))
        .slice(0, 5),
    [stocks]
  );

  const foreignLeaders = useMemo(
    () =>
      [...stocks]
        .filter((s) => s.foreignRatio !== null && s.foreignRatio > 0)
        .sort((a, b) => (b.foreignRatio as number) - (a.foreignRatio as number))
        .slice(0, 5),
    [stocks]
  );

  // Widget 8: 1v1 stock comparison
  const stockA = useMemo(
    () => stocks.find((s) => s.symbol === stockASym) || stocks[0] || null,
    [stocks, stockASym]
  );
  const stockB = useMemo(
    () => stocks.find((s) => s.symbol === stockBSym) || stocks[1] || stocks[0] || null,
    [stocks, stockBSym]
  );

  const compareRows: Array<{
    label: string;
    aVal: string;
    bVal: string;
    aNum: number | null;
    bNum: number | null;
    lowerIsBetter?: boolean;
  }> =
    stockA && stockB
      ? [
          {
            label: "Canlı Fiyat",
            aVal: fmtPrice(stockA.price),
            bVal: fmtPrice(stockB.price),
            aNum: stockA.price,
            bNum: stockB.price
          },
          {
            label: "Piyasa Değeri",
            aVal: fmtCompactTL(stockA.marketCap),
            bVal: fmtCompactTL(stockB.marketCap),
            aNum: stockA.marketCap,
            bNum: stockB.marketCap
          },
          {
            label: "Günlük Getiri (1G)",
            aVal: fmtPct(stockA.change1D, true, 2),
            bVal: fmtPct(stockB.change1D, true, 2),
            aNum: stockA.change1D,
            bNum: stockB.change1D
          },
          {
            label: "Aylık Getiri (1A)",
            aVal: fmtPct(stockA.perf1M, true, 1),
            bVal: fmtPct(stockB.perf1M, true, 1),
            aNum: stockA.perf1M,
            bNum: stockB.perf1M
          },
          {
            label: "Yıllık Getiri (1Y)",
            aVal: fmtPct(stockA.perf1Y, true, 1),
            bVal: fmtPct(stockB.perf1Y, true, 1),
            aNum: stockA.perf1Y,
            bNum: stockB.perf1Y
          },
          {
            label: "F/K Oranı",
            aVal: fmtMult(stockA.pe),
            bVal: fmtMult(stockB.pe),
            aNum: stockA.pe,
            bNum: stockB.pe,
            lowerIsBetter: true
          },
          {
            label: "PD/DD Oranı",
            aVal: fmtMult(stockA.pb),
            bVal: fmtMult(stockB.pb),
            aNum: stockA.pb,
            bNum: stockB.pb,
            lowerIsBetter: true
          },
          {
            label: "Özsermaye Kârlılığı (ROE)",
            aVal: fmtPct(stockA.roe, false, 1),
            bVal: fmtPct(stockB.roe, false, 1),
            aNum: stockA.roe,
            bNum: stockB.roe
          },
          {
            label: `Net Dönem Kârı (${periodShort})`,
            aVal: fmtCompactTL(stockA.netProfit),
            bVal: fmtCompactTL(stockB.netProfit),
            aNum: stockA.netProfit,
            bNum: stockB.netProfit
          },
          {
            label: "Özkaynaklar",
            aVal: fmtCompactTL(stockA.equity),
            bVal: fmtCompactTL(stockB.equity),
            aNum: stockA.equity,
            bNum: stockB.equity
          },
          {
            label: "Temettü Verimi",
            aVal: fmtPct(stockA.dividendYield, false, 1),
            bVal: fmtPct(stockB.dividendYield, false, 1),
            aNum: stockA.dividendYield,
            bNum: stockB.dividendYield
          },
          {
            label: "Yabancı Oranı",
            aVal: fmtPct(stockA.foreignRatio, false, 1),
            bVal: fmtPct(stockB.foreignRatio, false, 1),
            aNum: stockA.foreignRatio,
            bNum: stockB.foreignRatio
          }
        ]
      : [];

  const renderSortIcon = (active: boolean, dir: "asc" | "desc") => {
    if (!active) return <ArrowUpDown className="w-3 h-3 opacity-35" />;
    return dir === "desc" ? (
      <ArrowDown className="w-3 h-3 text-[#0E1E38]" />
    ) : (
      <ArrowUp className="w-3 h-3 text-[#0E1E38]" />
    );
  };

  const toggleLiveSort = (key: LiveSortKey) => {
    if (liveSortKey === key) setLiveSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setLiveSortKey(key);
      setLiveSortDir("desc");
    }
  };

  const toggleValSort = (key: ValSortKey) => {
    if (valSortKey === key) setValSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setValSortKey(key);
      setValSortDir(key === "pe" || key === "pb" || key === "evEbitda" ? "asc" : "desc");
    }
  };

  const toggleBilancoSort = (key: BilancoSortKey) => {
    if (bilancoSortKey === key) setBilancoSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setBilancoSortKey(key);
      setBilancoSortDir("desc");
    }
  };

  return (
    <div className="w-full max-w-full px-3 sm:px-5 md:px-6 pt-3 pb-10 min-h-screen bg-[#F8FAFC] space-y-6 overflow-x-hidden">
      {/* ===================================================================== */}
      {/* 1. CANLI SEKTÖR ÖZET & BIST KIYASLAMA ŞERİDİ (KUTUSUZ, FULL-WIDTH)    */}
      {/* ===================================================================== */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Link href="/sektorler" className="hover:text-[#0E1E38] font-medium transition-colors">
              Sektörler
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-semibold text-[#0E1E38]">{sector.name}</span>
          </div>

          <Link
            href="/sektorler"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1E38] hover:text-[#040989] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tüm Sektörler</span>
          </Link>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-4 border-b border-slate-200/80">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-[#0E1E38] tracking-tight">
                {sector.name}
              </h1>
              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                {stocks.length} BIST Hissesi • BIST Payı {fmtPct(sector.marketCapSharePct, false, 1)}
              </span>
            </div>
            <p className="text-xs text-slate-500 max-w-4xl leading-relaxed">
              {sector.description}
            </p>
          </div>

          {/* 6 Canlı KPI Özeti + BIST Ortalaması Kıyaslaması */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-3 shrink-0 tabular-nums">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Piyasa Değeri
              </p>
              <p className="text-sm sm:text-base font-extrabold text-[#0E1E38]">
                {fmtCompactTL(sector.totalMarketCap)}
              </p>
              <p className="text-[10px] text-slate-400">
                Hacim: {fmtCompactTL(sector.totalVolumeTL)}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Günlük (1G)
              </p>
              <p
                className={cn(
                  "text-sm sm:text-base font-extrabold",
                  (sector.change1D ?? 0) > 0
                    ? "text-emerald-600"
                    : (sector.change1D ?? 0) < 0
                    ? "text-rose-600"
                    : "text-slate-600"
                )}
              >
                {fmtPct(sector.change1D, true, 2)}
              </p>
              <p className="text-[10px] text-slate-400">
                {sector.advancingCount}↑ / {sector.decliningCount}↓
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                1A / 1Y Getiri
              </p>
              <p
                className={cn(
                  "text-sm sm:text-base font-extrabold",
                  (sector.perf1Y ?? 0) > 0
                    ? "text-emerald-600"
                    : (sector.perf1Y ?? 0) < 0
                    ? "text-rose-600"
                    : "text-slate-600"
                )}
              >
                {fmtPct(sector.perf1Y, true, 1)}
              </p>
              <p className="text-[10px] text-slate-400">
                1A: {fmtPct(sector.perf1M, true, 1)}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Ort. F/K
              </p>
              <p className="text-sm sm:text-base font-extrabold text-[#0E1E38]">
                {fmtMult(sector.avgPE)}
              </p>
              <p className="text-[10px] text-slate-400">
                BIST Ort: {fmtMult(bistAvgPE)}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Ort. PD/DD
              </p>
              <p className="text-sm sm:text-base font-extrabold text-[#0E1E38]">
                {fmtMult(sector.avgPB)}
              </p>
              <p className="text-[10px] text-slate-400">
                BIST Ort: {fmtMult(bistAvgPB)}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Ort. ROE
              </p>
              <p
                className={cn(
                  "text-sm sm:text-base font-extrabold",
                  (sector.avgROE ?? 0) > 0
                    ? "text-emerald-600"
                    : (sector.avgROE ?? 0) < 0
                    ? "text-rose-600"
                    : "text-slate-600"
                )}
              >
                {fmtPct(sector.avgROE, false, 1)}
              </p>
              <p className="text-[10px] text-slate-400">
                Kârlı: {sector.profitableCount}/{sector.profitEvaluatedCount}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. SEKTÖR İÇİ PİYASA DEĞERİ DAĞILIMI (KUTUSUZ + ANİMASYONLU HALKA)    */}
      {/* ===================================================================== */}
      {weightItems.length > 0 && (
        <section aria-label="Sektör İçi Piyasa Değeri Dağılımı" className="py-1">
          <div className="flex items-end justify-between gap-2 mb-2.5">
            <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] tracking-tight">
              {sector.name} İçi Piyasa Değeri Dağılımı
            </h2>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              Toplam: {fmtCompactTL(sector.totalMarketCap)}
            </span>
          </div>

          {/* Yatay Segment Bar */}
          <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-slate-200/70 mb-4">
            {weightItems.map((item) => {
              const isHovered = hoveredWeightKey === item.key;
              const isDimmed = hoveredWeightKey !== null && !isHovered;
              return (
                <div
                  key={item.key}
                  onMouseEnter={() => setHoveredWeightKey(item.key)}
                  onMouseLeave={() => setHoveredWeightKey(null)}
                  style={{
                    width: `${Math.max(item.share, 1)}%`,
                    backgroundColor: item.color
                  }}
                  title={`${item.label}: ${fmtPct(item.share, false, 1)} (${fmtCompactTL(item.mcap)})`}
                  className={cn(
                    "h-full transition-all duration-200 cursor-pointer border-r border-white/60 last:border-r-0",
                    isDimmed && "opacity-35",
                    isHovered && "brightness-110"
                  )}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-3 flex justify-center md:justify-start">
              <div className="relative w-44 h-44 shrink-0">
                <svg viewBox="0 0 184 184" className="w-full h-full -rotate-90 overflow-visible">
                  <circle cx="92" cy="92" r="74" fill="none" stroke="#E2E8F0" strokeWidth="14" />
                  {weightItems.map((item) => {
                    const isHovered = hoveredWeightKey === item.key;
                    const isDimmed = hoveredWeightKey !== null && !isHovered;
                    return (
                      <circle
                        key={item.key}
                        cx="92"
                        cy="92"
                        r="74"
                        fill="none"
                        stroke={item.color}
                        strokeWidth={isHovered ? 21 : 14}
                        strokeDasharray={`${Math.max(0, item.len - 1.8)} ${item.c}`}
                        strokeDashoffset={-item.sliceOffset}
                        onMouseEnter={() => setHoveredWeightKey(item.key)}
                        onMouseLeave={() => setHoveredWeightKey(null)}
                        style={{
                          transition: "stroke-width 200ms ease, opacity 200ms ease, filter 200ms ease",
                          opacity: isDimmed ? 0.3 : 1,
                          filter: isHovered ? "drop-shadow(0 4px 10px rgba(4,9,137,0.3))" : "none",
                          cursor: "pointer"
                        }}
                      />
                    );
                  })}
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                  <span className="text-[11px] font-semibold text-slate-400 truncate max-w-[120px]">
                    {activeWeight ? activeWeight.label : sector.name}
                  </span>
                  <span className="text-lg font-extrabold text-[#0E1E38] tabular-nums mt-0.5 leading-tight">
                    {activeWeight
                      ? fmtCompactTL(activeWeight.mcap)
                      : fmtCompactTL(sector.totalMarketCap)}
                  </span>
                  {activeWeight && (
                    <span className="text-[11px] font-bold text-[#040989] tabular-nums mt-0.5">
                      {fmtPct(activeWeight.share, false, 1)}
                      {activeWeight.change1D !== null
                        ? ` • ${fmtPct(activeWeight.change1D, true, 2)}`
                        : ""}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-x-8 gap-y-1.5">
              {weightItems.map((item) => {
                const isHovered = hoveredWeightKey === item.key;
                const isDimmed = hoveredWeightKey !== null && !isHovered;

                const row = (
                  <div
                    onMouseEnter={() => setHoveredWeightKey(item.key)}
                    onMouseLeave={() => setHoveredWeightKey(null)}
                    className={cn(
                      "flex items-center justify-between py-1.5 px-2 -mx-2 rounded-lg border-b border-slate-200/70 transition-all duration-150",
                      isHovered && "bg-white shadow-xs border-transparent",
                      isDimmed && "opacity-55"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "w-2.5 h-2.5 rounded-full shrink-0 transition-transform",
                          isHovered && "scale-125"
                        )}
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="text-xs font-bold text-[#0E1E38] truncate">
                        {item.label}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate hidden sm:inline max-w-[180px]">
                        {item.subLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 tabular-nums">
                      <span className="text-[11px] text-slate-500">
                        {fmtCompactTL(item.mcap)}
                      </span>
                      <span className="text-xs font-bold text-[#0E1E38] w-12 text-right">
                        {fmtPct(item.share, false, 1)}
                      </span>
                    </div>
                  </div>
                );

                return item.symbol ? (
                  <Link key={item.key} href={`/varlik/${item.symbol}`}>
                    {row}
                  </Link>
                ) : (
                  <div key={item.key}>{row}</div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* 3 & 4. AYLIK EN ÇOK KAZANDIRANLAR (SÜTUN GRAFİK) & GÜNÜN ENLERİ       */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full items-stretch">
        {/* SOL (WIDGET 4): GERÇEK %0 EKSENLİ AYLIK GETİRİ SÜTUN GRAFİĞİ (KUTUSUZ) */}
        <div className="py-1 flex flex-col justify-between h-[330px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <h2 className="text-sm sm:text-base font-semibold text-[#0E1E38] tracking-tight">
              Aylık En Çok Kazandıranlar ({sector.name})
            </h2>
            <span className="text-[11px] font-medium text-slate-400">
              İlk {top5Monthly.length} • 1A Canlı
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-end pt-6">
            <div className="relative h-[185px] pl-9 pr-2 border-b border-slate-300/90">
              <div
                className="absolute inset-0 pl-9 pointer-events-none flex flex-col justify-between"
                aria-hidden="true"
              >
                {[1, 0.75, 0.5, 0.25, 0].map((ratio) => {
                  const tick = Math.round(monthlyMaxScale * ratio);
                  return (
                    <div
                      key={tick}
                      className={cn(
                        "relative w-full",
                        ratio > 0 ? "border-t border-dashed border-slate-200" : ""
                      )}
                    >
                      <span className="absolute -left-9 -top-2 w-8 text-right text-[10px] font-medium text-slate-400 tabular-nums">
                        %{tick}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="relative z-10 grid grid-cols-5 gap-3 sm:gap-5 h-full items-end">
                {top5Monthly.map((st, idx) => {
                  const val = st.perf1M ?? 0;
                  const barPct = Math.max(
                    8,
                    Math.min(96, (Math.max(0, val) / monthlyMaxScale) * 100)
                  );
                  return (
                    <Link
                      key={st.symbol}
                      href={`/varlik/${st.symbol}`}
                      title={`${st.symbol}: ${fmtPct(val, true, 1)} (1A)`}
                      className="group h-full flex flex-col justify-end items-center outline-none"
                    >
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${barPct}%` }}
                        transition={{
                          duration: 0.65,
                          delay: idx * 0.06,
                          ease: [0.22, 1, 0.36, 1]
                        }}
                        className={cn(
                          "relative w-full max-w-[46px] rounded-t-lg transition-all duration-200 shadow-xs group-hover:shadow-md group-hover:brightness-110",
                          idx < 3
                            ? "bg-gradient-to-t from-[#02041A] via-[#040989] to-[#2563EB]"
                            : "bg-gradient-to-t from-[#071B42] via-[#0E2B5D] to-[#3B82F6]"
                        )}
                      >
                        <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] font-bold text-[#0E1E38] group-hover:text-[#040989] tabular-nums whitespace-nowrap">
                          {fmtPct(val, true, 1)}
                        </span>
                      </motion.div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-5 gap-3 sm:gap-5 pl-9 pr-2 pt-2">
              {top5Monthly.map((st) => (
                <Link
                  key={`xlbl-${st.symbol}`}
                  href={`/varlik/${st.symbol}`}
                  className="text-center min-w-0 group"
                >
                  <p className="text-xs font-bold text-[#0E1E38] group-hover:text-[#040989] truncate">
                    {st.symbol}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5 tabular-nums">
                    {fmtPrice(st.price)}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* SAĞ (WIDGET 3): SEKTÖRÜN GÜNÜN ENLERİ (FİNAİ MENÜ LACİVERT GRADYANI) */}
        <div className="relative bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/15 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between h-[330px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-2.5">
            <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight">
              Sektörün Günün Enleri
            </h2>

            <div className="flex items-center gap-4 self-start sm:self-auto">
              <button
                onClick={() => setActiveTopTab("gainers")}
                className={cn(
                  "text-xs pb-1 transition-all flex items-center gap-1.5 border-b-2",
                  activeTopTab === "gainers"
                    ? "border-white text-white font-bold"
                    : "border-transparent text-slate-400 hover:text-slate-200 font-medium"
                )}
              >
                <TrendingUp
                  className={cn(
                    "w-3.5 h-3.5",
                    activeTopTab === "gainers" ? "text-emerald-400" : "text-slate-400"
                  )}
                />
                Yükselen
              </button>
              <button
                onClick={() => setActiveTopTab("losers")}
                className={cn(
                  "text-xs pb-1 transition-all flex items-center gap-1.5 border-b-2",
                  activeTopTab === "losers"
                    ? "border-white text-white font-bold"
                    : "border-transparent text-slate-400 hover:text-slate-200 font-medium"
                )}
              >
                <TrendingDown
                  className={cn(
                    "w-3.5 h-3.5",
                    activeTopTab === "losers" ? "text-rose-400" : "text-slate-400"
                  )}
                />
                Düşen
              </button>
              <button
                onClick={() => setActiveTopTab("volume")}
                className={cn(
                  "text-xs pb-1 transition-all flex items-center gap-1.5 border-b-2",
                  activeTopTab === "volume"
                    ? "border-white text-white font-bold"
                    : "border-transparent text-slate-400 hover:text-slate-200 font-medium"
                )}
              >
                <Flame
                  className={cn(
                    "w-3.5 h-3.5",
                    activeTopTab === "volume" ? "text-amber-400" : "text-slate-400"
                  )}
                />
                Hacim
              </button>
            </div>
          </div>

          <div className="relative z-10 flex-1 flex flex-col justify-between divide-y divide-white/10 pt-0.5">
            {activeTopList.map((st, idx) => {
              const chg = st.change1D ?? 0;
              const isPos = chg > 0;
              const isNeg = chg < 0;
              return (
                <Link
                  key={st.symbol}
                  href={`/varlik/${st.symbol}`}
                  className="flex items-center py-1.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.08] transition-all text-xs group"
                >
                  <div className="w-[44%] flex items-center gap-2.5 min-w-0 pr-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-400 group-hover:text-sky-300 w-5 shrink-0 text-center tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <StockLogo
                      symbol={st.symbol}
                      className="w-7 h-7 rounded-full ring-1 ring-white/20 shrink-0 bg-white"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-white text-xs leading-tight group-hover:text-sky-300 truncate">
                        {st.symbol}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate mt-0.5">
                        {st.name}
                      </p>
                    </div>
                  </div>

                  <div className="w-[19%] flex flex-col items-end pr-2 text-right tabular-nums">
                    <span className="font-semibold text-white text-xs">
                      {fmtPrice(st.price)}
                    </span>
                    <span className="text-[9px] text-slate-400">Fiyat</span>
                  </div>

                  <div className="w-[19%] flex flex-col items-end pr-2 text-right tabular-nums">
                    <span className="font-semibold text-slate-200 text-xs">
                      {fmtCompactTL(st.volumeTL)}
                    </span>
                    <span className="text-[9px] text-slate-400">Hacim</span>
                  </div>

                  <div className="w-[18%] flex flex-col items-end text-right tabular-nums">
                    <span
                      className={cn(
                        "font-bold text-xs sm:text-sm whitespace-nowrap",
                        isPos
                          ? "text-emerald-400"
                          : isNeg
                          ? "text-rose-400"
                          : "text-slate-300"
                      )}
                    >
                      {fmtPct(chg, true, 2)}
                    </span>
                    <span className="text-[9px] text-slate-400">Günlük</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 5. BİRLEŞİK SEKTÖR HİSSELERİ TABLOSU (KUTUSUZ + LACİVERT HOVER)       */}
      {/* ===================================================================== */}
      <section className="w-full pt-2">
        <div className="pb-3.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/60 self-start">
            <button
              onClick={() => setTableTab("live")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-150",
                tableTab === "live"
                  ? "bg-gradient-to-r from-[#02041A] to-[#040989] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0E1E38] hover:bg-white/60"
              )}
            >
              Canlı Fiyat & Getiri
            </button>
            <button
              onClick={() => setTableTab("valuation")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-150",
                tableTab === "valuation"
                  ? "bg-gradient-to-r from-[#02041A] to-[#040989] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0E1E38] hover:bg-white/60"
              )}
            >
              Değerleme & Çarpanlar
            </button>
            <button
              onClick={() => setTableTab("bilanco")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-150",
                tableTab === "bilanco"
                  ? "bg-gradient-to-r from-[#02041A] to-[#040989] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0E1E38] hover:bg-white/60"
              )}
            >
              Resmi Bilanço ({periodShort})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`${sector.name} içinde hisse ara...`}
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200/90 rounded-lg text-[#0E1E38] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#040989]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: CANLI FİYAT & GETİRİ */}
        {tableTab === "live" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-500 font-semibold">
                  <th className="text-left py-3 pl-2 pr-3">Hisse ({sortedLive.length})</th>
                  {(
                    [
                      ["price", "Fiyat"],
                      ["change1D", "1G"],
                      ["perf1W", "1H"],
                      ["perf1M", "1A"],
                      ["perfYTD", "YBB"],
                      ["perf1Y", "1Y"],
                      ["volumeTL", "Günlük Hacim"],
                      ["marketCap", "Piyasa Değeri"]
                    ] as Array<[LiveSortKey, string]>
                  ).map(([key, label]) => (
                    <th key={key} className="text-right py-3 px-3">
                      <button
                        onClick={() => toggleLiveSort(key)}
                        className="inline-flex items-center gap-1 hover:text-[#0E1E38]"
                      >
                        {label}
                        {renderSortIcon(liveSortKey === key, liveSortDir)}
                      </button>
                    </th>
                  ))}
                  <th className="text-right py-3 pl-3 pr-2">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {sortedLive.map((st) => (
                  <tr
                    key={st.symbol}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] group"
                  >
                    <td className="py-2.5 pl-2 pr-3 rounded-l-lg">
                      <Link href={`/varlik/${st.symbol}`} className="flex items-center gap-2.5 min-w-0">
                        <StockLogo symbol={st.symbol} className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                        <div className="min-w-0">
                          <p className="font-bold text-[#0E1E38] group-hover:text-white leading-tight">
                            {st.symbol}
                          </p>
                          <p className="text-[10px] text-slate-400 group-hover:text-blue-200/80 truncate max-w-[200px]">
                            {st.name}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#0E1E38] group-hover:text-white tabular-nums">
                      {fmtPrice(st.price)}
                    </td>
                    {(
                      [st.change1D, st.perf1W, st.perf1M, st.perfYTD, st.perf1Y] as Array<
                        number | null
                      >
                    ).map((val, i) => (
                      <td
                        key={i}
                        className={cn(
                          "py-2.5 px-3 text-right font-semibold tabular-nums",
                          val !== null && val > 0
                            ? "text-emerald-600 group-hover:text-emerald-300"
                            : val !== null && val < 0
                            ? "text-rose-600 group-hover:text-rose-300"
                            : "text-slate-400 group-hover:text-slate-300"
                        )}
                      >
                        {fmtPct(val, true, i === 0 ? 2 : 1)}
                      </td>
                    ))}
                    <td className="py-2.5 px-3 text-right text-slate-600 group-hover:text-slate-200 tabular-nums">
                      {fmtCompactTL(st.volumeTL)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0E1E38] group-hover:text-white tabular-nums">
                      {fmtCompactTL(st.marketCap)}
                    </td>
                    <td className="py-2.5 pl-3 pr-2 rounded-r-lg text-right">
                      <Link
                        href={`/varlik/${st.symbol}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-white"
                      >
                        İncele
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 2: DEĞERLEME & ÇARPANLAR */}
        {tableTab === "valuation" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-500 font-semibold">
                  <th className="text-left py-3 pl-2 pr-3">Hisse ({sortedVal.length})</th>
                  {(
                    [
                      ["marketCap", "Piyasa Değeri"],
                      ["pe", "F/K"],
                      ["pb", "PD/DD"],
                      ["evEbitda", "FD/FAVÖK"],
                      ["roe", "ROE"],
                      ["netMargin", "Net Marj"],
                      ["dividendYield", "Temettü"],
                      ["foreignRatio", "Yabancı %"]
                    ] as Array<[ValSortKey, string]>
                  ).map(([key, label]) => (
                    <th key={key} className="text-right py-3 px-3">
                      <button
                        onClick={() => toggleValSort(key)}
                        className="inline-flex items-center gap-1 hover:text-[#0E1E38]"
                      >
                        {label}
                        {renderSortIcon(valSortKey === key, valSortDir)}
                      </button>
                    </th>
                  ))}
                  <th className="text-right py-3 pl-3 pr-2">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {sortedVal.map((st) => (
                  <tr
                    key={st.symbol}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] group"
                  >
                    <td className="py-2.5 pl-2 pr-3 rounded-l-lg">
                      <Link href={`/varlik/${st.symbol}`} className="flex items-center gap-2.5 min-w-0">
                        <StockLogo symbol={st.symbol} className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                        <div className="min-w-0">
                          <p className="font-bold text-[#0E1E38] group-hover:text-white leading-tight">
                            {st.symbol}
                          </p>
                          <p className="text-[10px] text-slate-400 group-hover:text-blue-200/80 truncate max-w-[200px]">
                            {st.name}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0E1E38] group-hover:text-white tabular-nums">
                      {fmtCompactTL(st.marketCap)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-700 group-hover:text-white tabular-nums">
                      {fmtMult(st.pe)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-slate-700 group-hover:text-white tabular-nums">
                      {fmtMult(st.pb)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-600 group-hover:text-slate-200 tabular-nums">
                      {fmtMult(st.evEbitda)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-semibold tabular-nums",
                        st.roe !== null && st.roe > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : st.roe !== null && st.roe < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(st.roe, false, 1)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-medium tabular-nums",
                        st.netMargin !== null && st.netMargin > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : st.netMargin !== null && st.netMargin < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(st.netMargin, false, 1)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0E1E38] group-hover:text-white tabular-nums">
                      {fmtPct(st.dividendYield, false, 1)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-blue-700 group-hover:text-sky-300 tabular-nums">
                      {fmtPct(st.foreignRatio, false, 1)}
                    </td>
                    <td className="py-2.5 pl-3 pr-2 rounded-r-lg text-right">
                      <Link
                        href={`/varlik/${st.symbol}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-white"
                      >
                        İncele
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: RESMİ BİLANÇO */}
        {tableTab === "bilanco" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-500 font-semibold">
                  <th className="text-left py-3 pl-2 pr-3">Hisse ({sortedBilanco.length})</th>
                  {(
                    [
                      ["netProfit", "Net Dönem Kârı"],
                      ["revenue", "Satış / Gelir"],
                      ["equity", "Özkaynaklar"],
                      ["revenueGrowth", "Ciro Büyüme (YoY)"],
                      ["netIncomeGrowth", "Net Kâr Büyüme"]
                    ] as Array<[BilancoSortKey, string]>
                  ).map(([key, label]) => (
                    <th key={key} className="text-right py-3 px-3">
                      <button
                        onClick={() => toggleBilancoSort(key)}
                        className="inline-flex items-center gap-1 hover:text-[#0E1E38]"
                      >
                        {label}
                        {renderSortIcon(bilancoSortKey === key, bilancoSortDir)}
                      </button>
                    </th>
                  ))}
                  <th className="text-right py-3 pl-3 pr-2">Bilanço</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {sortedBilanco.map((st) => (
                  <tr
                    key={st.symbol}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] group"
                  >
                    <td className="py-2.5 pl-2 pr-3 rounded-l-lg">
                      <Link href={`/varlik/${st.symbol}/bilanco`} className="flex items-center gap-2.5 min-w-0">
                        <StockLogo symbol={st.symbol} className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                        <div className="min-w-0">
                          <p className="font-bold text-[#0E1E38] group-hover:text-white leading-tight">
                            {st.symbol}
                          </p>
                          <p className="text-[10px] text-slate-400 group-hover:text-blue-200/80 truncate max-w-[200px]">
                            {st.name}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-bold tabular-nums",
                        st.netProfit !== null && st.netProfit > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : st.netProfit !== null && st.netProfit < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtCompactTL(st.netProfit)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-slate-700 group-hover:text-white tabular-nums">
                      {fmtCompactTL(st.revenue)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0E1E38] group-hover:text-white tabular-nums">
                      {fmtCompactTL(st.equity)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-semibold tabular-nums",
                        st.revenueGrowth !== null && st.revenueGrowth > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : st.revenueGrowth !== null && st.revenueGrowth < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(st.revenueGrowth, true, 1)}
                    </td>
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right font-semibold tabular-nums",
                        st.netIncomeGrowth !== null && st.netIncomeGrowth > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : st.netIncomeGrowth !== null && st.netIncomeGrowth < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(st.netIncomeGrowth, true, 1)}
                    </td>
                    <td className="py-2.5 pl-3 pr-2 rounded-r-lg text-right">
                      <Link
                        href={`/varlik/${st.symbol}/bilanco`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-white"
                      >
                        Tablo
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 6. SEKTÖRÜN EN UCUZ & EN KÂRLI HİSSELERİ (3 SÜTUNLU KUTUSUZ BANT)     */}
      {/* ===================================================================== */}
      <section className="pt-4 border-t border-slate-200/80">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-[#040989]" />
          <h2 className="text-sm sm:text-base font-bold text-[#0E1E38]">
            {sector.name} • En Ucuz & En Kârlı Hisseler
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:divide-x lg:divide-slate-200/80">
          {/* En Düşük F/K */}
          <div className="space-y-2 lg:pr-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              En Düşük F/K (İlk 5)
            </p>
            {cheapestPE.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">Pozitif F/K verisi bulunamadı.</p>
            ) : (
              <div className="divide-y divide-slate-200/60">
                {cheapestPE.map((st, idx) => (
                  <Link
                    key={st.symbol}
                    href={`/varlik/${st.symbol}`}
                    className="flex items-center justify-between py-2 hover:text-[#040989] text-xs group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-slate-400 w-4">{idx + 1}.</span>
                      <span className="font-bold text-[#0E1E38] group-hover:text-[#040989]">
                        {st.symbol}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[140px]">
                        {st.name}
                      </span>
                    </div>
                    <span className="font-bold text-[#0E1E38] tabular-nums shrink-0">
                      {fmtMult(st.pe)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* En Düşük PD/DD */}
          <div className="space-y-2 lg:px-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              En Düşük PD/DD (İlk 5)
            </p>
            {cheapestPB.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">Pozitif PD/DD verisi bulunamadı.</p>
            ) : (
              <div className="divide-y divide-slate-200/60">
                {cheapestPB.map((st, idx) => (
                  <Link
                    key={st.symbol}
                    href={`/varlik/${st.symbol}`}
                    className="flex items-center justify-between py-2 hover:text-[#040989] text-xs group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-slate-400 w-4">{idx + 1}.</span>
                      <span className="font-bold text-[#0E1E38] group-hover:text-[#040989]">
                        {st.symbol}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[140px]">
                        {st.name}
                      </span>
                    </div>
                    <span className="font-bold text-[#0E1E38] tabular-nums shrink-0">
                      {fmtMult(st.pb)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* En Yüksek ROE */}
          <div className="space-y-2 lg:pl-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              En Yüksek Özsermaye Kârlılığı (ROE)
            </p>
            {highestROE.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">ROE verisi bulunamadı.</p>
            ) : (
              <div className="divide-y divide-slate-200/60">
                {highestROE.map((st, idx) => (
                  <Link
                    key={st.symbol}
                    href={`/varlik/${st.symbol}`}
                    className="flex items-center justify-between py-2 hover:text-[#040989] text-xs group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-slate-400 w-4">{idx + 1}.</span>
                      <span className="font-bold text-[#0E1E38] group-hover:text-[#040989]">
                        {st.symbol}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[140px]">
                        {st.name}
                      </span>
                    </div>
                    <span className="font-bold text-emerald-600 tabular-nums shrink-0">
                      {fmtPct(st.roe, false, 1)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 7 & 8. 2 HİSSE BİREBİR KIYASLA (LACİVERT) & TEMETTÜ / YABANCI PAYI    */}
      {/* ===================================================================== */}
      <section className="pt-4 border-t border-slate-200/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* SOL (WIDGET 8): SEKTÖR İÇİ 2 HİSSEYİ BİREBİR KIYASLA (LACİVERT GRADYAN) */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#0E1E38]" />
                <h2 className="text-sm sm:text-base font-bold text-[#0E1E38]">
                  İki Hisseyi Birebir Kıyasla
                </h2>
              </div>

              {stocks.length >= 2 && (
                <div className="flex items-center gap-2">
                  <select
                    value={stockASym}
                    onChange={(e) => setStockASym(e.target.value)}
                    className="text-xs font-bold text-[#0E1E38] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#040989]"
                  >
                    {stocks.map((s) => (
                      <option key={s.symbol} value={s.symbol}>
                        {s.symbol}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] font-bold text-slate-400">vs</span>
                  <select
                    value={stockBSym}
                    onChange={(e) => setStockBSym(e.target.value)}
                    className="text-xs font-bold text-[#0E1E38] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#040989]"
                  >
                    {stocks.map((s) => (
                      <option key={s.symbol} value={s.symbol}>
                        {s.symbol}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {stockA && stockB ? (
              <div className="relative overflow-x-auto rounded-2xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white shadow-lg border border-white/15">
                <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />
                <table className="relative z-10 w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/15 text-slate-300">
                      <th className="text-left py-3 px-4 font-semibold">Metrik</th>
                      <th className="text-right py-3 px-4 font-bold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-sky-400" />
                          {stockA.symbol}
                        </span>
                      </th>
                      <th className="text-right py-3 px-4 font-bold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          {stockB.symbol}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {compareRows.map((row) => {
                      const aWins =
                        row.aNum !== null &&
                        row.bNum !== null &&
                        (row.lowerIsBetter ? row.aNum < row.bNum : row.aNum > row.bNum);
                      const bWins =
                        row.aNum !== null &&
                        row.bNum !== null &&
                        (row.lowerIsBetter ? row.bNum < row.aNum : row.bNum > row.aNum);
                      return (
                        <tr key={row.label} className="hover:bg-white/[0.05]">
                          <td className="py-2.5 px-4 text-slate-300 font-medium">
                            {row.label}
                          </td>
                          <td
                            className={cn(
                              "py-2.5 px-4 text-right tabular-nums",
                              aWins ? "font-bold text-white" : "font-medium text-slate-400"
                            )}
                          >
                            {row.aVal}
                          </td>
                          <td
                            className={cn(
                              "py-2.5 px-4 text-right tabular-nums",
                              bWins ? "font-bold text-white" : "font-medium text-slate-400"
                            )}
                          >
                            {row.bVal}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Kıyaslama için en az 2 hisse gereklidir.</p>
            )}
          </div>

          {/* SAĞ (WIDGET 7): TEMETTÜ VERİMİ & YABANCI YATIRIMCI PAYI (KUTUSUZ) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Temettü Liderleri */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#040989]" />
                  <h2 className="text-sm font-bold text-[#0E1E38]">
                    Temettü Verimi Liderleri
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  Sektör Ort: {fmtPct(sector.avgDividendYield, false, 1)}
                </span>
              </div>

              {dividendLeaders.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Bu sektörde güncel temettü verimi kaydı bulunmuyor.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/60">
                  {dividendLeaders.map((st, idx) => (
                    <Link
                      key={st.symbol}
                      href={`/varlik/${st.symbol}`}
                      className="flex items-center justify-between py-2.5 text-xs group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] text-slate-400 w-4">
                          {idx + 1}.
                        </span>
                        <StockLogo symbol={st.symbol} className="w-6 h-6 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                        <div className="min-w-0">
                          <span className="font-bold text-[#0E1E38] group-hover:text-[#040989]">
                            {st.symbol}
                          </span>
                          <span className="text-[10px] text-slate-400 ml-2 truncate">
                            {fmtPrice(st.price)}
                          </span>
                        </div>
                      </div>
                      <span className="font-bold text-emerald-600 tabular-nums shrink-0">
                        {fmtPct(st.dividendYield, false, 2)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Yabancı Yatırımcı Payı Liderleri */}
            <div className="pt-4 border-t border-slate-200/80">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#040989]" />
                  <h2 className="text-sm font-bold text-[#0E1E38]">
                    Yabancı Yatırımcı Payı Liderleri
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  Sektör Ort: {fmtPct(sector.avgForeignRatio, false, 1)}
                </span>
              </div>

              {foreignLeaders.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Bu sektör için İş Yatırım yabancı payı verisi henüz arşivlenmedi.
                </p>
              ) : (
                <div className="divide-y divide-slate-200/60">
                  {foreignLeaders.map((st, idx) => (
                    <Link
                      key={st.symbol}
                      href={`/varlik/${st.symbol}`}
                      className="flex items-center justify-between py-2.5 text-xs group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[11px] text-slate-400 w-4">
                          {idx + 1}.
                        </span>
                        <StockLogo symbol={st.symbol} className="w-6 h-6 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                        <span className="font-bold text-[#0E1E38] group-hover:text-[#040989]">
                          {st.symbol}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <div className="w-20 h-1.5 rounded-full bg-slate-200 overflow-hidden hidden sm:block">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#02041A] to-[#040989]"
                            style={{ width: `${Math.min(100, st.foreignRatio ?? 0)}%` }}
                          />
                        </div>
                        <span className="font-bold text-[#040989] w-12 text-right">
                          {fmtPct(st.foreignRatio, false, 1)}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
