"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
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
  SectorAggregateItem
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

const WEIGHT_COLORS = [
  "#0E1E38",
  "#1D4ED8",
  "#0284C7",
  "#0D9488",
  "#4F46E5",
  "#D97706",
  "#475569",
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

  // Top-left bar chart selection (scrolls & filters screener)
  const [selectedSectorSlug, setSelectedSectorSlug] = useState<string | null>(null);

  // Top-right Günün Enleri tab
  const [activeTopTab, setActiveTopTab] = useState<TopEnlerTab>("gainers");

  // Middle unified Sector Screener state
  const [screenerTab, setScreenerTab] = useState<ScreenerTab>("returns");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [retSortKey, setRetSortKey] = useState<ReturnSortKey>("change1D");
  const [retSortDir, setRetSortDir] = useState<"asc" | "desc">("desc");

  const [ratioSortKey, setRatioSortKey] = useState<RatioSortKey>("totalMarketCap");
  const [ratioSortDir, setRatioSortDir] = useState<"asc" | "desc">("desc");

  const [growthSortKey, setGrowthSortKey] = useState<GrowthSortKey>("avgRevenueGrowth");
  const [growthSortDir, setGrowthSortDir] = useState<"asc" | "desc">("desc");

  // Bottom unified 1v1 Comparison + Rotation Radar state
  const [sectorASlug, setSectorASlug] = useState<string>(sectors[0]?.slug || "banka");
  const [sectorBSlug, setSectorBSlug] = useState<string>(sectors[1]?.slug || "sinai");
  const [hoveredRot, setHoveredRot] = useState<{
    sector: SectorAggregateItem;
    xPct: number;
    yPct: number;
  } | null>(null);

  // 1) Top 5 Sectors by Live 1Y Annual Return (strictly first 5!)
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

  // 2) Günün Enleri (Top 5 Gainers / Top 5 Losers / Top 5 Daily TL Volume)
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

  // 3) Frameless BIST Market Cap Sector Weight
  const weightItems = useMemo(() => {
    const sorted = [...sectors].sort((a, b) => b.totalMarketCap - a.totalMarketCap);
    const top7 = sorted.slice(0, 7);
    const others = sorted.slice(7);
    const othersShare = others.reduce((acc, s) => acc + s.marketCapSharePct, 0);
    const othersMcap = others.reduce((acc, s) => acc + s.totalMarketCap, 0);

    const list = [
      ...top7.map((s) => ({
        name: s.name,
        slug: s.slug,
        share: s.marketCapSharePct,
        mcap: s.totalMarketCap,
        stockCount: s.stockCount
      })),
      ...(othersShare > 0.1
        ? [
            {
              name: `Diğer ${others.length} Sektör`,
              slug: "",
              share: othersShare,
              mcap: othersMcap,
              stockCount: others.reduce((acc, s) => acc + s.stockCount, 0)
            }
          ]
        : [])
    ];

    const r = 64;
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

  // 5) Bottom Unified 1v1 Comparison + Rotation Radar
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
    <div className="p-3 sm:p-5 md:p-6 min-h-screen bg-[#F8FAFC] space-y-6 w-full max-w-full overflow-x-hidden">
      {/* ===================================================================== */}
      {/* 1. ÜST SIRA: SEKTÖRLER YILLIK GETİRİLERİ (İLK 5) & GÜNÜN ENLERİ       */}
      {/* /varlik sayfası ile birebir aynı boyut (h-[390px]) ve editoryal stil  */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 w-full items-stretch">
        {/* SOL WIDGET: SEKTÖRLER YILLIK GETİRİLERİ (SADECE İLK 5 — CANLI 1Y) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between h-[390px] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-base font-semibold text-[#0E1E38] tracking-tight leading-tight truncate">
                Sektörler Yıllık Getirileri
              </h1>
              {selectedSectorObj && (
                <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200/70 font-semibold px-2 py-0.5 rounded-full truncate">
                  Seçili: {selectedSectorObj.name}
                </span>
              )}
            </div>
            {selectedSectorObj ? (
              <button
                onClick={() => setSelectedSectorSlug(null)}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-medium flex items-center gap-1 transition-all shrink-0"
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

          <div className="relative flex-1 pt-3">
            <div
              className="absolute inset-x-0 top-3 bottom-12 flex flex-col justify-between pointer-events-none"
              aria-hidden="true"
            >
              {[1, 0.75, 0.5, 0.25, 0].map((ratio) => {
                const tick = Math.round(annualMaxScale * ratio);
                return (
                  <div key={tick} className="border-t border-dashed border-slate-100 relative">
                    <span className="absolute -top-2.5 -left-0.5 text-[8px] font-semibold text-slate-300 bg-white pr-1 tabular-nums">
                      %{tick}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="relative grid grid-cols-5 gap-2 sm:gap-4 items-end pl-6 h-[265px]">
              {top5AnnualSectors.map((sector, idx) => {
                const ret = sector.perf1Y ?? 0;
                const isSelected = selectedSectorSlug === sector.slug;
                const chartHeight = Math.max(
                  16,
                  Math.min(100, (Math.max(0, ret) / annualMaxScale) * 100)
                );
                const isTopThree = idx < 3;
                const leaderSymbol = sector.topStocks[0]?.symbol || `${sector.stockCount} hisse`;

                return (
                  <button
                    key={sector.slug}
                    onClick={() => handleSelectAnnualSector(sector.slug)}
                    aria-pressed={isSelected}
                    title={`${sector.name}: ${fmtPct(ret, true, 1)} — Lider: ${leaderSymbol}`}
                    className={cn(
                      "group h-full min-w-0 flex flex-col justify-end items-center rounded-xl outline-none transition-all duration-200",
                      isSelected && "bg-blue-50/50"
                    )}
                  >
                    <div
                      className={cn(
                        "mb-2 inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums transition-all duration-200 whitespace-nowrap",
                        isSelected
                          ? "bg-[#071B42] text-white shadow-sm ring-1 ring-blue-500"
                          : "bg-slate-50 text-[#0E1E38] border border-slate-200/80 group-hover:bg-[#0E1E38] group-hover:text-white"
                      )}
                    >
                      {fmtPct(ret, true, 1)}
                    </div>

                    <div className="w-full flex items-end justify-center h-[185px]">
                      <div className="w-full max-w-[54px] min-w-[24px] h-full bg-slate-100/50 rounded-t-xl relative flex items-end justify-center overflow-hidden">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${chartHeight}%` }}
                          transition={{
                            duration: 0.72,
                            delay: idx * 0.06,
                            ease: [0.22, 1, 0.36, 1]
                          }}
                          className={cn(
                            "w-full rounded-t-xl transition-all duration-300 relative overflow-hidden",
                            isSelected
                              ? "bg-gradient-to-t from-[#020617] via-[#0E2B5D] to-[#2563EB] ring-2 ring-blue-500 shadow-md shadow-blue-900/30"
                              : isTopThree
                              ? "bg-gradient-to-t from-[#071B42] via-[#0E2B5D] to-[#1D4ED8] group-hover:from-[#030C20] group-hover:to-[#2563EB]"
                              : "bg-gradient-to-t from-[#0E1E38] via-[#1E3A8A] to-[#3B82F6] group-hover:from-[#071B42] group-hover:to-[#2563EB]"
                          )}
                        >
                          <div className="absolute inset-x-0 top-0 h-[2px] bg-sky-200/90 shadow-xs" />
                        </motion.div>
                      </div>
                    </div>

                    <div className="w-full pt-2 px-0.5 text-center">
                      <p
                        className={cn(
                          "text-[10px] font-medium leading-tight line-clamp-2 min-h-[24px] transition-colors",
                          isSelected ? "text-blue-700 font-bold" : "text-[#0E1E38]"
                        )}
                      >
                        {sector.name}
                      </p>
                      <p className="text-[9px] text-slate-400 mt-0.5 truncate font-medium">
                        {leaderSymbol}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SAĞ WIDGET: GÜNÜN ENLERİ (SEKTÖRLER — İLK 5) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between h-[390px] overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-[#0E1E38] tracking-tight leading-tight">
              Günün Enleri
            </h2>

            <div className="flex items-center gap-4 sm:gap-5 self-start sm:self-auto">
              <button
                onClick={() => setActiveTopTab("gainers")}
                className={cn(
                  "text-xs pb-1 transition-all flex items-center gap-1.5 border-b-2",
                  activeTopTab === "gainers"
                    ? "border-[#0E1E38] text-[#0E1E38] font-bold"
                    : "border-transparent text-slate-400 hover:text-slate-700 font-medium"
                )}
              >
                <TrendingUp
                  className={cn(
                    "w-3.5 h-3.5",
                    activeTopTab === "gainers" ? "text-emerald-600" : "text-slate-400"
                  )}
                />
                En Çok Yükselen
              </button>
              <button
                onClick={() => setActiveTopTab("losers")}
                className={cn(
                  "text-xs pb-1 transition-all flex items-center gap-1.5 border-b-2",
                  activeTopTab === "losers"
                    ? "border-[#0E1E38] text-[#0E1E38] font-bold"
                    : "border-transparent text-slate-400 hover:text-slate-700 font-medium"
                )}
              >
                <TrendingDown
                  className={cn(
                    "w-3.5 h-3.5",
                    activeTopTab === "losers" ? "text-rose-600" : "text-slate-400"
                  )}
                />
                En Çok Düşen
              </button>
              <button
                onClick={() => setActiveTopTab("volume")}
                className={cn(
                  "text-xs pb-1 transition-all flex items-center gap-1.5 border-b-2",
                  activeTopTab === "volume"
                    ? "border-[#0E1E38] text-[#0E1E38] font-bold"
                    : "border-transparent text-slate-400 hover:text-slate-700 font-medium"
                )}
              >
                <Flame
                  className={cn(
                    "w-3.5 h-3.5",
                    activeTopTab === "volume" ? "text-amber-500" : "text-slate-400"
                  )}
                />
                İşlem Hacmi
              </button>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between divide-y divide-slate-100/90 pt-1">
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
                  className="flex items-center py-2.5 px-2 -mx-2 rounded-lg hover:bg-slate-50/90 transition-all text-xs group"
                >
                  {/* Sıra + Sektör Adı (%42) */}
                  <div className="w-[42%] flex items-center gap-2.5 min-w-0 pr-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-400 group-hover:text-slate-700 w-5 shrink-0 text-center tabular-nums">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-[#0E1E38] text-xs leading-tight group-hover:text-blue-600 transition-colors truncate">
                        {sec.name}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                        {sec.stockCount} hisse{leader ? ` • ${leader}` : ""}
                      </p>
                    </div>
                  </div>

                  {/* Piyasa Değeri (%20) */}
                  <div className="w-[20%] flex flex-col items-end pr-2 text-right">
                    <span className="font-semibold text-[#0E1E38] tabular-nums text-xs">
                      {fmtCompactTL(sec.totalMarketCap)}
                    </span>
                    <span className="text-[9px] text-slate-400">Piyasa Değeri</span>
                  </div>

                  {/* Günlük Hacim (%19) */}
                  <div className="w-[19%] flex flex-col items-end pr-2 text-right">
                    <span className="font-semibold text-slate-700 tabular-nums text-xs">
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
                        <span className="font-bold text-xs sm:text-sm text-[#0E1E38] tabular-nums whitespace-nowrap">
                          {fmtPct(sec.volumeSharePct, false, 1)}
                        </span>
                        <span
                          className={cn(
                            "text-[9px] font-semibold tabular-nums",
                            isPos
                              ? "text-emerald-600"
                              : isNeg
                              ? "text-rose-600"
                              : "text-slate-400"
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
                              ? "text-emerald-600"
                              : isNeg
                              ? "text-rose-600"
                              : "text-slate-500"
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
      {/* 2. BIST PİYASA DEĞERİ SEKTÖR AĞIRLIĞI — KUTUSUZ (FRAMELESS) ELEGANT   */}
      {/* ===================================================================== */}
      <section aria-label="BIST Piyasa Değeri Sektör Ağırlığı" className="py-2 px-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#0E1E38] tracking-tight">
              BIST Piyasa Değeri Sektör Ağırlığı
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {initialData.totalSectors} sektör • {initialData.totalStocks} BIST hissesi toplam
              piyasa değeri dağılımı
            </p>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Toplam PD
            </span>
            <span className="text-xl font-bold text-[#0E1E38] tabular-nums">
              {fmtCompactTL(initialData.totalBistMarketCap)}
            </span>
          </div>
        </div>

        {/* Zarif Yatay Dağılım Şeridi */}
        <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-200/70 mb-5">
          {weightItems.map((item) => (
            <div
              key={item.name}
              style={{ width: `${Math.max(item.share, 0.8)}%`, backgroundColor: item.color }}
              title={`${item.name}: ${fmtPct(item.share, false, 1)} (${fmtCompactTL(item.mcap)})`}
              className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full border-r border-white/60 last:border-r-0"
            />
          ))}
        </div>

        {/* Kutusuz İnce Halka + 2 Sütunlu Editoryal Legend */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-3 flex justify-center md:justify-start">
            <div className="relative w-36 h-36">
              <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r="64"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="12"
                />
                {weightItems.map((item) => (
                  <circle
                    key={item.name}
                    cx="80"
                    cy="80"
                    r="64"
                    fill="none"
                    stroke={item.color}
                    strokeWidth="12"
                    strokeDasharray={`${Math.max(0, item.len - 1.5)} ${item.c}`}
                    strokeDashoffset={-item.sliceOffset}
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[10px] font-medium text-slate-400">BIST Toplam</span>
                <span className="text-sm font-bold text-[#0E1E38] tabular-nums mt-0.5">
                  {fmtCompactTL(initialData.totalBistMarketCap)}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
            {weightItems.map((item) => {
              const rowContent = (
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/70 group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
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

              return item.slug ? (
                <Link key={item.name} href={`/varlik/sektor/${item.slug}`}>
                  {rowContent}
                </Link>
              ) : (
                <div key={item.name}>{rowContent}</div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. BİRLEŞİK SEKTÖR TARAYICISI (HİSSELER SAYFASI TARAYICISI MANTIĞINDA)*/}
      {/* ===================================================================== */}
      <section
        ref={screenerRef}
        className="w-full bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden"
      >
        {/* Üst Sekme & Arama Çubuğu */}
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-5">
            <button
              onClick={() => setScreenerTab("returns")}
              className={cn(
                "text-sm pb-1.5 border-b-2 transition-all",
                screenerTab === "returns"
                  ? "border-[#0E1E38] text-[#0E1E38] font-bold"
                  : "border-transparent text-slate-400 hover:text-slate-700 font-medium"
              )}
            >
              Getiri Matrisi
            </button>
            <button
              onClick={() => setScreenerTab("valuation")}
              className={cn(
                "text-sm pb-1.5 border-b-2 transition-all",
                screenerTab === "valuation"
                  ? "border-[#0E1E38] text-[#0E1E38] font-bold"
                  : "border-transparent text-slate-400 hover:text-slate-700 font-medium"
              )}
            >
              Değerleme & Çarpanlar
            </button>
            <button
              onClick={() => setScreenerTab("growth")}
              className={cn(
                "text-sm pb-1.5 border-b-2 transition-all",
                screenerTab === "growth"
                  ? "border-[#0E1E38] text-[#0E1E38] font-bold"
                  : "border-transparent text-slate-400 hover:text-slate-700 font-medium"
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
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Sektör ara..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-[#0E1E38] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#0E1E38] transition-all"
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
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold">
                  <th className="text-left py-3 px-5">Sektör</th>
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
                  <th className="text-right py-3 px-5">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedReturnRows.map((sec) => (
                  <tr
                    key={sec.slug}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="py-3 px-5">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="flex items-center gap-2 font-semibold text-[#0E1E38] group-hover:text-blue-700 transition-colors"
                      >
                        <span>{sec.name}</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          ({sec.stockCount})
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-slate-600 tabular-nums">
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
                            "py-3 px-3 text-right font-semibold tabular-nums",
                            pos
                              ? "text-emerald-600"
                              : neg
                              ? "text-rose-600"
                              : "text-slate-400"
                          )}
                        >
                          {fmtPct(val, true, i === 0 ? 2 : 1)}
                        </td>
                      );
                    })}
                    <td className="py-3 px-5 text-right">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-[#0E1E38] transition-colors"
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
        {screenerTab === "valuation" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold">
                  <th className="text-left py-3 px-5">Sektör</th>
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
                  <th className="text-right py-3 px-5">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedRatioRows.map((sec) => (
                  <tr
                    key={sec.slug}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="py-3 px-5">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="flex items-center gap-2 font-semibold text-[#0E1E38] group-hover:text-blue-700 transition-colors"
                      >
                        <span>{sec.name}</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          ({sec.stockCount})
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[#0E1E38] tabular-nums">
                      {fmtCompactTL(sec.totalMarketCap)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums">
                      {fmtMult(sec.avgPE)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-700 tabular-nums">
                      {fmtMult(sec.avgPB)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 tabular-nums">
                      {fmtMult(sec.avgEvEbitda)}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-semibold tabular-nums",
                        sec.avgROE !== null && sec.avgROE > 0
                          ? "text-emerald-600"
                          : sec.avgROE !== null && sec.avgROE < 0
                          ? "text-rose-600"
                          : "text-slate-400"
                      )}
                    >
                      {fmtPct(sec.avgROE, false, 1)}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-medium tabular-nums",
                        sec.avgNetMargin !== null && sec.avgNetMargin > 0
                          ? "text-emerald-600"
                          : sec.avgNetMargin !== null && sec.avgNetMargin < 0
                          ? "text-rose-600"
                          : "text-slate-400"
                      )}
                    >
                      {fmtPct(sec.avgNetMargin, false, 1)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 tabular-nums">
                      {fmtMult(sec.avgCurrentRatio)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 tabular-nums">
                      {fmtMult(sec.avgNetDebtToEbitda)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-[#0E1E38] transition-colors"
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

        {/* TAB 3: BÜYÜME, TEMETTÜ & YABANCI PAYI */}
        {screenerTab === "growth" && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-semibold">
                  <th className="text-left py-3 px-5">Sektör</th>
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
                  <th className="text-right py-3 px-5">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedGrowthRows.map((sec) => (
                  <tr
                    key={sec.slug}
                    className="hover:bg-slate-50/80 transition-colors group"
                  >
                    <td className="py-3 px-5">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="flex items-center gap-2 font-semibold text-[#0E1E38] group-hover:text-blue-700 transition-colors"
                      >
                        <span>{sec.name}</span>
                        <span className="text-[10px] font-normal text-slate-400">
                          ({sec.stockCount})
                        </span>
                      </Link>
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-semibold tabular-nums",
                        sec.avgRevenueGrowth !== null && sec.avgRevenueGrowth > 0
                          ? "text-emerald-600"
                          : sec.avgRevenueGrowth !== null && sec.avgRevenueGrowth < 0
                          ? "text-rose-600"
                          : "text-slate-400"
                      )}
                    >
                      {fmtPct(sec.avgRevenueGrowth, true, 1)}
                    </td>
                    <td
                      className={cn(
                        "py-3 px-3 text-right font-semibold tabular-nums",
                        sec.avgNetIncomeGrowth !== null && sec.avgNetIncomeGrowth > 0
                          ? "text-emerald-600"
                          : sec.avgNetIncomeGrowth !== null && sec.avgNetIncomeGrowth < 0
                          ? "text-rose-600"
                          : "text-slate-400"
                      )}
                    >
                      {fmtPct(sec.avgNetIncomeGrowth, true, 1)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[#0E1E38] tabular-nums">
                      {fmtPct(sec.avgDividendYield, false, 1)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-blue-700 tabular-nums">
                      {fmtPct(sec.avgForeignRatio, false, 1)}
                    </td>
                    <td className="py-3 px-3 text-right text-slate-600 tabular-nums">
                      {fmtCompactTL(sec.totalVolumeTL)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <Link
                        href={`/varlik/sektor/${sec.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-[#0E1E38] transition-colors"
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
      </section>

      {/* ===================================================================== */}
      {/* 4. EN ALT: BİRLEŞİK İKİ SEKTÖR KIYASLA + SEKTÖR ROTASYON RADARI       */}
      {/* ===================================================================== */}
      <section className="w-full bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          {/* SOL YARI: İKİ SEKTÖRÜ BİREBİR KIYASLA */}
          <div className="lg:col-span-6 p-5 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#0E1E38]" />
                <h2 className="text-sm font-bold text-[#0E1E38]">
                  İki Sektörü Birebir Kıyasla
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={sectorASlug}
                  onChange={(e) => setSectorASlug(e.target.value)}
                  className="text-xs font-semibold text-[#0E1E38] bg-blue-50/70 border border-blue-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {sectors.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] font-bold text-slate-400">vs</span>
                <select
                  value={sectorBSlug}
                  onChange={(e) => setSectorBSlug(e.target.value)}
                  className="text-xs font-semibold text-[#0E1E38] bg-emerald-50/70 border border-emerald-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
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
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#0E1E38] text-white">
                      <th className="text-left py-2.5 px-3.5 rounded-l-lg font-semibold">
                        Metrik
                      </th>
                      <th className="text-right py-2.5 px-3.5 font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-blue-400" />
                          {sectorA.name}
                        </span>
                      </th>
                      <th className="text-right py-2.5 px-3.5 rounded-r-lg font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400" />
                          {sectorB.name}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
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
                        <tr key={row.label} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3.5 text-slate-600 font-medium">
                            {row.label}
                          </td>
                          <td
                            className={cn(
                              "py-2.5 px-3.5 text-right tabular-nums",
                              aWins
                                ? "font-bold text-[#0E1E38]"
                                : "font-medium text-slate-500"
                            )}
                          >
                            {row.aVal}
                          </td>
                          <td
                            className={cn(
                              "py-2.5 px-3.5 text-right tabular-nums",
                              bWins
                                ? "font-bold text-[#0E1E38]"
                                : "font-medium text-slate-500"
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

          {/* SAĞ YARI: SEKTÖR ROTASYON RADARI (1A vs 1Y) — SEÇİLİ 2 SEKTÖR VURGULU */}
          <div className="lg:col-span-6 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-4">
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
              <div className="relative flex-1 min-h-[320px] rounded-xl border border-slate-100 bg-slate-50/50 overflow-hidden">
                {/* 0 Eksen Çizgileri */}
                <div
                  className="absolute top-0 bottom-0 border-l border-dashed border-slate-300/80 pointer-events-none"
                  style={{ left: `${rotationModel.zeroXPct}%` }}
                />
                <div
                  className="absolute left-0 right-0 border-t border-dashed border-slate-300/80 pointer-events-none"
                  style={{ top: `${rotationModel.zeroYPct}%` }}
                />

                {/* 4 Kadran Etiketi */}
                <span className="absolute top-2.5 left-3 text-[10px] font-semibold text-blue-600/80 pointer-events-none">
                  Yeni Uyananlar
                </span>
                <span className="absolute top-2.5 right-3 text-[10px] font-semibold text-emerald-600/80 pointer-events-none">
                  Trendini Sürdürenler
                </span>
                <span className="absolute bottom-2.5 left-3 text-[10px] font-semibold text-rose-500/80 pointer-events-none">
                  Dipte Bekleyenler
                </span>
                <span className="absolute bottom-2.5 right-3 text-[10px] font-semibold text-amber-600/80 pointer-events-none">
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
                            ? "font-bold text-blue-700 bg-white/90"
                            : isB
                            ? "font-bold text-emerald-700 bg-white/90"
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
              <div className="flex-1 min-h-[320px] flex items-center justify-center text-xs text-slate-400">
                Rotasyon verisi hesaplanıyor...
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
