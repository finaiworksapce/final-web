"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Search, TrendingDown, TrendingUp } from "lucide-react";
import type { BilancoHubRow } from "@/lib/seo-bilanco-shared";
import { formatCompactTry, formatPeriodShort, formatSignedPct } from "@/lib/seo-bilanco-shared";

interface VarlikBilancoHubClientProps {
  rows: BilancoHubRow[];
}

type SortKey = "netProfit" | "revenue" | "equity" | "totalAssets" | "netProfitYoyPct" | "symbol";

export default function VarlikBilancoHubClient({ rows }: VarlikBilancoHubClientProps) {
  const [query, setQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState("ALL");
  const [sortKey, setSortKey] = useState<SortKey>("netProfit");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");

  const sectors = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.sector) set.add(r.sector);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr-TR"));
  }, [rows]);

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr-TR");
    const filtered = rows.filter((r) => {
      if (selectedSector !== "ALL" && r.sector !== selectedSector) return false;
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
  }, [rows, query, selectedSector, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir(key === "symbol" ? "asc" : "desc");
    }
  };

  return (
    <section
      aria-label="Tüm BIST Hisseleri ve Son Çeyrek Bilanço Tablosu"
      className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#0E1E38] dark:text-white">
            Tüm BIST Şirketleri ve Son Çeyrek Bilançoları ({filteredAndSorted.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hisse kodu veya sektör bazında filtreleyin; hisse sayfasına veya 147+ kalemlik tam mali tablosuna doğrudan geçin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Hisse veya sektör ara (örn: ASELS)..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-[#0E1E38] dark:text-white placeholder:text-slate-400 w-60 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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

      <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <th className="py-3 px-4">
                <button
                  type="button"
                  onClick={() => toggleSort("symbol")}
                  className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                >
                  <span>Hisse</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4">Sektör</th>
              <th className="py-3 px-4 text-center">Son Dönem</th>
              <th className="py-3 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("revenue")}
                  className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                >
                  <span>Satış / Gelir</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("netProfit")}
                  className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                >
                  <span>Net Dönem Kârı</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("netProfitYoyPct")}
                  className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                >
                  <span>Kâr Değişim (Yıllık)</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("equity")}
                  className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                >
                  <span>Özkaynaklar</span>
                  <ArrowUpDown className="w-3 h-3" />
                </button>
              </th>
              <th className="py-3 px-4 text-right">Sayfalar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredAndSorted.map((row) => {
              const isPos = row.netProfitYoyPct !== null && row.netProfitYoyPct > 0;
              const isNeg = row.netProfitYoyPct !== null && row.netProfitYoyPct < 0;
              return (
                <tr
                  key={row.symbol}
                  className="bg-white dark:bg-[#0B1228] hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-2.5 px-4 font-bold text-[#0E1E38] dark:text-white whitespace-nowrap">
                    <Link href={`/varlik/${row.symbol}`} className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline">
                      {row.symbol}
                    </Link>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 max-w-[190px] truncate" title={row.sector}>
                    {row.sector}
                  </td>
                  <td className="py-2.5 px-4 text-center whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                    {formatPeriodShort(row.latestPeriod)}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-[#0E1E38] dark:text-slate-200">
                    {formatCompactTry(row.revenue)}
                  </td>
                  <td
                    className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold ${
                      row.netProfit !== null && row.netProfit < 0
                        ? "text-rose-600 dark:text-rose-400"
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
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
