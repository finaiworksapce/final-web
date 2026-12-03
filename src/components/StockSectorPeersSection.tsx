"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Scale,
  Search
} from "lucide-react";
import { cn } from "@/lib/utils";
import StockLogo from "@/components/StockLogo";
import type {
  SectorMetricKey,
  SectorPeerRow,
  SectorPeersResponse
} from "@/lib/services/sector-peers.service";

interface StockSectorPeersSectionProps {
  symbol: string;
}

type SortKey =
  | "marketCap"
  | "price"
  | "changePercent"
  | "pe"
  | "pb"
  | "evToEBITDA"
  | "grossMargin"
  | "netMargin"
  | "roe"
  | "netDebtToEBITDA"
  | "currentRatio";

type ScatterXAxis = "pb" | "pe";
type ScatterYAxis = "roe" | "netMargin";

// Paylaşılan istemci önbelleği (sekmeler arası anlık geçiş)
const clientSectorPeersCache = new Map<string, SectorPeersResponse>();

function formatMultiple(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return `${val.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}x`;
}

function formatPercent(val: number | null, signed = false): string {
  if (val === null || !Number.isFinite(val)) return "—";
  const sign = signed ? (val > 0 ? "+" : val < 0 ? "-" : "") : val < 0 ? "-" : "";
  return `${sign}%${Math.abs(val).toLocaleString("tr-TR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })}`;
}

function formatCompactTL(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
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
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    })} Mn`;
  }
  return `${sign}₺${abs.toLocaleString("tr-TR", { maximumFractionDigits: 0 })}`;
}

function formatPrice(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return `${val.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
}

export default function StockSectorPeersSection({ symbol: rawSymbol }: StockSectorPeersSectionProps) {
  const symbol = rawSymbol.toUpperCase().replace(/\.IS$/, "").trim();
  const pathname = usePathname();
  const baseHref = pathname?.startsWith("/dashboard/varlik") ? "/dashboard/varlik" : "/varlik";

  const [data, setData] = useState<SectorPeersResponse | null>(
    () => clientSectorPeersCache.get(symbol) || null
  );
  const [loading, setLoading] = useState<boolean>(() => !clientSectorPeersCache.has(symbol));
  const [error, setError] = useState<string | null>(null);

  // Modül 2: Tablo sıralama, filtre ve aç/kapat
  const [sortKey, setSortKey] = useState<SortKey>("marketCap");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [peerQuery, setPeerQuery] = useState<string>("");
  const [showAllPeers, setShowAllPeers] = useState<boolean>(false);

  // Modül 4: Birebir rakip seçimi
  const [compareSymbol, setCompareSymbol] = useState<string>("");

  // Modül 5: Scatter haritası eksen seçimi & hover
  const [scatterX, setScatterX] = useState<ScatterXAxis>("pb");
  const [scatterY, setScatterY] = useState<ScatterYAxis>("roe");
  const [hoveredDot, setHoveredDot] = useState<{
    peer: SectorPeerRow;
    xPct: number;
    yPct: number;
  } | null>(null);

  useEffect(() => {
    const cached = clientSectorPeersCache.get(symbol);
    if (cached) {
      setData(cached);
      setLoading(false);
      setError(null);
      setCompareSymbol(cached.defaultCompareSymbol || "");
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch(`/api/finance/sector-peers?symbol=${encodeURIComponent(symbol)}`, {
      signal: controller.signal
    })
      .then((res) => res.json())
      .then((json) => {
        if (controller.signal.aborted) return;
        if (json?.success && json?.data) {
          const payload = json.data as SectorPeersResponse;
          clientSectorPeersCache.set(symbol, payload);
          setData(payload);
          setCompareSymbol(payload.defaultCompareSymbol || "");
        } else {
          setError(json?.error || "Sektör verisi yüklenemedi.");
        }
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setError("Sektör ve rakip verileri alınırken bağlantı hatası oluştu.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [symbol]);

  const currentPeer = useMemo(
    () => data?.peers.find((p) => p.isCurrent) || null,
    [data]
  );

  const rivalOptions = useMemo(
    () => (data?.peers || []).filter((p) => !p.isCurrent),
    [data]
  );

  const selectedRival = useMemo(() => {
    if (!rivalOptions.length) return null;
    return rivalOptions.find((p) => p.symbol === compareSymbol) || rivalOptions[0];
  }, [rivalOptions, compareSymbol]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      // Çarpanlarda ve borçta küçük olan en iyi olduğu için varsayılan artan; diğerlerinde azalan
      const defaultAsc = key === "pe" || key === "pb" || key === "evToEBITDA" || key === "netDebtToEBITDA";
      setSortDir(defaultAsc ? "asc" : "desc");
    }
  };

  const sortedFilteredPeers = useMemo(() => {
    if (!data) return [];
    const q = peerQuery.trim().toLocaleLowerCase("tr-TR");
    const filtered = q
      ? data.peers.filter(
          (p) =>
            p.symbol.toLowerCase().includes(q) ||
            p.name.toLocaleLowerCase("tr-TR").includes(q)
        )
      : data.peers;

    const isMultiple = sortKey === "pe" || sortKey === "pb" || sortKey === "evToEBITDA";

    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;

      if (isMultiple && sortDir === "asc") {
        const aPos = av > 0;
        const bPos = bv > 0;
        if (aPos && bPos) return av - bv;
        if (aPos && !bPos) return -1;
        if (!aPos && bPos) return 1;
        return bv - av;
      }

      return sortDir === "asc" ? av - bv : bv - av;
    });
  }, [data, peerQuery, sortKey, sortDir]);

  const displayedPeers = useMemo(() => {
    if (showAllPeers || peerQuery.trim().length > 0 || sortedFilteredPeers.length <= 12) {
      return sortedFilteredPeers;
    }
    const top12 = sortedFilteredPeers.slice(0, 12);
    if (currentPeer && !top12.some((p) => p.isCurrent)) {
      return [...top12.slice(0, 11), currentPeer];
    }
    return top12;
  }, [sortedFilteredPeers, showAllPeers, peerQuery, currentPeer]);

  // Modül 5: Scatter grafiği koordinat hesaplaması (uç değer kırpmalı)
  const scatterModel = useMemo(() => {
    if (!data) return null;
    const valid = data.peers.filter((p) => {
      const xv = p[scatterX];
      const yv = p[scatterY];
      if (xv === null || yv === null || !Number.isFinite(xv) || !Number.isFinite(yv)) return false;
      if (xv <= 0 || xv > 120) return false;
      if (yv < -150 || yv > 250) return false;
      return true;
    });

    if (valid.length < 3) return null;

    const xs = valid.map((p) => p[scatterX] as number);
    const ys = valid.map((p) => p[scatterY] as number);

    const minX = Math.max(0, Math.min(...xs) * 0.85);
    const maxX = Math.max(...xs) * 1.1;
    const rawMinY = Math.min(...ys);
    const rawMaxY = Math.max(...ys);
    const padY = Math.max(5, (rawMaxY - rawMinY) * 0.12);
    const minY = rawMinY - padY;
    const maxY = rawMaxY + padY;

    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;

    const toXPct = (v: number) => Math.max(4, Math.min(96, 6 + ((v - minX) / spanX) * 88));
    const toYPct = (v: number) => Math.max(6, Math.min(94, 8 + ((maxY - v) / spanY) * 84));

    const medX = data.sectorMedian[scatterX];
    const medY = data.sectorMedian[scatterY];
    const medXPct =
      medX !== null && medX >= minX && medX <= maxX ? toXPct(medX) : null;
    const medYPct =
      medY !== null && medY >= minY && medY <= maxY ? toYPct(medY) : null;

    const points = valid.map((p) => ({
      peer: p,
      xVal: p[scatterX] as number,
      yVal: p[scatterY] as number,
      xPct: toXPct(p[scatterX] as number),
      yPct: toYPct(p[scatterY] as number)
    }));

    return {
      points,
      minX,
      maxX,
      minY,
      maxY,
      medX,
      medY,
      medXPct,
      medYPct
    };
  }, [data, scatterX, scatterY]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-44 rounded-3xl bg-[#0E1E38]/90 animate-pulse" />
        <div className="h-80 rounded-3xl bg-white border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-3xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-64 rounded-3xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-2 shadow-sm">
        <p className="text-sm font-semibold text-[#0E1E38]">
          {symbol} için sektör ve rakip verileri şu an görüntülenemiyor.
        </p>
        <p className="text-xs text-slate-500">{error || "Lütfen daha sonra tekrar deneyin."}</p>
      </div>
    );
  }

  const isFin = data.isFinancialSector;

  // Modül 3: Kıyaslama çubuk grupları
  const barGroups: Array<{
    title: string;
    items: Array<{
      key: SectorMetricKey;
      label: string;
      unit: "multiple" | "percent";
      lowerIsBetter: boolean;
    }>;
  }> = [
    {
      title: "Değerleme",
      items: isFin
        ? [
            { key: "pe", label: "F/K", unit: "multiple", lowerIsBetter: true },
            { key: "pb", label: "PD/DD", unit: "multiple", lowerIsBetter: true }
          ]
        : [
            { key: "pe", label: "F/K", unit: "multiple", lowerIsBetter: true },
            { key: "pb", label: "PD/DD", unit: "multiple", lowerIsBetter: true },
            { key: "evToEBITDA", label: "FD/FAVÖK", unit: "multiple", lowerIsBetter: true }
          ]
    },
    {
      title: "Kârlılık",
      items: isFin
        ? [
            { key: "netMargin", label: "Net Kâr Marjı", unit: "percent", lowerIsBetter: false },
            { key: "roe", label: "Özsermaye Kârlılığı", unit: "percent", lowerIsBetter: false }
          ]
        : [
            { key: "grossMargin", label: "Brüt Kâr Marjı", unit: "percent", lowerIsBetter: false },
            { key: "netMargin", label: "Net Kâr Marjı", unit: "percent", lowerIsBetter: false },
            { key: "roe", label: "Özsermaye Kârlılığı", unit: "percent", lowerIsBetter: false }
          ]
    },
    {
      title: isFin ? "Büyüme & Verim" : "Borçluluk & Likidite",
      items: isFin
        ? [
            { key: "revenueGrowth", label: "Gelir Büyümesi", unit: "percent", lowerIsBetter: false },
            { key: "netIncomeGrowth", label: "Net Kâr Büyümesi", unit: "percent", lowerIsBetter: false }
          ]
        : [
            { key: "currentRatio", label: "Cari Oran", unit: "multiple", lowerIsBetter: false },
            { key: "netDebtToEBITDA", label: "Net Borç / FAVÖK", unit: "multiple", lowerIsBetter: true },
            { key: "fcfYield", label: "Serbest Nakit Verimi", unit: "percent", lowerIsBetter: false }
          ]
    }
  ];

  // Modül 4: 1v1 karşılaştırma satırları
  const headToHeadRows: Array<{
    label: string;
    aVal: number | null;
    bVal: number | null;
    format: (v: number | null) => string;
    prefer: "higher" | "lower" | "positive_lower" | "none";
  }> = [
    {
      label: "Piyasa Değeri",
      aVal: currentPeer?.marketCap ?? null,
      bVal: selectedRival?.marketCap ?? null,
      format: formatCompactTL,
      prefer: "higher"
    },
    ...(!isFin
      ? [
          {
            label: "Son 12 Ay Ciro",
            aVal: currentPeer?.revenueTTM ?? null,
            bVal: selectedRival?.revenueTTM ?? null,
            format: formatCompactTL,
            prefer: "higher" as const
          }
        ]
      : []),
    {
      label: "Son 12 Ay Net Kâr",
      aVal: currentPeer?.netIncomeTTM ?? null,
      bVal: selectedRival?.netIncomeTTM ?? null,
      format: formatCompactTL,
      prefer: "higher"
    },
    {
      label: "F/K",
      aVal: currentPeer?.pe ?? null,
      bVal: selectedRival?.pe ?? null,
      format: formatMultiple,
      prefer: "positive_lower"
    },
    {
      label: "PD/DD",
      aVal: currentPeer?.pb ?? null,
      bVal: selectedRival?.pb ?? null,
      format: formatMultiple,
      prefer: "positive_lower"
    },
    ...(!isFin
      ? [
          {
            label: "FD/FAVÖK",
            aVal: currentPeer?.evToEBITDA ?? null,
            bVal: selectedRival?.evToEBITDA ?? null,
            format: formatMultiple,
            prefer: "positive_lower" as const
          },
          {
            label: "Brüt Kâr Marjı",
            aVal: currentPeer?.grossMargin ?? null,
            bVal: selectedRival?.grossMargin ?? null,
            format: (v: number | null) => formatPercent(v),
            prefer: "higher" as const
          }
        ]
      : []),
    {
      label: "Net Kâr Marjı",
      aVal: currentPeer?.netMargin ?? null,
      bVal: selectedRival?.netMargin ?? null,
      format: (v) => formatPercent(v),
      prefer: "higher"
    },
    {
      label: "Özsermaye Kârlılığı (ROE)",
      aVal: currentPeer?.roe ?? null,
      bVal: selectedRival?.roe ?? null,
      format: (v) => formatPercent(v),
      prefer: "higher"
    },
    ...(!isFin
      ? [
          {
            label: "Net Borç / FAVÖK",
            aVal: currentPeer?.netDebtToEBITDA ?? null,
            bVal: selectedRival?.netDebtToEBITDA ?? null,
            format: formatMultiple,
            prefer: "lower" as const
          },
          {
            label: "Cari Oran",
            aVal: currentPeer?.currentRatio ?? null,
            bVal: selectedRival?.currentRatio ?? null,
            format: formatMultiple,
            prefer: "higher" as const
          }
        ]
      : []),
    {
      label: "Ciro Büyümesi (YoY)",
      aVal: currentPeer?.revenueGrowth ?? null,
      bVal: selectedRival?.revenueGrowth ?? null,
      format: (v) => formatPercent(v, true),
      prefer: "higher"
    }
  ];

  const getWinner = (
    a: number | null,
    b: number | null,
    prefer: "higher" | "lower" | "positive_lower" | "none"
  ): "a" | "b" | null => {
    if (prefer === "none" || a === null || b === null || Math.abs(a - b) < 1e-6) return null;
    if (prefer === "higher") return a > b ? "a" : "b";
    if (prefer === "lower") return a < b ? "a" : "b";
    // positive_lower (multiples)
    if (a > 0 && b > 0) return a < b ? "a" : "b";
    if (a > 0 && b <= 0) return "a";
    if (b > 0 && a <= 0) return "b";
    return null;
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === "asc" ? (
      <ArrowUp className="w-3 h-3 text-[#0E1E38]" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#0E1E38]" />
    );
  };

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* MODÜL 1: SEKTÖR KONUM ÖZETİ (#0E1E38 LACİVERT ÜST ŞERİT)              */}
      {/* ===================================================================== */}
      <section className="bg-[#0E1E38] text-white rounded-3xl p-6 shadow-2xl border border-blue-900 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-medium text-white tracking-tight">
                {data.sectorDisplayName}
              </h2>
              <p className="text-xs text-blue-200/80">
                {symbol} sektör içi konum, piyasa ağırlığı ve medyan iskonto özeti
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-blue-100 tabular-nums">
              {data.summary.totalPeers} BIST Şirketi
            </span>
            <span className="px-3 py-1 rounded-xl bg-white/10 border border-white/15 text-blue-100 tabular-nums">
              Toplam PD: {formatCompactTL(data.summary.totalSectorMarketCap)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Piyasa Değeri Sırası */}
          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-2">
            <span className="text-[11px] text-blue-200/80 font-medium">Piyasa Değeri Sırası</span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold text-white tabular-nums">
                {data.summary.currentMarketCapRank
                  ? `${data.summary.currentMarketCapRank}. / ${data.summary.totalPeers}`
                  : "—"}
              </span>
              {data.summary.currentMarketCapSharePct !== null && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-200 border border-blue-400/25 tabular-nums">
                  Pay: %{data.summary.currentMarketCapSharePct.toFixed(1)}
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-300 tabular-nums">
              {symbol}: {formatCompactTL(data.summary.currentMarketCap)}
            </span>
          </div>

          {/* İskonto / Prim Kartları (F/K, PD/DD, FD/FAVÖK) */}
          {data.summary.discounts.map((d) => (
            <div
              key={d.key}
              className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-blue-200/80 font-medium">
                  {d.label} vs Sektör Medyanı
                </span>
                {d.diffPct !== null && d.isDiscount !== null && (
                  <span
                    className={cn(
                      "text-[10px] font-semibold px-2 py-0.5 rounded-lg border tabular-nums",
                      d.isDiscount
                        ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                        : "bg-rose-500/20 text-rose-300 border-rose-400/30"
                    )}
                  >
                    %{Math.abs(d.diffPct).toFixed(1)} {d.isDiscount ? "İskontolu" : "Primli"}
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold text-white tabular-nums">
                  {d.companyValue !== null && d.companyValue > 0
                    ? formatMultiple(d.companyValue)
                    : "Negatif / Yok"}
                </span>
              </div>

              <span className="text-[11px] text-slate-300 tabular-nums">
                Sektör Medyanı: {formatMultiple(d.sectorMedian)}
              </span>
            </div>
          ))}

          {/* Banka/Sigorta için 4. kutu: Özsermaye Kârlılığı */}
          {isFin && (
            <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-blue-200/80 font-medium">
                  ROE vs Sektör Medyanı
                </span>
                {currentPeer?.roe !== null &&
                  currentPeer?.roe !== undefined &&
                  data.sectorMedian.roe !== null && (
                    <span
                      className={cn(
                        "text-[10px] font-semibold px-2 py-0.5 rounded-lg border tabular-nums",
                        currentPeer.roe >= data.sectorMedian.roe
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/30"
                          : "bg-rose-500/20 text-rose-300 border-rose-400/30"
                      )}
                    >
                      {currentPeer.roe >= data.sectorMedian.roe ? "Medyan Üstü" : "Medyan Altı"}
                    </span>
                  )}
              </div>
              <span className="text-2xl font-semibold text-white tabular-nums">
                {formatPercent(currentPeer?.roe ?? null)}
              </span>
              <span className="text-[11px] text-slate-300 tabular-nums">
                Sektör Medyanı: {formatPercent(data.sectorMedian.roe)}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MODÜL 2: SIRALANABİLİR SEKTÖR RAKİPLERİ TABLOSU                        */}
      {/* ===================================================================== */}
      <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white tracking-tight">
              Sektör Rakipleri Tablosu
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Sütun başlıklarına tıklayarak sıralayın; rakip hisseye tıklayıp detay sayfasına geçin
            </p>
          </div>

          {data.peers.length > 8 && (
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={peerQuery}
                onChange={(e) => setPeerQuery(e.target.value)}
                placeholder="Sektörde hisse ara..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#0E1E38]"
              />
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/90 dark:bg-[#0F1936] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4 sticky left-0 z-10 bg-slate-50 dark:bg-[#0F1936] min-w-[170px] border-r border-slate-200/60 dark:border-slate-800">
                  Hisse
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("price")}
                    className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                  >
                    <span>Fiyat / Günlük</span>
                    {renderSortIcon("price")}
                  </button>
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("marketCap")}
                    className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                  >
                    <span>Piyasa Değeri</span>
                    {renderSortIcon("marketCap")}
                  </button>
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("pe")}
                    className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                  >
                    <span>F/K</span>
                    {renderSortIcon("pe")}
                  </button>
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("pb")}
                    className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                  >
                    <span>PD/DD</span>
                    {renderSortIcon("pb")}
                  </button>
                </th>
                {!isFin && (
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort("evToEBITDA")}
                      className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                    >
                      <span>FD/FAVÖK</span>
                      {renderSortIcon("evToEBITDA")}
                    </button>
                  </th>
                )}
                {!isFin && (
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort("grossMargin")}
                      className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                    >
                      <span>Brüt Marj</span>
                      {renderSortIcon("grossMargin")}
                    </button>
                  </th>
                )}
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("netMargin")}
                    className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                  >
                    <span>Net Marj</span>
                    {renderSortIcon("netMargin")}
                  </button>
                </th>
                <th className="py-3 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort("roe")}
                    className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                  >
                    <span>ROE</span>
                    {renderSortIcon("roe")}
                  </button>
                </th>
                {!isFin && (
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort("netDebtToEBITDA")}
                      className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                    >
                      <span>Net Borç/FAVÖK</span>
                      {renderSortIcon("netDebtToEBITDA")}
                    </button>
                  </th>
                )}
                {!isFin && (
                  <th className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort("currentRatio")}
                      className="inline-flex items-center gap-1 hover:text-[#0E1E38] dark:hover:text-white cursor-pointer"
                    >
                      <span>Cari Oran</span>
                      {renderSortIcon("currentRatio")}
                    </button>
                  </th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 tabular-nums">
              {displayedPeers.map((peer) => (
                <tr
                  key={peer.symbol}
                  className={cn(
                    "transition-colors",
                    peer.isCurrent
                      ? "bg-blue-50/75 dark:bg-blue-950/40 font-semibold"
                      : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  )}
                >
                  <td
                    className={cn(
                      "py-2.5 px-4 sticky left-0 z-10 border-r border-slate-200/60 dark:border-slate-800",
                      peer.isCurrent
                        ? "bg-blue-50 dark:bg-[#102045] border-l-[3px] border-l-[#0E1E38]"
                        : "bg-white dark:bg-[#0B1228]"
                    )}
                  >
                    <Link
                      href={`${baseHref}/${peer.symbol}`}
                      className="flex items-center gap-2.5 group"
                    >
                      <StockLogo symbol={peer.symbol} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[#0E1E38] dark:text-white group-hover:text-blue-600 transition-colors">
                            {peer.symbol}
                          </span>
                          {peer.isCurrent && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#0E1E38] text-white font-medium">
                              Seçili
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[130px] font-normal">
                          {peer.name}
                        </div>
                      </div>
                    </Link>
                  </td>

                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <div className="text-[#0E1E38] dark:text-slate-100">{formatPrice(peer.price)}</div>
                    {peer.changePercent !== null && (
                      <div
                        className={cn(
                          "text-[10px] font-medium",
                          peer.changePercent >= 0 ? "text-emerald-600" : "text-rose-600"
                        )}
                      >
                        {formatPercent(peer.changePercent, true)}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#0E1E38] dark:text-slate-200">
                    {formatCompactTL(peer.marketCap)}
                  </td>

                  <td
                    className={cn(
                      "py-2.5 px-3 text-right whitespace-nowrap",
                      peer.pe !== null && peer.pe <= 0 ? "text-rose-600" : "text-[#0E1E38] dark:text-slate-200"
                    )}
                  >
                    {peer.pe !== null && peer.pe > 0 ? formatMultiple(peer.pe) : "—"}
                  </td>

                  <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#0E1E38] dark:text-slate-200">
                    {peer.pb !== null && peer.pb > 0 ? formatMultiple(peer.pb) : "—"}
                  </td>

                  {!isFin && (
                    <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#0E1E38] dark:text-slate-200">
                      {peer.evToEBITDA !== null && peer.evToEBITDA > 0
                        ? formatMultiple(peer.evToEBITDA)
                        : "—"}
                    </td>
                  )}

                  {!isFin && (
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right whitespace-nowrap",
                        peer.grossMargin !== null && peer.grossMargin < 0
                          ? "text-rose-600"
                          : "text-[#0E1E38] dark:text-slate-200"
                      )}
                    >
                      {formatPercent(peer.grossMargin)}
                    </td>
                  )}

                  <td
                    className={cn(
                      "py-2.5 px-3 text-right whitespace-nowrap",
                      peer.netMargin !== null && peer.netMargin < 0
                        ? "text-rose-600"
                        : "text-[#0E1E38] dark:text-slate-200"
                    )}
                  >
                    {formatPercent(peer.netMargin)}
                  </td>

                  <td
                    className={cn(
                      "py-2.5 px-3 text-right whitespace-nowrap",
                      peer.roe !== null && peer.roe < 0
                        ? "text-rose-600"
                        : "text-[#0E1E38] dark:text-slate-200"
                    )}
                  >
                    {formatPercent(peer.roe)}
                  </td>

                  {!isFin && (
                    <td
                      className={cn(
                        "py-2.5 px-3 text-right whitespace-nowrap",
                        peer.netDebtToEBITDA !== null && peer.netDebtToEBITDA > 3.5
                          ? "text-rose-600"
                          : peer.netDebtToEBITDA !== null && peer.netDebtToEBITDA < 0
                          ? "text-emerald-600"
                          : "text-[#0E1E38] dark:text-slate-200"
                      )}
                    >
                      {formatMultiple(peer.netDebtToEBITDA)}
                    </td>
                  )}

                  {!isFin && (
                    <td className="py-2.5 px-3 text-right whitespace-nowrap text-[#0E1E38] dark:text-slate-200">
                      {formatMultiple(peer.currentRatio)}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>

            {/* SABİT SEKTÖR MEDYANI & ORTALAMASI SATIRLARI */}
            <tfoot className="tabular-nums border-t-2 border-slate-200 dark:border-slate-700">
              <tr className="bg-[#0E1E38]/[0.05] dark:bg-blue-950/50 font-semibold text-[#0E1E38] dark:text-blue-200">
                <td className="py-2.5 px-4 sticky left-0 z-10 bg-[#f1f4f9] dark:bg-[#0E1C3D] border-r border-slate-200/60 dark:border-slate-800">
                  Sektör Medyanı
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">—</td>
                <td className="py-2.5 px-3 text-right text-slate-400">—</td>
                <td className="py-2.5 px-3 text-right">{formatMultiple(data.sectorMedian.pe)}</td>
                <td className="py-2.5 px-3 text-right">{formatMultiple(data.sectorMedian.pb)}</td>
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatMultiple(data.sectorMedian.evToEBITDA)}
                  </td>
                )}
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatPercent(data.sectorMedian.grossMargin)}
                  </td>
                )}
                <td className="py-2.5 px-3 text-right">
                  {formatPercent(data.sectorMedian.netMargin)}
                </td>
                <td className="py-2.5 px-3 text-right">{formatPercent(data.sectorMedian.roe)}</td>
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatMultiple(data.sectorMedian.netDebtToEBITDA)}
                  </td>
                )}
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatMultiple(data.sectorMedian.currentRatio)}
                  </td>
                )}
              </tr>
              <tr className="bg-slate-50/70 dark:bg-[#0B1228] text-slate-600 dark:text-slate-400 border-t border-slate-200/70 dark:border-slate-800">
                <td className="py-2.5 px-4 sticky left-0 z-10 bg-slate-50 dark:bg-[#0B1228] border-r border-slate-200/60 dark:border-slate-800 font-medium">
                  Sektör Ortalaması
                </td>
                <td className="py-2.5 px-3 text-right text-slate-400">—</td>
                <td className="py-2.5 px-3 text-right text-slate-400">—</td>
                <td className="py-2.5 px-3 text-right">{formatMultiple(data.sectorAverage.pe)}</td>
                <td className="py-2.5 px-3 text-right">{formatMultiple(data.sectorAverage.pb)}</td>
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatMultiple(data.sectorAverage.evToEBITDA)}
                  </td>
                )}
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatPercent(data.sectorAverage.grossMargin)}
                  </td>
                )}
                <td className="py-2.5 px-3 text-right">
                  {formatPercent(data.sectorAverage.netMargin)}
                </td>
                <td className="py-2.5 px-3 text-right">{formatPercent(data.sectorAverage.roe)}</td>
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatMultiple(data.sectorAverage.netDebtToEBITDA)}
                  </td>
                )}
                {!isFin && (
                  <td className="py-2.5 px-3 text-right">
                    {formatMultiple(data.sectorAverage.currentRatio)}
                  </td>
                )}
              </tr>
            </tfoot>
          </table>
        </div>

        {sortedFilteredPeers.length > 12 && peerQuery.trim().length === 0 && (
          <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-[#0B1228] text-center">
            <button
              type="button"
              onClick={() => setShowAllPeers((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium text-[#0E1E38] dark:text-blue-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {showAllPeers ? (
                <>
                  <span>Daha Az Göster</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Tüm {sortedFilteredPeers.length} Sektör Şirketini Göster</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* MODÜL 3: HİSSE VS SEKTÖR MEDYANI KIYASLAMA ÇUBUKLARI                  */}
      {/* ===================================================================== */}
      <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div>
            <h3 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white tracking-tight">
              {symbol} vs Sektör Medyanı
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Değerleme, kârlılık ve bilanço sağlamlığının sektör medyanı ile yan yana görünümü
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0E1E38] dark:bg-blue-400" />
              {symbol}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 dark:bg-slate-600" />
              Sektör Medyanı
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {barGroups.map((group) => (
            <div
              key={group.title}
              className="bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-4"
            >
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {group.title}
              </h4>

              <div className="space-y-4">
                {group.items.map((item) => {
                  const compVal = currentPeer ? currentPeer[item.key] : null;
                  const medVal = data.sectorMedian[item.key];
                  const fmt = (v: number | null) =>
                    item.unit === "multiple" ? formatMultiple(v) : formatPercent(v);

                  const maxAbs = Math.max(
                    compVal !== null ? Math.abs(compVal) : 0,
                    medVal !== null ? Math.abs(medVal) : 0,
                    1
                  );
                  const compPct = compVal !== null ? Math.max(6, Math.round((Math.abs(compVal) / maxAbs) * 100)) : 0;
                  const medPct = medVal !== null ? Math.max(6, Math.round((Math.abs(medVal) / maxAbs) * 100)) : 0;

                  let isBetter: boolean | null = null;
                  if (compVal !== null && medVal !== null) {
                    if (item.key === "pe" || item.key === "pb" || item.key === "evToEBITDA") {
                      isBetter = compVal > 0 && medVal > 0 ? compVal < medVal : null;
                    } else {
                      isBetter = item.lowerIsBetter ? compVal < medVal : compVal > medVal;
                    }
                  }

                  return (
                    <div key={item.key} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#0E1E38] dark:text-slate-200">
                          {item.label}
                        </span>
                        {isBetter !== null && (
                          <span
                            className={cn(
                              "text-[10px] font-semibold px-1.5 py-0.5 rounded",
                              isBetter
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            )}
                          >
                            {item.lowerIsBetter
                              ? isBetter
                                ? "Daha Avantajlı"
                                : "Medyan Üstü"
                              : isBetter
                              ? "Medyan Üstü"
                              : "Medyan Altı"}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 tabular-nums">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200/70 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${compPct}%` }}
                              className={cn(
                                "h-full rounded-full transition-all",
                                compVal !== null && compVal < 0
                                  ? "bg-rose-500"
                                  : "bg-[#0E1E38] dark:bg-blue-400"
                              )}
                            />
                          </div>
                          <span className="w-16 text-right text-[11px] font-semibold text-[#0E1E38] dark:text-white">
                            {fmt(compVal)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200/70 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${medPct}%` }}
                              className="h-full rounded-full bg-slate-400/75 dark:bg-slate-600"
                            />
                          </div>
                          <span className="w-16 text-right text-[11px] text-slate-500 dark:text-slate-400">
                            {fmt(medVal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MODÜL 4 & 5: BİREBİR RAKİP KIYASLAMA + DEĞERLEME–KÂRLILIK HARİTASI    */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* MODÜL 4: BİREBİR RAKİP KIYASLAMA */}
        <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <h3 className="text-base font-medium text-[#0E1E38] dark:text-white tracking-tight">
                  Birebir Rakip Kıyaslama
                </h3>
              </div>

              {rivalOptions.length > 0 && (
                <select
                  value={selectedRival?.symbol || ""}
                  onChange={(e) => setCompareSymbol(e.target.value)}
                  aria-label="Kıyaslanacak rakip hisse"
                  className="text-xs font-medium px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#0E1E38] cursor-pointer max-w-[220px]"
                >
                  {rivalOptions.map((r) => (
                    <option key={r.symbol} value={r.symbol}>
                      {r.symbol} — {r.name.slice(0, 26)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {selectedRival ? (
              <>
                <div className="grid grid-cols-[1.2fr_1fr_1fr] items-center gap-2 px-3 py-2 rounded-2xl bg-[#0E1E38] text-white text-xs">
                  <span className="text-blue-200/80 font-medium">Metrik</span>
                  <div className="flex items-center justify-end gap-1.5">
                    <StockLogo symbol={symbol} className="w-5 h-5" />
                    <span className="font-semibold">{symbol}</span>
                  </div>
                  <Link
                    href={`${baseHref}/${selectedRival.symbol}`}
                    className="flex items-center justify-end gap-1.5 hover:text-blue-200 transition-colors"
                  >
                    <StockLogo symbol={selectedRival.symbol} className="w-5 h-5" />
                    <span className="font-semibold">{selectedRival.symbol}</span>
                  </Link>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs tabular-nums">
                  {headToHeadRows.map((row) => {
                    const winner = getWinner(row.aVal, row.bVal, row.prefer);
                    return (
                      <div
                        key={row.label}
                        className="grid grid-cols-[1.2fr_1fr_1fr] items-center gap-2 py-2 px-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 rounded-lg"
                      >
                        <span className="text-slate-600 dark:text-slate-300 font-medium truncate">
                          {row.label}
                        </span>
                        <div className="text-right">
                          <span
                            className={cn(
                              "inline-block px-2 py-0.5 rounded-md",
                              winner === "a"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold"
                                : "text-[#0E1E38] dark:text-slate-200"
                            )}
                          >
                            {row.format(row.aVal)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span
                            className={cn(
                              "inline-block px-2 py-0.5 rounded-md",
                              winner === "b"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold"
                                : "text-[#0E1E38] dark:text-slate-200"
                            )}
                          >
                            {row.format(row.bVal)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-400 py-8 text-center">
                Kıyaslama için aynı sektörde başka hisse bulunamadı.
              </p>
            )}
          </div>
        </section>

        {/* MODÜL 5: SEKTÖR DEĞERLEME–KÂRLILIK HARİTASI (SCATTER) */}
        <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
          <div className="space-y-4 flex-1 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-2">
                <Crosshair className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                <div>
                  <h3 className="text-base font-medium text-[#0E1E38] dark:text-white tracking-tight">
                    Değerleme – Kârlılık Haritası
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Sol üst bölge: yüksek kârlılık ve düşük çarpan
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px]">
                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setScatterX("pb")}
                    className={cn(
                      "px-2 py-0.5 rounded-md cursor-pointer transition-colors",
                      scatterX === "pb"
                        ? "bg-[#0E1E38] text-white font-medium"
                        : "text-slate-600 dark:text-slate-300"
                    )}
                  >
                    PD/DD
                  </button>
                  <button
                    type="button"
                    onClick={() => setScatterX("pe")}
                    className={cn(
                      "px-2 py-0.5 rounded-md cursor-pointer transition-colors",
                      scatterX === "pe"
                        ? "bg-[#0E1E38] text-white font-medium"
                        : "text-slate-600 dark:text-slate-300"
                    )}
                  >
                    F/K
                  </button>
                </div>

                <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setScatterY("roe")}
                    className={cn(
                      "px-2 py-0.5 rounded-md cursor-pointer transition-colors",
                      scatterY === "roe"
                        ? "bg-[#0E1E38] text-white font-medium"
                        : "text-slate-600 dark:text-slate-300"
                    )}
                  >
                    ROE
                  </button>
                  <button
                    type="button"
                    onClick={() => setScatterY("netMargin")}
                    className={cn(
                      "px-2 py-0.5 rounded-md cursor-pointer transition-colors",
                      scatterY === "netMargin"
                        ? "bg-[#0E1E38] text-white font-medium"
                        : "text-slate-600 dark:text-slate-300"
                    )}
                  >
                    Net Marj
                  </button>
                </div>
              </div>
            </div>

            {scatterModel ? (
              <div className="flex-1 flex flex-col justify-between space-y-2">
                <div
                  className="relative flex-1 min-h-[290px] rounded-2xl bg-slate-50/70 dark:bg-slate-900/50 border border-slate-200/80 dark:border-slate-800 overflow-hidden select-none"
                  onMouseLeave={() => setHoveredDot(null)}
                >
                  {/* Cazip bölge (Sol Üst: Medyanın solu + üstü) */}
                  {scatterModel.medXPct !== null && scatterModel.medYPct !== null && (
                    <div
                      style={{
                        left: 0,
                        top: 0,
                        width: `${scatterModel.medXPct}%`,
                        height: `${scatterModel.medYPct}%`
                      }}
                      className="absolute bg-emerald-500/[0.06] pointer-events-none"
                    >
                      <span className="absolute top-2 left-2.5 text-[10px] font-medium text-emerald-700/80 dark:text-emerald-300/80">
                        Yüksek Kârlılık • Düşük Çarpan
                      </span>
                    </div>
                  )}

                  {/* Medyan Kılavuz Çizgileri */}
                  {scatterModel.medXPct !== null && (
                    <div
                      style={{ left: `${scatterModel.medXPct}%` }}
                      className="absolute top-0 bottom-0 border-l border-dashed border-slate-300 dark:border-slate-700 pointer-events-none"
                    >
                      <span className="absolute bottom-1.5 left-1 text-[9px] text-slate-400 tabular-nums whitespace-nowrap">
                        Medyan {formatMultiple(scatterModel.medX)}
                      </span>
                    </div>
                  )}

                  {scatterModel.medYPct !== null && (
                    <div
                      style={{ top: `${scatterModel.medYPct}%` }}
                      className="absolute left-0 right-0 border-t border-dashed border-slate-300 dark:border-slate-700 pointer-events-none"
                    >
                      <span className="absolute right-2 -top-4 text-[9px] text-slate-400 tabular-nums">
                        Medyan {formatPercent(scatterModel.medY)}
                      </span>
                    </div>
                  )}

                  {/* Noktalar */}
                  {scatterModel.points.map((pt) => {
                    const isCurrent = pt.peer.isCurrent;
                    const isRival = selectedRival?.symbol === pt.peer.symbol;
                    const isHovered = hoveredDot?.peer.symbol === pt.peer.symbol;

                    return (
                      <Link
                        key={pt.peer.symbol}
                        href={`${baseHref}/${pt.peer.symbol}`}
                        onMouseEnter={() =>
                          setHoveredDot({ peer: pt.peer, xPct: pt.xPct, yPct: pt.yPct })
                        }
                        style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                        className={cn(
                          "absolute -translate-x-1/2 -translate-y-1/2 transition-transform",
                          isCurrent ? "z-30" : isRival ? "z-20" : isHovered ? "z-30" : "z-10"
                        )}
                      >
                        <div
                          className={cn(
                            "rounded-full border-2 border-white dark:border-slate-900 shadow-sm transition-all",
                            isCurrent
                              ? "w-4 h-4 bg-[#0E1E38] ring-4 ring-[#0E1E38]/20"
                              : isRival
                              ? "w-3.5 h-3.5 bg-blue-600 ring-4 ring-blue-500/20"
                              : isHovered
                              ? "w-3.5 h-3.5 bg-blue-500 scale-110"
                              : "w-2.5 h-2.5 bg-slate-400/80 hover:bg-blue-500"
                          )}
                        />
                        {(isCurrent || isRival) && (
                          <span
                            className={cn(
                              "absolute left-1/2 -translate-x-1/2 -top-5 text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap shadow-xs",
                              isCurrent
                                ? "bg-[#0E1E38] text-white"
                                : "bg-blue-600 text-white"
                            )}
                          >
                            {pt.peer.symbol}
                          </span>
                        )}
                      </Link>
                    );
                  })}

                  {/* Lacivert Hover Kartı */}
                  {hoveredDot && (
                    <div
                      style={{
                        left: hoveredDot.xPct > 62 ? undefined : `${Math.min(hoveredDot.xPct + 3, 62)}%`,
                        right: hoveredDot.xPct > 62 ? `${Math.max(100 - hoveredDot.xPct + 3, 4)}%` : undefined,
                        top: hoveredDot.yPct > 65 ? undefined : `${Math.max(hoveredDot.yPct - 4, 4)}%`,
                        bottom: hoveredDot.yPct > 65 ? `${Math.max(100 - hoveredDot.yPct + 4, 4)}%` : undefined
                      }}
                      className="absolute z-40 w-48 rounded-2xl bg-[#0E1E38] text-white border border-blue-400/30 shadow-2xl p-3 pointer-events-none text-[11px] space-y-1 tabular-nums"
                    >
                      <div className="font-semibold text-white flex items-center justify-between">
                        <span>{hoveredDot.peer.symbol}</span>
                        <span className="text-[10px] text-blue-200 font-normal">
                          {formatCompactTL(hoveredDot.peer.marketCap)}
                        </span>
                      </div>
                      <div className="text-[10px] text-blue-200/80 truncate">
                        {hoveredDot.peer.name}
                      </div>
                      <div className="pt-1 border-t border-white/15 flex justify-between">
                        <span className="text-blue-200/80">
                          {scatterX === "pb" ? "PD/DD" : "F/K"}:
                        </span>
                        <span className="font-semibold">
                          {formatMultiple(hoveredDot.peer[scatterX])}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-200/80">
                          {scatterY === "roe" ? "ROE" : "Net Marj"}:
                        </span>
                        <span className="font-semibold">
                          {formatPercent(hoveredDot.peer[scatterY])}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Eksen Alt Açıklaması */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 tabular-nums px-1">
                  <span>
                    Yatay: <strong className="text-slate-600 dark:text-slate-300">{scatterX === "pb" ? "PD/DD" : "F/K"}</strong> ({formatMultiple(scatterModel.minX)} → {formatMultiple(scatterModel.maxX)})
                  </span>
                  <span>
                    Dikey: <strong className="text-slate-600 dark:text-slate-300">{scatterY === "roe" ? "ROE" : "Net Marj"}</strong>
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-12">
                Harita oluşturmak için bu eksende yeterli pozitif sektör verisi bulunamadı.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
