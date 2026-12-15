"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, FileSpreadsheet, Search, TrendingDown, TrendingUp } from "lucide-react";
import StockLogo from "@/components/StockLogo";
import type { BilancoHubRow } from "@/lib/seo-bilanco-shared";
import { formatCompactTry, formatPeriodShort, formatSignedPct } from "@/lib/seo-bilanco-shared";

interface SectorBilancoTableClientProps {
  sectorName: string;
  periodShort: string;
  rows: BilancoHubRow[];
}

type SortKey = "netProfit" | "revenue" | "netProfitYoyPct" | "equity" | "totalAssets" | "symbol";
type QuickFilter = "ALL" | "PROFITABLE" | "LOSS";

export default function SectorBilancoTableClient({
  sectorName,
  periodShort,
  rows,
}: SectorBilancoTableClientProps) {
  const [query, setQuery] = useState("");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("ALL");
  // Başlangıç SSR sırası Net Dönem Kârı (azalan) — sunucu tarafıyla birebir eşleşir
  const [sortKey, setSortKey] = useState<SortKey>("netProfit");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");

  const counts = useMemo(() => {
    let profitable = 0;
    let loss = 0;
    for (const r of rows) {
      if (r.netProfit !== null && r.netProfit > 0) profitable++;
      if (r.netProfit !== null && r.netProfit < 0) loss++;
    }
    return { all: rows.length, profitable, loss };
  }, [rows]);

  const sortedRows = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    const filtered = rows.filter((r) => {
      if (quickFilter === "PROFITABLE" && !(r.netProfit !== null && r.netProfit > 0)) return false;
      if (quickFilter === "LOSS" && !(r.netProfit !== null && r.netProfit < 0)) return false;
      if (!q) return true;
      return r.symbol.toLocaleLowerCase("tr-TR").includes(q);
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
  }, [rows, query, quickFilter, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "symbol" ? "asc" : "desc");
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 opacity-50" />;
    return sortDir === "desc" ? (
      <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />
    ) : (
      <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400" />
    );
  };

  return (
    <section
      aria-labelledby="sector-table-heading"
      className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-500/25 flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4.5 h-4.5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 id="sector-table-heading" className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
              {sectorName} Sektörü Şirketleri {periodShort} Bilanço Karşılaştırması ({sortedRows.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sütun başlıklarına tıklayarak Net Kâr, Satış, Özkaynak veya Aktif büyüklüğüne göre sıralayabilirsiniz.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {rows.length > 8 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Sektörde hisse ara..."
                aria-label="Sektörde hisse ara"
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-[#0E1E38] dark:text-white placeholder:text-slate-400 w-48 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>
          )}
          <Link
            href="/haberler/bilanco"
            className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            Bilanço Takvimi →
          </Link>
        </div>
      </div>

      {/* Hızlı Filtre Çipleri — Varsayılan "Tümü" ile tüm şirketler SSR HTML'de */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sektör kârlılık filtresi">
        {(
          [
            { key: "ALL", label: "Tümü", count: counts.all },
            { key: "PROFITABLE", label: "Kâr Açıklayanlar", count: counts.profitable },
            { key: "LOSS", label: "Zarar Açıklayanlar", count: counts.loss },
          ] as const
        ).map((opt) => {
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
                className={`text-[10px] px-1.5 rounded-full tabular-nums ${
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
              <th className="py-3 px-4 text-center whitespace-nowrap">Dönem</th>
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
                  <span>Yıllık Kâr Değişim</span>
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
              <th className="py-3 px-4 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort("totalAssets")}
                  className={`inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer ${
                    sortKey === "totalAssets" ? "text-[#0E1E38] dark:text-white" : ""
                  }`}
                >
                  <span>Toplam Varlık</span>
                  {renderSortIcon("totalAssets")}
                </button>
              </th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Sayfalar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {sortedRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 px-4 text-center text-slate-500 dark:text-slate-400">
                  Seçili filtreye uygun şirket bulunamadı.
                </td>
              </tr>
            ) : (
              sortedRows.map((row, idx) => {
                const isPos = row.netProfitYoyPct !== null && row.netProfitYoyPct > 0;
                const isNeg = row.netProfitYoyPct !== null && row.netProfitYoyPct < 0;
                return (
                  <tr
                    key={row.symbol}
                    className="group bg-white dark:bg-[#0B1228] hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3 sm:px-4 font-bold whitespace-nowrap sticky left-0 z-10 bg-white dark:bg-[#0B1228] group-hover:bg-[#F3F8FF] dark:group-hover:bg-[#111B36] shadow-[1px_0_0_0_rgba(241,245,249,1)] dark:shadow-[1px_0_0_0_rgba(30,41,59,0.7)] transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-slate-400 w-5 tabular-nums">
                          {idx + 1}.
                        </span>
                        <StockLogo
                          symbol={row.symbol}
                          className="w-6 h-6 border border-slate-100 dark:border-slate-800"
                        />
                        <Link
                          href={`/varlik/${row.symbol}`}
                          className="text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                        >
                          {row.symbol}
                        </Link>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-center whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                      <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium">
                        {formatPeriodShort(row.latestPeriod)}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                      {formatCompactTry(row.revenue)}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold ${
                        row.netProfit !== null && row.netProfit < 0
                          ? "text-rose-600 dark:text-rose-400"
                          : row.netProfit !== null && row.netProfit > 0
                          ? "text-emerald-700 dark:text-emerald-400"
                          : ""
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
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCompactTry(row.totalAssets)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/varlik/${row.symbol}`}
                          className="text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white hover:underline font-medium"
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
