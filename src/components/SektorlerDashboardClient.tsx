"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { FINAI_PIE_COLORS } from "@/lib/chart-colors";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Scale,
  Search,
  TrendingDown,
  TrendingUp,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  AllSectorsResponse,
  SectorAggregateItem,
  SectorLeaderStock
} from "@/lib/services/all-sectors.service";

interface SektorlerDashboardClientProps {
  initialData: AllSectorsResponse;
}

type TopEnlerTab = "gainers" | "losers" | "volume";
type ScreenerTab = "returns" | "valuation" | "growth";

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
type GrowthSortKey =
  | "avgRevenueGrowth"
  | "avgNetIncomeGrowth"
  | "avgDividendYield"
  | "avgForeignRatio"
  | "totalVolumeTL";

const WEIGHT_COLORS = FINAI_PIE_COLORS;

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
  return `${val.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}x`;
}

export default function SektorlerDashboardClient({
  initialData
}: SektorlerDashboardClientProps) {
  const sectors = initialData.sectors;
  const screenerRef = useRef<HTMLDivElement>(null);

  // Top weight donut hover state (animates slice + center readout + leaders popup)
  const [hoveredWeightName, setHoveredWeightName] = useState<string | null>(null);

  // Annual bar chart selection (scrolls & filters screener)
  const [selectedSectorSlug, setSelectedSectorSlug] = useState<string | null>(null);

  // Günün Enleri tab
  const [activeTopTab, setActiveTopTab] = useState<TopEnlerTab>("gainers");

  // Unified Sector Screener state
  const [screenerTab, setScreenerTab] = useState<ScreenerTab>("returns");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAllSectors, setShowAllSectors] = useState<boolean>(false);

  const [retSortKey, setRetSortKey] = useState<ReturnSortKey>("change1D");
  const [retSortDir, setRetSortDir] = useState<"asc" | "desc">("desc");

  const [ratioSortKey, setRatioSortKey] = useState<RatioSortKey>("totalMarketCap");
  const [ratioSortDir, setRatioSortDir] = useState<"asc" | "desc">("desc");

  const [growthSortKey, setGrowthSortKey] = useState<GrowthSortKey>("avgRevenueGrowth");
  const [growthSortDir, setGrowthSortDir] = useState<"asc" | "desc">("desc");

  // Bottom 1v1 Comparison + Rotation Radar state
  const [sectorASlug, setSectorASlug] = useState<string>(sectors[0]?.slug || "banka");
  const [sectorBSlug, setSectorBSlug] = useState<string>(sectors[1]?.slug || "sinai");
  const [hoveredRot, setHoveredRot] = useState<{
    sector: SectorAggregateItem;
    xPct: number;
    yPct: number;
  } | null>(null);

  // 1) Frameless BIST Market Cap Sector Weight (AT THE VERY TOP!)
  const weightItems = useMemo(() => {
    const sorted = [...sectors].sort((a, b) => b.totalMarketCap - a.totalMarketCap);
    const top7 = sorted.slice(0, 7);
    const others = sorted.slice(7);
    const othersShare = others.reduce((acc, s) => acc + s.marketCapSharePct, 0);
    const othersMcap = others.reduce((acc, s) => acc + s.totalMarketCap, 0);
    const othersTopStocks: SectorLeaderStock[] = others
      .flatMap((s) => s.topStocks)
      .sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0))
      .slice(0, 3);

    const list = [
      ...top7.map((s) => ({
        name: s.name,
        slug: s.slug,
        share: s.marketCapSharePct,
        mcap: s.totalMarketCap,
        stockCount: s.stockCount,
        topStocks: s.topStocks.slice(0, 3)
      })),
      ...(othersShare > 0.1
        ? [
            {
              name: `Diğer ${others.length} Sektör`,
              slug: "",
              share: othersShare,
              mcap: othersMcap,
              stockCount: others.reduce((acc, s) => acc + s.stockCount, 0),
              topStocks: othersTopStocks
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
  }, [sectors]);

  const activeWeightItem = useMemo(
    () => weightItems.find((w) => w.name === hoveredWeightName) || null,
    [weightItems, hoveredWeightName]
  );

  // 2) Top 5 Sectors by Live 1Y Annual Return (strictly first 5!)
  const top5AnnualSectors = useMemo(() => {
    return [...sectors]
      .filter((s) => s.perf1Y !== null && Number.isFinite(s.perf1Y))
      .sort((a, b) => (b.perf1Y as number) - (a.perf1Y as number))
      .slice(0, 5);
  }, [sectors]);

  const annualMaxScale = useMemo(() => {
    const maxVal = Math.max(
      ...top5AnnualSectors.map((s) => Math.max(0, s.perf1Y ?? 0)),
      20
    );
    return Math.ceil(maxVal / 20) * 20;
  }, [top5AnnualSectors]);

  // 3) Günün Enleri (Top 5 Gainers / Top 5 Losers / Top 5 Daily TL Volume)
  const { top5Gainers, top5Losers, top5Volume } = useMemo(() => {
    const withDaily = sectors.filter((s) => s.change1D !== null && Number.isFinite(s.change1D));
    const descDaily = [...withDaily].sort(
      (a, b) => (b.change1D as number) - (a.change1D as number)
    );
    const ascDaily = [...withDaily].sort(
      (a, b) => (a.change1D as number) - (b.change1D as number)
    );
    const descVol = [...sectors].sort((a, b) => b.totalVolumeTL - a.totalVolumeTL);
    return {
      top5Gainers: descDaily.slice(0, 5),
      top5Losers: ascDaily.slice(0, 5),
      top5Volume: descVol.slice(0, 5)
    };
  }, [sectors]);

  // 4) Unified Sector Screener filtered + sorted rows
  const filteredSectors = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    return sectors.filter((s) => {
      if (selectedSectorSlug && s.slug !== selectedSectorSlug) return false;
      if (q && !s.name.toLocaleLowerCase("tr-TR").includes(q)) return false;
      return true;
    });
  }, [sectors, selectedSectorSlug, searchQuery]);

  const sortedReturnRows = useMemo(() => {
    return [...filteredSectors].sort((a, b) => {
      const av = a[retSortKey];
      const bv = b[retSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return retSortDir === "asc" ? av - bv : bv - av;
    });
  }, [filteredSectors, retSortKey, retSortDir]);

  const sortedRatioRows = useMemo(() => {
    return [...filteredSectors].sort((a, b) => {
      const av = a[ratioSortKey];
      const bv = b[ratioSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return ratioSortDir === "asc" ? av - bv : bv - av;
    });
  }, [filteredSectors, ratioSortKey, ratioSortDir]);

  const sortedGrowthRows = useMemo(() => {
    return [...filteredSectors].sort((a, b) => {
      const av = a[growthSortKey];
      const bv = b[growthSortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return growthSortDir === "asc" ? av - bv : bv - av;
    });
  }, [filteredSectors, growthSortKey, growthSortDir]);

  // 5) Bottom 1v1 Comparison + Rotation Radar
  const sectorA = useMemo(
    () => sectors.find((s) => s.slug === sectorASlug) || sectors[0] || null,
    [sectors, sectorASlug]
  );
  const sectorB = useMemo(
    () => sectors.find((s) => s.slug === sectorBSlug) || sectors[1] || sectors[0] || null,
    [sectors, sectorBSlug]
  );

  const rotationModel = useMemo(() => {
    const pts = sectors.filter(
      (s) =>
        s.perf1Y !== null &&
        s.perf1M !== null &&
        Number.isFinite(s.perf1Y) &&
        Number.isFinite(s.perf1M)
    );
    if (pts.length < 3) return null;
    const xs = pts.map((s) => s.perf1Y as number);
    const ys = pts.map((s) => s.perf1M as number);
    const minX = Math.min(...xs, -15) - 8;
    const maxX = Math.max(...xs, 15) + 8;
    const minY = Math.min(...ys, -10) - 4;
    const maxY = Math.max(...ys, 10) + 4;
    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const toX = (v: number) => Math.max(6, Math.min(94, 6 + ((v - minX) / spanX) * 88));
    const toY = (v: number) => Math.max(8, Math.min(92, 8 + ((maxY - v) / spanY) * 84));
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

  const handleSelectAnnualSector = (slug: string) => {
    if (selectedSectorSlug === slug) {
      setSelectedSectorSlug(null);
    } else {
      setSelectedSectorSlug(slug);
      setTimeout(() => {
        screenerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    }
  };

  const toggleRetSort = (key: ReturnSortKey) => {
    if (retSortKey === key) setRetSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setRetSortKey(key);
      setRetSortDir("desc");
    }
  };

  const toggleRatioSort = (key: RatioSortKey) => {
    if (ratioSortKey === key) setRatioSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setRatioSortKey(key);
      setRatioSortDir(
        key === "avgPE" || key === "avgPB" || key === "avgEvEbitda" || key === "avgNetDebtToEbitda"
          ? "asc"
          : "desc"
      );
    }
  };

  const toggleGrowthSort = (key: GrowthSortKey) => {
    if (growthSortKey === key) setGrowthSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setGrowthSortKey(key);
      setGrowthSortDir("desc");
    }
  };

  const renderSortIcon = (active: boolean, dir: "asc" | "desc") => {
    if (!active) return <ArrowUpDown className="w-3 h-3 opacity-35" />;
    return dir === "desc" ? (
      <ArrowDown className="w-3 h-3 text-[#0E1E38]" />
    ) : (
      <ArrowUp className="w-3 h-3 text-[#0E1E38]" />
    );
  };

  const selectedSectorObj = useMemo(
    () => sectors.find((s) => s.slug === selectedSectorSlug) || null,
    [sectors, selectedSectorSlug]
  );

  const activeTopList =
    activeTopTab === "gainers"
      ? top5Gainers
      : activeTopTab === "losers"
      ? top5Losers
      : top5Volume;

  const comparisonRows: Array<{
    label: string;
    aVal: string;
    bVal: string;
    aNum: number | null;
    bNum: number | null;
    lowerIsBetter?: boolean;
  }> =
    sectorA && sectorB
      ? [
          {
            label: "Toplam Piyasa Değeri",
            aVal: fmtCompactTL(sectorA.totalMarketCap),
            bVal: fmtCompactTL(sectorB.totalMarketCap),
            aNum: sectorA.totalMarketCap,
            bNum: sectorB.totalMarketCap
          },
          {
            label: "Günlük Getiri (1G)",
            aVal: fmtPct(sectorA.change1D, true, 2),
            bVal: fmtPct(sectorB.change1D, true, 2),
            aNum: sectorA.change1D,
            bNum: sectorB.change1D
          },
          {
            label: "Yıllık Getiri (1Y)",
            aVal: fmtPct(sectorA.perf1Y, true, 1),
            bVal: fmtPct(sectorB.perf1Y, true, 1),
            aNum: sectorA.perf1Y,
            bNum: sectorB.perf1Y
          },
          {
            label: "Ortalama F/K",
            aVal: fmtMult(sectorA.avgPE),
            bVal: fmtMult(sectorB.avgPE),
            aNum: sectorA.avgPE,
            bNum: sectorB.avgPE,
            lowerIsBetter: true
          },
          {
            label: "Ortalama PD/DD",
            aVal: fmtMult(sectorA.avgPB),
            bVal: fmtMult(sectorB.avgPB),
            aNum: sectorA.avgPB,
            bNum: sectorB.avgPB,
            lowerIsBetter: true
          },
          {
            label: "Ortalama ROE",
            aVal: fmtPct(sectorA.avgROE, false, 1),
            bVal: fmtPct(sectorB.avgROE, false, 1),
            aNum: sectorA.avgROE,
            bNum: sectorB.avgROE
          },
          {
            label: "Net Kâr Marjı",
            aVal: fmtPct(sectorA.avgNetMargin, false, 1),
            bVal: fmtPct(sectorB.avgNetMargin, false, 1),
            aNum: sectorA.avgNetMargin,
            bNum: sectorB.avgNetMargin
          },
          {
            label: "Ciro Büyümesi (YoY)",
            aVal: fmtPct(sectorA.avgRevenueGrowth, true, 1),
            bVal: fmtPct(sectorB.avgRevenueGrowth, true, 1),
            aNum: sectorA.avgRevenueGrowth,
            bNum: sectorB.avgRevenueGrowth
          },
          {
            label: "Temettü Verimi",
            aVal: fmtPct(sectorA.avgDividendYield, false, 1),
            bVal: fmtPct(sectorB.avgDividendYield, false, 1),
            aNum: sectorA.avgDividendYield,
            bNum: sectorB.avgDividendYield
          }
        ]
      : [];

  return (
    <div className="px-3 sm:px-5 md:px-6 pt-3 pb-8 min-h-screen bg-[#F8FAFC] space-y-5 w-full max-w-full overflow-x-hidden">
      {/* ===================================================================== */}
      {/* 1. EN ÜST: BIST PİYASA DEĞERİ SEKTÖR AĞIRLIĞI (KUTUSUZ + ANİMASYONLU) */}
      {/* Kaydırma olmadan alttaki Yıllık Getiriler & Günün Enleri ile sığar    */}
      {/* ===================================================================== */}
      <section aria-label="BIST Piyasa Değeri Sektör Ağırlığı" className="pt-0.5 pb-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 mb-2.5">
          <div>
            <h1 className="text-base font-bold text-[#0E1E38] tracking-tight">
              BIST Piyasa Değeri Sektör Ağırlığı
            </h1>
            <p className="text-[11px] text-slate-500">
              {initialData.totalSectors} sektör • {initialData.totalStocks} BIST hissesi toplam
              piyasa değeri dağılımı
            </p>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
              Toplam PD
            </span>
            <span className="text-lg font-extrabold text-[#0E1E38] tabular-nums">
              {fmtCompactTL(initialData.totalBistMarketCap)}
            </span>
          </div>
        </div>

        {/* İnteraktif Yatay Dağılım Şeridi */}
        <div className="w-full h-2.5 rounded-full overflow-hidden flex bg-slate-200/70 mb-3.5">
          {weightItems.map((item) => {
            const isHovered = hoveredWeightName === item.name;
            const isDimmed = hoveredWeightName !== null && !isHovered;
            return (
              <div
                key={item.name}
                onMouseEnter={() => setHoveredWeightName(item.name)}
                onMouseLeave={() => setHoveredWeightName(null)}
                style={{
                  width: `${Math.max(item.share, 0.8)}%`,
                  backgroundColor: item.color
                }}
                title={`${item.name}: ${fmtPct(item.share, false, 1)} (${fmtCompactTL(item.mcap)})`}
                className={cn(
                  "h-full transition-all duration-300 cursor-pointer border-r border-white/60 last:border-r-0",
                  isDimmed && "opacity-35",
                  isHovered && "brightness-110"
                )}
              />
            );
          })}
        </div>

        {/* Büyütülmüş İnteraktif Halka Grafik + Sektör Liderleri Hover Pop-up'lı Legend */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Büyütülmüş + Hover Animasyonlu Daire Grafiği */}
          <div className="md:col-span-3 flex justify-center md:justify-start">
            <div className="relative w-44 h-44 shrink-0">
              <svg viewBox="0 0 184 184" className="w-full h-full -rotate-90 overflow-visible">
                <circle
                  cx="92"
                  cy="92"
                  r="74"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="14"
                />
                {weightItems.map((item) => {
                  const isHovered = hoveredWeightName === item.name;
                  const isDimmed = hoveredWeightName !== null && !isHovered;
                  return (
                    <circle
                      key={item.name}
                      cx="92"
                      cy="92"
                      r="74"
                      fill="none"
                      stroke={item.color}
                      strokeWidth={isHovered ? 21 : 14}
                      strokeDasharray={`${Math.max(0, item.len - 1.8)} ${item.c}`}
                      strokeDashoffset={-item.sliceOffset}
                      onMouseEnter={() => setHoveredWeightName(item.name)}
                      onMouseLeave={() => setHoveredWeightName(null)}
                      style={{
                        transition: "stroke-width 220ms ease, opacity 220ms ease, filter 220ms ease",
                        opacity: isDimmed ? 0.3 : 1,
                        filter: isHovered ? "drop-shadow(0 4px 10px rgba(14,30,56,0.28))" : "none",
                        cursor: "pointer"
                      }}
                    />
                  );
                })}
              </svg>

              {/* Büyütülmüş Merkez Etiket (Hover'da ilgili sektöre animasyonlu geçer) */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none transition-all duration-200">
                <span className="text-[11px] font-semibold text-slate-400 leading-tight line-clamp-1">
                  {activeWeightItem ? activeWeightItem.name : "BIST Toplam"}
                </span>
                <span className="text-lg font-extrabold text-[#0E1E38] tabular-nums mt-0.5 leading-tight">
                  {activeWeightItem
                    ? fmtCompactTL(activeWeightItem.mcap)
                    : fmtCompactTL(initialData.totalBistMarketCap)}
                </span>
                {activeWeightItem && (
                  <span className="text-[11px] font-bold text-blue-600 tabular-nums mt-0.5">
                    {fmtPct(activeWeightItem.share, false, 1)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 2 Sütunlu Editoryal Legend + Hover'da Lacivert Sektör Liderleri Pop-up */}
          <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5">
            {weightItems.map((item) => {
              const isHovered = hoveredWeightName === item.name;
              const isDimmed = hoveredWeightName !== null && !isHovered;

              const innerRow = (
                <div
                  className={cn(
                    "flex items-center justify-between gap-3 py-1.5 px-2 -mx-2 rounded-lg border-b border-slate-200/70 transition-all duration-200",
                    isHovered && "bg-white shadow-xs border-transparent",
                    isDimmed && "opacity-55"
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        "w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-200",
                        isHovered && "scale-125"
                      )}
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-xs font-semibold text-[#0E1E38] group-hover:text-blue-700 transition-colors truncate">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0 hidden sm:inline">
                      ({item.stockCount})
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

              return (
                <div
                  key={item.name}
                  className="relative group"
                  onMouseEnter={() => setHoveredWeightName(item.name)}
                  onMouseLeave={() => setHoveredWeightName(null)}
                >
                  {item.slug ? (
                    <Link href={`/varlik/sektor/${item.slug}`}>{innerRow}</Link>
                  ) : (
                    <div>{innerRow}</div>
                  )}

                  {/* Sektör Liderleri Hover Pop-up */}
                  {isHovered && item.topStocks.length > 0 && (
                    <div className="absolute left-0 right-0 sm:left-auto sm:right-0 top-full mt-1.5 z-50 w-full sm:w-64 rounded-xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white p-3 shadow-xl border border-white/15 pointer-events-none">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                        <span className="text-[11px] font-bold text-white truncate pr-2">
                          {item.name} • Liderler
                        </span>
                        <span className="text-[10px] font-semibold text-sky-300 tabular-nums shrink-0">
                          {fmtPct(item.share, false, 1)}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {item.topStocks.map((st, sIdx) => {
                          const pos = (st.change1D ?? 0) > 0;
                          const neg = (st.change1D ?? 0) < 0;
                          return (
                            <div
                              key={st.symbol}
                              className="flex items-center justify-between text-[11px] tabular-nums"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[10px] font-mono text-slate-400 w-3">
                                  {sIdx + 1}.
                                </span>
                                <span className="font-bold text-white">{st.symbol}</span>
                              </div>
                              <div className="flex items-center gap-2.5 shrink-0">
                                <span className="text-slate-300">
                                  {fmtCompactTL(st.marketCap)}
                                </span>
                                <span
                                  className={cn(
                                    "font-semibold w-12 text-right",
                                    pos
                                      ? "text-emerald-400"
                                      : neg
                                      ? "text-rose-400"
                                      : "text-slate-300"
                                  )}
                                >
                                  {fmtPct(st.change1D, true, 2)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. SEKTÖRLER YILLIK GETİRİLERİ (KUTUSUZ, İLK 5) & GÜNÜN ENLERİ        */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full items-stretch">
        {/* SOL WIDGET: SEKTÖRLER YILLIK GETİRİLERİ (KUTUSUZ, SADECE İLK 5 — CANLI 1Y) */}
        <div className="py-1 flex flex-col justify-between h-[330px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-[#0E1E38] tracking-tight leading-tight truncate">
                Sektörler Yıllık Getirileri
              </h2>
              {selectedSectorObj && (
                <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200/70 font-semibold px-2 py-0.5 rounded-full truncate">
                  Seçili: {selectedSectorObj.name}
                </span>
              )}
            </div>
            {selectedSectorObj ? (
              <button
                onClick={() => setSelectedSectorSlug(null)}
                className="px-2.5 py-1 bg-slate-200/70 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-medium flex items-center gap-1 transition-all shrink-0"
              >
                <X className="w-3 h-3 text-rose-500" />
                Temizle
              </button>
            ) : (
              <span className="text-[11px] font-medium text-slate-400 shrink-0">
                İlk 5 • 1Y
              </span>
            )}
          </div>

          {/* GERÇEK KURUMSAL SÜTUN GRAFİĞİ (HİZALI %0 EKSENİ + DİNAMİK ETİKET) */}
          <div className="flex-1 flex flex-col justify-end pt-6">
            <div className="relative h-[185px] pl-9 pr-2 border-b border-slate-300/90">
              {/* Y-Ekseni Kılavuz Çizgileri */}
              <div
                className="absolute inset-0 pl-9 pointer-events-none flex flex-col justify-between"
                aria-hidden="true"
              >
                {[1, 0.75, 0.5, 0.25, 0].map((ratio) => {
                  const tick = Math.round(annualMaxScale * ratio);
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

              {/* Sütunlar */}
              <div className="relative z-10 grid grid-cols-5 gap-3 sm:gap-5 h-full items-end">
                {top5AnnualSectors.map((sector, idx) => {
                  const ret = sector.perf1Y ?? 0;
                  const isSelected = selectedSectorSlug === sector.slug;
                  const barPct = Math.max(
                    8,
                    Math.min(96, (Math.max(0, ret) / annualMaxScale) * 100)
                  );
                  const isTopThree = idx < 3;
                  const leaderSymbol = sector.topStocks[0]?.symbol || `${sector.stockCount} hisse`;

                  return (
                    <button
                      key={sector.slug}
                      onClick={() => handleSelectAnnualSector(sector.slug)}
                      aria-pressed={isSelected}
                      title={`${sector.name}: ${fmtPct(ret, true, 1)} — Lider: ${leaderSymbol}`}
                      className="group h-full flex flex-col justify-end items-center outline-none cursor-pointer"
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
                          isSelected
                            ? "bg-gradient-to-t from-[#02041A] via-[#040989] to-[#38BDF8] ring-2 ring-blue-500"
                            : isTopThree
                            ? "bg-gradient-to-t from-[#02041A] via-[#040989] to-[#2563EB]"
                            : "bg-gradient-to-t from-[#071B42] via-[#0E2B5D] to-[#3B82F6]"
                        )}
                      >
                        <span
                          className={cn(
                            "absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] font-bold tabular-nums whitespace-nowrap",
                            isSelected
                              ? "text-[#040989]"
                              : "text-[#0E1E38] group-hover:text-[#040989]"
                          )}
                        >
                          {fmtPct(ret, true, 1)}
                        </span>
                      </motion.div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* X-Ekseni Etiketleri (%0 Çizgisinin Altında) */}
            <div className="grid grid-cols-5 gap-3 sm:gap-5 pl-9 pr-2 pt-2">
              {top5AnnualSectors.map((sector) => {
                const isSelected = selectedSectorSlug === sector.slug;
                const leaderSymbol = sector.topStocks[0]?.symbol || `${sector.stockCount} hisse`;
                return (
                  <button
                    key={`lbl-${sector.slug}`}
                    onClick={() => handleSelectAnnualSector(sector.slug)}
                    className="text-center min-w-0 group cursor-pointer"
                  >
                    <p
                      className={cn(
                        "text-[10px] font-semibold leading-tight line-clamp-2 min-h-[24px] transition-colors",
                        isSelected
                          ? "text-[#040989] font-bold"
                          : "text-[#0E1E38] group-hover:text-[#040989]"
                      )}
                    >
                      {sector.name}
                    </p>
                    <p className="text-[9px] text-slate-400 truncate mt-0.5 font-medium">
                      {leaderSymbol}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SAĞ WIDGET: GÜNÜN ENLERİ (FİNAİ MENÜ LACİVERT GRADYANI — İLK 5) */}
        <div className="relative bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/15 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between h-[330px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/15 pb-2.5">
            <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight leading-tight">
              Günün Enleri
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
                En Çok Yükselen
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
                En Çok Düşen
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
                İşlem Hacmi
              </button>
            </div>
          </div>

          <div className="relative z-10 flex-1 flex flex-col justify-between divide-y divide-white/10 pt-0.5">
            {activeTopList.map((sec, idx) => {
              const chg = sec.change1D ?? 0;
              const isPos = chg > 0;
              const isNeg = chg < 0;
              const leader =
                activeTopTab === "losers"
                  ? sec.topLoser?.symbol || sec.topStocks[0]?.symbol
                  : sec.topGainer?.symbol || sec.topStocks[0]?.symbol;

              return (
                <Link
                  key={sec.slug}
                  href={`/varlik/sektor/${sec.slug}`}
                  className="flex items-center py-1.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.06] transition-all text-xs group"
                >
                  {/* Sıra + Sektör Adı (%42) */}
                  <div className="w-[42%] flex items-center gap-2.5 min-w-0 pr-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-400 group-hover:text-sky-300 w-5 shrink-0 text-center tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-white text-xs leading-tight group-hover:text-sky-300 transition-colors truncate">
                        {sec.name}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                        {sec.stockCount} hisse{leader ? ` • ${leader}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Piyasa Değeri (%20) */}
                  <div className="w-[20%] flex flex-col items-end pr-2 text-right">
                    <span className="font-semibold text-white tabular-nums text-xs">
                      {fmtCompactTL(sec.totalMarketCap)}
                    </span>
                    <span className="text-[9px] text-slate-400">Piyasa Değeri</span>
                  </div>

                  {/* Günlük Hacim (%19) */}
                  <div className="w-[19%] flex flex-col items-end pr-2 text-right">
                    <span className="font-semibold text-slate-200 tabular-nums text-xs">
                      {fmtCompactTL(sec.totalVolumeTL)}
                    </span>
                    <span className="text-[9px] text-slate-400">
                      Hacim ({fmtPct(sec.volumeSharePct, false, 1)})
                    </span>
                  </div>

                  {/* Değişim / Hacim Payı (%19) */}
                  <div className="w-[19%] flex flex-col items-end text-right">
                    {activeTopTab === "volume" ? (
                      <>
                        <span className="font-bold text-xs sm:text-sm text-white tabular-nums whitespace-nowrap">
                          {fmtPct(sec.volumeSharePct, false, 1)}
                        </span>
                        <span
                          className={cn(
                            "text-[9px] font-semibold tabular-nums",
                            isPos
                              ? "text-emerald-400"
                              : isNeg
                              ? "text-rose-400"
                              : "text-slate-300"
                          )}
                        >
                          {fmtPct(chg, true, 2)}
                        </span>
                      </>
                    ) : (
                      <>
                        <span
                          className={cn(
                            "font-bold text-xs sm:text-sm tabular-nums whitespace-nowrap",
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
                      </>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. BİRLEŞİK SEKTÖR TARAYICISI — KUTUSUZ (FRAMELESS)                   */}
      {/* ===================================================================== */}
      <section ref={screenerRef} className="w-full pt-2">
        {/* Üst Sekme & Arama Çubuğu (Elegant Segmented Seçenekler) */}
        <div className="pb-3.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/60 self-start">
            <button
              onClick={() => setScreenerTab("returns")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-200",
                screenerTab === "returns"
                  ? "bg-gradient-to-r from-[#02041A] to-[#040989] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0E1E38] hover:bg-white/60"
              )}
            >
              Getiri Matrisi
            </button>
            <button
              onClick={() => setScreenerTab("valuation")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-200",
                screenerTab === "valuation"
                  ? "bg-gradient-to-r from-[#02041A] to-[#040989] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0E1E38] hover:bg-white/60"
              )}
            >
              Değerleme & Çarpanlar
            </button>
            <button
              onClick={() => setScreenerTab("growth")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-200",
                screenerTab === "growth"
                  ? "bg-gradient-to-r from-[#02041A] to-[#040989] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0E1E38] hover:bg-white/60"
              )}
            >
              Büyüme, Temettü & Yabancı Payı
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {selectedSectorObj && (
              <button
                onClick={() => setSelectedSectorSlug(null)}
                className="px-2.5 py-1.5 bg-blue-50 text-blue-700 border border-blue-200/80 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-blue-100 transition-colors"
              >
                <span>{selectedSectorObj.name}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                aria-label="Sektör ara"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Sektör ara..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200/90 rounded-lg text-[#0E1E38] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#0E1E38] transition-all"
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
        </div>

        {/* TAB 1: ÇOKLU ZAMAN DİLİMİ GETİRİ MATRİSİ */}
        {screenerTab === "returns" && (
          <>
          <div className="md:hidden space-y-2.5">
            {(showAllSectors || searchQuery.trim() || selectedSectorSlug
              ? sortedReturnRows
              : sortedReturnRows.slice(0, 20)
            ).map((sec) => (
              <Link
                key={`mr-${sec.slug}`}
                href={`/varlik/sektor/${sec.slug}`}
                className="block rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0E1E38] truncate">
                    {sec.name} <span className="text-[10px] font-normal text-slate-400">({sec.stockCount})</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-numbers shrink-0">{fmtCompactTL(sec.totalMarketCap)}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-numbers">
                  {(
                    [
                      ["1G", sec.change1D, 2],
                      ["1H", sec.perf1W, 1],
                      ["1A", sec.perf1M, 1],
                      ["3A", sec.perf3M, 1],
                      ["YBB", sec.perfYTD, 1],
                      ["1Y", sec.perf1Y, 1]
                    ] as Array<[string, number | null, number]>
                  ).map(([label, val, dec]) => (
                    <div key={label} className="rounded-lg bg-slate-50 px-2 py-1 flex items-center justify-between gap-1">
                      <span className="text-[10px] text-slate-400 font-clash">{label}</span>
                      <span className={cn("font-semibold", val !== null && val > 0 ? "text-emerald-600" : val !== null && val < 0 ? "text-rose-600" : "text-slate-400")}>
                        {fmtPct(val, true, dec)}
                      </span>
                    </div>
                  ))}
                </div>
              </Link>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-500 font-semibold">
                  <th className="text-left py-3 pr-3">Sektör</th>
                  <th className="text-right py-3 px-3">Piyasa Değeri</th>
                  {(
                    [
                      ["change1D", "1G"],
                      ["perf1W", "1H"],
                      ["perf1M", "1A"],
                      ["perf3M", "3A"],
                      ["perfYTD", "YBB"],
                      ["perf1Y", "1Y"]
                    ] as Array<[ReturnSortKey, string]>
                  ).map(([key, label]) => (
                    <th key={key} className="text-right py-3 px-3">
                      <button
                        onClick={() => toggleRetSort(key)}
                        className="inline-flex items-center gap-1 hover:text-[#0E1E38] transition-colors"
                      >
                        {label}
                        {renderSortIcon(retSortKey === key, retSortDir)}
                      </button>
                    </th>
                  ))}
                  <th className="text-right py-3 pl-3">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {(showAllSectors || searchQuery.trim() || selectedSectorSlug
                  ? sortedReturnRows
                  : sortedReturnRows.slice(0, 20)
                ).map((sec) => (
                  <tr
                    key={sec.slug}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] transition-all duration-150 group"
                  >
                    <td className="py-3 pl-2 pr-3 rounded-l-lg">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="flex items-center gap-2 font-semibold text-[#0E1E38] group-hover:text-white transition-colors"
                      >
                        <span>{sec.name}</span>
                        <span className="text-[10px] font-normal text-slate-400 group-hover:text-blue-200/80">
                          ({sec.stockCount})
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-slate-600 group-hover:text-slate-200 tabular-nums">
                      {fmtCompactTL(sec.totalMarketCap)}
                    </td>
                    {(
                      [
                        sec.change1D,
                        sec.perf1W,
                        sec.perf1M,
                        sec.perf3M,
                        sec.perfYTD,
                        sec.perf1Y
                      ] as Array<number | null>
                    ).map((val, i) => {
                      const pos = val !== null && val > 0;
                      const neg = val !== null && val < 0;
                      return (
                        <td
                          key={i}
                          className={cn(
                            "py-3 px-3 text-right font-semibold tabular-nums transition-colors",
                            pos
                              ? "text-emerald-600 group-hover:text-emerald-300"
                              : neg
                              ? "text-rose-600 group-hover:text-rose-300"
                              : "text-slate-400 group-hover:text-slate-300"
                          )}
                        >
                          {fmtPct(val, true, i === 0 ? 2 : 1)}
                        </td>
                      );
                    })}
                    <td className="py-3 pl-3 pr-2 rounded-r-lg text-right">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-white transition-colors"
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
          </>
        )}

        {/* TAB 2: DEĞERLEME & ÇARPANLAR */}
        {screenerTab === "valuation" && (
          <>
          <div className="md:hidden space-y-2.5">
            {(showAllSectors || searchQuery.trim() || selectedSectorSlug
              ? sortedRatioRows
              : sortedRatioRows.slice(0, 20)
            ).map((sec) => (
              <Link
                key={`mv-${sec.slug}`}
                href={`/varlik/sektor/${sec.slug}`}
                className="block rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0E1E38] truncate">
                    {sec.name} <span className="text-[10px] font-normal text-slate-400">({sec.stockCount})</span>
                  </span>
                  <span className="text-[11px] font-medium text-[#0E1E38] font-numbers shrink-0">{fmtCompactTL(sec.totalMarketCap)}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-numbers">
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">F/K</span><span className="text-slate-700 font-semibold">{fmtMult(sec.avgPE)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">PD/DD</span><span className="text-slate-700 font-semibold">{fmtMult(sec.avgPB)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">FD/FAVÖK</span><span className="text-slate-600">{fmtMult(sec.avgEvEbitda)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">ROE</span><span className={cn("font-semibold", sec.avgROE !== null && sec.avgROE > 0 ? "text-emerald-600" : sec.avgROE !== null && sec.avgROE < 0 ? "text-rose-600" : "text-slate-400")}>{fmtPct(sec.avgROE, false, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">Net Marj</span><span className={cn(sec.avgNetMargin !== null && sec.avgNetMargin > 0 ? "text-emerald-600" : sec.avgNetMargin !== null && sec.avgNetMargin < 0 ? "text-rose-600" : "text-slate-400")}>{fmtPct(sec.avgNetMargin, false, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">Cari Oran</span><span className="text-slate-600">{fmtMult(sec.avgCurrentRatio)}</span></div>
                </div>
              </Link>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-500 font-semibold">
                  <th className="text-left py-3 pr-3">Sektör</th>
                  {(
                    [
                      ["totalMarketCap", "Piyasa Değeri"],
                      ["avgPE", "Ort. F/K"],
                      ["avgPB", "Ort. PD/DD"],
                      ["avgEvEbitda", "FD/FAVÖK"],
                      ["avgROE", "Ort. ROE"],
                      ["avgNetMargin", "Net Marj"],
                      ["avgCurrentRatio", "Cari Oran"],
                      ["avgNetDebtToEbitda", "Net Borç/FAVÖK"]
                    ] as Array<[RatioSortKey, string]>
                  ).map(([key, label]) => (
                    <th key={key} className="text-right py-3 px-3">
                      <button
                        onClick={() => toggleRatioSort(key)}
                        className="inline-flex items-center gap-1 hover:text-[#0E1E38] transition-colors"
                      >
                        {label}
                        {renderSortIcon(ratioSortKey === key, ratioSortDir)}
                      </button>
                    </th>
                  ))}
                  <th className="text-right py-3 pl-3">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {(showAllSectors || searchQuery.trim() || selectedSectorSlug
                  ? sortedRatioRows
                  : sortedRatioRows.slice(0, 20)
                ).map((sec) => (
                  <tr
                    key={sec.slug}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] transition-all duration-150 group"
                  >
                    <td className="py-3 pl-2 pr-3 rounded-l-lg">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="flex items-center gap-2 font-semibold text-[#0E1E38] group-hover:text-white transition-colors"
                      >
                        <span>{sec.name}</span>
                        <span className="text-[10px] font-normal text-slate-400 group-hover:text-blue-200/80">
                          ({sec.stockCount})
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[#0E1E38] group-hover:text-white tabular-nums">
                      {fmtCompactTL(sec.totalMarketCap)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-700 group-hover:text-white tabular-nums">
                      {fmtMult(sec.avgPE)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-700 group-hover:text-white tabular-nums">
                      {fmtMult(sec.avgPB)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 group-hover:text-slate-200 tabular-nums">
                      {fmtMult(sec.avgEvEbitda)}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-semibold tabular-nums transition-colors",
                        sec.avgROE !== null && sec.avgROE > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : sec.avgROE !== null && sec.avgROE < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(sec.avgROE, false, 1)}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-medium tabular-nums transition-colors",
                        sec.avgNetMargin !== null && sec.avgNetMargin > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : sec.avgNetMargin !== null && sec.avgNetMargin < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(sec.avgNetMargin, false, 1)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 group-hover:text-slate-200 tabular-nums">
                      {fmtMult(sec.avgCurrentRatio)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 group-hover:text-slate-200 tabular-nums">
                      {fmtMult(sec.avgNetDebtToEbitda)}
                    </td>
                    <td className="py-3 pl-3 pr-2 rounded-r-lg text-right">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-white transition-colors"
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
          </>
        )}

        {/* TAB 3: BÜYÜME, TEMETTÜ & YABANCI PAYI */}
        {screenerTab === "growth" && (
          <>
          <div className="md:hidden space-y-2.5">
            {(showAllSectors || searchQuery.trim() || selectedSectorSlug
              ? sortedGrowthRows
              : sortedGrowthRows.slice(0, 20)
            ).map((sec) => (
              <Link
                key={`mg-${sec.slug}`}
                href={`/varlik/sektor/${sec.slug}`}
                className="block rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0E1E38] truncate">
                    {sec.name} <span className="text-[10px] font-normal text-slate-400">({sec.stockCount})</span>
                  </span>
                  <span className="text-[11px] text-slate-500 font-numbers shrink-0">{fmtCompactTL(sec.totalVolumeTL)}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-numbers">
                  <div className="rounded-lg bg-slate-50 px-2.5 py-1 flex justify-between"><span className="text-[10px] text-slate-400 font-clash">Ciro Büy.</span><span className={cn("font-semibold", sec.avgRevenueGrowth !== null && sec.avgRevenueGrowth > 0 ? "text-emerald-600" : sec.avgRevenueGrowth !== null && sec.avgRevenueGrowth < 0 ? "text-rose-600" : "text-slate-400")}>{fmtPct(sec.avgRevenueGrowth, true, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2.5 py-1 flex justify-between"><span className="text-[10px] text-slate-400 font-clash">Net Kâr Büy.</span><span className={cn("font-semibold", sec.avgNetIncomeGrowth !== null && sec.avgNetIncomeGrowth > 0 ? "text-emerald-600" : sec.avgNetIncomeGrowth !== null && sec.avgNetIncomeGrowth < 0 ? "text-rose-600" : "text-slate-400")}>{fmtPct(sec.avgNetIncomeGrowth, true, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2.5 py-1 flex justify-between"><span className="text-[10px] text-slate-400 font-clash">Temettü</span><span className="font-semibold text-[#0E1E38]">{fmtPct(sec.avgDividendYield, false, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2.5 py-1 flex justify-between"><span className="text-[10px] text-slate-400 font-clash">Yabancı %</span><span className="font-semibold text-blue-700">{fmtPct(sec.avgForeignRatio, false, 1)}</span></div>
                </div>
              </Link>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200/80 text-slate-500 font-semibold">
                  <th className="text-left py-3 pr-3">Sektör</th>
                  {(
                    [
                      ["avgRevenueGrowth", "Ciro Büyümesi (YoY)"],
                      ["avgNetIncomeGrowth", "Net Kâr Büyümesi"],
                      ["avgDividendYield", "Temettü Verimi"],
                      ["avgForeignRatio", "Yabancı Payı"],
                      ["totalVolumeTL", "Günlük Hacim"]
                    ] as Array<[GrowthSortKey, string]>
                  ).map(([key, label]) => (
                    <th key={key} className="text-right py-3 px-3">
                      <button
                        onClick={() => toggleGrowthSort(key)}
                        className="inline-flex items-center gap-1 hover:text-[#0E1E38] transition-colors"
                      >
                        {label}
                        {renderSortIcon(growthSortKey === key, growthSortDir)}
                      </button>
                    </th>
                  ))}
                  <th className="text-right py-3 pl-3">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60">
                {(showAllSectors || searchQuery.trim() || selectedSectorSlug
                  ? sortedGrowthRows
                  : sortedGrowthRows.slice(0, 20)
                ).map((sec) => (
                  <tr
                    key={sec.slug}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] transition-all duration-150 group"
                  >
                    <td className="py-3 pl-2 pr-3 rounded-l-lg">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="flex items-center gap-2 font-semibold text-[#0E1E38] group-hover:text-white transition-colors"
                      >
                        <span>{sec.name}</span>
                        <span className="text-[10px] font-normal text-slate-400 group-hover:text-blue-200/80">
                          ({sec.stockCount})
                        </span>
                      </Link>
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-semibold tabular-nums transition-colors",
                        sec.avgRevenueGrowth !== null && sec.avgRevenueGrowth > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : sec.avgRevenueGrowth !== null && sec.avgRevenueGrowth < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(sec.avgRevenueGrowth, true, 1)}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-semibold tabular-nums transition-colors",
                        sec.avgNetIncomeGrowth !== null && sec.avgNetIncomeGrowth > 0
                          ? "text-emerald-600 group-hover:text-emerald-300"
                          : sec.avgNetIncomeGrowth !== null && sec.avgNetIncomeGrowth < 0
                          ? "text-rose-600 group-hover:text-rose-300"
                          : "text-slate-400 group-hover:text-slate-300"
                      )}
                    >
                      {fmtPct(sec.avgNetIncomeGrowth, true, 1)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[#0E1E38] group-hover:text-white tabular-nums">
                      {fmtPct(sec.avgDividendYield, false, 1)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-blue-700 group-hover:text-sky-300 tabular-nums">
                      {fmtPct(sec.avgForeignRatio, false, 1)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 group-hover:text-slate-200 tabular-nums">
                      {fmtCompactTL(sec.totalVolumeTL)}
                    </td>
                    <td className="py-3 pl-3 pr-2 rounded-r-lg text-right">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-white transition-colors"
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
          </>
        )}

        {/* İlk 20 Sektör -> Ortada "Daha Fazlası İçin" Butonu */}
        {!searchQuery.trim() && !selectedSectorSlug && filteredSectors.length > 20 && (
          <div className="flex justify-center pt-5 pb-1">
            <button
              type="button"
              onClick={() => setShowAllSectors((prev) => !prev)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold text-[#0E1E38] bg-white hover:bg-slate-100 border border-slate-200/90 shadow-2xs transition-all cursor-pointer"
            >
              {showAllSectors ? (
                <>
                  <span>Daha Az Göster</span>
                  <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                </>
              ) : (
                <>
                  <span>Daha Fazlası İçin ({filteredSectors.length - 20} Sektör Daha)</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* 4. EN ALT: KUTUSUZ KIYASLAMA (LACİVERT GRADYAN) + KUTUSUZ RADAR       */}
      {/* ===================================================================== */}
      <section className="w-full pt-4 border-t border-slate-200/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* SOL YARI: İKİ SEKTÖRÜ BİREBİR KIYASLA (LACİVERT GRADYAN TABLO, KUTUSUZ) */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#0E1E38]" />
                <h2 className="text-sm font-bold text-[#0E1E38]">
                  İki Sektörü Birebir Kıyasla
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Birinci sektör seçimi"
                  value={sectorASlug}
                  onChange={(e) => setSectorASlug(e.target.value)}
                  className="text-xs font-semibold text-[#0E1E38] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {sectors.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] font-bold text-slate-400">vs</span>
                <select
                  aria-label="İkinci sektör seçimi"
                  value={sectorBSlug}
                  onChange={(e) => setSectorBSlug(e.target.value)}
                  className="text-xs font-semibold text-[#0E1E38] bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  {sectors.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {sectorA && sectorB && (
              <div className="relative overflow-x-auto rounded-2xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white shadow-lg border border-white/15">
                <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />
                <table className="relative z-10 w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-300">
                      <th className="text-left py-3 px-4 font-semibold">Metrik</th>
                      <th className="text-right py-3 px-4 font-semibold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-sky-400" />
                          {sectorA.name}
                        </span>
                      </th>
                      <th className="text-right py-3 px-4 font-semibold text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          {sectorB.name}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {comparisonRows.map((row) => {
                      const aWins =
                        row.aNum !== null &&
                        row.bNum !== null &&
                        (row.lowerIsBetter ? row.aNum < row.bNum : row.aNum > row.bNum);
                      const bWins =
                        row.aNum !== null &&
                        row.bNum !== null &&
                        (row.lowerIsBetter ? row.bNum < row.aNum : row.bNum > row.aNum);
                      return (
                        <tr key={row.label} className="hover:bg-white/[0.04] transition-colors">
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
            )}
          </div>

          {/* SAĞ YARI: SEKTÖR ROTASYON RADARI (1A vs 1Y) — KUTUSUZ */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#0E1E38]" />
                <h2 className="text-sm font-bold text-[#0E1E38]">
                  Sektör Rotasyon Radarı (1A vs 1Y)
                </h2>
              </div>
              <span className="text-[11px] text-slate-400 font-medium">
                Yatay: 1Y • Dikey: 1A
              </span>
            </div>

            {rotationModel ? (
              <div className="relative flex-1 min-h-[340px] overflow-hidden">
                {/* 0 Eksen Çizgileri */}
                <div
                  className="absolute top-0 bottom-0 border-l border-dashed border-slate-300 pointer-events-none"
                  style={{ left: `${rotationModel.zeroXPct}%` }}
                />
                <div
                  className="absolute left-0 right-0 border-t border-dashed border-slate-300 pointer-events-none"
                  style={{ top: `${rotationModel.zeroYPct}%` }}
                />

                {/* 4 Kadran Etiketi */}
                <span className="absolute top-2 left-2 text-[10px] font-semibold text-blue-600/80 pointer-events-none">
                  Yeni Uyananlar
                </span>
                <span className="absolute top-2 right-2 text-[10px] font-semibold text-emerald-600/80 pointer-events-none">
                  Trendini Sürdürenler
                </span>
                <span className="absolute bottom-2 left-2 text-[10px] font-semibold text-rose-500/80 pointer-events-none">
                  Dipte Bekleyenler
                </span>
                <span className="absolute bottom-2 right-2 text-[10px] font-semibold text-amber-600/80 pointer-events-none">
                  Yorgunlaşanlar
                </span>

                {/* Sektör Noktaları */}
                {rotationModel.points.map((pt) => {
                  const isA = pt.sector.slug === sectorASlug;
                  const isB = pt.sector.slug === sectorBSlug;
                  const shortLabel = pt.sector.name.split(" ")[0].replace(",", "");

                  return (
                    <button
                      key={pt.sector.slug}
                      type="button"
                      onMouseEnter={() => setHoveredRot(pt)}
                      onMouseLeave={() => setHoveredRot(null)}
                      onClick={() => {
                        if (!isA && !isB) setSectorBSlug(pt.sector.slug);
                      }}
                      style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                      className={cn(
                        "absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group focus:outline-none transition-transform",
                        isA || isB ? "z-20 scale-110" : "z-10 hover:z-30 hover:scale-125"
                      )}
                    >
                      <span
                        className={cn(
                          "rounded-full transition-all",
                          isA
                            ? "w-3.5 h-3.5 bg-blue-600 ring-4 ring-blue-200 shadow-sm"
                            : isB
                            ? "w-3.5 h-3.5 bg-emerald-600 ring-4 ring-emerald-200 shadow-sm"
                            : "w-2 h-2 bg-[#0E1E38]/75 group-hover:bg-[#0E1E38]"
                        )}
                      />
                      <span
                        className={cn(
                          "text-[9px] mt-0.5 whitespace-nowrap leading-none px-1 rounded",
                          isA
                            ? "font-bold text-blue-700 bg-[#F8FAFC]/90"
                            : isB
                            ? "font-bold text-emerald-700 bg-[#F8FAFC]/90"
                            : "font-medium text-slate-500"
                        )}
                      >
                        {shortLabel}
                      </span>
                    </button>
                  );
                })}

                {/* Hover Tooltip */}
                {hoveredRot && (
                  <div
                    className="absolute z-40 pointer-events-none bg-[#0E1E38] text-white rounded-xl px-3 py-2 shadow-lg text-[11px] min-w-[165px]"
                    style={{
                      left:
                        hoveredRot.xPct > 60
                          ? `calc(${hoveredRot.xPct}% - 175px)`
                          : `calc(${hoveredRot.xPct}% + 12px)`,
                      top:
                        hoveredRot.yPct > 65
                          ? `calc(${hoveredRot.yPct}% - 72px)`
                          : `calc(${hoveredRot.yPct}% + 10px)`
                    }}
                  >
                    <p className="font-bold text-white mb-1">{hoveredRot.sector.name}</p>
                    <div className="flex justify-between gap-3 text-slate-300 tabular-nums">
                      <span>1Y Getiri:</span>
                      <span className="font-semibold text-white">
                        {fmtPct(hoveredRot.sector.perf1Y, true, 1)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3 text-slate-300 tabular-nums">
                      <span>1A Getiri:</span>
                      <span className="font-semibold text-white">
                        {fmtPct(hoveredRot.sector.perf1M, true, 1)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 min-h-[340px] flex items-center justify-center text-xs text-slate-400">
                Rotasyon verisi hesaplanıyor...
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
