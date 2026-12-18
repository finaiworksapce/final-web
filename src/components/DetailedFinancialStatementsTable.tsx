"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  Download,
  HelpCircle,
  RefreshCw,
  Table as TableIcon,
  TrendingUp,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { BilancoDataset, BilancoRowTuple } from "@/lib/bilanco-service";
import { getBilancoItemExplanation } from "@/data/bilanco-item-glossary";
import { useBilancoDataset } from "@/lib/use-bilanco-dataset";

interface DetailedFinancialStatementsTableProps {
  symbol: string;
  companyName?: string;
  initialDataset?: BilancoDataset | null;
}

type SectionTab = "balance" | "income" | "cashflow";
type UnitScale = "exact" | "thousand" | "million";
type CurrencyMode = "TRY" | "USD";
type AnalysisViewMode = "amount" | "change" | "share";
type FlowAggregationMode = "cumulative" | "isolated";
type RowVisibilityMode = "active" | "all";

interface ActiveTooltipState {
  title: string;
  description: string;
  top: number;
  left: number;
}

const EPS_CODES = new Set(["3ZD", "3ZE", "3ZF", "3ZG", "3ZC"]);

// Nakit akışı & dipnotlarda kümülatif akış DEĞİL anlık dönem sonu bakiye (snapshot) olan satırlar
const SNAPSHOT_FLOW_CODES = new Set(["4BE", "4BEA", "4BEB", "4CBK", "4CBL"]);

const GRAND_TOTAL_CODES = new Set([
  "1BL", // TOPLAM VARLIKLAR (XI_29)
  "2ODB", // TOPLAM KAYNAKLAR (XI_29)
  "1Z", // AKTİF TOPLAMI (UFRS_K / Banka / Sigorta)
  "2Z", // PASİF TOPLAMI (UFRS_K / Banka / Sigorta)
  "3D", // BRÜT KAR (ZARAR)
  "3DF", // FAALİYET KARI (ZARARI)
  "3L", // DÖNEM KARI (ZARARI)
  "3Z", // Ana Ortaklık / Net Dönem Karı
  "4C", // İşletme Faaliyetlerinden Kaynaklanan Net Nakit
  "4CB", // Serbest Nakit Akım
  "4CBL" // Dönem Sonu Nakit
]);

const SECTION_HEADER_CODES = new Set([
  "1A",
  "1AK",
  "1BM",
  "1H",
  "1S",
  "2A",
  "2B",
  "2N",
  "2O",
  "3B",
  "3C",
  "3I",
  "3J",
  "3K"
]);

function normalizeCodePrefix(code: string): string {
  const c = (code || "").trim().toUpperCase();
  return c.startsWith("A") && c.length > 1 && /[1-4]/.test(c[1]) ? c.slice(1) : c;
}

function classifyRowSection(code: string): SectionTab | "other" {
  const norm = normalizeCodePrefix(code);
  if (norm.startsWith("1") || norm.startsWith("2")) return "balance";
  if (norm.startsWith("3")) return "income";
  if (norm.startsWith("4")) return "cashflow";
  return "other";
}

function getRowVisualTier(code: string, descTr: string): "grand" | "group" | "sub" | "detail" {
  const norm = normalizeCodePrefix(code);
  const upperDesc = (descTr || "").toLocaleUpperCase("tr-TR");

  if (
    GRAND_TOTAL_CODES.has(norm) ||
    upperDesc.startsWith("TOPLAM VARLIKLAR") ||
    upperDesc.startsWith("TOPLAM KAYNAKLAR") ||
    upperDesc.startsWith("AKTİF TOPLAMI") ||
    upperDesc.startsWith("PASİF TOPLAMI") ||
    upperDesc.startsWith("DÖNEM KARI (ZARARI)") ||
    upperDesc.startsWith("NET DÖNEM KARI")
  ) {
    return "grand";
  }

  if (
    SECTION_HEADER_CODES.has(norm) ||
    norm.length === 2 ||
    /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|XXII|XXIII)\./.test(
      descTr.trim()
    ) ||
    /^[A-H]-\s?/.test(descTr.trim())
  ) {
    return "group";
  }

  if (norm.length >= 4) {
    return "detail";
  }

  return "sub";
}

function isPerShareRow(code: string, descTr: string): boolean {
  const norm = normalizeCodePrefix(code);
  if (EPS_CODES.has(norm)) return true;
  return descTr.toLocaleLowerCase("tr-TR").includes("hisse başına");
}

function cleanBilancoLabel(raw: string): string {
  if (!raw) return "";
  let s = raw.trim().replace(/''/g, "'");
  let prev = "";
  while (s !== prev) {
    prev = s;
    s = s
      // Baştaki Romen rakamı önekleri: I., II., III., IV., VI., XIV., I-, IV) vb.
      .replace(/^(?=[IVXLCDM])(?:M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3}))\s*[\.\-\)]\s+/, "")
      // Baştaki sayısal madde numaraları: 1., 13.1, 6.1.3, 2.1, 12- vb.
      .replace(/^\d+(?:\.\d+)*\.?\s*[\-\)]?\s+/, "")
      // Baştaki tek harfli madde önekleri: A-, B., C) vb.
      .replace(/^[A-HÇĞİÖŞÜ]\s*[\-\.\)]\s+/, "")
      .trim();
  }
  return s || raw.trim();
}

function formatPeriodLabel(periodKey: string): string {
  const [yr, m] = periodKey.split("/");
  if (!yr || !m) return periodKey;
  if (m === "3") return `${yr}/03 (1Ç)`;
  if (m === "6") return `${yr}/06 (2Ç)`;
  if (m === "9") return `${yr}/09 (3Ç)`;
  if (m === "12") return `${yr}/12 (4Ç)`;
  return periodKey;
}

function formatAmountValue(
  val: number | null | undefined,
  unitScale: UnitScale,
  perShare: boolean,
  currency: CurrencyMode
): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  if (val === 0) return "0";

  const prefix = currency === "USD" ? "$" : "";

  if (perShare) {
    return (
      prefix +
      new Intl.NumberFormat("tr-TR", {
        minimumFractionDigits: currency === "USD" ? 2 : 0,
        maximumFractionDigits: 2
      }).format(val)
    );
  }

  if (unitScale === "exact") {
    return (
      prefix +
      new Intl.NumberFormat("tr-TR", {
        maximumFractionDigits: 0
      }).format(val)
    );
  }

  if (unitScale === "thousand") {
    const scaled = val / 1_000;
    const dec = Math.abs(scaled) < 10 ? 1 : 0;
    return (
      prefix +
      new Intl.NumberFormat("tr-TR", {
        minimumFractionDigits: dec,
        maximumFractionDigits: dec
      }).format(scaled)
    );
  }

  const scaled = val / 1_000_000;
  return (
    prefix +
    new Intl.NumberFormat("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(scaled)
  );
}

function formatPercentValue(val: number | null | undefined, signed: boolean): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  if (Math.abs(val) < 0.05) return "%0,0";
  const sign = signed ? (val > 0 ? "+" : "-") : val < 0 ? "-" : "";
  const absFormatted = new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  }).format(Math.abs(val));
  return `${sign}%${absFormatted}`;
}

export default function DetailedFinancialStatementsTable({
  symbol,
  initialDataset = null
}: DetailedFinancialStatementsTableProps) {
  const { dataset, fxRates, loading, errorMsg, refetch } = useBilancoDataset(
    symbol,
    initialDataset
  );

  // Varsayılan ayarlar: Bilanço sekmesi + Sadece Aktif Kalemler + Tutar + TL + Kümülatif
  const [activeSection, setActiveSection] = useState<SectionTab>("balance");
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>(() =>
    dataset?.donemler ? dataset.donemler.slice(-4).reverse() : []
  );
  const [currency, setCurrency] = useState<CurrencyMode>("TRY");
  const [unitScale, setUnitScale] = useState<UnitScale>("exact");
  const [viewMode, setViewMode] = useState<AnalysisViewMode>("amount");
  const [flowMode, setFlowMode] = useState<FlowAggregationMode>("cumulative");
  const [rowVisibility, setRowVisibility] = useState<RowVisibilityMode>("active");

  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltipState | null>(null);
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const pickerRef = useRef<HTMLDivElement>(null);
  const lastSymbolRef = useRef<string>(symbol);

  useEffect(() => {
    if (lastSymbolRef.current !== symbol) {
      lastSymbolRef.current = symbol;
      setActiveSection("balance");
      setFlowMode("cumulative");
      setViewMode("amount");
      setRowVisibility("active");
      setExpandedRowKey(null);
      setHoveredPointIdx(null);
      setActiveTooltip(null);
      setSelectedPeriods(dataset?.donemler ? dataset.donemler.slice(-4).reverse() : []);
    }
  }, [symbol, dataset]);

  useEffect(() => {
    if (!dataset?.donemler || dataset.donemler.length === 0) return;
    setSelectedPeriods((prev) => {
      if (prev.length === 0) {
        return dataset.donemler.slice(-4).reverse();
      }
      const available = new Set(dataset.donemler);
      const kept = prev.filter((p) => available.has(p));
      return kept.length > 0 ? kept : dataset.donemler.slice(-4).reverse();
    });
  }, [dataset]);

  useEffect(() => {
    if (!isPickerOpen) return;
    function handleOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setIsPickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isPickerOpen]);

  useEffect(() => {
    if (!activeTooltip) return;
    const closeOnScroll = () => setActiveTooltip(null);
    window.addEventListener("scroll", closeOnScroll, true);
    return () => window.removeEventListener("scroll", closeOnScroll, true);
  }, [activeTooltip]);

  const showFloatingTooltip = (
    anchorEl: HTMLElement,
    title: string,
    description: string,
    preferBelow: boolean = false
  ) => {
    const rect = anchorEl.getBoundingClientRect();
    const tooltipWidth = 340;
    const estimatedHeight = 132;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    let left = preferBelow ? rect.left - 80 : rect.left + Math.min(rect.width - 12, 270);
    if (left + tooltipWidth > viewportW - 16) {
      left = Math.max(16, viewportW - tooltipWidth - 16);
    }
    if (left < 16) left = 16;

    let top = preferBelow ? rect.bottom + 8 : rect.top - 8;
    if (top + estimatedHeight > viewportH - 16) {
      top = Math.max(16, rect.top - estimatedHeight - 8);
    }

    setActiveTooltip({ title, description, top, left });
  };

  const periodIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!dataset) return map;
    dataset.donemler.forEach((p, idx) => map.set(p, idx));
    return map;
  }, [dataset]);

  // Core Value Resolver: applies Isolated 3A (if applicable) + USD conversion (if selected)
  const resolveEffectiveValue = useCallback(
    (code: string, vals: Array<number | null>, pKey: string): number | null => {
      const idx = periodIndexMap.get(pKey);
      if (idx === undefined) return null;
      const raw = vals[idx];
      if (raw === null || raw === undefined || !Number.isFinite(raw)) return null;

      let computed = raw;
      const sec = classifyRowSection(code);
      const normCode = normalizeCodePrefix(code);

      // İzole 3A hesabı: Yalnızca Gelir Tablosu & akış olan Nakit Akışı satırlarında
      if (
        flowMode === "isolated" &&
        (sec === "income" || (sec === "cashflow" && !SNAPSHOT_FLOW_CODES.has(normCode)))
      ) {
        const [yrStr, mStr] = pKey.split("/");
        const m = Number(mStr);
        if (m === 6 || m === 9 || m === 12) {
          const prevCumulativeKey = `${yrStr}/${m - 3}`;
          const prevIdx = periodIndexMap.get(prevCumulativeKey);
          if (prevIdx === undefined) return null;
          const prevRaw = vals[prevIdx];
          if (prevRaw === null || prevRaw === undefined || !Number.isFinite(prevRaw)) return null;
          computed = raw - prevRaw;
        }
      }

      if (currency === "USD") {
        const rate = fxRates[pKey];
        if (!rate || rate <= 0) return null;
        return computed / rate;
      }

      return computed;
    },
    [periodIndexMap, flowMode, currency, fxRates]
  );

  // Returns the financially comparable previous period key for horizontal (% change) and smart alert math
  const getComparablePrevPeriodKey = useCallback(
    (pKey: string, section: SectionTab): string | null => {
      if (!dataset) return null;
      const idx = periodIndexMap.get(pKey);
      if (idx === undefined) return null;

      // Bilanço veya İzole 3A modunda: bir önceki kronolojik çeyrek (QoQ)
      if (section === "balance" || flowMode === "isolated") {
        return idx > 0 ? dataset.donemler[idx - 1] : null;
      }

      // Kümülatif Gelir Tablosu / Nakit Akışı modunda: geçen yılın aynı kümülatif dönemi (YoY — örn. 2026/9 vs 2025/9)
      const [yrStr, mStr] = pKey.split("/");
      const prevYearKey = `${Number(yrStr) - 1}/${mStr}`;
      return periodIndexMap.has(prevYearKey) ? prevYearKey : null;
    },
    [dataset, periodIndexMap, flowMode]
  );

  // Common-Size (% Pay) Denominators per period
  const verticalDenominators = useMemo(() => {
    const totalAssetsByPeriod = new Map<string, number>();
    const revenueByPeriod = new Map<string, number>();
    if (!dataset) return { totalAssetsByPeriod, revenueByPeriod };

    const assetRow =
      dataset.kalemler.find(([c]) => {
        const n = normalizeCodePrefix(c);
        return n === "1BL" || n === "1Z";
      }) ||
      dataset.kalemler.find(([c]) => {
        const n = normalizeCodePrefix(c);
        return n === "2ODB" || n === "2Z";
      });

    const revRow =
      dataset.kalemler.find(([c]) => normalizeCodePrefix(c) === "3C") ||
      dataset.kalemler.find(([c]) => normalizeCodePrefix(c) === "3A");

    for (const pKey of dataset.donemler) {
      if (assetRow) {
        const v = resolveEffectiveValue(assetRow[0], assetRow[3], pKey);
        if (v !== null && v !== 0) totalAssetsByPeriod.set(pKey, Math.abs(v));
      }
      if (revRow) {
        const v = resolveEffectiveValue(revRow[0], revRow[3], pKey);
        if (v !== null && v !== 0) revenueByPeriod.set(pKey, Math.abs(v));
      }
    }

    return { totalAssetsByPeriod, revenueByPeriod };
  }, [dataset, resolveEffectiveValue]);

  const periodsByYear = useMemo(() => {
    if (!dataset) return [];
    const grouped = new Map<string, string[]>();
    for (const p of dataset.donemler) {
      const yr = p.split("/")[0] || "Diğer";
      if (!grouped.has(yr)) grouped.set(yr, []);
      grouped.get(yr)!.push(p);
    }
    return Array.from(grouped.entries())
      .sort((a, b) => Number(b[0]) - Number(a[0]))
      .map(([year, periods]) => ({
        year,
        periods: [...periods].sort((a, b) => Number(b.split("/")[1]) - Number(a.split("/")[1]))
      }));
  }, [dataset]);

  const orderedSelectedPeriods = useMemo(() => {
    return [...selectedPeriods].sort((a, b) => {
      const [ay, ap] = a.split("/").map(Number);
      const [by, bp] = b.split("/").map(Number);
      if (ay !== by) return by - ay;
      return bp - ap;
    });
  }, [selectedPeriods]);

  const sectionRowsMap = useMemo(() => {
    const result: Record<SectionTab, { all: BilancoRowTuple[]; active: BilancoRowTuple[] }> = {
      balance: { all: [], active: [] },
      income: { all: [], active: [] },
      cashflow: { all: [], active: [] }
    };
    if (!dataset) return result;

    for (const row of dataset.kalemler) {
      const sec = classifyRowSection(row[0]);
      if (sec === "other") continue;
      result[sec].all.push(row);

      const tier = getRowVisualTier(row[0], row[1]);
      const hasNonZero = orderedSelectedPeriods.some((pKey) => {
        const v = resolveEffectiveValue(row[0], row[3], pKey);
        return v !== null && v !== 0;
      });
      if (hasNonZero || tier === "grand") {
        result[sec].active.push(row);
      }
    }
    return result;
  }, [dataset, orderedSelectedPeriods, resolveEffectiveValue]);

  const visibleRows = useMemo(() => {
    const bucket = sectionRowsMap[activeSection];
    return rowVisibility === "active" ? bucket.active : bucket.all;
  }, [sectionRowsMap, activeSection, rowVisibility]);

  const togglePeriod = (pKey: string) => {
    setSelectedPeriods((prev) => {
      if (prev.includes(pKey)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== pKey);
      }
      return [...prev, pKey];
    });
  };

  const applyPreset = (preset: "last4" | "last8" | "annual" | "sameQuarter" | "all") => {
    if (!dataset || dataset.donemler.length === 0) return;
    const all = dataset.donemler;
    if (preset === "last4") {
      setSelectedPeriods(all.slice(-4).reverse());
    } else if (preset === "last8") {
      setSelectedPeriods(all.slice(-8).reverse());
    } else if (preset === "annual") {
      const annuals = all.filter((p) => p.endsWith("/12")).reverse();
      setSelectedPeriods(annuals.length > 0 ? annuals : all.slice(-4).reverse());
    } else if (preset === "sameQuarter") {
      const latest = all[all.length - 1];
      const suffix = "/" + latest.split("/")[1];
      const matching = all.filter((p) => p.endsWith(suffix)).reverse();
      setSelectedPeriods(matching.length > 0 ? matching : all.slice(-4).reverse());
    } else if (preset === "all") {
      setSelectedPeriods([...all].reverse());
    }
  };

  const handleExportCsv = () => {
    if (!dataset || orderedSelectedPeriods.length === 0) return;
    const headers = ["Kalem Adı", ...orderedSelectedPeriods];
    const lines = [headers.join(";")];

    for (const [code, tr, , vals] of visibleRows) {
      const displayLabel = cleanBilancoLabel(tr);
      const safeName = `"${displayLabel.replace(/"/g, '""')}"`;
      const rowCells = orderedSelectedPeriods.map((pKey) => {
        const eff = resolveEffectiveValue(code, vals, pKey);
        if (eff === null) return "";
        if (viewMode === "amount") {
          return String(Number(eff.toFixed(2)));
        }
        if (viewMode === "change") {
          const prevKey = getComparablePrevPeriodKey(pKey, activeSection);
          const prevVal = prevKey ? resolveEffectiveValue(code, vals, prevKey) : null;
          if (prevVal === null || prevVal === 0) return "";
          return (((eff - prevVal) / Math.abs(prevVal)) * 100).toFixed(2);
        }
        const denom =
          activeSection === "balance"
            ? verticalDenominators.totalAssetsByPeriod.get(pKey)
            : verticalDenominators.revenueByPeriod.get(pKey);
        if (!denom) return "";
        return ((eff / denom) * 100).toFixed(2);
      });
      lines.push([safeName, ...rowCells].join(";"));
    }

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const modeSuffix =
      activeSection !== "balance" && flowMode === "isolated" ? "_izole3A" : "";
    link.download = `${symbol}_${activeSection}_${currency}${modeSuffix}_${orderedSelectedPeriods[0]?.replace("/", "-") || "rapor"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const isFlowSection = activeSection === "income" || activeSection === "cashflow";

  const activeColumnHeading = useMemo(() => {
    const base =
      activeSection === "balance"
        ? "Bilanço"
        : activeSection === "income"
        ? "Gelir Tablosu"
        : "Nakit Akışı";
    const tags: string[] = [];
    if (currency === "USD") tags.push("USD");
    if (isFlowSection && flowMode === "isolated") tags.push("İzole 3A");
    if (viewMode === "change") tags.push("% Değişim");
    if (viewMode === "share") tags.push("% Pay");
    return tags.length > 0 ? `${base} (${tags.join(" • ")})` : base;
  }, [activeSection, currency, isFlowSection, flowMode, viewMode]);

  const getPeriodSubLabel = (pKey: string): string => {
    if (viewMode === "change") {
      return activeSection === "balance" || flowMode === "isolated"
        ? "Önceki Çeyreğe Göre"
        : "Geçen Yıl Aynı Dönem";
    }
    if (viewMode === "share") {
      return activeSection === "balance" ? "Varlık Payı (%)" : "Satış Payı (%)";
    }
    if (isFlowSection && flowMode === "isolated") {
      if (pKey.endsWith("/3")) return "1. Çeyrek (3A)";
      if (pKey.endsWith("/6")) return "2. Çeyrek (İzole 3A)";
      if (pKey.endsWith("/9")) return "3. Çeyrek (İzole 3A)";
      return "4. Çeyrek (İzole 3A)";
    }
    if (pKey.endsWith("/3")) return "1. Çeyrek (3A)";
    if (pKey.endsWith("/6")) return "2. Çeyrek (6A)";
    if (pKey.endsWith("/9")) return "3. Çeyrek (9A)";
    return "Yıllık (12A)";
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800">
          <div className="h-5 w-56 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="flex gap-2">
            <div className="h-9 w-36 bg-slate-200/70 dark:bg-slate-800 rounded-xl animate-pulse" />
            <div className="h-9 w-28 bg-slate-200/70 dark:bg-slate-800 rounded-xl animate-pulse" />
          </div>
        </div>
        <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 space-y-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-5 gap-4 py-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-b-0"
            >
              <div className="col-span-1 h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
              <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (errorMsg || !dataset) {
    return (
      <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm font-medium text-[#0E1E38] dark:text-slate-200">
          {symbol} için resmi mali tablo şu an görüntülenemiyor.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {errorMsg || "Bu menkul kıymet için BIST mali tablo bildirimi bulunmamaktadır."}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E1E38] text-white text-xs font-medium hover:bg-[#17305a] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Tekrar Dene
        </button>
      </div>
    );
  }

  const latestPeriod = dataset.donemler[dataset.donemler.length - 1];

  const sectionTabs: Array<{ id: SectionTab; label: string; count: number }> = [
    {
      id: "balance",
      label: "Bilanço",
      count:
        rowVisibility === "active"
          ? sectionRowsMap.balance.active.length
          : sectionRowsMap.balance.all.length
    },
    {
      id: "income",
      label: "Gelir Tablosu",
      count:
        rowVisibility === "active"
          ? sectionRowsMap.income.active.length
          : sectionRowsMap.income.all.length
    },
    ...(sectionRowsMap.cashflow.all.length > 0
      ? [
          {
            id: "cashflow" as SectionTab,
            label: "Nakit Akışı & Dipnotlar",
            count:
              rowVisibility === "active"
                ? sectionRowsMap.cashflow.active.length
                : sectionRowsMap.cashflow.all.length
          }
        ]
      : [])
  ];

  const isolatedInfoDescription =
    "Kümülatif görünüm yıl başından itibaren birikimli toplamı, İzole 3A görünümü ise yalnızca o çeyreğin kendi 3 aylık saf performansını gösterir. Çeyrekler arası gerçek büyüme ivmesini ve mevsimselliği görmek için İzole 3A modunu kullanabilirsiniz.";

  return (
    <div className="space-y-4">
      {/* SATIR 1: DIŞ KUTUSUZ BAŞLIK & DÖNEM / PARA BİRİMİ / ÖLÇEK / CSV KONTROLLERİ */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 border-b border-slate-200/80 dark:border-slate-800 pb-3.5">
        <h3 className="text-base sm:text-lg font-semibold text-[#0E1E38] dark:text-white tracking-tight flex items-center gap-2">
          <TableIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[#0E1E38] dark:text-blue-300 shrink-0" />
          <span>{symbol} Resmi Mali Tablolar</span>
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          {/* ÇOKLU ÇEYREK / DÖNEM SEÇİCİ */}
          <div className="relative" ref={pickerRef}>
            <button
              type="button"
              onClick={() => setIsPickerOpen((v) => !v)}
              className={cn(
                "inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer",
                isPickerOpen
                  ? "bg-[#0E1E38] text-white border-[#0E1E38]"
                  : "bg-white dark:bg-slate-900 text-[#0E1E38] dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              )}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>
                Dönem Seç ({orderedSelectedPeriods.length}/{dataset.donemler.length})
              </span>
              <ChevronDown
                className={cn("w-3.5 h-3.5 transition-transform", isPickerOpen && "rotate-180")}
              />
            </button>

            {isPickerOpen && (
              <div className="absolute right-0 sm:left-auto left-0 mt-2 w-[320px] sm:w-[400px] bg-white dark:bg-[#0D1630] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl z-40 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[#0E1E38] dark:text-white">
                      Görüntülenecek Çeyrek Dönemleri
                    </p>
                    <p className="text-[11px] text-slate-400">
                      İstediğiniz çeyrekleri işaretleyerek yan yana kıyaslayın
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPickerOpen(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* HIZLI KISAYOLLAR */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: "last4" as const, label: "Son 4 Çeyrek" },
                    { id: "last8" as const, label: "Son 8 Çeyrek" },
                    { id: "annual" as const, label: "Yıllık (12A)" },
                    {
                      id: "sameQuarter" as const,
                      label: `Aynı Çeyrek (/${latestPeriod?.split("/")[1] || "9"})`
                    },
                    { id: "all" as const, label: `Tümü (${dataset.donemler.length})` }
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-200 hover:bg-[#0E1E38] hover:text-white transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* YILLARA GÖRE ÇEYREK IZGARASI */}
                <div className="max-h-64 overflow-y-auto pr-1 space-y-2.5 divide-y divide-slate-100 dark:divide-slate-800">
                  {periodsByYear.map(({ year, periods }) => (
                    <div key={year} className="pt-2 first:pt-0">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                        {year}
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {periods.map((pKey) => {
                          const isChecked = selectedPeriods.includes(pKey);
                          return (
                            <button
                              key={pKey}
                              type="button"
                              onClick={() => togglePeriod(pKey)}
                              className={cn(
                                "flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium tabular-nums border transition-all cursor-pointer",
                                isChecked
                                  ? "bg-[#0E1E38] text-white border-[#0E1E38] shadow-2xs"
                                  : "bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400"
                              )}
                            >
                              {isChecked && <Check className="w-3 h-3 shrink-0" />}
                              <span>{pKey}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* PARA BİRİMİ SEÇİCİ (TL | USD) */}
          <div className="inline-flex items-center bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
            {(
              [
                { id: "TRY", label: "TL" },
                { id: "USD", label: "USD" }
              ] as Array<{ id: CurrencyMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCurrency(opt.id)}
                className={cn(
                  "px-2.5 py-1.5 text-[11px] font-medium rounded-lg transition-all cursor-pointer",
                  currency === opt.id
                    ? "bg-[#0E1E38] text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* BİRİM ÖLÇEĞİ SEÇİCİ (Sadece Tutar modunda aktif) */}
          {viewMode === "amount" && (
            <div className="inline-flex items-center bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: "exact", label: currency === "USD" ? "Tam $" : "Tam TL" },
                  { id: "thousand", label: currency === "USD" ? "Bin $" : "Bin TL" },
                  { id: "million", label: "Milyon" }
                ] as Array<{ id: UnitScale; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setUnitScale(opt.id)}
                  className={cn(
                    "px-2.5 py-1.5 text-[11px] font-medium rounded-lg transition-all cursor-pointer",
                    unitScale === opt.id
                      ? "bg-[#0E1E38] text-white shadow-2xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* EXCEL / CSV İNDİR */}
          <button
            type="button"
            onClick={handleExportCsv}
            title="Seçili görünümü Excel (CSV) olarak indir"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </button>
        </div>
      </div>

      {/* SATIR 2: BÖLÜM SEKMELERİ (SOL) + OKUMA MODLARI (SAĞ: AKTİF/TÜMÜ, TUTAR/%DEĞİŞİM/%PAY, İZOLE 3A) */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {sectionTabs.map((tab) => {
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveSection(tab.id);
                  setExpandedRowKey(null);
                  setActiveTooltip(null);
                }}
                className={cn(
                  "pb-2 text-xs sm:text-[13px] whitespace-nowrap transition-all border-b-2 flex items-center gap-1.5 cursor-pointer",
                  isActive
                    ? "border-[#0E1E38] dark:border-blue-400 text-[#0E1E38] dark:text-white font-semibold"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-slate-200 font-medium"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-[10px] tabular-nums px-1.5 py-0.5 rounded-full",
                    isActive
                      ? "bg-[#0E1E38]/10 dark:bg-blue-400/20 text-[#0E1E38] dark:text-blue-200"
                      : "bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* SAĞ OKUMA MODLARI */}
        <div className="flex flex-wrap items-center gap-2 pb-1 xl:pb-0">
          {/* AKTİF KALEMLER / TÜM KALEMLER (VARSAYILAN: AKTİF) */}
          <div className="inline-flex items-center bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
            {(
              [
                { id: "active", label: "Aktif Kalemler" },
                { id: "all", label: "Tüm Kalemler" }
              ] as Array<{ id: RowVisibilityMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRowVisibility(opt.id)}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-medium rounded-lg transition-all cursor-pointer",
                  rowVisibility === opt.id
                    ? "bg-[#0E1E38] text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* YATAY & DİKEY ANALİZ MODU (TUTAR | % DEĞİŞİM | % PAY) */}
          <div className="inline-flex items-center bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
            {(
              [
                { id: "amount", label: "Tutar" },
                { id: "change", label: "% Değişim" },
                { id: "share", label: "% Pay" }
              ] as Array<{ id: AnalysisViewMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={cn(
                  "px-2.5 py-1 text-[11px] font-medium rounded-lg transition-all cursor-pointer",
                  viewMode === opt.id
                    ? "bg-[#0E1E38] text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* KÜMÜLATİF | İZOLE 3A GEÇİŞ BUTONU + AÇIKLAYICI LACİVERT POP-UP (GELİR & NAKİT SEKMELERİNDE) */}
          {isFlowSection && (
            <div
              className="inline-flex items-center bg-white dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700"
              onMouseEnter={(e) =>
                showFloatingTooltip(
                  e.currentTarget,
                  "Kümülatif / İzole 3A",
                  isolatedInfoDescription,
                  true
                )
              }
              onMouseLeave={() => setActiveTooltip(null)}
            >
              {(
                [
                  { id: "cumulative", label: "Kümülatif" },
                  { id: "isolated", label: "İzole 3A" }
                ] as Array<{ id: FlowAggregationMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFlowMode(opt.id)}
                  className={cn(
                    "px-2.5 py-1 text-[11px] font-medium rounded-lg transition-all cursor-pointer",
                    flowMode === opt.id
                      ? "bg-[#0E1E38] text-white shadow-2xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white"
                  )}
                >
                  {opt.label}
                </button>
              ))}
              <button
                type="button"
                aria-label="Kümülatif ve İzole 3A açıklaması"
                onClick={(e) =>
                  showFloatingTooltip(
                    e.currentTarget,
                    "Kümülatif / İzole 3A",
                    isolatedInfoDescription,
                    true
                  )
                }
                className="px-1.5 py-1 text-slate-400 hover:text-[#0E1E38] dark:hover:text-blue-300 transition-colors cursor-help"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* SEÇİLİ DÖNEM ÇİPLERİ */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-400 font-medium mr-1">Seçili Dönemler:</span>
        {orderedSelectedPeriods.map((pKey) => (
          <span
            key={pKey}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 font-medium tabular-nums border border-slate-200/80 dark:border-slate-700"
          >
            <span>{formatPeriodLabel(pKey)}</span>
            {orderedSelectedPeriods.length > 1 && (
              <button
                type="button"
                onClick={() => togglePeriod(pKey)}
                aria-label={`${pKey} dönemini kaldır`}
                className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
        {orderedSelectedPeriods.length !== 4 && (
          <button
            type="button"
            onClick={() => applyPreset("last4")}
            className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-medium ml-1 cursor-pointer"
          >
            Son 4 Çeyreğe Dön
          </button>
        )}
      </div>

      {/* YALNIZCA TABLONUN KENDİSİ KUTU İÇERİSİNDE */}
      <div
        className="overflow-x-auto rounded-2xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 shadow-xs relative"
        onMouseLeave={() => setActiveTooltip(null)}
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-20">
            <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <th className="py-2.5 px-2.5 sm:py-3 sm:px-4 sticky left-0 z-30 bg-slate-50 dark:bg-[#0E1833] border-r border-slate-200/80 dark:border-slate-700 min-w-[140px] max-w-[155px] sm:min-w-[340px] sm:max-w-none text-[11px] sm:text-xs font-semibold text-[#0E1E38] dark:text-white leading-tight">
                {activeColumnHeading}
              </th>
              {orderedSelectedPeriods.map((pKey, idx) => (
                <th
                  key={pKey}
                  className={cn(
                    "py-2.5 px-2 sm:py-3 sm:px-4 text-right whitespace-nowrap tabular-nums min-w-[92px] sm:min-w-[135px]",
                    idx === 0 &&
                      "bg-blue-50/60 dark:bg-blue-950/30 text-[#0E1E38] dark:text-blue-200"
                  )}
                >
                  <div>{pKey}</div>
                  <div className="text-[10px] font-normal text-slate-400 dark:text-slate-400">
                    {getPeriodSubLabel(pKey)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {visibleRows.map(([code, tr, , vals], rowIdx) => {
              const rowKey = `${code}-${rowIdx}`;
              const displayLabel = cleanBilancoLabel(tr);
              const isExpanded = expandedRowKey === rowKey;
              const tier = getRowVisualTier(code, tr);
              const perShare = isPerShareRow(code, tr);

              const rowBgClass =
                tier === "grand"
                  ? "bg-slate-100/90 dark:bg-slate-800/80 border-y border-slate-200 dark:border-slate-700"
                  : tier === "group"
                  ? "bg-slate-50/70 dark:bg-slate-900/60"
                  : "bg-white dark:bg-[#0B1228] hover:bg-blue-50/30 dark:hover:bg-slate-800/40";

              const stickyBgClass =
                tier === "grand"
                  ? "bg-slate-100 dark:bg-slate-800"
                  : tier === "group"
                  ? "bg-slate-50 dark:bg-[#0F1936]"
                  : "bg-white dark:bg-[#0B1228] group-hover:bg-blue-50/40 dark:group-hover:bg-slate-800/60";

              // Satır içi 7 yıllık trend verisi (yalnızca satır açıldığında hesaplanır)
              const chartSeries = isExpanded
                ? dataset.donemler.map((pKey) => ({
                    period: pKey,
                    value: resolveEffectiveValue(code, vals, pKey)
                  }))
                : null;

              const lineChartModel = (() => {
                if (!chartSeries || chartSeries.length === 0) return null;
                const numericVals = chartSeries
                  .map((pt) => pt.value)
                  .filter((v): v is number => v !== null && Number.isFinite(v));
                const rawMin = numericVals.length > 0 ? Math.min(...numericVals) : 0;
                const rawMax = numericVals.length > 0 ? Math.max(...numericVals) : 1;
                const minVal = rawMin < 0 ? rawMin : 0;
                const maxVal = rawMax > 0 ? rawMax : 0;
                const span = maxVal - minVal || 1;
                const count = chartSeries.length;

                const points = chartSeries.map((pt, i) => {
                  const xPct = count === 1 ? 50 : 2 + (i / (count - 1)) * 96;
                  const yPct =
                    pt.value === null || !Number.isFinite(pt.value)
                      ? null
                      : 10 + ((maxVal - pt.value) / span) * 80;
                  return { ...pt, idx: i, xPct, yPct };
                });

                const zeroYPct = 10 + ((maxVal - 0) / span) * 80;
                const hasMixedSign = minVal < 0 && maxVal > 0;

                // Boş (null) dönemlerde çizgiyi kırarak kesintisiz parçalar oluştur
                const segments: Array<typeof points> = [];
                let currentSeg: typeof points = [];
                for (const pt of points) {
                  if (pt.yPct !== null) {
                    currentSeg.push(pt);
                  } else if (currentSeg.length > 0) {
                    segments.push(currentSeg);
                    currentSeg = [];
                  }
                }
                if (currentSeg.length > 0) segments.push(currentSeg);

                const linePaths = segments
                  .filter((seg) => seg.length >= 2)
                  .map(
                    (seg) =>
                      "M " +
                      seg.map((p) => `${(p.xPct * 10).toFixed(1)} ${p.yPct!.toFixed(1)}`).join(" L ")
                  );

                const areaPaths = segments
                  .filter((seg) => seg.length >= 2)
                  .map((seg) => {
                    const firstX = (seg[0].xPct * 10).toFixed(1);
                    const lastX = (seg[seg.length - 1].xPct * 10).toFixed(1);
                    const base = zeroYPct.toFixed(1);
                    const top = seg
                      .map((p) => `${(p.xPct * 10).toFixed(1)} ${p.yPct!.toFixed(1)}`)
                      .join(" L ");
                    return `M ${firstX} ${base} L ${top} L ${lastX} ${base} Z`;
                  });

                const latestNumeric =
                  [...numericVals].reverse()[0] ?? 0;
                const isNegativeTone = latestNumeric < 0;

                return {
                  points,
                  zeroYPct,
                  hasMixedSign,
                  linePaths,
                  areaPaths,
                  isNegativeTone,
                  gradId: `finai-line-grad-${rowKey.replace(/[^a-zA-Z0-9_-]/g, "")}`
                };
              })();

              return (
                <React.Fragment key={rowKey}>
                  <tr className={cn("group transition-colors", rowBgClass)}>
                    <td
                      onMouseEnter={(e) =>
                        showFloatingTooltip(
                          e.currentTarget,
                          displayLabel,
                          getBilancoItemExplanation(code, displayLabel, dataset.grup)
                        )
                      }
                      onMouseLeave={() => setActiveTooltip(null)}
                      className={cn(
                        "py-2 px-2 sm:py-2.5 sm:px-4 sticky left-0 z-10 border-r border-slate-200/60 dark:border-slate-800 transition-colors min-w-[140px] max-w-[155px] sm:min-w-[340px] sm:max-w-none text-[11px] sm:text-xs leading-snug",
                        stickyBgClass,
                        tier === "grand" && "font-bold text-[#0E1E38] dark:text-white",
                        tier === "group" && "font-semibold text-[#0E1E38] dark:text-slate-100",
                        tier === "sub" && "pl-3.5 sm:pl-6 font-normal text-slate-700 dark:text-slate-300",
                        tier === "detail" && "pl-5 sm:pl-9 font-normal text-slate-600 dark:text-slate-400"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span
                          onClick={(e) =>
                            showFloatingTooltip(
                              e.currentTarget.parentElement?.parentElement || e.currentTarget,
                              displayLabel,
                              getBilancoItemExplanation(code, displayLabel, dataset.grup)
                            )
                          }
                          className="inline-block max-w-full truncate cursor-help border-b border-dotted border-slate-300/80 dark:border-slate-600/80 group-hover:border-[#0E1E38] dark:group-hover:border-blue-300 transition-colors"
                        >
                          {displayLabel}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveTooltip(null);
                            setHoveredPointIdx(null);
                            setExpandedRowKey((prev) => (prev === rowKey ? null : rowKey));
                          }}
                          title="7 yıllık çeyreklik çizgi grafiğini aç / kapat"
                          className={cn(
                            "p-1 rounded-md transition-all shrink-0 cursor-pointer",
                            isExpanded
                              ? "bg-[#0E1E38] text-white"
                              : "text-slate-300 dark:text-slate-600 opacity-60 group-hover:opacity-100 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:text-[#0E1E38] dark:hover:text-white"
                          )}
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {orderedSelectedPeriods.map((pKey, colIdx) => {
                      const effVal = resolveEffectiveValue(code, vals, pKey);
                      const prevKey = getComparablePrevPeriodKey(pKey, activeSection);
                      const prevVal = prevKey ? resolveEffectiveValue(code, vals, prevKey) : null;

                      let displayText = "—";
                      let isZero = false;
                      let isNeg = false;
                      let isPosHighlight = false;
                      let isNull = false;

                      // Akıllı Hareket İşaretçisi (yalnızca en güncel sütun + Tutar modunda)
                      let movementSignal: {
                        direction: "up" | "down";
                        pct: number;
                        prevFormatted: string;
                        currFormatted: string;
                      } | null = null;

                      if (viewMode === "amount") {
                        isNull = effVal === null;
                        isZero = effVal === 0;
                        isNeg = typeof effVal === "number" && effVal < 0;
                        displayText = formatAmountValue(effVal, unitScale, perShare, currency);

                        if (
                          colIdx === 0 &&
                          effVal !== null &&
                          prevVal !== null &&
                          prevVal !== 0 &&
                          !perShare &&
                          Math.abs(prevVal) >= (currency === "USD" ? 500 : 10_000)
                        ) {
                          const pct = ((effVal - prevVal) / Math.abs(prevVal)) * 100;
                          if (pct >= 50 || pct <= -35) {
                            movementSignal = {
                              direction: pct >= 50 ? "up" : "down",
                              pct,
                              prevFormatted: formatAmountValue(prevVal, unitScale, perShare, currency),
                              currFormatted: displayText
                            };
                          }
                        }
                      } else if (viewMode === "change") {
                        if (effVal === null || prevVal === null || prevVal === 0) {
                          isNull = true;
                          displayText = "—";
                        } else {
                          const pct = ((effVal - prevVal) / Math.abs(prevVal)) * 100;
                          isZero = Math.abs(pct) < 0.05;
                          isNeg = pct < -0.05;
                          isPosHighlight = pct > 0.05;
                          displayText = formatPercentValue(pct, true);
                        }
                      } else {
                        // Dikey Analiz (% Pay)
                        const denom =
                          activeSection === "balance"
                            ? verticalDenominators.totalAssetsByPeriod.get(pKey)
                            : verticalDenominators.revenueByPeriod.get(pKey);
                        if (effVal === null || !denom || perShare) {
                          isNull = true;
                          displayText = "—";
                        } else {
                          const sharePct = (effVal / denom) * 100;
                          isZero = Math.abs(sharePct) < 0.05;
                          isNeg = sharePct < -0.05;
                          displayText = formatPercentValue(sharePct, false);
                        }
                      }

                      return (
                        <td
                          key={pKey}
                          onClick={() => {
                            setHoveredPointIdx(null);
                            setExpandedRowKey((prev) => (prev === rowKey ? null : rowKey));
                          }}
                          onMouseEnter={
                            movementSignal
                              ? (e) =>
                                  showFloatingTooltip(
                                    e.currentTarget,
                                    `${displayLabel} (${pKey})`,
                                    `${
                                      activeSection === "balance" || flowMode === "isolated"
                                        ? "Önceki çeyreğe"
                                        : "Geçen yılın aynı dönemine"
                                    } göre ${formatPercentValue(movementSignal!.pct, true)} değişim (${movementSignal!.prevFormatted} → ${movementSignal!.currFormatted}).`,
                                    true
                                  )
                              : undefined
                          }
                          onMouseLeave={movementSignal ? () => setActiveTooltip(null) : undefined}
                          className={cn(
                            "py-2.5 px-4 text-right whitespace-nowrap tabular-nums cursor-pointer",
                            colIdx === 0 &&
                              tier !== "grand" &&
                              "bg-blue-50/25 dark:bg-blue-950/15",
                            tier === "grand" && "font-bold",
                            tier === "group" && "font-semibold",
                            tier !== "grand" && tier !== "group" && "font-normal",
                            isNull
                              ? "text-slate-300 dark:text-slate-600"
                              : isZero
                              ? "text-slate-400 dark:text-slate-500"
                              : isNeg
                              ? "text-rose-600 dark:text-rose-400"
                              : isPosHighlight
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-[#0E1E38] dark:text-slate-100"
                          )}
                        >
                          <span className="inline-flex items-center justify-end gap-1.5">
                            {movementSignal && (
                              <span
                                className={cn(
                                  "w-1.5 h-1.5 rounded-full shrink-0",
                                  movementSignal.direction === "up"
                                    ? "bg-emerald-500"
                                    : "bg-rose-500"
                                )}
                              />
                            )}
                            <span>{displayText}</span>
                          </span>
                        </td>
                      );
                    })}
                  </tr>

                  {/* SATIR İÇİ AÇILIR 7 YILLIK ÇİZGİ GRAFİĞİ */}
                  {isExpanded && lineChartModel && (
                    <tr className="bg-slate-50/90 dark:bg-[#0D1733]">
                      <td colSpan={orderedSelectedPeriods.length + 1} className="p-4 sm:px-5">
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xs font-semibold text-[#0E1E38] dark:text-white truncate">
                                {displayLabel} — Çeyreklik Trend ({dataset.donemler[0]} – {latestPeriod})
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {currency}
                                {isFlowSection && flowMode === "isolated" ? " • İzole 3A" : ""}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              {hoveredPointIdx !== null && lineChartModel.points[hoveredPointIdx] ? (
                                <span className="text-xs font-semibold tabular-nums text-[#0E1E38] dark:text-blue-200 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shadow-xs">
                                  {lineChartModel.points[hoveredPointIdx].period}:{" "}
                                  {formatAmountValue(
                                    lineChartModel.points[hoveredPointIdx].value,
                                    unitScale,
                                    perShare,
                                    currency
                                  )}
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400">
                                  Değer görmek için grafiğin üzerine gelin
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setExpandedRowKey(null)}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* İNTERAKTİF ÇEYREKLİK ÇİZGİ GRAFİĞİ */}
                          <div
                            className="relative h-32 w-full border-b border-slate-200/80 dark:border-slate-700/80 select-none"
                            onMouseLeave={() => setHoveredPointIdx(null)}
                          >
                            <svg
                              viewBox="0 0 1000 100"
                              preserveAspectRatio="none"
                              className="w-full h-full overflow-visible"
                            >
                              <defs>
                                <linearGradient
                                  id={lineChartModel.gradId}
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="0%"
                                    stopColor={lineChartModel.isNegativeTone ? "#e11d48" : "#0E1E38"}
                                    stopOpacity="0.18"
                                  />
                                  <stop
                                    offset="100%"
                                    stopColor={lineChartModel.isNegativeTone ? "#e11d48" : "#0E1E38"}
                                    stopOpacity="0.01"
                                  />
                                </linearGradient>
                              </defs>

                              {/* Yatay hafif kılavuz çizgileri */}
                              <line
                                x1="0"
                                y1="25"
                                x2="1000"
                                y2="25"
                                stroke="currentColor"
                                className="text-slate-200/70 dark:text-slate-700/50"
                                strokeWidth="1"
                                vectorEffect="non-scaling-stroke"
                              />
                              <line
                                x1="0"
                                y1="60"
                                x2="1000"
                                y2="60"
                                stroke="currentColor"
                                className="text-slate-200/70 dark:text-slate-700/50"
                                strokeWidth="1"
                                vectorEffect="non-scaling-stroke"
                              />

                              {/* Pozitif & negatif birlikteyse sıfır ekseni */}
                              {lineChartModel.hasMixedSign && (
                                <line
                                  x1="0"
                                  y1={lineChartModel.zeroYPct}
                                  x2="1000"
                                  y2={lineChartModel.zeroYPct}
                                  stroke="currentColor"
                                  className="text-slate-400/80 dark:text-slate-500"
                                  strokeWidth="1"
                                  strokeDasharray="4 4"
                                  vectorEffect="non-scaling-stroke"
                                />
                              )}

                              {/* Yumuşak alan dolgusu */}
                              {lineChartModel.areaPaths.map((d, idx) => (
                                <path
                                  key={`area-${idx}`}
                                  d={d}
                                  fill={`url(#${lineChartModel.gradId})`}
                                />
                              ))}

                              {/* Ana çizgi */}
                              {lineChartModel.linePaths.map((d, idx) => (
                                <path
                                  key={`line-${idx}`}
                                  d={d}
                                  fill="none"
                                  stroke={lineChartModel.isNegativeTone ? "#e11d48" : "#0E1E38"}
                                  className={
                                    lineChartModel.isNegativeTone
                                      ? "dark:stroke-rose-400"
                                      : "dark:stroke-blue-400"
                                  }
                                  strokeWidth="2.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  vectorEffect="non-scaling-stroke"
                                />
                              ))}
                            </svg>

                            {/* Seçili dönem noktaları ve aktif hover işaretçisi (gerçek dairesel noktalar) */}
                            {lineChartModel.points.map((pt) => {
                              if (pt.yPct === null) return null;
                              const isHovered = hoveredPointIdx === pt.idx;
                              const isSelectedPeriod = selectedPeriods.includes(pt.period);
                              if (!isHovered && !isSelectedPeriod) return null;
                              const isNegPt = pt.value !== null && pt.value < 0;
                              return (
                                <React.Fragment key={`dot-${pt.period}`}>
                                  {isHovered && (
                                    <div
                                      style={{ left: `${pt.xPct}%` }}
                                      className="absolute top-0 bottom-0 w-px border-l border-dashed border-slate-400/70 dark:border-slate-500 pointer-events-none"
                                    />
                                  )}
                                  <div
                                    style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
                                    className={cn(
                                      "absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none transition-all",
                                      isHovered
                                        ? isNegPt
                                          ? "w-2.5 h-2.5 bg-rose-600 ring-4 ring-rose-500/20"
                                          : "w-2.5 h-2.5 bg-[#0E1E38] dark:bg-blue-400 ring-4 ring-blue-500/20"
                                        : isNegPt
                                        ? "w-1.5 h-1.5 bg-rose-500/80"
                                        : "w-1.5 h-1.5 bg-[#0E1E38] dark:bg-blue-300"
                                    )}
                                  />
                                </React.Fragment>
                              );
                            })}

                            {/* Tam genişlikte görünmez hover sütunları */}
                            <div className="absolute inset-0 flex">
                              {lineChartModel.points.map((pt) => (
                                <div
                                  key={`hit-${pt.period}`}
                                  onMouseEnter={() => setHoveredPointIdx(pt.idx)}
                                  className="flex-1 h-full cursor-crosshair"
                                />
                              ))}
                            </div>
                          </div>

                          {/* YIL ALT ETİKETLERİ */}
                          <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                            <span>{dataset.donemler[0]}</span>
                            {dataset.donemler.length > 8 && (
                              <span>
                                {dataset.donemler[Math.floor(dataset.donemler.length / 2)]}
                              </span>
                            )}
                            <span>{latestPeriod}</span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* FİNAİ LACİVERT (#0E1E38) BEYAZ YAZILI POP-UP (KALEM AÇIKLAMASI, İZOLE 3A & HAREKET İŞARETÇİSİ) */}
      {activeTooltip && (
        <div
          role="tooltip"
          style={{ top: activeTooltip.top, left: activeTooltip.left }}
          className="fixed z-50 w-[340px] max-w-[calc(100vw-32px)] rounded-2xl bg-[#0E1E38] text-white border border-blue-400/30 shadow-2xl p-4 pointer-events-none"
        >
          <div className="text-[13px] font-semibold text-white tracking-tight mb-1.5">
            {activeTooltip.title}
          </div>
          <p className="text-xs leading-relaxed text-white/95 font-normal">
            {activeTooltip.description}
          </p>
        </div>
      )}
    </div>
  );
}
