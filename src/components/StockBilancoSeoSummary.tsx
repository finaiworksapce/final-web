"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Calendar, FileSpreadsheet, HelpCircle, TrendingDown, TrendingUp } from "lucide-react";
import type { BilancoSeoSummary } from "@/lib/seo-bilanco-shared";
import { formatCompactTry, formatPeriodShort, formatSignedPct } from "@/lib/seo-bilanco-shared";

interface StockBilancoSeoSummaryProps {
  summary: BilancoSeoSummary | null;
  companyName: string;
  onOpenFullFinancials?: () => void;
}

/**
 * Görünür ve SSR ile tam render edilen Bilanço Özeti + Koşullu Analiz + SSS katmanı.
 * Hem gerçek kullanıcıya "Genel Bakış" sekmesinde anlık değer sunar hem de Googlebot / AI motorlarına
 * 627 hissenin gerçek mali tablo rakamlarını semantik HTML <table> ve <dl> yapısıyla iletir.
 */
export default function StockBilancoSeoSummary({
  summary,
  companyName,
  onOpenFullFinancials
}: StockBilancoSeoSummaryProps) {
  if (!summary) return null;

  return (
    <section
      aria-label={`${summary.symbol} Son Çeyrek Bilanço Özeti`}
      className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-6"
    >
      {/* ÜST BAŞLIK VE TAM BİLANÇO SAYFASINA LİNK */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white tracking-tight">
              {companyName} ({summary.symbol}) {summary.latestPeriodLong} Bilanço Özeti
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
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
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              Tabloyu Aç
            </button>
          )}
          <Link
            href={`/varlik/${summary.symbol}/bilanco`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#0E1E38] text-white hover:bg-[#17305a] transition-colors"
          >
            <span>Tüm {summary.totalRows} Kalemi İncele</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* VERİYE DAYALI KOŞULLU ÖZET PARAGRAFLAR (E-E-A-T & GEO) */}
      {summary.narrativeParagraphs.length > 0 && (
        <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-300">
          {summary.narrativeParagraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      )}

      {/* SEMANTİK SSR HTML TABLO (SON 4 ÇEYREK + YILLIK DEĞİŞİM) */}
      {summary.metrics.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th scope="col" className="py-3 px-4 min-w-[180px]">
                  Ana Bilanço Kalemi ({summary.paraBirimi})
                </th>
                {summary.recentPeriods.map((period, idx) => (
                  <th
                    key={period}
                    scope="col"
                    className={`py-3 px-4 text-right whitespace-nowrap tabular-nums ${
                      idx === 0 ? "bg-blue-50/60 dark:bg-blue-950/30 text-[#0E1E38] dark:text-blue-200" : ""
                    }`}
                  >
                    {formatPeriodShort(period)}
                  </th>
                ))}
                <th scope="col" className="py-3 px-4 text-right whitespace-nowrap">
                  Yıllık Değişim
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {summary.metrics.map((m) => {
                const isPos = m.yoyChangePct !== null && m.yoyChangePct > 0;
                const isNeg = m.yoyChangePct !== null && m.yoyChangePct < 0;

                return (
                  <tr
                    key={m.key}
                    className="bg-white dark:bg-[#0B1228] hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <th scope="row" className="py-2.5 px-4 font-semibold text-[#0E1E38] dark:text-slate-100">
                      {m.label}
                    </th>
                    {m.values.map((val, colIdx) => (
                      <td
                        key={`${m.key}-${colIdx}`}
                        className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums ${
                          colIdx === 0
                            ? "font-semibold bg-blue-50/25 dark:bg-blue-950/15 text-[#0E1E38] dark:text-white"
                            : "text-slate-600 dark:text-slate-300"
                        } ${typeof val === "number" && val < 0 ? "text-rose-600 dark:text-rose-400" : ""}`}
                      >
                        {formatCompactTry(val, summary.paraBirimi)}
                      </td>
                    ))}
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                      {m.yoyChangePct !== null ? (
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
                          {formatSignedPct(m.yoyChangePct)}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* GÖRÜNÜR FİNANSAL SSS (JSON-LD FAQPage İLE BİREBİR UYUMLU) */}
      {summary.faqItems.length > 0 && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-[#0E1E38] dark:text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{summary.symbol} Bilanço Hakkında Sıkça Sorulan Sorular</span>
          </h3>
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {summary.faqItems.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 p-4 space-y-1.5"
              >
                <dt className="text-xs font-semibold text-[#0E1E38] dark:text-white leading-snug">
                  {item.question}
                </dt>
                <dd className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.answer}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
