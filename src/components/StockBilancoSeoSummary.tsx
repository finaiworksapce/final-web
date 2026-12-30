"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, FileSpreadsheet, TrendingDown, TrendingUp } from "lucide-react";
import type { BilancoSeoSummary } from "@/lib/seo-bilanco-shared";
import { formatCompactTry, formatPeriodShort, formatSignedPct } from "@/lib/seo-bilanco-shared";

interface StockBilancoSeoSummaryProps {
  summary: BilancoSeoSummary | null;
  companyName: string;
  onOpenFullFinancials?: () => void;
}

/**
 * Görünür ve SSR ile tam render edilen Bilanço Özeti + Koşullu Analiz katmanı (FinAI Lacivert Gradyan).
 * SSS bölümü sayfanın en altında ortak FinAiFaqAccordion ile gösterilir.
 */
export default function StockBilancoSeoSummary({
  summary,
  companyName,
  onOpenFullFinancials,
}: StockBilancoSeoSummaryProps) {
  if (!summary) return null;

  return (
    <section
      aria-label={`${summary.symbol} Son Çeyrek Bilanço Özeti`}
      className="bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] border border-blue-900/60 text-white rounded-3xl p-5 sm:p-6 shadow-xl space-y-6"
    >
      {/* ÜST BAŞLIK VE TAM BİLANÇO SAYFASINA LİNK */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/15 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <FileSpreadsheet className="w-5 h-5 text-sky-300 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
              {companyName} ({summary.symbol}) {summary.latestPeriodLong} Bilanço Özeti
            </h2>
          </div>
          <p className="text-xs text-blue-200/80 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Arşiv: {summary.periodRange} ({summary.totalQuarters} Çeyrek • {summary.totalRows} Kalem)
            </span>
            <span>Son Güncelleme: {summary.updatedAt}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onOpenFullFinancials && (
            <button
              type="button"
              onClick={onOpenFullFinancials}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer"
            >
              Tabloyu Aç
            </button>
          )}
          <Link
            href={`/varlik/${summary.symbol}/bilanco`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-[#040989] hover:bg-blue-50 transition-colors shadow-sm"
          >
            <span>Tüm {summary.totalRows} Kalemi İncele</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* VERİYE DAYALI KOŞULLU ÖZET PARAGRAFLAR (E-E-A-T & GEO) */}
      {summary.narrativeParagraphs.length > 0 && (
        <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-blue-100/90">
          {summary.narrativeParagraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      )}

      {/* SEMANTİK SSR HTML TABLO (SON 4 ÇEYREK + YILLIK DEĞİŞİM) */}
      {summary.metrics.length > 0 && (
        <>
          {/* Mobil Kart Görünümü (Yatay Kaydırma Yok) */}
          <div className="md:hidden space-y-2.5">
            {summary.metrics.map((m) => {
              const isPos = m.yoyChangePct !== null && m.yoyChangePct > 0;
              const isNeg = m.yoyChangePct !== null && m.yoyChangePct < 0;

              return (
                <div
                  key={`m-${m.key}`}
                  className="rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-white leading-snug">
                      {m.label}
                    </span>
                    {m.yoyChangePct !== null && (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 tabular-nums ${
                          isPos
                            ? "text-emerald-300"
                            : isNeg
                            ? "text-rose-300"
                            : "text-blue-100"
                        }`}
                      >
                        {isPos && <TrendingUp className="w-3 h-3" />}
                        {isNeg && <TrendingDown className="w-3 h-3" />}
                        {formatSignedPct(m.yoyChangePct)}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                    {summary.recentPeriods.map((period, colIdx) => {
                      const val = m.values[colIdx];
                      return (
                        <div key={`m-${m.key}-${period}`} className="flex flex-col">
                          <span className="text-[11px] text-blue-200/75 tabular-nums">
                            {formatPeriodShort(period)}
                          </span>
                          <span
                            className={`text-xs tabular-nums ${
                              colIdx === 0 ? "font-bold text-white" : "font-medium text-blue-100/85"
                            } ${typeof val === "number" && val < 0 ? "text-rose-300" : ""}`}
                          >
                            {formatCompactTry(val, summary.paraBirimi)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Masaüstü Tablo Görünümü */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-white/15 bg-white/[0.04] backdrop-blur-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-white/10 border-b border-white/15 text-[11px] font-semibold text-blue-100">
                <th scope="col" className="py-3 px-4 min-w-[180px]">
                  Ana Bilanço Kalemi ({summary.paraBirimi})
                </th>
                {summary.recentPeriods.map((period, idx) => (
                  <th
                    key={period}
                    scope="col"
                    className={`py-3 px-4 text-right whitespace-nowrap tabular-nums ${
                      idx === 0 ? "bg-white/10 text-white font-bold" : "text-blue-200"
                    }`}
                  >
                    {formatPeriodShort(period)}
                  </th>
                ))}
                <th scope="col" className="py-3 px-4 text-right whitespace-nowrap text-blue-100">
                  Yıllık Değişim
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {summary.metrics.map((m) => {
                const isPos = m.yoyChangePct !== null && m.yoyChangePct > 0;
                const isNeg = m.yoyChangePct !== null && m.yoyChangePct < 0;

                return (
                  <tr
                    key={m.key}
                    className="hover:bg-white/[0.06] transition-colors"
                  >
                    <th scope="row" className="py-2.5 px-4 font-semibold text-white">
                      {m.label}
                    </th>
                    {m.values.map((val, colIdx) => (
                      <td
                        key={`${m.key}-${colIdx}`}
                        className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums ${
                          colIdx === 0
                            ? "font-semibold bg-white/[0.05] text-white"
                            : "text-blue-100/80"
                        } ${typeof val === "number" && val < 0 ? "text-rose-300" : ""}`}
                      >
                        {formatCompactTry(val, summary.paraBirimi)}
                      </td>
                    ))}
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                      {m.yoyChangePct !== null ? (
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            isPos
                              ? "text-emerald-300"
                              : isNeg
                              ? "text-rose-300"
                              : "text-blue-100"
                          }`}
                        >
                          {isPos && <TrendingUp className="w-3 h-3" />}
                          {isNeg && <TrendingDown className="w-3 h-3" />}
                          {formatSignedPct(m.yoyChangePct)}
                        </span>
                      ) : (
                        <span className="text-blue-300/60">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}
