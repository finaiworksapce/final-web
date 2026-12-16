"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  BarChart3,
  Coins,
  Compass,
  Crosshair,
  Flame,
  Globe,
  Layers,
  PieChart,
  Scale,
  Shield,
  TrendingDown,
  TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import StockLogo from "@/components/StockLogo";
import type {
  AllSectorsResponse,
  SectorAggregateItem
} from "@/lib/services/all-sectors.service";

interface SektorlerDashboardClientProps {
  initialData: AllSectorsResponse;
}

type SectionFilter = "all" | "pulse" | "valuation" | "bilanco" | "rotation";
type HeatTimeframe = "change1D" | "perf1W" | "perf1M" | "perfYTD" | "perf1Y";
type ReturnSortKey = "change1D" | "perf1W" | "perf1M" | "perf3M" | "perfYTD" | "perf1Y";
type RatioSortKey =
  | "totalMarketCap"
  | "avgPE"
  | "avgPB"
  | "avgEvEbitda"
  | "avgROE"
  | "avgNetMargin"
  | "avgCurrentRatio"
  | "avgNetDebtToEbitda";

const DONUT_COLORS = [
  "#0E1E38",
  "#1D4ED8",
  "#0284C7",
  "#0D9488",
  "#4F46E5",
  "#D97706",
  "#64748B",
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
  return `${val.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}x`;
}

function heatTileBg(val: number | null): string {
  if (val === null) return "bg-slate-700 text-white";
  if (val >= 4) return "bg-emerald-600 text-white";
  if (val >= 1.5) return "bg-emerald-500 text-white";
  if (val > 0.1) return "bg-emerald-500/80 text-white";
  if (val <= -4) return "bg-rose-600 text-white";
  if (val <= -1.5) return "bg-rose-500 text-white";
  if (val < -0.1) return "bg-rose-500/80 text-white";
  return "bg-slate-600 text-white";
}

export default function SektorlerDashboardClient({
  initialData
}: SektorlerDashboardClientProps) {
  const sectors = initialData.sectors;

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>("all");
  const [heatTf, setHeatTf] = useState<HeatTimeframe>("change1D");

  // Widget 5: Multi-timeframe return table sorting
  const [retSortKey, setRetSortKey] = useState<ReturnSortKey>("change1D");
  const [retSortDir, setRetSortDir] = useState<"asc" | "desc">("desc");

  // Widget 6: Master ratios table sorting
  const [ratioSortKey, setRatioSortKey] = useState<RatioSortKey>("totalMarketCap");
  const [ratioSortDir, setRatioSortDir] = useState<"asc" | "desc">("desc");

  // Widget 7: Cheapest sectors toggle
  const [cheapMetric, setCheapMetric] = useState<"avgPE" | "avgPB">("avgPE");

  // Widget 8: Scatter axis & hover
  const [scatterX, setScatterX] = useState<"avgPB" | "avgPE">("avgPB");
  const [hoveredScatter, setHoveredScatter] = useState<{
    sector: SectorAggregateItem;
    xPct: number;
    yPct: number;
  } | null>(null);

  // Widget 10: Bilanco growth toggle
  const [growthMetric, setGrowthMetric] = useState<"avgRevenueGrowth" | "avgNetIncomeGrowth">(
    "avgRevenueGrowth"
  );

  // Widget 17: 1v1 Sector Comparison
  const [sectorASlug, setSectorASlug] = useState<string>(sectors[0]?.slug || "banka");
  const [sectorBSlug, setSectorBSlug] = useState<string>(sectors[1]?.slug || "holding");

  // Widget 18: Rotation radar hover
  const [hoveredRot, setHoveredRot] = useState<{
    sector: SectorAggregateItem;
    xPct: number;
    yPct: number;
  } | null>(null);

  // Widget 2: Top 3 Gainers & Losers
  const { topGainers, topLosers } = useMemo(() => {
    const valid = sectors.filter((s) => s.change1D !== null);
    const desc = [...valid].sort((a, b) => (b.change1D as number) - (a.change1D as number));
    return {
      topGainers: desc.slice(0, 3),
      topLosers: [...desc].reverse().slice(0, 3)
    };
  }, [sectors]);

  // Widget 3: Top volume sectors
  const volumeLeaders = useMemo(
    () => [...sectors].sort((a, b) => b.totalVolumeTL - a.totalVolumeTL).slice(0, 10),
    [sectors]
  );

  // Widget 4: Breadth list
  const breadthSectors = useMemo(
    () => [...sectors].sort((a, b) => b.stockCount - a.stockCount).slice(0, 10),
    [sectors]
  );

  // Widget 5: Sorted returns matrix
  const sortedReturnRows = useMemo(() => {
    return [...sectors].sort((a, b) => {
      const av = a[retSortKey];
      const bv = b[retSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return retSortDir === "asc" ? av - bv : bv - av;
    });
  }, [sectors, retSortKey, retSortDir]);

  // Widget 6: Sorted master valuation table
  const sortedRatioRows = useMemo(() => {
    return [...sectors].sort((a, b) => {
      const av = a[ratioSortKey];
      const bv = b[ratioSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return ratioSortDir === "asc" ? av - bv : bv - av;
    });
  }, [sectors, ratioSortKey, ratioSortDir]);

  // Widget 7: Cheapest sectors
  const cheapestSectors = useMemo(() => {
    return [...sectors]
      .filter((s) => s[cheapMetric] !== null && (s[cheapMetric] as number) > 0)
      .sort((a, b) => (a[cheapMetric] as number) - (b[cheapMetric] as number))
      .slice(0, 6);
  }, [sectors, cheapMetric]);

  // Widget 8: Valuation vs ROE scatter
  const scatterModel = useMemo(() => {
    const pts = sectors.filter(
      (s) =>
        s[scatterX] !== null &&
        (s[scatterX] as number) > 0 &&
        s.avgROE !== null &&
        Number.isFinite(s.avgROE)
    );
    if (pts.length < 3) return null;
    const xs = pts.map((s) => s[scatterX] as number);
    const ys = pts.map((s) => s.avgROE as number);
    const minX = Math.max(0, Math.min(...xs) * 0.85);
    const maxX = Math.max(...xs) * 1.1;
    const minY = Math.min(...ys) - 5;
    const maxY = Math.max(...ys) + 5;
    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const medX = [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    const medY = [...ys].sort((a, b) => a - b)[Math.floor(ys.length / 2)];
    const toX = (v: number) => Math.max(5, Math.min(95, 6 + ((v - minX) / spanX) * 88));
    const toY = (v: number) => Math.max(6, Math.min(94, 8 + ((maxY - v) / spanY) * 84));
    return {
      points: pts.map((s) => ({
        sector: s,
        xPct: toX(s[scatterX] as number),
        yPct: toY(s.avgROE as number)
      })),
      medX,
      medY,
      medXPct: toX(medX),
      medYPct: toY(medY)
    };
  }, [sectors, scatterX]);

  // Widget 9: BIST Market Cap Donut
  const mcapDonut = useMemo(() => {
    const top7 = sectors.slice(0, 7);
    const othersShare = sectors.slice(7).reduce((s, x) => s + x.marketCapSharePct, 0);
    const items = [
      ...top7.map((s) => ({ name: s.name, slug: s.slug, share: s.marketCapSharePct, mcap: s.totalMarketCap })),
      ...(othersShare > 0.1
        ? [{ name: "Diğer Sektörler", slug: "", share: othersShare, mcap: 0 }]
        : [])
    ];
    const r = 68;
    const c = 2 * Math.PI * r;
    let offset = 0;
    return items.map((it, idx) => {
      const len = (it.share / 100) * c;
      const sliceOffset = offset;
      offset += len;
      return { ...it, color: DONUT_COLORS[idx % DONUT_COLORS.length], len, c, sliceOffset };
    });
  }, [sectors]);

  // Widget 10: Growth leaders
  const growthLeaders = useMemo(() => {
    return [...sectors]
      .filter((s) => s[growthMetric] !== null)
      .sort((a, b) => (b[growthMetric] as number) - (a[growthMetric] as number))
      .slice(0, 8);
  }, [sectors, growthMetric]);

  // Widget 11: Margins
  const marginSectors = useMemo(
    () =>
      [...sectors]
        .filter((s) => s.avgNetMargin !== null)
        .sort((a, b) => (b.avgNetMargin as number) - (a.avgNetMargin as number))
        .slice(0, 8),
    [sectors]
  );

  // Widget 12: Debt / Cash health
  const debtSectors = useMemo(
    () =>
      [...sectors]
        .filter((s) => s.avgNetDebtToEbitda !== null)
        .sort((a, b) => (a.avgNetDebtToEbitda as number) - (b.avgNetDebtToEbitda as number))
        .slice(0, 8),
    [sectors]
  );

  // Widget 13: Profitable company ratio
  const profitBreadth = useMemo(
    () =>
      [...sectors]
        .filter((s) => s.profitablePct !== null)
        .sort((a, b) => (b.profitablePct as number) - (a.profitablePct as number))
        .slice(0, 10),
    [sectors]
  );

  // Widget 14: Bilanco season progress
  const bilancoProgress = useMemo(
    () =>
      [...sectors]
        .filter((s) => s.bilancoTotalCount > 0)
        .sort((a, b) => (b.reportedLatestPct ?? 0) - (a.reportedLatestPct ?? 0))
        .slice(0, 10),
    [sectors]
  );

  // Widget 15: Dividend leaders
  const dividendLeaders = useMemo(
    () =>
      [...sectors]
        .filter((s) => s.avgDividendYield !== null)
        .sort((a, b) => (b.avgDividendYield as number) - (a.avgDividendYield as number))
        .slice(0, 6),
    [sectors]
  );

  // Widget 16: Foreign investor ownership leaders
  const foreignLeaders = useMemo(
    () =>
      [...sectors]
        .filter((s) => s.avgForeignRatio !== null)
        .sort((a, b) => (b.avgForeignRatio as number) - (a.avgForeignRatio as number))
        .slice(0, 6),
    [sectors]
  );

  // Widget 20: Volatility / Defensive profile
  const volatilityRanked = useMemo(
    () =>
      [...sectors]
        .filter((s) => s.avgVolatility !== null)
        .sort((a, b) => (a.avgVolatility as number) - (b.avgVolatility as number))
        .slice(0, 6),
    [sectors]
  );

  // Widget 17: Selected 1v1 sectors
  const sectorA = sectors.find((s) => s.slug === sectorASlug) || sectors[0];
  const sectorB = sectors.find((s) => s.slug === sectorBSlug) || sectors[1] || sectors[0];

  // Widget 18: Rotation Radar (1Y X vs 1M Y)
  const rotationModel = useMemo(() => {
    const pts = sectors.filter((s) => s.perf1Y !== null && s.perf1M !== null);
    if (pts.length < 3) return null;
    const xs = pts.map((s) => s.perf1Y as number);
    const ys = pts.map((s) => s.perf1M as number);
    const minX = Math.min(...xs, -10) - 5;
    const maxX = Math.max(...xs, 10) + 5;
    const minY = Math.min(...ys, -5) - 3;
    const maxY = Math.max(...ys, 5) + 3;
    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const toX = (v: number) => Math.max(5, Math.min(95, 6 + ((v - minX) / spanX) * 88));
    const toY = (v: number) => Math.max(6, Math.min(94, 8 + ((maxY - v) / spanY) * 84));
    return {
      points: pts.map((s) => ({
        sector: s,
        xPct: toX(s.perf1Y as number),
        yPct: toY(s.perf1M as number)
      })),
      zeroXPct: toX(0),
      zeroYPct: toY(0)
    };
  }, [sectors]);

  const showPulse = sectionFilter === "all" || sectionFilter === "pulse";
  const showVal = sectionFilter === "all" || sectionFilter === "valuation";
  const showBil = sectionFilter === "all" || sectionFilter === "bilanco";
  const showRot = sectionFilter === "all" || sectionFilter === "rotation";

  const handleRetSort = (k: ReturnSortKey) => {
    if (retSortKey === k) setRetSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setRetSortKey(k);
      setRetSortDir("desc");
    }
  };

  const handleRatioSort = (k: RatioSortKey) => {
    if (ratioSortKey === k) setRatioSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setRatioSortKey(k);
      const ascDefault = k === "avgPE" || k === "avgPB" || k === "avgEvEbitda" || k === "avgNetDebtToEbitda";
      setRatioSortDir(ascDefault ? "asc" : "desc");
    }
  };

  const sortIcon = (active: boolean, dir: "asc" | "desc") =>
    !active ? (
      <ArrowUpDown className="w-3 h-3 opacity-40" />
    ) : dir === "asc" ? (
      <ArrowUp className="w-3 h-3 text-[#0E1E38]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#0E1E38]" />
    );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* ===================================================================== */}
      {/* ÜST #0E1E38 LACİVERT SEKTÖR KOMUTA & KAZANAN/KAYBEDEN ŞERİDİ (W2)     */}
      {/* ===================================================================== */}
      <section className="bg-[#0E1E38] text-white rounded-3xl p-6 shadow-2xl border border-blue-900 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-medium text-white tracking-tight">
                Borsa İstanbul Sektör Analizi
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-blue-200/80 mt-0.5 tabular-nums">
                <span>{initialData.totalSectors} BIST Sektörü</span>
                <span>•</span>
                <span>{initialData.totalStocks} Hisse</span>
                <span>•</span>
                <span>Toplam PD: <strong className="text-white">{fmtCompactTL(initialData.totalBistMarketCap)}</strong></span>
                <span>•</span>
                <span>Günlük Hacim: <strong className="text-white">{fmtCompactTL(initialData.totalBistVolumeTL)}</strong></span>
              </div>
            </div>
          </div>

          {/* BÖLÜM FİLTRE PİLLERİ */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                { id: "all", label: "Tümü (20 Modül)" },
                { id: "pulse", label: "Piyasa Nabzı" },
                { id: "valuation", label: "Değerleme" },
                { id: "bilanco", label: "Bilanço & Sağlık" },
                { id: "rotation", label: "Temettü & Rotasyon" }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionFilter(tab.id)}
                className={cn(
                  "px-3 py-1.5 rounded-xl transition-colors cursor-pointer",
                  sectionFilter === tab.id
                    ? "bg-white text-[#0E1E38] font-semibold"
                    : "bg-white/10 text-blue-100 hover:bg-white/20"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* WIDGET 2: GÜNÜN KAZANAN & KAYBEDEN SEKTÖRLERİ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/15 pt-1">
          <div className="pb-4 lg:pb-0 lg:pr-6 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Günün En Çok Yükselen Sektörleri</span>
            </div>
            <div className="space-y-1.5 tabular-nums">
              {topGainers.map((s) => (
                <Link
                  key={s.slug}
                  href={`/varlik/sektor/${s.slug}`}
                  className="flex items-center justify-between py-1.5 px-2 -mx-2 rounded-xl hover:bg-white/10 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-white truncate">{s.name}</span>
                    {s.topGainer && (
                      <span className="text-[11px] text-blue-200/80 shrink-0">
                        Lider: {s.topGainer.symbol} ({fmtPct(s.topGainer.change1D, true)})
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-emerald-300 shrink-0">
                    {fmtPct(s.change1D, true, 2)}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-4 lg:pt-0 lg:pl-6 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-300 uppercase tracking-wider">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Günün En Çok Düşen Sektörleri</span>
            </div>
            <div className="space-y-1.5 tabular-nums">
              {topLosers.map((s) => (
                <Link
                  key={s.slug}
                  href={`/varlik/sektor/${s.slug}`}
                  className="flex items-center justify-between py-1.5 px-2 -mx-2 rounded-xl hover:bg-white/10 transition-colors text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-white truncate">{s.name}</span>
                    {s.topLoser && (
                      <span className="text-[11px] text-blue-200/80 shrink-0">
                        En zayıf: {s.topLoser.symbol} ({fmtPct(s.topLoser.change1D, true)})
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-rose-300 shrink-0">
                    {fmtPct(s.change1D, true, 2)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BÖLÜM 1: PİYASA NABZI & PERFORMANS (WIDGET 1, 3, 4, 5)                */}
      {/* ===================================================================== */}
      {showPulse && (
        <div className="space-y-6">
          {/* WIDGET 1: SEKTÖR ISI HARİTASI (TREEMAP) */}
          <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <h2 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white">
                  Sektör Isı Haritası
                </h2>
              </div>

              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 text-xs">
                {(
                  [
                    { id: "change1D", label: "1G" },
                    { id: "perf1W", label: "1H" },
                    { id: "perf1M", label: "1A" },
                    { id: "perfYTD", label: "YBB" },
                    { id: "perf1Y", label: "1Y" }
                  ] as const
                ).map((tf) => (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => setHeatTf(tf.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg transition-colors cursor-pointer",
                      heatTf === tf.id
                        ? "bg-[#0E1E38] text-white font-semibold"
                        : "text-slate-600 dark:text-slate-300 hover:text-[#0E1E38]"
                    )}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 tabular-nums">
              {sectors.map((s, idx) => {
                const val = s[heatTf];
                const isLarge = idx < 4;
                return (
                  <Link
                    key={s.slug}
                    href={`/varlik/sektor/${s.slug}`}
                    className={cn(
                      "rounded-2xl p-3.5 flex flex-col justify-between transition-transform hover:scale-[1.015] shadow-sm min-h-[88px]",
                      heatTileBg(val),
                      isLarge && "sm:col-span-2 min-h-[104px]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs sm:text-sm font-semibold leading-tight">
                        {s.name}
                      </span>
                      <span className="text-[10px] opacity-80 shrink-0">{s.stockCount} hisse</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 pt-2">
                      <span className={cn("font-semibold", isLarge ? "text-xl" : "text-base")}>
                        {fmtPct(val, true, 2)}
                      </span>
                      <span className="text-[10px] opacity-85">{fmtCompactTL(s.totalMarketCap)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* WIDGET 3 & 4: HACİM / PARA AKIŞI & GENİŞLİK GÖSTERGESİ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* WIDGET 3: SEKTÖREL HACİM / PARA AKIŞI */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <BarChart3 className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                  Sektörel İşlem Hacmi & Para Akışı
                </h3>
              </div>

              <div className="space-y-3 tabular-nums">
                {volumeLeaders.map((s) => {
                  const maxVol = volumeLeaders[0]?.totalVolumeTL || 1;
                  const pctBar = Math.max(4, Math.round((s.totalVolumeTL / maxVol) * 100));
                  return (
                    <Link
                      key={s.slug}
                      href={`/varlik/sektor/${s.slug}`}
                      className="block space-y-1 group"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#0E1E38] dark:text-slate-100 group-hover:text-blue-600">
                          {s.name}
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          <strong className="text-[#0E1E38] dark:text-white">
                            {fmtCompactTL(s.totalVolumeTL)}
                          </strong>{" "}
                          <span className="text-slate-400">({fmtPct(s.volumeSharePct)})</span>
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${pctBar}%` }}
                          className="h-full rounded-full bg-[#0E1E38] dark:bg-blue-400"
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* WIDGET 4: SEKTÖR GENİŞLİK GÖSTERGESİ (YÜKSELEN / DÜŞEN) */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                  <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                    Sektör Genişliği (Yükselen / Düşen)
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">Hisse bazlı günlük dağılım</span>
              </div>

              <div className="space-y-3 tabular-nums">
                {breadthSectors.map((s) => {
                  const total = Math.max(1, s.advancingCount + s.decliningCount + s.unchangedCount);
                  const upPct = (s.advancingCount / total) * 100;
                  const downPct = (s.decliningCount / total) * 100;
                  return (
                    <Link
                      key={s.slug}
                      href={`/varlik/sektor/${s.slug}`}
                      className="block space-y-1 group"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#0E1E38] dark:text-slate-100 group-hover:text-blue-600">
                          {s.name}
                        </span>
                        <span className="text-[11px]">
                          <strong className="text-emerald-600">{s.advancingCount}↑</strong>
                          <span className="text-slate-300 mx-1.5">/</span>
                          <strong className="text-rose-600">{s.decliningCount}↓</strong>
                        </span>
                      </div>
                      <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden flex">
                        <div style={{ width: `${upPct}%` }} className="bg-emerald-500 h-full" />
                        <div style={{ width: `${downPct}%` }} className="bg-rose-500 h-full ml-auto" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>

          {/* WIDGET 5: ÇOKLU ZAMAN DİLİMİ GETİRİ MATRİSİ */}
          <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white">
                Çoklu Zaman Dilimi Sektör Getiri Matrisi
              </h3>
              <span className="text-xs text-slate-400">Piyasa değeri ağırlıklı getiri</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-[#0F1936] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Sektör</th>
                    {(
                      [
                        { k: "change1D", label: "1 Gün" },
                        { k: "perf1W", label: "1 Hafta" },
                        { k: "perf1M", label: "1 Ay" },
                        { k: "perf3M", label: "3 Ay" },
                        { k: "perfYTD", label: "YBB" },
                        { k: "perf1Y", label: "1 Yıl" }
                      ] as const
                    ).map((col) => (
                      <th key={col.k} className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRetSort(col.k)}
                          className="inline-flex items-center gap-1 hover:text-[#0E1E38] cursor-pointer"
                        >
                          <span>{col.label}</span>
                          {sortIcon(retSortKey === col.k, retSortDir)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {sortedReturnRows.map((s) => (
                    <tr key={s.slug} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-medium text-[#0E1E38] dark:text-white">
                        <Link
                          href={`/varlik/sektor/${s.slug}`}
                          className="hover:text-blue-600 inline-flex items-center gap-1"
                        >
                          <span>{s.name}</span>
                          <span className="text-[10px] text-slate-400 font-normal">({s.stockCount})</span>
                        </Link>
                      </td>
                      {(["change1D", "perf1W", "perf1M", "perf3M", "perfYTD", "perf1Y"] as const).map(
                        (k) => {
                          const v = s[k];
                          return (
                            <td
                              key={k}
                              className={cn(
                                "py-2.5 px-3 text-right font-medium whitespace-nowrap",
                                v === null
                                  ? "text-slate-400"
                                  : v >= 0
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-600 dark:text-rose-400"
                              )}
                            >
                              {fmtPct(v, true, 1)}
                            </td>
                          );
                        }
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* BÖLÜM 2: DEĞERLEME & ÇARPAN KARŞILAŞTIRMASI (WIDGET 6, 7, 8, 9)       */}
      {/* ===================================================================== */}
      {showVal && (
        <div className="space-y-6">
          {/* WIDGET 6: SEKTÖR ORTALAMA ÇARPANLAR TABLOSU (ANA OMURGA) */}
          <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white">
                Sektör Ortalama Çarpanlar & Temel Oranlar
              </h2>
              <span className="text-xs text-slate-400">
                Yalnızca ilgili verisi mevcut şirketlerin ortalaması
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-[#0F1936] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Sektör</th>
                    {(
                      [
                        { k: "totalMarketCap", label: "Toplam PD" },
                        { k: "avgPE", label: "Ort. F/K" },
                        { k: "avgPB", label: "Ort. PD/DD" },
                        { k: "avgEvEbitda", label: "Ort. FD/FAVÖK" },
                        { k: "avgROE", label: "Ort. ROE" },
                        { k: "avgNetMargin", label: "Net Marj" },
                        { k: "avgCurrentRatio", label: "Cari Oran" },
                        { k: "avgNetDebtToEbitda", label: "Net Borç/FAVÖK" }
                      ] as const
                    ).map((col) => (
                      <th key={col.k} className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRatioSort(col.k)}
                          className="inline-flex items-center gap-1 hover:text-[#0E1E38] cursor-pointer"
                        >
                          <span>{col.label}</span>
                          {sortIcon(ratioSortKey === col.k, ratioSortDir)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {sortedRatioRows.map((s) => (
                    <tr key={s.slug} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-medium text-[#0E1E38] dark:text-white">
                        <Link
                          href={`/varlik/sektor/${s.slug}`}
                          className="hover:text-blue-600 inline-flex items-center gap-1"
                        >
                          <span>{s.name}</span>
                          <ArrowUpRight className="w-3 h-3 opacity-40" />
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-right font-medium text-[#0E1E38] dark:text-slate-200">
                        {fmtCompactTL(s.totalMarketCap)}
                      </td>
                      <td className="py-2.5 px-3 text-right">{fmtMult(s.avgPE)}</td>
                      <td className="py-2.5 px-3 text-right">{fmtMult(s.avgPB)}</td>
                      <td className="py-2.5 px-3 text-right">{fmtMult(s.avgEvEbitda)}</td>
                      <td
                        className={cn(
                          "py-2.5 px-3 text-right font-medium",
                          s.avgROE !== null && s.avgROE < 0 ? "text-rose-600" : "text-[#0E1E38] dark:text-slate-200"
                        )}
                      >
                        {fmtPct(s.avgROE)}
                      </td>
                      <td
                        className={cn(
                          "py-2.5 px-3 text-right",
                          s.avgNetMargin !== null && s.avgNetMargin < 0 ? "text-rose-600" : ""
                        )}
                      >
                        {fmtPct(s.avgNetMargin)}
                      </td>
                      <td className="py-2.5 px-3 text-right">{fmtMult(s.avgCurrentRatio)}</td>
                      <td className="py-2.5 px-3 text-right">{fmtMult(s.avgNetDebtToEbitda)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* WIDGET 7 & 9: EN DÜŞÜK ÇARPANLI SEKTÖRLER & BIST PD AĞIRLIĞI */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* WIDGET 7 */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                  En Düşük Çarpanlı Sektörler
                </h3>
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setCheapMetric("avgPE")}
                    className={cn(
                      "px-2.5 py-1 rounded-md cursor-pointer",
                      cheapMetric === "avgPE" ? "bg-[#0E1E38] text-white font-medium" : "text-slate-600"
                    )}
                  >
                    F/K
                  </button>
                  <button
                    type="button"
                    onClick={() => setCheapMetric("avgPB")}
                    className={cn(
                      "px-2.5 py-1 rounded-md cursor-pointer",
                      cheapMetric === "avgPB" ? "bg-[#0E1E38] text-white font-medium" : "text-slate-600"
                    )}
                  >
                    PD/DD
                  </button>
                </div>
              </div>

              <div className="text-xs text-slate-500 tabular-nums">
                BIST Genel Ortalama {cheapMetric === "avgPE" ? "F/K" : "PD/DD"}:{" "}
                <strong className="text-[#0E1E38] dark:text-white">
                  {fmtMult(cheapMetric === "avgPE" ? initialData.bistAvgPE : initialData.bistAvgPB)}
                </strong>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {cheapestSectors.map((s, idx) => (
                  <Link
                    key={s.slug}
                    href={`/varlik/sektor/${s.slug}`}
                    className="flex items-center justify-between py-2.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-xl text-xs"
                  >
                    <span className="font-medium text-[#0E1E38] dark:text-white">
                      {idx + 1}. {s.name}{" "}
                      <span className="text-slate-400 font-normal">({s.stockCount} hisse)</span>
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {fmtMult(s[cheapMetric])}
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* WIDGET 9: BIST PİYASA DEĞERİ AĞIRLIK DAĞILIMI */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <PieChart className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                  BIST Piyasa Değeri Sektör Ağırlığı
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[175px_1fr] gap-5 items-center">
                <div className="relative w-40 h-40 mx-auto">
                  <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                    {mcapDonut.map((sl) => (
                      <circle
                        key={sl.name}
                        cx="90"
                        cy="90"
                        r="68"
                        fill="none"
                        stroke={sl.color}
                        strokeWidth="22"
                        strokeDasharray={`${Math.max(0, sl.len - 1)} ${sl.c}`}
                        strokeDashoffset={-sl.sliceOffset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-[10px] text-slate-400">BIST Toplam</span>
                    <span className="text-sm font-semibold text-[#0E1E38] dark:text-white tabular-nums">
                      {fmtCompactTL(initialData.totalBistMarketCap)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs tabular-nums">
                  {mcapDonut.map((sl) => (
                    <div key={sl.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: sl.color }}
                        />
                        <span className="truncate text-[#0E1E38] dark:text-slate-200 font-medium">
                          {sl.name}
                        </span>
                      </div>
                      <span className="font-semibold text-[#0E1E38] dark:text-white shrink-0">
                        {fmtPct(sl.share)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* WIDGET 8: SEKTÖR DEĞERLEME – KÂRLILIK HARİTASI */}
          {scatterModel && (
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                  <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                    Sektör Değerleme – Kârlılık Haritası (ROE)
                  </h3>
                </div>
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setScatterX("avgPB")}
                    className={cn(
                      "px-2.5 py-1 rounded-md cursor-pointer",
                      scatterX === "avgPB" ? "bg-[#0E1E38] text-white font-medium" : "text-slate-600"
                    )}
                  >
                    PD/DD
                  </button>
                  <button
                    type="button"
                    onClick={() => setScatterX("avgPE")}
                    className={cn(
                      "px-2.5 py-1 rounded-md cursor-pointer",
                      scatterX === "avgPE" ? "bg-[#0E1E38] text-white font-medium" : "text-slate-600"
                    )}
                  >
                    F/K
                  </button>
                </div>
              </div>

              <div
                className="relative h-72 rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 overflow-hidden select-none"
                onMouseLeave={() => setHoveredScatter(null)}
              >
                <div
                  style={{
                    left: 0,
                    top: 0,
                    width: `${scatterModel.medXPct}%`,
                    height: `${scatterModel.medYPct}%`
                  }}
                  className="absolute bg-emerald-500/[0.06] pointer-events-none"
                >
                  <span className="absolute top-2 left-3 text-[10px] font-medium text-emerald-700/80">
                    Yüksek Kârlılık • Düşük Çarpan
                  </span>
                </div>

                <div
                  style={{ left: `${scatterModel.medXPct}%` }}
                  className="absolute top-0 bottom-0 border-l border-dashed border-slate-300 dark:border-slate-700 pointer-events-none"
                />
                <div
                  style={{ top: `${scatterModel.medYPct}%` }}
                  className="absolute left-0 right-0 border-t border-dashed border-slate-300 dark:border-slate-700 pointer-events-none"
                />

                {scatterModel.points.map((pt) => {
                  const isHov = hoveredScatter?.sector.slug === pt.sector.slug;
                  return (
                    <Link
                      key={pt.sector.slug}
                      href={`/varlik/sektor/${pt.sector.slug}`}
                      onMouseEnter={() => setHoveredScatter(pt)}
                      style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                      className={cn(
                        "absolute -translate-x-1/2 -translate-y-1/2 transition-transform",
                        isHov ? "z-30 scale-110" : "z-10"
                      )}
                    >
                      <div
                        className={cn(
                          "w-3 h-3 rounded-full border-2 border-white shadow-sm",
                          isHov ? "bg-blue-600 ring-4 ring-blue-500/20" : "bg-[#0E1E38] dark:bg-blue-400"
                        )}
                      />
                      <span className="absolute left-1/2 -translate-x-1/2 top-3.5 text-[10px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap pointer-events-none">
                        {pt.sector.name.split(" ")[0]}
                      </span>
                    </Link>
                  );
                })}

                {hoveredScatter && (
                  <div
                    style={{
                      left: hoveredScatter.xPct > 65 ? undefined : `${Math.min(hoveredScatter.xPct + 3, 65)}%`,
                      right: hoveredScatter.xPct > 65 ? `${Math.max(100 - hoveredScatter.xPct + 3, 4)}%` : undefined,
                      top: hoveredScatter.yPct > 65 ? undefined : `${Math.max(hoveredScatter.yPct - 4, 4)}%`,
                      bottom: hoveredScatter.yPct > 65 ? `${Math.max(100 - hoveredScatter.yPct + 4, 4)}%` : undefined
                    }}
                    className="absolute z-40 w-48 rounded-2xl bg-[#0E1E38] text-white border border-blue-400/30 shadow-2xl p-3 pointer-events-none text-[11px] space-y-1 tabular-nums"
                  >
                    <div className="font-semibold">{hoveredScatter.sector.name}</div>
                    <div className="flex justify-between text-blue-200">
                      <span>{scatterX === "avgPB" ? "Ort. PD/DD" : "Ort. F/K"}:</span>
                      <strong className="text-white">{fmtMult(hoveredScatter.sector[scatterX])}</strong>
                    </div>
                    <div className="flex justify-between text-blue-200">
                      <span>Ort. ROE:</span>
                      <strong className="text-white">{fmtPct(hoveredScatter.sector.avgROE)}</strong>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* BÖLÜM 3: RESMİ BİLANÇO & FİNANSAL SAĞLAMLIK (WIDGET 10, 11, 12, 13, 14) */}
      {/* ===================================================================== */}
      {showBil && (
        <div className="space-y-6">
          {/* WIDGET 10: BÜYÜME LİDERİ SEKTÖRLER */}
          <section className="bg-[#0E1E38] text-white border border-blue-900 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
              <h2 className="text-base sm:text-lg font-medium text-white">
                Son Çeyrek Bilanço Büyüme Lideri Sektörler
              </h2>
              <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setGrowthMetric("avgRevenueGrowth")}
                  className={cn(
                    "px-3 py-1 rounded-lg cursor-pointer",
                    growthMetric === "avgRevenueGrowth"
                      ? "bg-white text-[#0E1E38] font-semibold"
                      : "text-blue-100"
                  )}
                >
                  Ciro Büyümesi (YoY)
                </button>
                <button
                  type="button"
                  onClick={() => setGrowthMetric("avgNetIncomeGrowth")}
                  className={cn(
                    "px-3 py-1 rounded-lg cursor-pointer",
                    growthMetric === "avgNetIncomeGrowth"
                      ? "bg-white text-[#0E1E38] font-semibold"
                      : "text-blue-100"
                  )}
                >
                  Net Kâr Büyümesi (YoY)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 tabular-nums">
              {growthLeaders.map((s) => {
                const v = s[growthMetric];
                return (
                  <Link
                    key={s.slug}
                    href={`/varlik/sektor/${s.slug}`}
                    className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 hover:bg-white/10 transition-colors space-y-1"
                  >
                    <span className="text-xs text-blue-200 block truncate">{s.name}</span>
                    <span
                      className={cn(
                        "text-2xl font-semibold block",
                        v !== null && v >= 0 ? "text-emerald-300" : "text-rose-300"
                      )}
                    >
                      {fmtPct(v, true)}
                    </span>
                    <span className="text-[11px] text-slate-300 block">
                      {s.stockCount} şirket • PD: {fmtCompactTL(s.totalMarketCap)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* WIDGET 11 & 12: MARJLAR & BORÇLULUK RADARI */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* WIDGET 11: KÂRLILIK MARJLARI */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <h3 className="text-base font-medium text-[#0E1E38] dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Sektör Kârlılık Marjları (Brüt / Faaliyet / Net)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="text-[11px] text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2 pr-3">Sektör</th>
                      <th className="py-2 px-2 text-right">Brüt</th>
                      <th className="py-2 px-2 text-right">Faaliyet</th>
                      <th className="py-2 pl-2 text-right">Net Marj</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {marginSectors.map((s) => (
                      <tr key={s.slug}>
                        <td className="py-2.5 pr-3 font-medium text-[#0E1E38] dark:text-white">
                          <Link href={`/varlik/sektor/${s.slug}`} className="hover:text-blue-600">
                            {s.name}
                          </Link>
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-300">
                          {fmtPct(s.avgGrossMargin)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-300">
                          {fmtPct(s.avgOperatingMargin)}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-semibold text-emerald-700 dark:text-emerald-400">
                          {fmtPct(s.avgNetMargin)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* WIDGET 12: BORÇLULUK & NET NAKİT RADARI */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                  Borçluluk & Nakit Sağlığı (Net Borç / FAVÖK)
                </h3>
                <span className="text-[11px] text-slate-400">Negatif = Net Nakit</span>
              </div>

              <div className="space-y-3 tabular-nums">
                {debtSectors.map((s) => {
                  const v = s.avgNetDebtToEbitda as number;
                  const isNetCash = v < 0;
                  return (
                    <Link
                      key={s.slug}
                      href={`/varlik/sektor/${s.slug}`}
                      className="flex items-center justify-between py-1.5 text-xs hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 -mx-2 rounded-xl"
                    >
                      <span className="font-medium text-[#0E1E38] dark:text-white">{s.name}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-slate-400">
                          Cari: {fmtMult(s.avgCurrentRatio)}
                        </span>
                        <span
                          className={cn(
                            "font-semibold w-16 text-right",
                            isNetCash
                              ? "text-emerald-600"
                              : v > 3
                              ? "text-rose-600"
                              : "text-[#0E1E38] dark:text-slate-200"
                          )}
                        >
                          {fmtMult(v)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>

          {/* WIDGET 13 & 14: KÂRLI ŞİRKET ORANI & BİLANÇO SEZONU İLERLEMESİ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* WIDGET 13 */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <h3 className="text-base font-medium text-[#0E1E38] dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Sektör Bazlı Kârlı Şirket Oranı
              </h3>
              <div className="space-y-3 tabular-nums">
                {profitBreadth.map((s) => (
                  <div key={s.slug} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0E1E38] dark:text-white">{s.name}</span>
                      <span className="text-slate-600 dark:text-slate-300">
                        <strong className="text-emerald-700 dark:text-emerald-400">
                          {fmtPct(s.profitablePct, false, 0)}
                        </strong>{" "}
                        <span className="text-slate-400">
                          ({s.profitableCount}/{s.profitEvaluatedCount})
                        </span>
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, s.profitablePct || 0)}%` }}
                        className="h-full rounded-full bg-emerald-500"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* WIDGET 14 */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                  Bilanço Sezonu Tamamlanma Oranı
                </h3>
                <span className="text-xs font-semibold text-[#0E1E38] dark:text-blue-300 tabular-nums">
                  Dönem: {initialData.latestBilancoPeriod}
                </span>
              </div>
              <div className="space-y-3 tabular-nums">
                {bilancoProgress.map((s) => (
                  <div key={s.slug} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0E1E38] dark:text-white">{s.name}</span>
                      <span className="text-slate-600 dark:text-slate-300">
                        <strong className="text-[#0E1E38] dark:text-white">
                          {fmtPct(s.reportedLatestPct, false, 0)}
                        </strong>{" "}
                        <span className="text-slate-400">
                          ({s.reportedLatestCount}/{s.bilancoTotalCount})
                        </span>
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, s.reportedLatestPct || 0)}%` }}
                        className="h-full rounded-full bg-[#0E1E38] dark:bg-blue-400"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* BÖLÜM 4: TEMETTÜ, YABANCI AKIŞI, ROTASYON & LOKOMOTİFLER (W15-20)     */}
      {/* ===================================================================== */}
      {showRot && (
        <div className="space-y-6">
          {/* WIDGET 15, 16, 20: TEMETTÜ • YABANCI ORANI • VOLATİLİTE */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* WIDGET 15: TEMETTÜ VERİMİ */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-xl space-y-3.5">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Coins className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <h3 className="text-sm sm:text-base font-medium text-[#0E1E38] dark:text-white">
                  En Yüksek Temettü Verimli Sektörler
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                {dividendLeaders.map((s) => (
                  <Link
                    key={s.slug}
                    href={`/varlik/sektor/${s.slug}`}
                    className="flex items-center justify-between py-2.5 hover:text-blue-600"
                  >
                    <span className="font-medium text-[#0E1E38] dark:text-white">
                      {s.name}{" "}
                      <span className="text-slate-400 font-normal">({s.dividendPayerCount} şirket)</span>
                    </span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {fmtPct(s.avgDividendYield)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* WIDGET 16: YABANCI YATIRIMCI TERCİHİ */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-xl space-y-3.5">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Globe className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <h3 className="text-sm sm:text-base font-medium text-[#0E1E38] dark:text-white">
                  Yabancı Yatırımcı Oranı
                </h3>
              </div>
              {foreignLeaders.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                  {foreignLeaders.map((s) => (
                    <Link
                      key={s.slug}
                      href={`/varlik/sektor/${s.slug}`}
                      className="flex items-center justify-between py-2.5 hover:text-blue-600"
                    >
                      <span className="font-medium text-[#0E1E38] dark:text-white">{s.name}</span>
                      <span className="font-semibold text-[#0E1E38] dark:text-blue-300">
                        {fmtPct(s.avgForeignRatio)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center">
                  Yabancı oranı arşivi güncellendikçe sektör ortalamaları burada listelenir.
                </p>
              )}
            </section>

            {/* WIDGET 20: DEFANSİFLİK / OYNAMAKLIK PROFİLİ */}
            <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-xl space-y-3.5">
              <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <Shield className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <h3 className="text-sm sm:text-base font-medium text-[#0E1E38] dark:text-white">
                  En Defansif (Düşük Oynaklık) Sektörler
                </h3>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                {volatilityRanked.map((s) => (
                  <Link
                    key={s.slug}
                    href={`/varlik/sektor/${s.slug}`}
                    className="flex items-center justify-between py-2.5 hover:text-blue-600"
                  >
                    <span className="font-medium text-[#0E1E38] dark:text-white">{s.name}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Volatilite: {fmtPct(s.avgVolatility)}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          {/* WIDGET 17 & 18: İKİ SEKTÖRÜ BİREBİR KIYASLA & ROTASYON RADARI */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
            {/* WIDGET 17: İKİ SEKTÖRÜ BİREBİR KIYASLA */}
            {sectorA && sectorB && (
              <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                    <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                      İki Sektörü Birebir Kıyasla
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <select
                      value={sectorA.slug}
                      onChange={(e) => setSectorASlug(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[#0E1E38] dark:text-white cursor-pointer"
                    >
                      {sectors.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-slate-400 font-semibold">vs</span>
                    <select
                      value={sectorB.slug}
                      onChange={(e) => setSectorBSlug(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[#0E1E38] dark:text-white cursor-pointer"
                    >
                      {sectors.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-[1.2fr_1fr_1fr] items-center px-3 py-2 rounded-2xl bg-[#0E1E38] text-white text-xs font-semibold">
                  <span className="text-blue-200/80 font-medium">Metrik</span>
                  <span className="text-right truncate">{sectorA.name}</span>
                  <span className="text-right truncate">{sectorB.name}</span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                  {[
                    { label: "Toplam Piyasa Değeri", a: fmtCompactTL(sectorA.totalMarketCap), b: fmtCompactTL(sectorB.totalMarketCap) },
                    { label: "Günlük Getiri (1G)", a: fmtPct(sectorA.change1D, true), b: fmtPct(sectorB.change1D, true) },
                    { label: "Yıllık Getiri (1Y)", a: fmtPct(sectorA.perf1Y, true), b: fmtPct(sectorB.perf1Y, true) },
                    { label: "Ortalama F/K", a: fmtMult(sectorA.avgPE), b: fmtMult(sectorB.avgPE) },
                    { label: "Ortalama PD/DD", a: fmtMult(sectorA.avgPB), b: fmtMult(sectorB.avgPB) },
                    { label: "Ortalama ROE", a: fmtPct(sectorA.avgROE), b: fmtPct(sectorB.avgROE) },
                    { label: "Net Kâr Marjı", a: fmtPct(sectorA.avgNetMargin), b: fmtPct(sectorB.avgNetMargin) },
                    { label: "Ciro Büyümesi (YoY)", a: fmtPct(sectorA.avgRevenueGrowth, true), b: fmtPct(sectorB.avgRevenueGrowth, true) },
                    { label: "Temettü Verimi", a: fmtPct(sectorA.avgDividendYield), b: fmtPct(sectorB.avgDividendYield) }
                  ].map((r) => (
                    <div key={r.label} className="grid grid-cols-[1.2fr_1fr_1fr] py-2.5 px-3">
                      <span className="text-slate-600 dark:text-slate-300 font-medium">{r.label}</span>
                      <span className="text-right font-semibold text-[#0E1E38] dark:text-white">{r.a}</span>
                      <span className="text-right font-semibold text-[#0E1E38] dark:text-white">{r.b}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* WIDGET 18: SEKTÖR ROTASYON RADARI (1Y vs 1A MOMENTUM) */}
            {rotationModel && (
              <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                    <h3 className="text-base font-medium text-[#0E1E38] dark:text-white">
                      Sektör Rotasyon Radarı (1A vs 1Y)
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400">Yatay: 1Y • Dikey: 1A</span>
                </div>

                <div
                  className="relative flex-1 min-h-[290px] rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 overflow-hidden select-none"
                  onMouseLeave={() => setHoveredRot(null)}
                >
                  <span className="absolute top-2 right-3 text-[10px] font-medium text-emerald-700/80 pointer-events-none">
                    Trendini Sürdürenler
                  </span>
                  <span className="absolute top-2 left-3 text-[10px] font-medium text-blue-700/80 pointer-events-none">
                    Yeni Uyananlar
                  </span>
                  <span className="absolute bottom-2 right-3 text-[10px] font-medium text-amber-700/80 pointer-events-none">
                    Yorgunlaşanlar
                  </span>
                  <span className="absolute bottom-2 left-3 text-[10px] font-medium text-rose-700/80 pointer-events-none">
                    Dipte Bekleyenler
                  </span>

                  <div
                    style={{ left: `${rotationModel.zeroXPct}%` }}
                    className="absolute top-0 bottom-0 border-l border-dashed border-slate-300 dark:border-slate-700 pointer-events-none"
                  />
                  <div
                    style={{ top: `${rotationModel.zeroYPct}%` }}
                    className="absolute left-0 right-0 border-t border-dashed border-slate-300 dark:border-slate-700 pointer-events-none"
                  />

                  {rotationModel.points.map((pt) => {
                    const isHov = hoveredRot?.sector.slug === pt.sector.slug;
                    return (
                      <Link
                        key={pt.sector.slug}
                        href={`/varlik/sektor/${pt.sector.slug}`}
                        onMouseEnter={() => setHoveredRot(pt)}
                        style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                        className={cn(
                          "absolute -translate-x-1/2 -translate-y-1/2 transition-transform",
                          isHov ? "z-30 scale-110" : "z-10"
                        )}
                      >
                        <div
                          className={cn(
                            "w-3 h-3 rounded-full border-2 border-white shadow-sm",
                            isHov ? "bg-blue-600 ring-4 ring-blue-500/20" : "bg-[#0E1E38] dark:bg-blue-400"
                          )}
                        />
                        <span className="absolute left-1/2 -translate-x-1/2 top-3.5 text-[10px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap pointer-events-none">
                          {pt.sector.name.split(" ")[0]}
                        </span>
                      </Link>
                    );
                  })}

                  {hoveredRot && (
                    <div
                      style={{
                        left: hoveredRot.xPct > 65 ? undefined : `${Math.min(hoveredRot.xPct + 3, 65)}%`,
                        right: hoveredRot.xPct > 65 ? `${Math.max(100 - hoveredRot.xPct + 3, 4)}%` : undefined,
                        top: hoveredRot.yPct > 65 ? undefined : `${Math.max(hoveredRot.yPct - 4, 4)}%`,
                        bottom: hoveredRot.yPct > 65 ? `${Math.max(100 - hoveredRot.yPct + 4, 4)}%` : undefined
                      }}
                      className="absolute z-40 w-44 rounded-2xl bg-[#0E1E38] text-white border border-blue-400/30 shadow-2xl p-3 pointer-events-none text-[11px] space-y-1 tabular-nums"
                    >
                      <div className="font-semibold">{hoveredRot.sector.name}</div>
                      <div className="flex justify-between text-blue-200">
                        <span>1 Yıllık:</span>
                        <strong className="text-white">{fmtPct(hoveredRot.sector.perf1Y, true)}</strong>
                      </div>
                      <div className="flex justify-between text-blue-200">
                        <span>1 Aylık:</span>
                        <strong className="text-white">{fmtPct(hoveredRot.sector.perf1M, true)}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* WIDGET 19: SEKTÖR LOKOMOTİFLERİ (HER SEKTÖRÜN LİDER 3 HİSSESİ) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white">
                Sektör Lokomotifleri (Lider 3 Hisse)
              </h2>
              <span className="text-xs text-slate-400">Piyasa değerine göre sektör liderleri</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {sectors.map((s) => (
                <div
                  key={s.slug}
                  className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <Link
                      href={`/varlik/sektor/${s.slug}`}
                      className="font-semibold text-sm text-[#0E1E38] dark:text-white hover:text-blue-600 inline-flex items-center gap-1"
                    >
                      <span>{s.name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-50" />
                    </Link>
                    <span
                      className={cn(
                        "text-xs font-semibold tabular-nums",
                        (s.change1D ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                      )}
                    >
                      {fmtPct(s.change1D, true, 2)}
                    </span>
                  </div>

                  <div className="space-y-2 tabular-nums">
                    {s.topStocks.map((st) => (
                      <Link
                        key={st.symbol}
                        href={`/varlik/${st.symbol}`}
                        className="flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 px-2 py-1 -mx-2 rounded-xl transition-colors"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <StockLogo symbol={st.symbol} className="w-6 h-6 shrink-0" />
                          <span className="font-semibold text-[#0E1E38] dark:text-white">
                            {st.symbol}
                          </span>
                          <span className="text-[11px] text-slate-400 truncate">
                            {fmtCompactTL(st.marketCap)}
                          </span>
                        </div>
                        <span
                          className={cn(
                            "font-medium shrink-0",
                            (st.change1D ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                          )}
                        >
                          {fmtPct(st.change1D, true, 2)}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
