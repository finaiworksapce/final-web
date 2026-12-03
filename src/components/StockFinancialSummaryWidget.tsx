"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBilancoDataset } from "@/lib/use-bilanco-dataset";
import type { BilancoDataset } from "@/lib/bilanco-service";

interface StockFinancialSummaryWidgetProps {
  symbol: string;
  initialDataset?: BilancoDataset | null;
  onOpenFullFinancials?: () => void;
  className?: string;
}

type SummaryTab = "balance" | "income" | "cashflow";

interface SummaryMetricItem {
  label: string;
  current: number | null;
  changePct: number | null;
}

function getRowValue(ds: BilancoDataset, code: string, periodIdx: number): number | null {
  if (periodIdx < 0) return null;
  const row = ds.kalemler.find((r) => r[0] === code);
  if (!row) return null;
  const v = row[3][periodIdx];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function formatCompactTL(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val === 0) return "₺0";
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000_000) {
    return `${sign}₺${(abs / 1_000_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Trilyon`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}₺${(abs / 1_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Milyar`;
  }
  if (abs >= 1_000_000) {
    return `${sign}₺${(abs / 1_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Milyon`;
  }
  if (abs >= 1_000) {
    return `${sign}₺${(abs / 1_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    })} Bin`;
  }
  return `${sign}₺${abs.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}`;
}

function calcChangePct(curr: number | null, prev: number | null): number | null {
  if (curr === null || prev === null || prev === 0) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

export default function StockFinancialSummaryWidget({
  symbol,
  initialDataset = null,
  onOpenFullFinancials,
  className = ""
}: StockFinancialSummaryWidgetProps) {
  const { dataset, loading } = useBilancoDataset(symbol, initialDataset);
  const [activeTab, setActiveTab] = useState<SummaryTab>("balance");

  const hasCashFlow = useMemo(() => {
    if (!dataset) return false;
    return dataset.kalemler.some((r) => r[0].startsWith("4"));
  }, [dataset]);

  const { latestPeriod, items } = useMemo(() => {
    if (!dataset || dataset.donemler.length === 0) {
      return { latestPeriod: null as string | null, items: [] as SummaryMetricItem[] };
    }

    const latestIdx = dataset.donemler.length - 1;
    const latestKey = dataset.donemler[latestIdx];
    const prevIdx = latestIdx - 1;
    const [yrStr, mStr] = latestKey.split("/");
    const prevYearSameIdx = dataset.donemler.indexOf(`${Number(yrStr) - 1}/${mStr}`);

    const buildFromCode = (
      label: string,
      code: string,
      compareIdx: number,
      fallbackCode?: string
    ): SummaryMetricItem => {
      const c =
        getRowValue(dataset, code, latestIdx) ??
        (fallbackCode ? getRowValue(dataset, fallbackCode, latestIdx) : null);
      const p =
        getRowValue(dataset, code, compareIdx) ??
        (fallbackCode ? getRowValue(dataset, fallbackCode, compareIdx) : null);
      return { label, current: c, changePct: calcChangePct(c, p) };
    };

    const isBankOrIns =
      dataset.grup === "UFRS_K" || dataset.grup === "UFRS" || dataset.grup === "UFRS_B";

    if (activeTab === "balance") {
      if (isBankOrIns) {
        const isBank = dataset.sektor.toLowerCase().includes("banka");
        if (isBank) {
          return {
            latestPeriod: latestKey,
            items: [
              buildFromCode("Nakit & Merkez Bankası", "1A", prevIdx),
              buildFromCode("Krediler", "1AF", prevIdx),
              buildFromCode("Aktif Toplamı", "1Z", prevIdx),
              buildFromCode("Mevduat", "2A", prevIdx),
              buildFromCode("Özkaynaklar", "2O", prevIdx)
            ]
          };
        }
        return {
          latestPeriod: latestKey,
          items: [
            buildFromCode("Cari Varlıklar", "1H", prevIdx, "1A"),
            buildFromCode("Cari Olmayan Varlıklar", "1S", prevIdx),
            buildFromCode("Aktif Toplamı", "1Z", prevIdx),
            buildFromCode("Kısa Vadeli Yükümlülük", "2A", prevIdx),
            buildFromCode("Özkaynaklar", "2O", prevIdx)
          ]
        };
      }

      // Standart XI_29 (591 BIST hissesi) — En önemli 5 Bilanço kalemi
      const kvCurr = getRowValue(dataset, "2A", latestIdx);
      const uvCurr = getRowValue(dataset, "2B", latestIdx);
      const kvPrev = getRowValue(dataset, "2A", prevIdx);
      const uvPrev = getRowValue(dataset, "2B", prevIdx);
      const totalLiabCurr =
        kvCurr !== null || uvCurr !== null ? (kvCurr ?? 0) + (uvCurr ?? 0) : null;
      const totalLiabPrev =
        kvPrev !== null || uvPrev !== null ? (kvPrev ?? 0) + (uvPrev ?? 0) : null;

      return {
        latestPeriod: latestKey,
        items: [
          buildFromCode("Dönen Varlıklar", "1A", prevIdx),
          buildFromCode("Duran Varlıklar", "1AK", prevIdx),
          buildFromCode("Toplam Varlıklar", "1BL", prevIdx),
          {
            label: "Toplam Borçlar",
            current: totalLiabCurr,
            changePct: calcChangePct(totalLiabCurr, totalLiabPrev)
          },
          buildFromCode("Özkaynaklar", "2O", prevIdx, "2N")
        ]
      };
    }

    if (activeTab === "income") {
      const cmpIdx = prevYearSameIdx !== -1 ? prevYearSameIdx : prevIdx;
      if (isBankOrIns) {
        const isBank = dataset.sektor.toLowerCase().includes("banka");
        if (isBank) {
          return {
            latestPeriod: latestKey,
            items: [
              buildFromCode("Faiz Gelirleri", "3A", cmpIdx),
              buildFromCode("Net Faiz Geliri", "3C", cmpIdx),
              buildFromCode("Net Ücret & Komisyon", "3CA", cmpIdx),
              buildFromCode("Net Faaliyet Kârı", "3CH", cmpIdx),
              buildFromCode("Net Dönem Kârı", "3ZA", cmpIdx, "3Z")
            ]
          };
        }
        return {
          latestPeriod: latestKey,
          items: [
            buildFromCode("Teknik Gelir", "3A", cmpIdx),
            buildFromCode("Teknik Gider", "3B", cmpIdx),
            buildFromCode("Teknik Bölüm Dengesi", "3C", cmpIdx),
            buildFromCode("Vergi Öncesi Kâr", "3I", cmpIdx),
            buildFromCode("Net Dönem Kârı", "3Z", cmpIdx, "3L")
          ]
        };
      }

      // Standart XI_29 — En önemli 5 Gelir Tablosu kalemi (FAVÖK = Faaliyet Kârı + Amortisman)
      const ebitCurr = getRowValue(dataset, "3DF", latestIdx);
      const daCurr = getRowValue(dataset, "4B", latestIdx);
      const ebitPrev = getRowValue(dataset, "3DF", cmpIdx);
      const daPrev = getRowValue(dataset, "4B", cmpIdx);
      const ebitdaCurr = ebitCurr !== null && daCurr !== null ? ebitCurr + daCurr : ebitCurr;
      const ebitdaPrev = ebitPrev !== null && daPrev !== null ? ebitPrev + daPrev : ebitPrev;

      return {
        latestPeriod: latestKey,
        items: [
          buildFromCode("Satış Gelirleri", "3C", cmpIdx),
          buildFromCode("Brüt Kâr", "3D", cmpIdx),
          buildFromCode("Faaliyet Kârı", "3DF", cmpIdx),
          {
            label: "FAVÖK",
            current: ebitdaCurr,
            changePct: calcChangePct(ebitdaCurr, ebitdaPrev)
          },
          buildFromCode("Net Dönem Kârı", "3Z", cmpIdx, "3L")
        ]
      };
    }

    // Nakit Akışı — En önemli 5 Nakit Akışı kalemi
    const cmpIdx = prevYearSameIdx !== -1 ? prevYearSameIdx : prevIdx;
    return {
      latestPeriod: latestKey,
      items: [
        buildFromCode("İşletme Nakit Akışı", "4C", cmpIdx),
        buildFromCode("Yatırım Harcamaları", "4CAI", cmpIdx),
        buildFromCode("Serbest Nakit Akım", "4CB", cmpIdx),
        buildFromCode("Finansman Nakit Akışı", "4CBE", cmpIdx),
        buildFromCode("Dönem Sonu Nakit", "4CBL", prevIdx)
      ]
    };
  }, [dataset, activeTab]);

  if (loading && !dataset) {
    return (
      <section className={`bg-[#0E1E38] text-white border border-blue-900 rounded-3xl p-6 shadow-xl space-y-4 ${className}`}>
        <div className="flex items-center justify-between border-b border-white/15 pb-3">
          <div className="h-5 w-60 bg-white/10 rounded animate-pulse" />
          <div className="h-4 w-24 bg-white/10 rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-white/5 border border-white/10 animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (!dataset || items.length === 0) return null;

  const tabs: Array<{ id: SummaryTab; label: string }> = [
    { id: "balance", label: "Bilanço" },
    { id: "income", label: "Gelir Tablosu" },
    ...(hasCashFlow ? [{ id: "cashflow" as SummaryTab, label: "Nakit Akışı" }] : [])
  ];

  const comparisonHint = activeTab === "balance" ? "Önceki Çeyrek" : "Yıllık (YoY)";

  return (
    <section
      className={cn(
        "bg-[#0E1E38] text-white border border-blue-900 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4",
        className
      )}
    >
      {/* ÜST ŞERİT: SOLDA BİLANÇO / GELİR / NAKİT GEÇİŞİ — SAĞDA DÖNEM VE TAM TABLO LİNKİ */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
        <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "pb-1.5 text-xs sm:text-sm whitespace-nowrap transition-all border-b-2 cursor-pointer",
                  isActive
                    ? "border-white text-white font-semibold"
                    : "border-transparent text-blue-200/70 hover:text-white font-normal"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs">
          {latestPeriod && (
            <span className="text-blue-200/80 tabular-nums font-medium">
              Dönem: {latestPeriod}
            </span>
          )}
          {onOpenFullFinancials && (
            <button
              type="button"
              onClick={onOpenFullFinancials}
              className="inline-flex items-center gap-1 text-blue-200 hover:text-white font-medium transition-colors cursor-pointer"
            >
              <span>Detaylı Tablo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* YATAY 5 KALEMLİ ÖZET ŞERİDİ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {items.map((item) => {
          const isNeg = item.current !== null && item.current < 0;
          const hasChg = item.changePct !== null && Number.isFinite(item.changePct);
          const chgPos = hasChg && item.changePct! > 0;
          const chgNeg = hasChg && item.changePct! < 0;

          return (
            <div
              key={item.label}
              onClick={onOpenFullFinancials}
              className="group rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 hover:border-blue-300/40 p-3.5 transition-all cursor-pointer flex flex-col justify-between gap-2"
            >
              <span className="text-[11px] font-medium text-blue-200/85 leading-snug line-clamp-1">
                {item.label}
              </span>
              <div
                className={cn(
                  "text-sm sm:text-base font-semibold tabular-nums tracking-tight",
                  isNeg ? "text-rose-300" : "text-white"
                )}
              >
                {formatCompactTL(item.current)}
              </div>
              <div className="flex items-center justify-between text-[10px] tabular-nums">
                <span className="text-blue-200/60">{comparisonHint}</span>
                {hasChg ? (
                  <span
                    className={cn(
                      "font-semibold",
                      chgPos
                        ? "text-emerald-300"
                        : chgNeg
                        ? "text-rose-300"
                        : "text-blue-200/80"
                    )}
                  >
                    {chgPos ? "+" : chgNeg ? "-" : ""}%
                    {Math.abs(item.changePct!).toLocaleString("tr-TR", {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1
                    })}
                  </span>
                ) : (
                  <span className="text-blue-200/40">—</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
