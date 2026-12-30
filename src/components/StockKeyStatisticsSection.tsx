"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, RefreshCw, Sparkles, X, Trophy, Award } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MetricSectorRanking, PeerRankingItem, SectorRankingResponse } from "@/lib/services/sector-ranking.service";

interface MetricConfig {
  key: string;
  label: string;
  fullName: string;
  shortDesc: string;
  unitType: "multiple" | "percent" | "signed_percent";
}

// 1. SÜTUN: Değerleme & Kârlılık Göstergeleri
const COLUMN_1_METRICS: MetricConfig[] = [
  { key: "pe", label: "F/K", fullName: "Fiyat / Kazanç (F/K)", shortDesc: "Hissenin 1 TL yıllık net kâr için kaç TL'den fiyatlandığını gösterir.", unitType: "multiple" },
  { key: "pb", label: "PD/DD", fullName: "Piyasa Değeri / Defter Değeri", shortDesc: "Şirketin piyasa değerinin özkaynaklarının kaç katı olduğunu ölçer.", unitType: "multiple" },
  { key: "evToEBITDA", label: "FD/FAVÖK", fullName: "Firma Değeri / FAVÖK", shortDesc: "Borç dahil toplam şirket değerinin faaliyet kârı üretimine oranıdır.", unitType: "multiple" },
  { key: "grossMargin", label: "Brüt Kâr Marjı", fullName: "Brüt Kâr Marjı (%)", shortDesc: "Her 100 TL satıştan doğrudan üretim maliyeti sonrası kalan kârdır.", unitType: "percent" },
  { key: "netMargin", label: "Net Kâr Marjı", fullName: "Net Kâr Marjı (%)", shortDesc: "Tüm gider ve vergilerden sonra satışlardan elde edilen net kâr payıdır.", unitType: "percent" },
  { key: "roe", label: "Özsermaye Kârlılığı", fullName: "Özsermaye Kârlılığı (ROE)", shortDesc: "Şirketin ortakların özkaynaklarıyla yıllık yüzde kaç kâr ürettiğini gösterir.", unitType: "percent" },
];

// 2. SÜTUN: Borçluluk, Likidite & Büyüme Göstergeleri
const COLUMN_2_METRICS: MetricConfig[] = [
  { key: "netDebtToEBITDA", label: "Net Borç / FAVÖK", fullName: "Net Borç / FAVÖK", shortDesc: "Şirketin net borcunu mevcut faaliyet kârıyla kaç yılda ödeyebileceğini gösterir.", unitType: "multiple" },
  { key: "currentRatio", label: "Cari Oran", fullName: "Cari Oran (Likidite)", shortDesc: "Dönen varlıkların kısa vadeli borçları kaç kat karşıladığını ölçer.", unitType: "multiple" },
  { key: "fcfYield", label: "Serbest Nakit Verimi", fullName: "Serbest Nakit Verimi", shortDesc: "Yıllık serbest nakit akışının piyasa değerine oranla nakit getirisini gösterir.", unitType: "percent" },
  { key: "revenueGrowth", label: "Ciro Büyümesi", fullName: "Yıllık Ciro Büyümesi (YoY)", shortDesc: "Son 12 aylık satış gelirlerinin önceki yıla göre yüzdesel değişimidir.", unitType: "signed_percent" },
  { key: "ebitdaGrowth", label: "FAVÖK Büyümesi", fullName: "Yıllık FAVÖK Büyümesi (YoY)", shortDesc: "Ana faaliyet nakit kârlılığının bir önceki yıla göre büyüme hızıdır.", unitType: "signed_percent" },
  { key: "netIncomeGrowth", label: "Net Kâr Büyümesi", fullName: "Yıllık Net Kâr Büyümesi (YoY)", shortDesc: "Son 12 aylık net dönem kârının önceki yıla göre yüzdesel değişimidir.", unitType: "signed_percent" },
];

interface StockKeyStatisticsSectionProps {
  symbol: string;
  ratiosData?: any;
  stockData?: any;
  fundamentalsData?: any;
  loading?: boolean;
  className?: string;
}

function formatFallback(val: number, unitType: "multiple" | "percent" | "signed_percent"): string {
  if (unitType === "multiple") {
    return `${val.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}x`;
  }
  if (unitType === "percent") {
    const neg = val < 0 ? "-" : "";
    return `${neg}%${Math.abs(val).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  // signed_percent
  const sign = val > 0 ? "+" : val < 0 ? "-" : "";
  return `${sign}%${Math.abs(val).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

interface LeaderboardSlot {
  type: "peer" | "ellipsis";
  key: string;
  peer?: PeerRankingItem;
}

function getSmartLeaderboardSlots(
  leaderboard: PeerRankingItem[],
  currentSymbol: string
): LeaderboardSlot[] {
  const valid = leaderboard.filter((p) => p.rank > 0);
  if (valid.length <= 5) {
    return valid.map((p) => ({ type: "peer", key: p.symbol, peer: p }));
  }

  const cleanCurrent = currentSymbol.replace('.IS', '').trim().toUpperCase();
  const curIdx = valid.findIndex(
    (p) => p.isCurrent || p.symbol.trim().toUpperCase() === cleanCurrent
  );

  // Eğer seçili hisse ilk 5 sıradaysa (0, 1, 2, 3, 4) ya da bulunamadıysa: ilk 5'i direkt göster
  if (curIdx === -1 || curIdx <= 4) {
    return valid.slice(0, 5).map((p) => ({ type: "peer", key: p.symbol, peer: p }));
  }

  // Eğer hisse 6. veya daha gerideyse (index >= 5):
  // 1. ve 2. hisseleri göster, araya ••• koy, mevcut hissenin hemen önündekini ve mevcut hisseyi göster (tam 5 satır)
  return [
    { type: "peer", key: valid[0].symbol, peer: valid[0] },
    { type: "peer", key: valid[1].symbol, peer: valid[1] },
    { type: "ellipsis", key: "ellipsis-row" },
    { type: "peer", key: valid[curIdx - 1].symbol, peer: valid[curIdx - 1] },
    { type: "peer", key: valid[curIdx].symbol, peer: valid[curIdx] },
  ];
}

export default function StockKeyStatisticsSection({
  symbol,
  ratiosData,
  stockData,
  fundamentalsData,
  loading = false,
  className = ""
}: StockKeyStatisticsSectionProps) {
  // Sektör ortalamaları ve liderlik sıralaması verisi
  const [sectorData, setSectorData] = useState<SectorRankingResponse | null>(null);
  const [sectorLoading, setSectorLoading] = useState<boolean>(true);

  // Mouse position and smooth lerp tracking (project-showcase mimarisi)
  const [hoveredMetricKey, setHoveredMetricKey] = useState<string | null>(null);
  const [pinnedMetricKey, setPinnedMetricKey] = useState<string | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [smoothPosition, setSmoothPosition] = useState({ x: 0, y: 0 });
  const [isVisible, setIsVisible] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number | null>(null);

  // Sektör verisini arka planda hızlıca çek
  useEffect(() => {
    let isCancelled = false;
    setSectorLoading(true);

    fetch(`/api/finance/sector-ranking?symbol=${symbol}`)
      .then((r) => r.json())
      .then((res) => {
        if (!isCancelled && res.success && res.data) {
          setSectorData(res.data);
        }
      })
      .catch((err) => {
        if (!isCancelled) console.warn("Sector ranking fetch failed:", err);
      })
      .finally(() => {
        if (!isCancelled) setSectorLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [symbol]);

  // Lerp animasyon döngüsü (Smooth Cursor Follow)
  useEffect(() => {
    const lerp = (start: number, end: number, factor: number) => {
      return start + (end - start) * factor;
    };

    const animate = () => {
      setSmoothPosition((prev) => ({
        x: lerp(prev.x, mousePosition.x, 0.16),
        y: lerp(prev.y, mousePosition.y, 0.16)
      }));
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [mousePosition]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setMousePosition({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
  }, []);

  const handleMouseEnter = useCallback((metricKey: string) => {
    setHoveredMetricKey(metricKey);
    setIsVisible(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (!pinnedMetricKey) {
      setHoveredMetricKey(null);
      setIsVisible(false);
    }
  }, [pinnedMetricKey]);

  // Mobil veya tıklama ile sabitleme desteği
  const handleMetricClick = useCallback((metricKey: string) => {
    if (pinnedMetricKey === metricKey) {
      setPinnedMetricKey(null);
      setHoveredMetricKey(null);
      setIsVisible(false);
    } else {
      setPinnedMetricKey(metricKey);
      setHoveredMetricKey(metricKey);
      setIsVisible(true);
    }
  }, [pinnedMetricKey]);

  // Seçili metrik rasyo hesaplayıcısı
  const resolveMetric = useMemo(() => {
    return (metric: MetricConfig) => {
      // 1. Search in ratiosData (screenerCategories or categories from TradingView engine)
      const categories = ratiosData?.screenerCategories || ratiosData?.categories;
      if (categories) {
        for (const catKey of Object.keys(categories)) {
          const cat = categories[catKey];
          const found = cat?.ratios?.find((r: any) => r.key === metric.key);
          if (found) {
            if (found.status === "not_applicable") {
              return { formatted: "Sektör Dışı", isNegative: false, isNotApplicable: true, isNull: false };
            }
            if (found.status === "negative_input") {
              return { formatted: "Negatif Girdi", isNegative: true, isNotApplicable: false, isNull: false };
            }
            if (found.value != null && Number.isFinite(found.value)) {
              return {
                formatted: found.formattedValue || formatFallback(found.value, metric.unitType),
                isNegative: found.value < 0,
                isNotApplicable: false,
                isNull: false
              };
            }
          }
        }
      }

      // 2. Direct flat map lookup from ratiosData.flat
      if (ratiosData?.flat && ratiosData.flat[metric.key] != null) {
        const val = ratiosData.flat[metric.key];
        if (Number.isFinite(val)) {
          return {
            formatted: formatFallback(val, metric.unitType),
            isNegative: val < 0,
            isNotApplicable: false,
            isNull: false
          };
        }
      }

      // 3. Fallback from stockData / fundamentalsData
      if (metric.key === "pe") {
        const pe = stockData?.pe ?? fundamentalsData?.valuation?.pe;
        if (pe != null && pe > 0) {
          return { formatted: `${pe.toFixed(2)}x`, isNegative: false, isNotApplicable: false, isNull: false };
        }
      }
      if (metric.key === "pb") {
        const pb = stockData?.pb ?? fundamentalsData?.valuation?.pb;
        if (pb != null && pb > 0) {
          return { formatted: `${pb.toFixed(2)}x`, isNegative: false, isNotApplicable: false, isNull: false };
        }
      }
      if (metric.key === "evToEBITDA") {
        const ev = fundamentalsData?.valuation?.evToEbitda;
        if (ev != null && ev > 0) {
          return { formatted: `${ev.toFixed(2)}x`, isNegative: false, isNotApplicable: false, isNull: false };
        }
      }

      return { formatted: "—", isNegative: false, isNotApplicable: false, isNull: true };
    };
  }, [ratiosData, stockData, fundamentalsData]);

  // Aktif incelenen sektör sıralaması metriği
  const activeMetricKey = pinnedMetricKey || hoveredMetricKey;
  const activeRanking: MetricSectorRanking | null =
    activeMetricKey && sectorData?.metrics?.[activeMetricKey]
      ? sectorData.metrics[activeMetricKey]
      : null;

  const activeMetricDef = useMemo(() => {
    if (!activeMetricKey) return null;
    return (
      COLUMN_1_METRICS.find((m) => m.key === activeMetricKey) ||
      COLUMN_2_METRICS.find((m) => m.key === activeMetricKey) ||
      null
    );
  }, [activeMetricKey]);

  // Akıllı 5'li liderlik tablosu (scrollsuz, bağlamsal sıralama)
  const leaderboardSlots = useMemo(() => {
    if (!activeRanking?.leaderboard) return [];
    return getSmartLeaderboardSlots(activeRanking.leaderboard, symbol);
  }, [activeRanking, symbol]);

  // Tooltip koordinatlarının container içinde güvenle kalmasını sağla
  const containerRect = containerRef.current?.getBoundingClientRect();
  const containerWidth = containerRect?.width || 600;
  const containerHeight = containerRect?.height || 460;
  const isRightSide = smoothPosition.x > containerWidth * 0.52;

  const tooltipWidth = 260;
  const tooltipHeight = 235;
  const clampedX = isRightSide
    ? Math.max(10, smoothPosition.x - tooltipWidth - 14)
    : Math.min(containerWidth - tooltipWidth - 10, smoothPosition.x + 14);
  const clampedY = Math.max(
    10,
    Math.min(containerHeight - tooltipHeight - 10, smoothPosition.y - 95)
  );

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "relative bg-white dark:bg-[#040989] text-[#0E1E38] dark:text-[#F5F7FA] rounded-3xl p-5 sm:p-7 shadow-sm border border-slate-200/90 dark:border-[#5B80FF]/30 flex flex-col justify-between select-none min-h-[460px] h-full",
        className
      )}
      style={{
        fontFamily: "-apple-system, BlinkMacSystemFont, Trebuchet MS, Roboto, Ubuntu, sans-serif"
      }}
    >
      {/* ========================================================================= */}
      {/* FLOATING SECTOR SHOWCASE POPOVER (MASAÜSTÜ HOVER — ROYAL NAVY GRADIENT)  */}
      {/* ========================================================================= */}
      <div
        className={cn(
          "hidden lg:block pointer-events-none absolute z-50 w-[268px] rounded-2xl shadow-2xl border border-blue-400/25 bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white p-3.5 transition-all ease-out",
          isVisible && !pinnedMetricKey && activeRanking ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"
        )}
        style={{
          left: `${clampedX}px`,
          top: `${clampedY}px`,
          transition: "opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1), scale 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.08s ease-out"
        }}
      >
        {activeRanking && activeMetricDef && (
          <div className="space-y-2">
            {/* BAŞLIK, SEKTÖR ADI VE 1 CÜMLELİK KOMPAKT AÇIKLAMA */}
            <div className="border-b border-white/15 pb-2 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-xs font-semibold text-white leading-tight line-clamp-1">
                  {activeMetricDef.fullName}
                </h4>
                {sectorData?.sectorDisplayName && (
                  <span className="text-[10px] font-medium text-blue-200/80 shrink-0 text-right">
                    {sectorData.sectorDisplayName}
                  </span>
                )}
              </div>
              <p className="text-[10.5px] leading-snug text-blue-100/85 font-normal">
                {activeMetricDef.shortDesc}
              </p>
            </div>

            {/* SEÇİLİ HİSSE VS SEKTÖR ORTALAMASI */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/[0.07] rounded-xl p-2 border border-white/10 flex flex-col justify-between">
                <span className="text-[10px] font-medium text-blue-200/80 truncate">
                  {symbol.replace('.IS', '')} (Seçili)
                </span>
                <div className="text-sm font-semibold text-white tracking-tight my-0.5 tabular-nums">
                  {activeRanking.formattedCurrentValue}
                </div>
                <span className="text-[9px] font-medium text-blue-200/70">
                  {activeRanking.currentRank ? `${activeRanking.currentRank}. sırada` : "—"}
                </span>
              </div>

              <div className="bg-blue-500/20 text-white rounded-xl p-2 border border-blue-400/25 flex flex-col justify-between">
                <span className="text-[10px] font-medium text-blue-200 truncate">
                  Sektör Ort.
                </span>
                <div className="text-sm font-semibold text-white tracking-tight my-0.5 tabular-nums">
                  {activeRanking.formattedSectorAverage}
                </div>
                <span className="text-[9px] font-medium text-blue-200/75 truncate">
                  {activeRanking.totalRanked ? `${activeRanking.totalRanked} şirket` : "Medyan"}
                </span>
              </div>
            </div>

            {/* SEKTÖR SIRALAMASI */}
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-[9px] font-semibold text-blue-200/70 uppercase tracking-wider">
                <span>Sıralama</span>
                <span>{activeRanking.totalRanked} Şirket</span>
              </div>

              <div className="space-y-0.5">
                {leaderboardSlots.map((slot) => {
                  if (slot.type === "ellipsis") {
                    return (
                      <div
                        key={slot.key}
                        className="flex items-center justify-center py-0.5 text-white/30 font-bold tracking-widest text-[9px] select-none"
                      >
                        • • •
                      </div>
                    );
                  }

                  const peer = slot.peer!;
                  const cleanSym = symbol.replace('.IS', '').trim().toUpperCase();
                  const isCurrent =
                    peer.isCurrent || peer.symbol.trim().toUpperCase() === cleanSym;

                  return (
                    <div
                      key={slot.key}
                      className={cn(
                        "flex items-center justify-between text-[11px] py-0.5 px-1.5 rounded-md transition-colors",
                        isCurrent
                          ? "bg-white/15 font-semibold text-white"
                          : "text-blue-100/90 font-normal"
                      )}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={cn(
                            "w-5 text-[10px] tabular-nums shrink-0 font-semibold",
                            isCurrent ? "text-white" : peer.rank <= 3 ? "text-blue-200" : "text-blue-200/60"
                          )}
                        >
                          {peer.rank > 0 ? `${peer.rank}.` : "—"}
                        </span>
                        <span className="truncate">
                          {peer.symbol}
                          {isCurrent && (
                            <span className="ml-1 text-[9px] font-medium text-blue-200">
                              (Seçili)
                            </span>
                          )}
                        </span>
                      </div>

                      <span className="tabular-nums text-right ml-2 shrink-0 text-[11px] font-semibold text-white">
                        {peer.formattedValue}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* PANEL BAŞLIĞI (YALNIZCA ÖNEMLİ RASYOLAR)                                  */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#5B80FF]/20 pb-3.5 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-base sm:text-[17px] font-semibold text-[#0E1E38] dark:text-[#F5F7FA] tracking-tight truncate">
            Önemli Rasyolar
          </h3>
          {sectorData?.sectorDisplayName && (
            <span className="hidden sm:inline-block text-[11px] font-medium text-slate-400 truncate">
              · {sectorData.sectorDisplayName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(loading || sectorLoading) && (
            <span className="flex items-center gap-1 text-[11px] text-[#040989] font-medium animate-pulse">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Güncelleniyor
            </span>
          )}
          {pinnedMetricKey && (
            <button
              type="button"
              onClick={() => setPinnedMetricKey(null)}
              className="text-[11px] text-slate-500 hover:text-[#0E1E38] px-2 py-0.5 rounded-lg hover:bg-slate-100 flex items-center gap-1 transition-colors"
            >
              <X className="w-3 h-3" />
              Kapat
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TABLET / MOBİL / SABİTLENMİŞ SEKTÖR KIYASLAMA PANELİ (DOKUNMATİK UYUMLU)  */}
      {/* ========================================================================= */}
      {pinnedMetricKey && activeRanking && activeMetricDef && (
        <div className="mb-3 rounded-2xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white p-4 shadow-lg border border-blue-400/20">
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/15">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-xs font-semibold text-white">{activeMetricDef.fullName}</h4>
                {sectorData?.sectorDisplayName && (
                  <span className="text-[10px] text-blue-200/80">{sectorData.sectorDisplayName}</span>
                )}
              </div>
              <p className="text-[11px] text-blue-100/85 mt-0.5 leading-snug">{activeMetricDef.shortDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => setPinnedMetricKey(null)}
              className="text-blue-200 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors shrink-0"
              aria-label="Sektör kıyaslamasını kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 mt-2.5">
            <div className="bg-white/[0.08] rounded-xl px-3 py-2 border border-white/10">
              <span className="text-[10px] text-blue-200/80 block truncate">{symbol.replace('.IS', '')} (Seçili)</span>
              <span className="text-sm font-semibold text-white tabular-nums">{activeRanking.formattedCurrentValue}</span>
              <span className="text-[10px] text-blue-200/70 block">
                {activeRanking.currentRank ? `${activeRanking.currentRank}. sırada` : "—"}
              </span>
            </div>
            <div className="bg-blue-500/20 rounded-xl px-3 py-2 border border-blue-400/25">
              <span className="text-[10px] text-blue-200 block">Sektör Ort.</span>
              <span className="text-sm font-semibold text-white tabular-nums">{activeRanking.formattedSectorAverage}</span>
              <span className="text-[10px] text-blue-200/75 block">
                {activeRanking.totalRanked ? `${activeRanking.totalRanked} şirket` : "Medyan"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* METRİK LİSTESİ: 2 SÜTUN (KUTUSUZ, DÜZ METİN VE SATIR ÇİZGİLERİ İLE) */}
      {/* ========================================================================= */}
      {loading && !ratiosData ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 lg:gap-x-12 flex-1 my-auto py-2">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between py-2.5 sm:py-3 border-b border-slate-100">
              <div className="h-4 w-28 bg-slate-100 rounded animate-pulse" />
              <div className="h-4 w-16 bg-slate-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 lg:gap-x-12 flex-1 my-auto">
          {/* 1. SÜTUN: DEĞERLEME & KÂRLILIK (F/K, PD/DD, FD/FAVÖK, Brüt Kâr Marjı, Net Kâr Marjı, ROE) */}
          <div className="flex flex-col justify-between">
            {COLUMN_1_METRICS.map((metric) => {
              const { formatted, isNegative, isNotApplicable, isNull } = resolveMetric(metric);
              const isHovered = hoveredMetricKey === metric.key || pinnedMetricKey === metric.key;

              return (
                <div
                  key={metric.key}
                  onMouseEnter={() => handleMouseEnter(metric.key)}
                  onClick={() => handleMetricClick(metric.key)}
                  className="group relative flex items-center justify-between py-2.5 sm:py-3 border-b border-slate-100 last:border-b-0 cursor-pointer transition-all"
                >
                  <div
                    className={cn(
                      "absolute inset-0 -mx-2 px-2 bg-[#040989]/[0.05] dark:bg-[#004BFA]/20 rounded-xl transition-opacity duration-150 pointer-events-none",
                      isHovered ? "opacity-100" : "opacity-0"
                    )}
                  />

                  <div className="relative flex items-center gap-1.5 z-10 min-w-0">
                    <span
                      className={cn(
                        "text-[13px] font-medium truncate transition-colors",
                        isHovered ? "text-[#040989] font-semibold" : "text-slate-700"
                      )}
                    >
                      {metric.label}
                    </span>
                    <ChevronRight
                      className={cn(
                        "w-3 h-3 text-[#040989] shrink-0 transition-all duration-150",
                        isHovered ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-1"
                      )}
                    />
                  </div>

                  <span
                    className={cn(
                      "relative z-10 text-[13px] tracking-tight text-right tabular-nums whitespace-nowrap shrink-0 transition-colors",
                      isNotApplicable || isNull
                        ? "text-slate-400 font-normal"
                        : isNegative
                          ? "text-rose-600 font-semibold"
                          : "text-[#0E1E38] font-semibold"
                    )}
                  >
                    {formatted}
                  </span>
                </div>
              );
            })}
          </div>

          {/* 2. SÜTUN: BORÇLULUK, LİKİDİTE & BÜYÜME (Net Borç/FAVÖK, Cari Oran, Serbest Nakit Verimi, Ciro, FAVÖK, Net Kâr Büyümesi) */}
          <div className="flex flex-col justify-between">
            {COLUMN_2_METRICS.map((metric) => {
              const { formatted, isNegative, isNotApplicable, isNull } = resolveMetric(metric);
              const isHovered = hoveredMetricKey === metric.key || pinnedMetricKey === metric.key;

              return (
                <div
                  key={metric.key}
                  onMouseEnter={() => handleMouseEnter(metric.key)}
                  onClick={() => handleMetricClick(metric.key)}
                  className="group relative flex items-center justify-between py-2.5 sm:py-3 border-b border-slate-100 last:border-b-0 cursor-pointer transition-all"
                >
                  {/* Hover background highlight (Project-Showcase stili) */}
                  <div
                    className={cn(
                      "absolute inset-0 -mx-2 px-2 bg-blue-50/70 rounded-xl transition-all duration-200 ease-out pointer-events-none",
                      isHovered ? "opacity-100 scale-100" : "opacity-0 scale-95"
                    )}
                  />

                  <div className="relative flex items-center gap-1.5 z-10">
                    <span
                      className={cn(
                        "text-xs sm:text-sm font-semibold transition-colors",
                        isHovered ? "text-[#0E1E38] font-bold" : "text-slate-800"
                      )}
                    >
                      {metric.label}
                    </span>
                    <ChevronRight
                      className={cn(
                        "w-3 h-3 text-[#0E1E38] transition-all duration-200",
                        isHovered ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-1"
                      )}
                    />
                  </div>

                  <span
                    className={cn(
                      "relative z-10 text-xs sm:text-sm tracking-tight text-right transition-colors",
                      isNotApplicable || isNull
                        ? "text-slate-400 font-medium"
                        : isNegative
                          ? "text-rose-600 font-bold"
                          : "text-[#0E1E38] font-bold"
                    )}
                  >
                    {formatted}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
