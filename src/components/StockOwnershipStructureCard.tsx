"use client";

import React, { useMemo, useState } from "react";
import { RefreshCw, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKurumsalDataset } from "@/lib/use-kurumsal-dataset";
import { FINAI_PIE_COLORS } from "@/lib/chart-colors";

interface StockOwnershipStructureCardProps {
  symbol: string;
  fallbackPaidInCapital?: number | null;
}

const SLICE_PALETTE = FINAI_PIE_COLORS;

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

function normalizeHolderName(raw: string): { label: string; isPublicFloat: boolean } {
  const lower = raw.trim().toLocaleLowerCase("tr-TR");
  if (lower === "diğer" || lower === "diger" || lower.includes("diğer (halka")) {
    return { label: "Halka Açıklık Oranı", isPublicFloat: true };
  }
  return { label: raw.trim(), isPublicFloat: false };
}

export default function StockOwnershipStructureCard({
  symbol: rawSymbol,
  fallbackPaidInCapital = null
}: StockOwnershipStructureCardProps) {
  const symbol = rawSymbol.toUpperCase().replace(/\.IS$/, "").trim();
  const { data, loading } = useKurumsalDataset(symbol);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const holders = data?.ortaklikYapisi || [];

  const paidInCapital = useMemo(() => {
    const completedCap = (data?.sermayeArtirimlari || []).find(
      (c) => c.durum === "tamamlandi" && c.bolunmeSonrasiSermayeTL && c.bolunmeSonrasiSermayeTL > 0
    )?.bolunmeSonrasiSermayeTL;
    const raw = data?.odenmisSermayeTL ?? fallbackPaidInCapital;
    if (completedCap && (!raw || raw > 1_000_000_000_000 || raw < completedCap)) {
      return completedCap;
    }
    if (raw && raw > 1_000_000_000_000) return Math.round(raw / 1_000_000);
    return raw;
  }, [data, fallbackPaidInCapital]);

  const slices = useMemo(() => {
    const total = holders.reduce((s, h) => s + h.payOraniPct, 0) || 100;
    const radius = 84;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return holders.map((h, idx) => {
      const norm = normalizeHolderName(h.ortak);
      const color = norm.isPublicFloat
        ? "#94A3B8"
        : SLICE_PALETTE[idx % (SLICE_PALETTE.length - 1)];
      const fraction = h.payOraniPct / total;
      const dashLength = fraction * circumference;
      const sliceOffset = offset;
      offset += dashLength;

      return {
        ...h,
        displayName: norm.label,
        isPublicFloat: norm.isPublicFloat,
        idx,
        color,
        dashLength,
        circumference,
        sliceOffset
      };
    });
  }, [holders]);

  const activeSlice = hoveredIdx !== null ? slices[hoveredIdx] : slices[0] || null;

  return (
    <section className="space-y-8">
      {/* KUTUSUZ ÜST BAŞLIK VE ÖZET METİN BİLGİLERİ */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <Users className="w-5 h-5 text-[#0E1E38] dark:text-blue-300 shrink-0" />
          <h2 className="text-xl sm:text-2xl font-medium text-[#0E1E38] dark:text-white tracking-tight">
            {symbol} Ortaklık Yapısı
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 tabular-nums">
          {paidInCapital && (
            <span>
              Ödenmiş Sermaye:{" "}
              <strong className="font-semibold text-[#0E1E38] dark:text-white">
                {formatCompactTL(paidInCapital)}
              </strong>
            </span>
          )}
          {data?.halkaAciklikPct != null && (
            <span>
              Halka Açıklık Oranı:{" "}
              <strong className="font-semibold text-[#0E1E38] dark:text-white">
                %{data.halkaAciklikPct.toLocaleString("tr-TR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </strong>
            </span>
          )}
          {data?.yabanciOraniPct != null && (
            <span>
              Yabancı Oranı:{" "}
              <strong className="font-semibold text-[#0E1E38] dark:text-white">
                %{data.yabanciOraniPct.toLocaleString("tr-TR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </strong>
            </span>
          )}
        </div>
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin text-[#0E1E38]" />
          <span>Ortaklık yapısı yükleniyor...</span>
        </div>
      ) : slices.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-8 lg:gap-10 items-center py-2">
          {/* SOL: GENİŞ SVG HALKA (DONUT) GRAFİĞİ */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative w-60 h-60 sm:w-64 sm:h-64">
              <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90">
                <circle
                  cx="110"
                  cy="110"
                  r="84"
                  fill="none"
                  stroke="currentColor"
                  className="text-slate-200/70 dark:text-slate-800"
                  strokeWidth="26"
                />
                {slices.map((s) => {
                  const isActive = hoveredIdx === s.idx;
                  const isDimmed = hoveredIdx !== null && hoveredIdx !== s.idx;
                  return (
                    <circle
                      key={s.ortak}
                      cx="110"
                      cy="110"
                      r="84"
                      fill="none"
                      stroke={s.color}
                      strokeWidth={isActive ? 30 : 26}
                      strokeDasharray={`${Math.max(0, s.dashLength - 1.5)} ${s.circumference}`}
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
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-9 pointer-events-none">
                {activeSlice && (
                  <>
                    <span className="text-2xl sm:text-3xl font-semibold text-[#0E1E38] dark:text-white tabular-nums">
                      %{activeSlice.payOraniPct.toLocaleString("tr-TR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mt-1">
                      {activeSlice.displayName}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* SAĞ: KUTUSUZ TAM GENİŞLİK ORTAKLIK LİSTESİ & YABANCI ORANI ÖZETİ */}
          <div className="space-y-6">
            <div className="md:hidden divide-y divide-slate-200/70 dark:divide-slate-800/70 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden bg-white dark:bg-[#0B1228]">
              {slices.map((s) => (
                <div key={`m-${s.ortak}`} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: s.color }} />
                      <span className="text-xs font-medium text-[#0E1E38] dark:text-slate-100 leading-snug break-words">
                        {s.displayName}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#0E1E38] dark:text-white font-numbers whitespace-nowrap shrink-0">
                      %{s.payOraniPct.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(100, Math.max(2, s.payOraniPct))}%`, backgroundColor: s.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-4">Ticari Ünvan / Ortak</th>
                    <th className="py-3 px-4 w-52 hidden sm:table-cell">Pay Dağılımı</th>
                    <th className="py-3 pl-4 text-right whitespace-nowrap">Pay Oranı (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {slices.map((s) => {
                    const isHovered = hoveredIdx === s.idx;
                    return (
                      <tr
                        key={s.ortak}
                        onMouseEnter={() => setHoveredIdx(s.idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className={cn(
                          "transition-colors cursor-default",
                          isHovered && "bg-blue-50/50 dark:bg-blue-950/25"
                        )}
                      >
                        <td className="py-4 pr-4 font-medium text-[#0E1E38] dark:text-slate-100">
                          <div className="flex items-center gap-3">
                            <span
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: s.color }}
                            />
                            <span>{s.displayName}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 hidden sm:table-cell">
                          <div className="w-full h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, Math.max(2, s.payOraniPct))}%`,
                                backgroundColor: s.color
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-4 pl-4 text-right font-semibold text-[#0E1E38] dark:text-white tabular-nums whitespace-nowrap">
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

            {/* YABANCI PAY ORANI SATIRI (İŞ YATIRIM) */}
            {data?.yabanciOraniPct != null && (
              <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs sm:text-sm font-medium text-[#0E1E38] dark:text-white block">
                    Yabancı Yatırımcı Payı
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Takas / saklama bazlı güncel yabancı pay oranı
                  </span>
                </div>
                <div className="flex items-center gap-4 sm:w-64">
                  <div className="flex-1 h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                      style={{ width: `${Math.min(100, Math.max(2, data.yabanciOraniPct))}%` }}
                    />
                  </div>
                  <span className="text-sm sm:text-base font-semibold text-[#0E1E38] dark:text-white tabular-nums whitespace-nowrap">
                    %{data.yabanciOraniPct.toLocaleString("tr-TR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="py-12 text-center text-xs text-slate-400">
          {symbol} için resmi ortaklık yapısı kaydı bulunamadı.
        </div>
      )}
    </section>
  );
}
