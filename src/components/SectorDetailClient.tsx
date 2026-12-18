"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  ChevronRight,
  Globe,
  Search,
  Sparkles,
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

type HeatTimeframe = "change1D" | "perf1W" | "perf1M" | "perfYTD" | "perf1Y";
type LeadersTab = "pe" | "pb" | "roe" | "foreign";
type TableTab = "live" | "valuation" | "bilanco";

type LiveSortKey =
  | "price"
  | "change1D"
  | "perf1W"
  | "perf1M"
  | "perfYTD"
  | "perf1Y"
  | "volumeTL"
  | "marketCap";
type ValSortKey =
  | "marketCap"
  | "pe"
  | "pb"
  | "evEbitda"
  | "roe"
  | "netMargin"
  | "dividendYield"
  | "foreignRatio";
type BilancoSortKey = "netProfit" | "revenue" | "equity" | "revenueGrowth" | "netIncomeGrowth";

interface TreemapRect {
  stock: SectorDetailStockItem;
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
  w: number; // 0..100 (%)
  h: number; // 0..100 (%)
}

/**
 * Squarified Treemap layout (Bruls, Huizing, van Wijk)
 * Computes exact proportional rectangles (0..100% coordinates) with near-square aspect ratios.
 */
function computeSquarifiedTreemap(
  items: SectorDetailStockItem[],
  containerAspect = 2.6
): TreemapRect[] {
  if (items.length === 0) return [];

  const weights = items.map((s) => Math.max(s.marketCap ?? 0, 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight <= 0) return [];

  // Normalize values to virtual area = 100 * (100 / containerAspect) so aspect ratios stay square
  const W = 100 * containerAspect;
  const H = 100;
  const totalArea = W * H;

  const nodes = items
    .map((stock, i) => ({ stock, area: (weights[i] / totalWeight) * totalArea }))
    .sort((a, b) => b.area - a.area);

  const rects: TreemapRect[] = [];

  const worstAspect = (row: Array<{ area: number }>, side: number): number => {
    if (row.length === 0 || side <= 0) return Infinity;
    const sum = row.reduce((acc, r) => acc + r.area, 0);
    const maxA = Math.max(...row.map((r) => r.area));
    const minA = Math.min(...row.map((r) => r.area));
    if (minA <= 0 || sum <= 0) return Infinity;
    const s2 = side * side;
    const sum2 = sum * sum;
    return Math.max((s2 * maxA) / sum2, sum2 / (s2 * minA));
  };

  let rx = 0;
  let ry = 0;
  let rw = W;
  let rh = H;
  let remaining = [...nodes];

  while (remaining.length > 0) {
    const horizontal = rw >= rh;
    const side = horizontal ? rh : rw;
    const row: typeof nodes = [remaining[0]];
    let idx = 1;

    while (idx < remaining.length) {
      const candidate = [...row, remaining[idx]];
      if (worstAspect(candidate, side) <= worstAspect(row, side)) {
        row.push(remaining[idx]);
        idx++;
      } else {
        break;
      }
    }

    const rowArea = row.reduce((acc, r) => acc + r.area, 0);
    const thickness = side > 0 ? rowArea / side : 0;

    let offset = 0;
    for (const item of row) {
      const len = thickness > 0 ? item.area / thickness : 0;
      const x = horizontal ? rx : rx + offset;
      const y = horizontal ? ry + offset : ry;
      const w = horizontal ? thickness : len;
      const h = horizontal ? len : thickness;

      rects.push({
        stock: item.stock,
        x: (x / W) * 100,
        y: (y / H) * 100,
        w: (w / W) * 100,
        h: (h / H) * 100
      });
      offset += len;
    }

    if (horizontal) {
      rx += thickness;
      rw = Math.max(0, rw - thickness);
    } else {
      ry += thickness;
      rh = Math.max(0, rh - thickness);
    }

    remaining = remaining.slice(row.length);
  }

  return rects;
}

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

/**
 * Sıcak, canlı ve yüksek okunabilirlikli kurumsal ısı haritası renk skalası
 */
function treemapTileColor(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "#3D4452";
  if (val >= 4) return "#16A34A";
  if (val >= 2) return "#15803D";
  if (val >= 0.75) return "#1E6B43";
  if (val > 0.1) return "#265C3F";
  if (val <= -4) return "#E12D39";
  if (val <= -2) return "#C82834";
  if (val <= -0.75) return "#A32932";
  if (val < -0.1) return "#7F2D33";
  return "#3D4452";
}

export default function SectorDetailClient({
  data: initialData,
  periodShort
}: SectorDetailClientProps) {
  const [liveData, setLiveData] = useState<SectorDetailResponse>(initialData);

  // Borsa saatlerinde (60 sn'de bir) ısı haritası, fiyatlar ve yüzdeleri otomatik canlı yenile
  useEffect(() => {
    setLiveData(initialData);
  }, [initialData]);

  useEffect(() => {
    let active = true;
    const slug = initialData.sector.slug;
    const refresh = async () => {
      try {
        const res = await fetch(`/api/finance/sector-detail/${slug}`, {
          cache: "no-store"
        });
        if (!res.ok) return;
        const fresh: SectorDetailResponse = await res.json();
        if (active && fresh && fresh.sector && Array.isArray(fresh.stocks)) {
          setLiveData(fresh);
        }
      } catch {
        // sessiz geç, mevcut canlı veriyi koru
      }
    };
    const timer = setInterval(refresh, 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [initialData.sector.slug]);

  const { sector, stocks, bistAvgPE, bistAvgPB } = liveData;

  // Heatmap timeframe & hovered tile
  const [heatTf, setHeatTf] = useState<HeatTimeframe>("change1D");
  const [hoveredTile, setHoveredTile] = useState<TreemapRect | null>(null);

  // 4-tab Sector Leaders card (En Düşük F/K | En Düşük PD/DD | En Yüksek ROE | Yabancı Payı)
  const [leadersTab, setLeadersTab] = useState<LeadersTab>("pe");

  // Unified Table state (starts at 10, +20 per click)
  const [tableTab, setTableTab] = useState<TableTab>("live");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [visibleLimit, setVisibleLimit] = useState<number>(10);

  const [liveSortKey, setLiveSortKey] = useState<LiveSortKey>("marketCap");
  const [liveSortDir, setLiveSortDir] = useState<"asc" | "desc">("desc");

  const [valSortKey, setValSortKey] = useState<ValSortKey>("marketCap");
  const [valSortDir, setValSortDir] = useState<"asc" | "desc">("desc");

  const [bilancoSortKey, setBilancoSortKey] = useState<BilancoSortKey>("netProfit");
  const [bilancoSortDir, setBilancoSortDir] = useState<"asc" | "desc">("desc");

  // Squarified Treemap rectangles (100% proportional by marketCap)
  const treemapRects = useMemo(() => {
    return computeSquarifiedTreemap(stocks, 2.75);
  }, [stocks]);

  // 4 Leader lists (Top 5 each)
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

  const foreignLeaders = useMemo(
    () =>
      [...stocks]
        .filter((s) => s.foreignRatio !== null && s.foreignRatio > 0)
        .sort((a, b) => (b.foreignRatio as number) - (a.foreignRatio as number))
        .slice(0, 5),
    [stocks]
  );

  const activeLeaderList =
    leadersTab === "pe"
      ? cheapestPE
      : leadersTab === "pb"
      ? cheapestPB
      : leadersTab === "roe"
      ? highestROE
      : foreignLeaders;

  // Unified Table filtering & sorting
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

  const displaySlice = <T,>(arr: T[]): T[] =>
    searchQuery.trim() ? arr : arr.slice(0, visibleLimit);

  return (
    <div className="w-full max-w-full px-3 sm:px-5 md:px-6 pt-3 pb-10 min-h-screen bg-[#F8FAFC] space-y-6 overflow-x-hidden">
      {/* ===================================================================== */}
      {/* 1. ÜST BAR + %100 GENİŞLİKTE TRADINGVIEW TARZI TREEMAP ISI HARİTASI   */}
      {/* ===================================================================== */}
      <section className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="space-y-1 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/sektorler"
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0E1E38] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Sektörler</span>
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <h1 className="text-lg sm:text-xl font-bold text-[#0E1E38] tracking-tight">
                {sector.name.toLocaleLowerCase("tr-TR").includes("sektör")
                  ? sector.name
                  : `${sector.name} Sektörü`}
              </h1>
              <span className="text-xs text-slate-400 font-medium tabular-nums">
                • {stocks.length} Hisse • BIST Payı {fmtPct(sector.marketCapSharePct, false, 1)}
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {sector.description}
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 self-start lg:self-end shrink-0">
            {(
              [
                ["change1D", "1G"],
                ["perf1W", "1H"],
                ["perf1M", "1A"],
                ["perfYTD", "YBB"],
                ["perf1Y", "1Y"]
              ] as Array<[HeatTimeframe, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setHeatTf(key)}
                className={cn(
                  "px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer",
                  heatTf === key
                    ? "bg-gradient-to-r from-[#02041A] to-[#040989] text-white shadow-2xs"
                    : "text-slate-600 hover:text-[#0E1E38]"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* %100 Yatay Genişlikte Kutusuz Squarified Treemap Isı Haritası */}
        <div
          className="relative w-full h-[380px] sm:h-[430px] lg:h-[460px] bg-[#0B0E14] overflow-hidden select-none"
          onMouseLeave={() => setHoveredTile(null)}
        >
          {treemapRects.map((rect) => {
            const st = rect.stock;
            const val = st[heatTf];
            const area = rect.w * rect.h;
            const showLarge = area >= 180 && rect.w >= 11 && rect.h >= 22;
            const showMedium = !showLarge && area >= 65 && rect.w >= 7 && rect.h >= 16;
            const showSmall = !showLarge && !showMedium && area >= 24 && rect.w >= 4.5 && rect.h >= 10;
            const showTiny = !showLarge && !showMedium && !showSmall && area >= 7 && rect.w >= 2.5 && rect.h >= 5;

            return (
              <Link
                key={st.symbol}
                href={`/varlik/${st.symbol}`}
                aria-label={`${st.symbol} - ${st.name}`}
                prefetch={false}
                onMouseEnter={() => setHoveredTile(rect)}
                style={{
                  left: `${rect.x}%`,
                  top: `${rect.y}%`,
                  width: `${rect.w}%`,
                  height: `${rect.h}%`,
                  backgroundColor: treemapTileColor(val)
                }}
                className="absolute border border-[#0B0E14]/90 flex flex-col items-center justify-center text-white overflow-hidden transition-[filter] duration-100 hover:brightness-125 hover:z-20"
              >
                {showLarge && (
                  <div className="flex flex-col items-center justify-center text-center px-2">
                    <StockLogo
                      symbol={st.symbol}
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full ring-2 ring-white/25 shadow-md mb-2"
                    />
                    <span className="font-bold text-sm sm:text-lg tracking-tight leading-none">
                      {st.symbol}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold tabular-nums mt-1 opacity-95">
                      {fmtPct(val, true, 2)}
                    </span>
                  </div>
                )}

                {showMedium && (
                  <div className="flex flex-col items-center justify-center text-center px-1">
                    <StockLogo
                      symbol={st.symbol}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full ring-1 ring-white/25 mb-1"
                    />
                    <span className="font-bold text-xs sm:text-sm tracking-tight leading-none">
                      {st.symbol}
                    </span>
                    <span className="text-[11px] font-semibold tabular-nums mt-0.5 opacity-95">
                      {fmtPct(val, true, 2)}
                    </span>
                  </div>
                )}

                {showSmall && (
                  <div className="flex flex-col items-center justify-center text-center px-0.5">
                    <span className="font-bold text-[10px] sm:text-[11px] tracking-tight leading-none">
                      {st.symbol}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-medium tabular-nums mt-0.5 opacity-90">
                      {fmtPct(val, true, 1)}
                    </span>
                  </div>
                )}

                {showTiny && (
                  <span className="font-bold text-[8px] sm:text-[9px] tracking-tight leading-none truncate max-w-full px-0.5">
                    {st.symbol}
                  </span>
                )}
              </Link>
            );
          })}

          {/* Hover Tooltip */}
          {hoveredTile && (
            <div
              className="absolute z-40 pointer-events-none bg-[#02041A]/95 backdrop-blur-md text-white rounded-xl px-3.5 py-2.5 shadow-2xl border border-white/15 min-w-[200px]"
              style={{
                left:
                  hoveredTile.x + hoveredTile.w / 2 > 68
                    ? `calc(${Math.max(2, hoveredTile.x)}% - 210px)`
                    : `calc(${Math.min(78, hoveredTile.x + hoveredTile.w)}% + 8px)`,
                top: `${Math.min(72, Math.max(4, hoveredTile.y + 2))}%`
              }}
            >
              <div className="flex items-center justify-between gap-3 pb-1.5 mb-1.5 border-b border-white/15">
                <div className="flex items-center gap-2 min-w-0">
                  <StockLogo
                    symbol={hoveredTile.stock.symbol}
                    className="w-5 h-5 rounded-full bg-white shrink-0"
                  />
                  <span className="font-bold text-xs text-white">
                    {hoveredTile.stock.symbol}
                  </span>
                </div>
                <span
                  className={cn(
                    "text-xs font-extrabold tabular-nums",
                    (hoveredTile.stock[heatTf] ?? 0) > 0
                      ? "text-emerald-400"
                      : (hoveredTile.stock[heatTf] ?? 0) < 0
                      ? "text-rose-400"
                      : "text-slate-300"
                  )}
                >
                  {fmtPct(hoveredTile.stock[heatTf], true, 2)}
                </span>
              </div>
              <p className="text-[10px] text-blue-200/80 truncate max-w-[210px] mb-1.5">
                {hoveredTile.stock.name}
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] tabular-nums">
                <span className="text-slate-400">Fiyat:</span>
                <span className="text-right font-semibold text-white">
                  {fmtPrice(hoveredTile.stock.price)}
                </span>
                <span className="text-slate-400">Piyasa Değeri:</span>
                <span className="text-right font-semibold text-white">
                  {fmtCompactTL(hoveredTile.stock.marketCap)}
                </span>
                <span className="text-slate-400">Günlük Hacim:</span>
                <span className="text-right font-semibold text-slate-200">
                  {fmtCompactTL(hoveredTile.stock.volumeTL)}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. %50 - %50: SEKTÖR RASYOLARI (SOL) + SEKTÖR ÖNE ÇIKANLARI (SAĞ)     */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full items-stretch">
        {/* SOL %50: SEKTÖR RASYOLARI (KUTUSUZ, NET SİYAH YAZILAR) */}
        <section className="py-1 flex flex-col justify-between min-h-[340px]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-300/80 pb-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-slate-950" />
              <h2 className="text-sm sm:text-base font-bold text-slate-950 tracking-tight">
                Sektör Rasyoları
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-800 tabular-nums">
              {sector.advancingCount}↑ / {sector.decliningCount}↓
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 py-4 tabular-nums flex-1 content-center">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Piyasa Değeri
              </p>
              <p className="text-base sm:text-lg font-extrabold text-slate-950 mt-0.5">
                {fmtCompactTL(sector.totalMarketCap)}
              </p>
              <p className="text-[11px] font-medium text-slate-700">
                Hacim: {fmtCompactTL(sector.totalVolumeTL)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Günlük (1G)
              </p>
              <p
                className={cn(
                  "text-base sm:text-lg font-extrabold mt-0.5",
                  (sector.change1D ?? 0) > 0
                    ? "text-emerald-700"
                    : (sector.change1D ?? 0) < 0
                    ? "text-rose-700"
                    : "text-slate-950"
                )}
              >
                {fmtPct(sector.change1D, true, 2)}
              </p>
              <p className="text-[11px] font-medium text-slate-700">
                1H: {fmtPct(sector.perf1W, true, 1)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                1A / 1Y Getiri
              </p>
              <p
                className={cn(
                  "text-base sm:text-lg font-extrabold mt-0.5",
                  (sector.perf1Y ?? 0) > 0
                    ? "text-emerald-700"
                    : (sector.perf1Y ?? 0) < 0
                    ? "text-rose-700"
                    : "text-slate-950"
                )}
              >
                {fmtPct(sector.perf1Y, true, 1)}
              </p>
              <p className="text-[11px] font-medium text-slate-700">
                1A: {fmtPct(sector.perf1M, true, 1)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Ort. F/K
              </p>
              <p className="text-base sm:text-lg font-extrabold text-slate-950 mt-0.5">
                {fmtMult(sector.avgPE)}
              </p>
              <p className="text-[11px] font-medium text-slate-700">
                BIST Ort: {fmtMult(bistAvgPE)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Ort. PD/DD
              </p>
              <p className="text-base sm:text-lg font-extrabold text-slate-950 mt-0.5">
                {fmtMult(sector.avgPB)}
              </p>
              <p className="text-[11px] font-medium text-slate-700">
                BIST Ort: {fmtMult(bistAvgPB)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Ort. ROE
              </p>
              <p
                className={cn(
                  "text-base sm:text-lg font-extrabold mt-0.5",
                  (sector.avgROE ?? 0) > 0
                    ? "text-emerald-700"
                    : (sector.avgROE ?? 0) < 0
                    ? "text-rose-700"
                    : "text-slate-950"
                )}
              >
                {fmtPct(sector.avgROE, false, 1)}
              </p>
              <p className="text-[11px] font-medium text-slate-700">
                Kârlı: {sector.profitableCount}/{sector.profitEvaluatedCount}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Net Kâr Marjı
              </p>
              <p
                className={cn(
                  "text-base sm:text-lg font-extrabold mt-0.5",
                  (sector.avgNetMargin ?? 0) > 0
                    ? "text-emerald-700"
                    : (sector.avgNetMargin ?? 0) < 0
                    ? "text-rose-700"
                    : "text-slate-950"
                )}
              >
                {fmtPct(sector.avgNetMargin, false, 1)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Temettü Verimi
              </p>
              <p className="text-base sm:text-lg font-extrabold text-emerald-700 mt-0.5">
                {fmtPct(sector.avgDividendYield, false, 1)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800">
                Ort. Yabancı Payı
              </p>
              <p className="text-base sm:text-lg font-extrabold text-slate-950 mt-0.5">
                {fmtPct(sector.avgForeignRatio, false, 1)}
              </p>
            </div>
          </div>
        </section>

        {/* SAĞ %50: SEKTÖR ÖNE ÇIKANLARI (FİNAİ MENÜ LACİVERT GRADYAN — 4 SEKME) */}
        <section className="relative bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/15 rounded-2xl p-5 shadow-lg flex flex-col justify-between min-h-[340px] overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />

          <div className="relative z-10 space-y-3 border-b border-white/15 pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-300" />
                <h2 className="text-sm sm:text-base font-semibold text-white tracking-tight">
                  Sektör Öne Çıkanları
                </h2>
              </div>
              <span className="text-[10px] font-semibold text-blue-200/75">İlk 5</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 sm:gap-5">
              {(
                [
                  ["pe", "En Düşük F/K"],
                  ["pb", "En Düşük PD/DD"],
                  ["roe", "En Yüksek ROE"],
                  ["foreign", "Yabancı Payı"]
                ] as Array<[LeadersTab, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setLeadersTab(key)}
                  className={cn(
                    "text-xs pb-1 transition-all border-b-2 cursor-pointer flex items-center gap-1",
                    leadersTab === key
                      ? "border-white text-white font-bold"
                      : "border-transparent text-slate-400 hover:text-slate-200 font-medium"
                  )}
                >
                  {key === "foreign" && <Globe className="w-3 h-3 text-sky-300" />}
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative z-10 flex-1 flex flex-col justify-between divide-y divide-white/10 pt-1">
            {activeLeaderList.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-xs text-blue-200/70 py-8">
                Bu kriter için geçerli veri bulunamadı.
              </div>
            ) : (
              activeLeaderList.map((st, idx) => (
                <Link
                  key={st.symbol}
                  href={`/varlik/${st.symbol}`}
                  className="flex items-center justify-between py-2.5 px-2 -mx-2 rounded-lg hover:bg-white/[0.08] transition-colors text-xs group"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-3">
                    <span className="font-mono text-[11px] font-semibold text-slate-400 group-hover:text-sky-300 w-5 text-center shrink-0">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <StockLogo
                      symbol={st.symbol}
                      className="w-7 h-7 rounded-full ring-1 ring-white/20 shrink-0 bg-white"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-white group-hover:text-sky-300 leading-tight truncate">
                        {st.symbol}
                      </p>
                      <p className="text-[10px] text-slate-400 truncate max-w-[200px] mt-0.5">
                        {st.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 tabular-nums">
                    <div className="text-right hidden sm:block">
                      <p className="font-semibold text-slate-200 text-xs">{fmtPrice(st.price)}</p>
                      <p className="text-[9px] text-slate-400">Fiyat</p>
                    </div>
                    <div className="text-right min-w-[64px]">
                      <p
                        className={cn(
                          "font-extrabold text-sm",
                          leadersTab === "roe"
                            ? "text-emerald-400"
                            : leadersTab === "foreign"
                            ? "text-sky-300"
                            : "text-white"
                        )}
                      >
                        {leadersTab === "pe"
                          ? fmtMult(st.pe)
                          : leadersTab === "pb"
                          ? fmtMult(st.pb)
                          : leadersTab === "roe"
                          ? fmtPct(st.roe, false, 1)
                          : fmtPct(st.foreignRatio, false, 1)}
                      </p>
                      <p className="text-[9px] text-slate-400">
                        {leadersTab === "pe"
                          ? "F/K"
                          : leadersTab === "pb"
                          ? "PD/DD"
                          : leadersTab === "roe"
                          ? "ROE"
                          : "Yabancı"}
                      </p>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>

      {/* ===================================================================== */}
      {/* 3. BİRLEŞİK SEKTÖR HİSSELERİ TABLOSU (KUTUSUZ, İLK 10 + HER TIKTA +20)*/}
      {/* ===================================================================== */}
      <section className="w-full pt-2">
        <div className="pb-3.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-200/60 self-start">
            <button
              onClick={() => setTableTab("live")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-150 cursor-pointer",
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
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-150 cursor-pointer",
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
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all duration-150 cursor-pointer",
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
              aria-label={`${sector.name} içinde hisse ara`}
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
          <>
          <div className="md:hidden space-y-2.5">
            {displaySlice(sortedLive).map((st) => (
              <Link
                key={`ml-${st.symbol}`}
                href={`/varlik/${st.symbol}`}
                className="block rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <StockLogo symbol={st.symbol} className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0E1E38] truncate leading-tight">{st.symbol}</p>
                      <p className="text-[10px] text-slate-400 truncate">{st.name}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-numbers">
                    <div className="text-xs font-bold text-[#0E1E38]">{fmtPrice(st.price)}</div>
                    <div className={cn("text-[11px] font-semibold", st.change1D !== null && st.change1D > 0 ? "text-emerald-600" : st.change1D !== null && st.change1D < 0 ? "text-rose-600" : "text-slate-400")}>
                      {fmtPct(st.change1D, true, 2)}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-numbers">
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">1H / 1A</span><span className="text-slate-700">{fmtPct(st.perf1W, true, 1)} · {fmtPct(st.perf1M, true, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">Hacim</span><span className="text-slate-700">{fmtCompactTL(st.volumeTL)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1 text-right"><span className="block text-[9px] text-slate-400 font-clash">Piyasa Değ.</span><span className="text-[#0E1E38] font-medium">{fmtCompactTL(st.marketCap)}</span></div>
                </div>
              </Link>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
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
                {displaySlice(sortedLive).map((st) => (
                  <tr
                    key={st.symbol}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] group"
                  >
                    <td className="py-2.5 pl-2 pr-3 rounded-l-lg">
                      <Link
                        href={`/varlik/${st.symbol}`}
                        className="flex items-center gap-2.5 min-w-0"
                      >
                        <StockLogo
                          symbol={st.symbol}
                          className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80"
                        />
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
          </>
        )}

        {/* TAB 2: DEĞERLEME & ÇARPANLAR */}
        {tableTab === "valuation" && (
          <>
          <div className="md:hidden space-y-2.5">
            {displaySlice(sortedVal).map((st) => (
              <Link
                key={`mv-${st.symbol}`}
                href={`/varlik/${st.symbol}`}
                className="block rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <StockLogo symbol={st.symbol} className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0E1E38] truncate leading-tight">{st.symbol}</p>
                      <p className="text-[10px] text-slate-400 truncate">{st.name}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#0E1E38] font-numbers shrink-0">{fmtCompactTL(st.marketCap)}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-numbers">
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">F/K</span><span className="text-slate-700 font-semibold">{fmtMult(st.pe)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">PD/DD</span><span className="text-slate-700 font-semibold">{fmtMult(st.pb)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">FD/FAVÖK</span><span className="text-slate-600">{fmtMult(st.evEbitda)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">ROE</span><span className={cn("font-semibold", st.roe !== null && st.roe > 0 ? "text-emerald-600" : st.roe !== null && st.roe < 0 ? "text-rose-600" : "text-slate-400")}>{fmtPct(st.roe, false, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">Temettü</span><span className="text-[#0E1E38] font-semibold">{fmtPct(st.dividendYield, false, 1)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">Yabancı %</span><span className="text-blue-700 font-semibold">{fmtPct(st.foreignRatio, false, 1)}</span></div>
                </div>
              </Link>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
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
                {displaySlice(sortedVal).map((st) => (
                  <tr
                    key={st.symbol}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] group"
                  >
                    <td className="py-2.5 pl-2 pr-3 rounded-l-lg">
                      <Link
                        href={`/varlik/${st.symbol}`}
                        className="flex items-center gap-2.5 min-w-0"
                      >
                        <StockLogo
                          symbol={st.symbol}
                          className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80"
                        />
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
          </>
        )}

        {/* TAB 3: RESMİ BİLANÇO */}
        {tableTab === "bilanco" && (
          <>
          <div className="md:hidden space-y-2.5">
            {displaySlice(sortedBilanco).map((st) => (
              <Link
                key={`mb-${st.symbol}`}
                href={`/varlik/${st.symbol}/bilanco`}
                className="block rounded-2xl bg-white border border-slate-200/80 p-3.5 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <StockLogo symbol={st.symbol} className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0E1E38] truncate leading-tight">{st.symbol}</p>
                      <p className="text-[10px] text-slate-400 truncate">{st.name}</p>
                    </div>
                  </div>
                  <span className={cn("text-xs font-bold font-numbers shrink-0", st.netProfit !== null && st.netProfit > 0 ? "text-emerald-600" : st.netProfit !== null && st.netProfit < 0 ? "text-rose-600" : "text-slate-400")}>
                    {fmtCompactTL(st.netProfit)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-numbers">
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">Satış</span><span className="text-slate-700">{fmtCompactTL(st.revenue)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1"><span className="block text-[9px] text-slate-400 font-clash">Özkaynak</span><span className="text-[#0E1E38] font-medium">{fmtCompactTL(st.equity)}</span></div>
                  <div className="rounded-lg bg-slate-50 px-2 py-1 text-right"><span className="block text-[9px] text-slate-400 font-clash">Kâr Büy.</span><span className={cn("font-semibold", st.netIncomeGrowth !== null && st.netIncomeGrowth > 0 ? "text-emerald-600" : st.netIncomeGrowth !== null && st.netIncomeGrowth < 0 ? "text-rose-600" : "text-slate-400")}>{fmtPct(st.netIncomeGrowth, true, 1)}</span></div>
                </div>
              </Link>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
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
                {displaySlice(sortedBilanco).map((st) => (
                  <tr
                    key={st.symbol}
                    className="hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A] group"
                  >
                    <td className="py-2.5 pl-2 pr-3 rounded-l-lg">
                      <Link
                        href={`/varlik/${st.symbol}/bilanco`}
                        className="flex items-center gap-2.5 min-w-0"
                      >
                        <StockLogo
                          symbol={st.symbol}
                          className="w-7 h-7 rounded-full shrink-0 bg-white ring-1 ring-slate-200/80"
                        />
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
          </>
        )}

        {/* İlk 10 Hisse -> Her Tıkta +20 Hisse Aç */}
        {!searchQuery.trim() && filteredStocks.length > visibleLimit && (
          <div className="flex justify-center pt-5 pb-1">
            <button
              type="button"
              onClick={() => setVisibleLimit((prev) => prev + 20)}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold text-[#0E1E38] bg-white hover:bg-gradient-to-r hover:from-[#02041A] hover:to-[#040989] hover:text-white border border-slate-200/90 shadow-2xs transition-all cursor-pointer"
            >
              <span>
                Daha Fazlası İçin (+20 Hisse • {visibleLimit} / {filteredStocks.length})
              </span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
