"use client";

import React, { useMemo, useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKurumsalDataset } from "@/lib/use-kurumsal-dataset";

interface StockOwnershipStructureCardProps {
  symbol: string;
  fallbackPaidInCapital?: number | null;
}

const SLICE_PALETTE = [
  "#0E1E38", // FinAi Ana Lacivert
  "#2563EB", // Kurumsal Mavi
  "#0EA5E9", // Gökyüzü Mavi
  "#10B981", // Zümrüt
  "#6366F1", // İndigo
  "#F59E0B", // Kehribar
  "#64748B" // Slate
];

function formatCompactTL(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val) || val <= 0) return "—";
  if (val >= 1_000_000_000_000) {
    return `₺${(val / 1_000_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Trilyon`;
  }
  if (val >= 1_000_000_000) {
    return `₺${(val / 1_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Milyar`;
  }
  if (val >= 1_000_000) {
    return `₺${(val / 1_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Milyon`;
  }
  return `₺${Math.round(val).toLocaleString("tr-TR")}`;
}

export default function StockOwnershipStructureCard({
  symbol: rawSymbol,
  fallbackPaidInCapital = null
}: StockOwnershipStructureCardProps) {
  const symbol = rawSymbol.toUpperCase().replace(/\.IS$/, "").trim();
  const { data, loading } = useKurumsalDataset(symbol);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const holders = data?.ortaklikYapisi || [];
  const paidInCapital = data?.odenmisSermayeTL ?? fallbackPaidInCapital;

  const slices = useMemo(() => {
    const total = holders.reduce((s, h) => s + h.payOraniPct, 0) || 100;
    const radius = 66;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return holders.map((h, idx) => {
      const isOther = h.ortak.toLocaleLowerCase("tr-TR").includes("diğer");
      const color = isOther
        ? "#94A3B8"
        : SLICE_PALETTE[idx % (SLICE_PALETTE.length - 1)];
      const fraction = h.payOraniPct / total;
      const dashLength = fraction * circumference;
      const sliceOffset = offset;
      offset += dashLength;

      return {
        ...h,
        idx,
        color,
        isOther,
        dashLength,
        circumference,
        sliceOffset
      };
    });
  }, [holders]);

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : slices[0] || null;

  return (
    <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#0E1E38] dark:text-blue-200 border border-blue-200/80 dark:border-blue-800 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white tracking-tight">
              {symbol} Ortaklık Yapısı
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Resmi ortaklık pay dağılımı, ana hissedarlar ve halka açık / diğer pay oranı
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
          {paidInCapital && (
            <span className="px-3 py-1 rounded-xl bg-slate-50 dark:bg-slate-900 text-[#0E1E38] dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              Ödenmiş Sermaye: <strong>{formatCompactTL(paidInCapital)}</strong>
            </span>
          )}
          {data?.halkaAciklikPct != null && (
            <span className="px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#0E1E38] dark:text-blue-200 border border-blue-200 dark:border-blue-800">
              Diğer / Halka Açık: <strong>%{data.halkaAciklikPct.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin text-[#0E1E38]" />
          <span>Ortaklık yapısı yükleniyor...</span>
        </div>
      ) : slices.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-6 items-center">
          {/* SOL: SVG HALKA (DONUT) GRAFİĞİ */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-48 h-48">
              <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                <circle
                  cx="90"
                  cy="90"
                  r="66"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-100 dark:text-slate-800"
                  strokeWidth="22"
                />
                {slices.map((s) => {
                  const isActive = hoveredIdx === s.idx;
                  const isDimmed = hoveredIdx !== null && hoveredIdx !== s.idx;
                  return (
                    <circle
                      key={s.ortak}
                      cx="90"
                      cy="90"
                      r="66"
                      fill="none"
                      stroke={s.color}
                      strokeWidth={isActive ? 26 : 22}
                      strokeDasharray={`${Math.max(0, s.dashLength - 1.2)} ${s.circumference}`}
                      strokeDashoffset={-s.sliceOffset}
                      className="transition-all duration-200 cursor-pointer"
                      style={{ opacity: isDimmed ? 0.35 : 1 }}
                      onMouseEnter={() => setHoveredIdx(s.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    />
                  );
                })}
              </svg>

              {/* MERKEZ ÖZET ETİKETİ */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-7 pointer-events-none">
                {activeSlice && (
                  <>
                    <span className="text-xl font-semibold text-[#0E1E38] dark:text-white tabular-nums">
                      %{activeSlice.payOraniPct.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight line-clamp-2 mt-0.5">
                      {activeSlice.ortak}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* SAĞ: TİCARİ ÜNVAN VE PAY ORANI TABLOSU */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/90 dark:bg-[#0F1936] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Ticari Ünvan / Ortak</th>
                  <th className="py-3 px-4 w-44 hidden sm:table-cell">Pay Dağılımı</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Pay Oranı (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {slices.map((s) => {
                  const isHovered = hoveredIdx === s.idx;
                  return (
                    <tr
                      key={s.ortak}
                      onMouseEnter={() => setHoveredIdx(s.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      className={cn(
                        "transition-colors cursor-default",
                        isHovered
                          ? "bg-blue-50/60 dark:bg-blue-950/30"
                          : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      )}
                    >
                      <td className="py-3 px-4 font-medium text-[#0E1E38] dark:text-slate-100">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: s.color }}
                          />
                          <span>{s.ortak}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 hidden sm:table-cell">
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, Math.max(2, s.payOraniPct))}%`,
                              backgroundColor: s.color
                            }}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#0E1E38] dark:text-white tabular-nums whitespace-nowrap">
                        %{s.payOraniPct.toLocaleString("tr-TR", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-xs text-slate-400">
          {symbol} için resmi ortaklık yapısı kaydı bulunamadı.
        </div>
      )}
    </section>
  );
}
