"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Globe,
  Search,
  Sparkles,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import StockLogo from "@/components/StockLogo";
import type { SectorDetailResponse } from "@/lib/services/all-sectors.service";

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

function heatTileClass(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "bg-slate-600 text-white";
  if (val >= 5) return "bg-emerald-700 text-white";
  if (val >= 2) return "bg-emerald-600 text-white";
  if (val > 0.15) return "bg-emerald-500 text-white";
  if (val <= -5) return "bg-rose-700 text-white";
  if (val <= -2) return "bg-rose-600 text-white";
  if (val < -0.15) return "bg-rose-500 text-white";
  return "bg-slate-600 text-white";
}

export default function SectorDetailClient({
  data,
  periodShort
}: SectorDetailClientProps) {
  const { sector, stocks, bistAvgPE, bistAvgPB } = data;

  // Heatmap timeframe
  const [heatTf, setHeatTf] = useState<HeatTimeframe>("change1D");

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

  // Heatmap stocks sorted by market cap descending
  const heatmapStocks = useMemo(() => {
    return [...stocks].sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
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
      {/* 1. BREADCRUMB + LACİVERT GRADYAN SEKTÖR ÖZET & BIST KIYASLAMA BANDI   */}
      {/* ===================================================================== */}
      <section className="space-y-3">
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

        {/* FinAi Menü Lacivert Gradyanlı Özet Bandı */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/15 p-5 sm:p-6 shadow-lg">
          <div className="absolute inset-0 bg-gradient-to-b from-white/[0.08] to-transparent pointer-events-none" />

          <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {sector.name}
                </h1>
                <span className="text-xs font-semibold text-blue-200/85 tabular-nums">
                  {stocks.length} BIST Hissesi • BIST Payı {fmtPct(sector.marketCapSharePct, false, 1)}
                </span>
              </div>
              <p className="text-xs text-blue-100/80 leading-relaxed">
                {sector.description}
              </p>
            </div>

            {/* 6 Canlı KPI + BIST Ortalaması Kıyaslaması */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-3 shrink-0 tabular-nums">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Piyasa Değeri
                </p>
                <p className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                  {fmtCompactTL(sector.totalMarketCap)}
                </p>
                <p className="text-[10px] text-blue-200/70">
                  Hacim: {fmtCompactTL(sector.totalVolumeTL)}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Günlük (1G)
                </p>
                <p
                  className={cn(
                    "text-sm sm:text-base font-extrabold mt-0.5",
                    (sector.change1D ?? 0) > 0
                      ? "text-emerald-400"
                      : (sector.change1D ?? 0) < 0
                      ? "text-rose-400"
                      : "text-white"
                  )}
                >
                  {fmtPct(sector.change1D, true, 2)}
                </p>
                <p className="text-[10px] text-blue-200/70">
                  {sector.advancingCount}↑ / {sector.decliningCount}↓
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/75">
                  1A / 1Y Getiri
                </p>
                <p
                  className={cn(
                    "text-sm sm:text-base font-extrabold mt-0.5",
                    (sector.perf1Y ?? 0) > 0
                      ? "text-emerald-400"
                      : (sector.perf1Y ?? 0) < 0
                      ? "text-rose-400"
                      : "text-white"
                  )}
                >
                  {fmtPct(sector.perf1Y, true, 1)}
                </p>
                <p className="text-[10px] text-blue-200/70">
                  1A: {fmtPct(sector.perf1M, true, 1)}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Ort. F/K
                </p>
                <p className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                  {fmtMult(sector.avgPE)}
                </p>
                <p className="text-[10px] text-blue-200/70">
                  BIST Ort: {fmtMult(bistAvgPE)}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Ort. PD/DD
                </p>
                <p className="text-sm sm:text-base font-extrabold text-white mt-0.5">
                  {fmtMult(sector.avgPB)}
                </p>
                <p className="text-[10px] text-blue-200/70">
                  BIST Ort: {fmtMult(bistAvgPB)}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/75">
                  Ort. ROE
                </p>
                <p
                  className={cn(
                    "text-sm sm:text-base font-extrabold mt-0.5",
                    (sector.avgROE ?? 0) > 0
                      ? "text-emerald-400"
                      : (sector.avgROE ?? 0) < 0
                      ? "text-rose-400"
                      : "text-white"
                  )}
                >
                  {fmtPct(sector.avgROE, false, 1)}
                </p>
                <p className="text-[10px] text-blue-200/70">
                  Kârlı: {sector.profitableCount}/{sector.profitEvaluatedCount}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. SEKTÖR İÇİ ISI HARİTASI (SOL) + SEKTÖR LİDERLERİ 4 SEKME (SAĞ)     */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-stretch">
        {/* SOL (7 KOLON): SEKTÖR İÇİ HİSSE ISI HARİTASI (KUTUSUZ) */}
        <section className="lg:col-span-7 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-200/80">
            <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] tracking-tight">
              {sector.name} Isı Haritası
            </h2>

            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/60">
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

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2 flex-1 content-start">
            {heatmapStocks.slice(0, 20).map((st, idx) => {
              const val = st[heatTf];
              const isBig = idx < 2 && heatmapStocks.length >= 6;
              return (
                <Link
                  key={st.symbol}
                  href={`/varlik/${st.symbol}`}
                  title={`${st.symbol} (${st.name}): ${fmtPct(val, true, 2)} • PD: ${fmtCompactTL(st.marketCap)}`}
                  className={cn(
                    "rounded-xl p-2.5 flex flex-col justify-between transition-transform duration-150 hover:scale-[1.02] hover:shadow-md min-h-[76px]",
                    heatTileClass(val),
                    isBig && "sm:col-span-2 min-h-[88px]"
                  )}
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-extrabold text-xs sm:text-sm tracking-tight leading-none">
                      {st.symbol}
                    </span>
                    <span className="text-[10px] opacity-80 tabular-nums leading-none">
                      {fmtCompactTL(st.marketCap)}
                    </span>
                  </div>
                  <div className="mt-2 flex items-end justify-between gap-1">
                    <span className="text-sm sm:text-base font-extrabold tabular-nums leading-none">
                      {fmtPct(val, true, heatTf === "change1D" ? 2 : 1)}
                    </span>
                    <span className="text-[10px] opacity-85 tabular-nums leading-none">
                      {fmtPrice(st.price)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* SAĞ (5 KOLON): SEKTÖR LİDERLERİ (FİNAİ MENÜ LACİVERT GRADYAN — 4 SEKME) */}
        <section className="lg:col-span-5 relative bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/15 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between min-h-[340px] overflow-hidden">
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

            <div className="flex flex-wrap items-center gap-3 sm:gap-4">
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
                      <p className="text-[10px] text-slate-400 truncate max-w-[170px] mt-0.5">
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
