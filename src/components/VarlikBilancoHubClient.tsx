"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, RotateCcw, Search, TrendingDown, TrendingUp } from "lucide-react";
import StockLogo from "@/components/StockLogo";
import type { BilancoHubRow } from "@/lib/seo-bilanco-shared";
import { formatCompactTry, formatPeriodShort, formatSignedPct } from "@/lib/seo-bilanco-shared";

interface VarlikBilancoHubClientProps {
  rows: BilancoHubRow[];
}

type SortKey = "netProfit" | "revenue" | "equity" | "totalAssets" | "netProfitYoyPct" | "symbol";
type QuickFilter = "ALL" | "PROFITABLE" | "GROWING" | "LOSS";

export default function VarlikBilancoHubClient({ rows }: VarlikBilancoHubClientProps) {
  const [query, setQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState("ALL");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("netProfit");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");

  const sectors = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.sector) set.add(r.sector);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr-TR"));
  }, [rows]);

  const filterCounts = useMemo(() => {
    let profitable = 0;
    let growing = 0;
    let loss = 0;
    for (const r of rows) {
      if (r.netProfit !== null && r.netProfit > 0) profitable++;
      if (r.netProfitYoyPct !== null && r.netProfitYoyPct > 0) growing++;
      if (r.netProfit !== null && r.netProfit < 0) loss++;
    }
    return { all: rows.length, profitable, growing, loss };
  }, [rows]);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    const filtered = rows.filter((r) => {
      if (selectedSector !== "ALL" && r.sector !== selectedSector) return false;
      if (quickFilter === "PROFITABLE" && !(r.netProfit !== null && r.netProfit > 0)) return false;
      if (quickFilter === "GROWING" && !(r.netProfitYoyPct !== null && r.netProfitYoyPct > 0)) return false;
      if (quickFilter === "LOSS" && !(r.netProfit !== null && r.netProfit < 0)) return false;
      if (!q) return true;
      return (
        r.symbol.toLocaleLowerCase("tr-TR").includes(q) ||
        r.sector.toLocaleLowerCase("tr-TR").includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortKey === "symbol") {
        return sortDir === "asc"
          ? a.symbol.localeCompare(b.symbol, "tr-TR")
          : b.symbol.localeCompare(a.symbol, "tr-TR");
      }
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return sortDir === "desc" ? bv - av : av - bv;
    });
  }, [rows, query, selectedSector, quickFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "symbol" ? "asc" : "desc");
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 opacity-50" />;
    }
    return sortDir === "desc" ? (
      <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />
    ) : (
      <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400" />
    );
  };

  const hasActiveFilters = query.trim() !== "" || selectedSector !== "ALL" || quickFilter !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setSelectedSector("ALL");
    setQuickFilter("ALL");
  };

  const quickFilterOptions: Array<{ key: QuickFilter; label: string; count: number }> = [
    { key: "ALL", label: "Tümü", count: filterCounts.all },
    { key: "PROFITABLE", label: "Sadece Kâr Edenler", count: filterCounts.profitable },
    { key: "GROWING", label: "Kârını Büyütenler", count: filterCounts.growing },
    { key: "LOSS", label: "Zarar Açıklayanlar", count: filterCounts.loss },
  ];

  return (
    <section
      aria-label="Tüm BIST Hisseleri ve Son Çeyrek Bilanço Tablosu"
      className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4 sm:space-y-5"
    >
      {/* Üst Başlık ve Arama/Sektör Kontrolleri */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
            Tüm BIST Şirketleri ve Son Çeyrek Bilançoları ({filteredAndSorted.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hisse kodu veya sektör bazında filtreleyin; hisse sayfasına veya 147+ kalemlik tam mali tablosuna doğrudan geçin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Hisse veya sektör ara (örn: ASELS)..."
              aria-label="Hisse veya sektör ara"
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-[#0E1E38] dark:text-white placeholder:text-slate-400 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>

          <select
            value={selectedSector}
            onChange={(e) => setSelectedSector(e.target.value)}
            aria-label="Sektör filtresi"
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-[#0E1E38] dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 max-w-[220px]"
          >
            <option value="ALL">Tüm Sektörler ({sectors.length})</option>
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hızlı Filtre Çipleri (Client-side; varsayılan "Tümü" ile 626+ satır SSR HTML'de görünür) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Hızlı bilanço filtreleri">
          {quickFilterOptions.map((opt) => {
            const active = quickFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setQuickFilter(opt.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0E1E38] text-white dark:bg-blue-600 shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700/80"
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white/80 dark:bg-slate-900 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Filtreleri Temizle</span>
          </button>
        )}
      </div>

      {/* Semantik Tablo — Mobilde ilk sütun (Hisse) sticky left-0 */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <th className="py-3 px-3 sm:px-4 sticky left-0 z-20 bg-slate-50 dark:bg-[#0E1833] shadow-[1px_0_0_0_rgba(226,232,240,0.9)] dark:shadow-[1px_0_0_0_rgba(51,65,85,0.8)]">
                <button
                  type="button"
                  onClick={() => toggleSort("symbol")}
                  className={`inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer ${
                    sortKey === "symbol" ? "text-[#0E1E38] dark:text-white" : ""
                  }`}
                >
                  <span>Hisse</span>
                  {renderSortIcon("symbol")}
                </button>
              </th>
              <th className="py-3 px-4 whitespace-nowrap">Sektör</th>
              <th className="py-3 px-4 text-center whitespace-nowrap">Son Dönem</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort("revenue")}
                  className={`inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer ${
                    sortKey === "revenue" ? "text-[#0E1E38] dark:text-white" : ""
                  }`}
                >
                  <span>Satış / Gelir</span>
                  {renderSortIcon("revenue")}
                </button>
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort("netProfit")}
                  className={`inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer ${
                    sortKey === "netProfit" ? "text-[#0E1E38] dark:text-white" : ""
                  }`}
                >
                  <span>Net Dönem Kârı</span>
                  {renderSortIcon("netProfit")}
                </button>
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort("netProfitYoyPct")}
                  className={`inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer ${
                    sortKey === "netProfitYoyPct" ? "text-[#0E1E38] dark:text-white" : ""
                  }`}
                >
                  <span>Kâr Değişim (Yıllık)</span>
                  {renderSortIcon("netProfitYoyPct")}
                </button>
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort("equity")}
                  className={`inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer ${
                    sortKey === "equity" ? "text-[#0E1E38] dark:text-white" : ""
                  }`}
                >
                  <span>Özkaynaklar</span>
                  {renderSortIcon("equity")}
                </button>
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Sayfalar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 px-4 text-center text-slate-500 dark:text-slate-400">
                  Arama veya filtre kriterlerinize uygun şirket bulunamadı.
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((row) => {
                const isPos = row.netProfitYoyPct !== null && row.netProfitYoyPct > 0;
                const isNeg = row.netProfitYoyPct !== null && row.netProfitYoyPct < 0;
                return (
                  <tr
                    key={row.symbol}
                    className="group bg-white dark:bg-[#0B1228] hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 sm:px-4 font-bold text-[#0E1E38] dark:text-white whitespace-nowrap sticky left-0 z-10 bg-white dark:bg-[#0B1228] group-hover:bg-[#F3F8FF] dark:group-hover:bg-[#111B36] shadow-[1px_0_0_0_rgba(241,245,249,1)] dark:shadow-[1px_0_0_0_rgba(30,41,59,0.7)] transition-colors">
                      <Link
                        href={`/varlik/${row.symbol}`}
                        className="inline-flex items-center gap-2 hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                      >
                        <StockLogo
                          symbol={row.symbol}
                          className="w-6 h-6 border border-slate-100 dark:border-slate-800"
                        />
                        <span>{row.symbol}</span>
                      </Link>
                    </td>
                    <td
                      className="py-2.5 px-4 text-slate-600 dark:text-slate-300 max-w-[190px] truncate"
                      title={row.sector}
                    >
                      {row.sector}
                    </td>
                    <td className="py-2.5 px-4 text-center whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                      <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
                        {formatPeriodShort(row.latestPeriod)}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-[#0E1E38] dark:text-slate-200">
                      {formatCompactTry(row.revenue)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold ${
                        row.netProfit !== null && row.netProfit < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : row.netProfit !== null && row.netProfit > 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-[#0E1E38] dark:text-white"
                      }`}
                    >
                      {formatCompactTry(row.netProfit)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                      {row.netProfitYoyPct !== null ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            isPos
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : isNeg
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {isPos && <TrendingUp className="w-3 h-3" />}
                          {isNeg && <TrendingDown className="w-3 h-3" />}
                          {formatSignedPct(row.netProfitYoyPct)}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-slate-700 dark:text-slate-300">
                      {formatCompactTry(row.equity)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/varlik/${row.symbol}`}
                          className="text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white font-medium hover:underline"
                        >
                          Özet
                        </Link>
                        <span className="text-slate-300 dark:text-slate-700">•</span>
                        <Link
                          href={`/varlik/${row.symbol}/bilanco`}
                          className="text-blue-700 dark:text-blue-400 font-semibold hover:underline"
                        >
                          Bilanço
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
