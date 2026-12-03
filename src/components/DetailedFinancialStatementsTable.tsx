"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  Table as TableIcon,
  X
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { BilancoDataset, BilancoRowTuple, BilancoSyncStatus } from "@/lib/bilanco-service";

interface BilancoApiMeta {
  source: string;
  syncStatus: BilancoSyncStatus;
  syncedAt: string;
  archiveLastPeriod: string | null;
  latestPeriod: string | null;
  newQuartersAdded: string[];
  totalQuarters: number;
  totalRows: number;
  cacheHit: boolean;
}

interface DetailedFinancialStatementsTableProps {
  symbol: string;
  companyName?: string;
}

type SectionTab = "all" | "balance" | "income" | "cashflow";
type UnitScale = "exact" | "thousand" | "million";

const EPS_CODES = new Set(["3ZD", "3ZE", "3ZF", "3ZG", "3ZC"]);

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

function classifyRowSection(code: string): Exclude<SectionTab, "all"> | "other" {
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

function formatPeriodLabel(periodKey: string): string {
  const [yr, m] = periodKey.split("/");
  if (!yr || !m) return periodKey;
  if (m === "3") return `${yr}/03 (1Ç)`;
  if (m === "6") return `${yr}/06 (2Ç)`;
  if (m === "9") return `${yr}/09 (3Ç)`;
  if (m === "12") return `${yr}/12 (4Ç)`;
  return periodKey;
}

function formatCellValue(
  val: number | null | undefined,
  unitScale: UnitScale,
  perShare: boolean
): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  if (val === 0) return "0";

  if (perShare || unitScale === "exact") {
    return new Intl.NumberFormat("tr-TR", {
      maximumFractionDigits: perShare ? 2 : 0
    }).format(val);
  }

  if (unitScale === "thousand") {
    const scaled = val / 1_000;
    return new Intl.NumberFormat("tr-TR", {
      minimumFractionDigits: Math.abs(scaled) < 10 ? 1 : 0,
      maximumFractionDigits: Math.abs(scaled) < 10 ? 1 : 0
    }).format(scaled);
  }

  // million
  const scaled = val / 1_000_000;
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(scaled);
}

export default function DetailedFinancialStatementsTable({
  symbol,
  companyName
}: DetailedFinancialStatementsTableProps) {
  const [dataset, setDataset] = useState<BilancoDataset | null>(null);
  const [meta, setMeta] = useState<BilancoApiMeta | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // User controls
  const [activeSection, setActiveSection] = useState<SectionTab>("all");
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>([]);
  const [unitScale, setUnitScale] = useState<UnitScale>("exact");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(false);
  const [isFullHeight, setIsFullHeight] = useState<boolean>(false);

  const pickerRef = useRef<HTMLDivElement>(null);

  const fetchBilanco = useCallback(
    async (forceRefresh: boolean = false, signal?: AbortSignal) => {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMsg(null);

      try {
        const url = forceRefresh
          ? `/api/finai/bilanco/${encodeURIComponent(symbol)}?refresh=1`
          : `/api/finai/bilanco/${encodeURIComponent(symbol)}`;

        const res = await fetch(url, { signal });
        const json = await res.json();

        if (!res.ok || !json?.success || !json?.data) {
          throw new Error(json?.error?.message || "Resmi bilanço verisi bulunamadı.");
        }

        const loaded: BilancoDataset = json.data;
        setDataset(loaded);
        setMeta(json.meta || null);

        // Default to the latest 4 quarters (newest first)
        setSelectedPeriods((prev) => {
          const availableSet = new Set(loaded.donemler);
          if (forceRefresh && prev.length > 0) {
            const kept = prev.filter((p) => availableSet.has(p));
            // If brand-new quarters arrived, prepend them automatically
            const newlyAdded: string[] = json.meta?.newQuartersAdded || [];
            if (newlyAdded.length > 0) {
              const latestFour = loaded.donemler.slice(-4).reverse();
              return latestFour;
            }
            if (kept.length > 0) return kept;
          }
          return loaded.donemler.slice(-4).reverse();
        });
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setErrorMsg(err?.message || "Mali tablo verisi yüklenirken hata oluştu.");
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [symbol]
  );

  useEffect(() => {
    const controller = new AbortController();
    setActiveSection("all");
    setSearchQuery("");
    setSelectedPeriods([]);
    fetchBilanco(false, controller.signal);
    return () => controller.abort();
  }, [symbol, fetchBilanco]);

  // Close period picker on outside click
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

  // Period index lookup for O(1) cell reads
  const periodIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!dataset) return map;
    dataset.donemler.forEach((p, idx) => map.set(p, idx));
    return map;
  }, [dataset]);

  // Group all available quarters by year (newest year first) for the period selector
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

  // Section row counts
  const sectionCounts = useMemo(() => {
    if (!dataset) {
      return { all: 0, balance: 0, income: 0, cashflow: 0 };
    }
    let balance = 0;
    let income = 0;
    let cashflow = 0;
    for (const row of dataset.kalemler) {
      const sec = classifyRowSection(row[0]);
      if (sec === "balance") balance++;
      else if (sec === "income") income++;
      else if (sec === "cashflow") cashflow++;
    }
    return {
      all: dataset.kalemler.length,
      balance,
      income,
      cashflow
    };
  }, [dataset]);

  // Filtered rows (NEVER hides 0-value rows — only filters by selected section tab & user search)
  const visibleRows = useMemo(() => {
    if (!dataset) return [] as BilancoRowTuple[];
    const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
    return dataset.kalemler.filter(([code, tr, en]) => {
      if (activeSection !== "all") {
        const sec = classifyRowSection(code);
        if (sec !== activeSection) return false;
      }
      if (q) {
        return (
          tr.toLocaleLowerCase("tr-TR").includes(q) ||
          code.toLocaleLowerCase("tr-TR").includes(q) ||
          (en && en.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [dataset, activeSection, searchQuery]);

  // Keep displayed selected periods sorted newest-first
  const orderedSelectedPeriods = useMemo(() => {
    return [...selectedPeriods].sort((a, b) => {
      const [ay, ap] = a.split("/").map(Number);
      const [by, bp] = b.split("/").map(Number);
      if (ay !== by) return by - ay;
      return bp - ap;
    });
  }, [selectedPeriods]);

  const togglePeriod = (pKey: string) => {
    setSelectedPeriods((prev) => {
      if (prev.includes(pKey)) {
        if (prev.length <= 1) return prev; // Keep at least 1 period visible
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

  // CSV Export (UTF-8 BOM + semicolon separator for clean Turkish Excel compatibility)
  const handleExportCsv = () => {
    if (!dataset || orderedSelectedPeriods.length === 0) return;
    const headers = [
      "Kalem Kodu",
      "Kalem Adı",
      ...orderedSelectedPeriods.map((p) => p)
    ];
    const lines = [headers.join(";")];

    for (const [code, tr, , vals] of visibleRows) {
      const safeName = `"${(tr || "").replace(/"/g, '""')}"`;
      const rowCells = orderedSelectedPeriods.map((p) => {
        const idx = periodIndexMap.get(p);
        const raw = idx !== undefined ? vals[idx] : null;
        if (raw === null || raw === undefined) return "";
        return String(raw);
      });
      lines.push([code, safeName, ...rowCells].join(";"));
    }

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${symbol}_bilanco_${orderedSelectedPeriods[0]?.replace("/", "-") || "rapor"}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const unitLabel =
    unitScale === "exact"
      ? "Tam TL"
      : unitScale === "thousand"
      ? "Bin TL"
      : "Milyon TL";

  const syncBadgeLabel = useMemo(() => {
    if (!meta) return null;
    if (meta.syncStatus === "live_synced") {
      return meta.newQuartersAdded.length > 0
        ? `Canlı Güncellendi (+${meta.newQuartersAdded.join(", ")})`
        : "Resmi BIST • Canlı Senkronize";
    }
    if (meta.syncStatus === "live_only") {
      return "Canlı BIST Verisi";
    }
    return "Resmi BIST Arşivi";
  }, [meta]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-2">
            <div className="h-5 w-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
            <div className="h-3.5 w-80 bg-slate-100 dark:bg-slate-800/70 rounded animate-pulse" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-36 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
            <div className="h-9 w-28 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
          </div>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-5 gap-4 py-2.5 border-b border-slate-100 dark:border-slate-800/60"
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
          {symbol} için resmi bilanço tablosu şu an görüntülenemiyor.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {errorMsg || "Bu menkul kıymet için BIST mali tablo bildirimi bulunmamaktadır."}
        </p>
        <button
          type="button"
          onClick={() => fetchBilanco(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E1E38] text-white text-xs font-medium hover:bg-[#17305a] transition-colors cursor-pointer"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
          Canlı Yeniden Dene
        </button>
      </div>
    );
  }

  const latestPeriod = dataset.donemler[dataset.donemler.length - 1];
  const firstPeriod = dataset.donemler[0];

  const sectionTabs: Array<{ id: SectionTab; label: string; count: number }> = [
    { id: "all", label: "Tümü (Eksiksiz)", count: sectionCounts.all },
    { id: "balance", label: "Bilanço", count: sectionCounts.balance },
    { id: "income", label: "Gelir Tablosu", count: sectionCounts.income },
    ...(sectionCounts.cashflow > 0
      ? [{ id: "cashflow" as SectionTab, label: "Nakit Akışı & Dipnotlar", count: sectionCounts.cashflow }]
      : [])
  ];

  return (
    <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
      {/* ÜST BAŞLIK & SENKRONİZASYON DURUMU */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-semibold text-[#0E1E38] dark:text-white tracking-tight flex items-center gap-2">
              <TableIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[#0E1E38] dark:text-blue-300 shrink-0" />
              <span>{symbol} Eksiksiz Resmi Mali Tablolar</span>
            </h3>
            {syncBadgeLabel && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60">
                <CheckCircle2 className="w-3 h-3" />
                {syncBadgeLabel}
              </span>
            )}
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {dataset.grup}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {companyName || dataset.hisse} • {firstPeriod} – {latestPeriod} ({dataset.donemler.length} çeyrek,{" "}
            {dataset.kalemler.length} resmi kalem • 0 değerleri dahil • Birim: {unitLabel})
          </p>
        </div>

        {/* SAĞ AKSİYONLAR: DÖNEM SEÇİCİ, ÖLÇEK, CANLI SENKRONİZE, CSV */}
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
                    { id: "sameQuarter" as const, label: `Aynı Çeyrek (/${latestPeriod?.split("/")[1] || "9"})` },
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

          {/* BİRİM ÖLÇEĞİ SEÇİCİ */}
          <div className="inline-flex items-center bg-slate-100 dark:bg-slate-900 p-0.5 rounded-xl border border-slate-200/80 dark:border-slate-700">
            {(
              [
                { id: "exact", label: "Tam TL" },
                { id: "thousand", label: "Bin TL" },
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
                    ? "bg-white dark:bg-[#0E1E38] text-[#0E1E38] dark:text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* CANLI YENİLEME BUTONU */}
          <button
            type="button"
            onClick={() => fetchBilanco(true)}
            disabled={refreshing}
            title="İş Yatırım resmi BIST kaynağından yeni çeyrek kontrolü yap"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={cn("w-3.5 h-3.5", refreshing && "animate-spin")} />
            <span className="hidden sm:inline">{refreshing ? "Kontrol Ediliyor" : "Senkronize Et"}</span>
          </button>

          {/* EXCEL / CSV İNDİR */}
          <button
            type="button"
            onClick={handleExportCsv}
            title="Seçili dönemleri ve kalemleri Excel (CSV) olarak indir"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </button>
        </div>
      </div>

      {/* BÖLÜM FİLTRELERİ + KALEM ARAMA ÇUBUĞU */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* EDİTORYAL SEKME ÇUBUĞU */}
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto border-b border-slate-200/70 dark:border-slate-800 md:border-b-0 pb-1 md:pb-0">
          {sectionTabs.map((tab) => {
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={cn(
                  "pb-1.5 text-xs whitespace-nowrap transition-all border-b-2 flex items-center gap-1.5 cursor-pointer",
                  isActive
                    ? "border-[#0E1E38] dark:border-blue-400 text-[#0E1E38] dark:text-white font-semibold"
                    : "border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-slate-200 font-medium"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-[10px] tabular-nums px-1.5 py-0.2 rounded-full",
                    isActive
                      ? "bg-[#0E1E38]/10 dark:bg-blue-400/20 text-[#0E1E38] dark:text-blue-200"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* KALEM ARAMA & YÜKSEKLİK MODU */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kalem veya kod ara (ör. Stok, 2N)..."
              className="w-full h-8 pl-8 pr-7 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 text-xs text-[#0E1E38] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0E1E38] dark:focus:border-blue-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsFullHeight((v) => !v)}
            title={isFullHeight ? "Sabit yükseklikli kaydırılabilir görünüme geç" : "Tüm kalemleri tek sayfada aç"}
            className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white text-[11px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {isFullHeight ? (
              <>
                <Minimize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Daralt</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tümünü Aç</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* SEÇİLİ DÖNEM ÇİPLERİ (HIZLI GÖRÜNÜM VE KALDIRMA) */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-400 font-medium mr-1">Seçili Dönemler:</span>
        {orderedSelectedPeriods.map((pKey) => (
          <span
            key={pKey}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 font-medium tabular-nums border border-slate-200/70 dark:border-slate-700"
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

      {/* ANA MALİ TABLO (SABİT SOL SÜTUN + SABİT ÜST BAŞLIK + 0 DEĞERLERİ DAHİL TAM LİSTE) */}
      <div
        className={cn(
          "overflow-auto rounded-xl border border-slate-200/90 dark:border-slate-800 relative",
          !isFullHeight && "max-h-[720px]"
        )}
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 z-20">
            <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <th className="py-3 px-4 sticky left-0 z-30 bg-slate-50 dark:bg-[#0E1833] border-r border-slate-200/80 dark:border-slate-700 min-w-[260px] sm:min-w-[340px]">
                Mali Tablo Kalemi ({dataset.paraBirimi} • {unitLabel})
              </th>
              {orderedSelectedPeriods.map((pKey, idx) => (
                <th
                  key={pKey}
                  className={cn(
                    "py-3 px-4 text-right whitespace-nowrap tabular-nums min-w-[135px]",
                    idx === 0 && "bg-blue-50/60 dark:bg-blue-950/30 text-[#0E1E38] dark:text-blue-200"
                  )}
                >
                  <div>{pKey}</div>
                  <div className="text-[10px] font-normal text-slate-400 dark:text-slate-400">
                    {pKey.endsWith("/3")
                      ? "1. Çeyrek (3A)"
                      : pKey.endsWith("/6")
                      ? "2. Çeyrek (6A)"
                      : pKey.endsWith("/9")
                      ? "3. Çeyrek (9A)"
                      : "Yıllık (12A)"}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={orderedSelectedPeriods.length + 1}
                  className="py-10 text-center text-slate-400 text-xs"
                >
                  &ldquo;{searchQuery}&rdquo; aramasıyla eşleşen kalem bulunamadı.
                </td>
              </tr>
            ) : (
              visibleRows.map(([code, tr, en, vals], rowIdx) => {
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

                return (
                  <tr
                    key={`${code}-${rowIdx}`}
                    className={cn("group transition-colors", rowBgClass)}
                  >
                    <td
                      title={en ? `${code} — ${tr} (${en})` : `${code} — ${tr}`}
                      className={cn(
                        "py-2.5 px-4 sticky left-0 z-10 border-r border-slate-200/60 dark:border-slate-800 transition-colors",
                        stickyBgClass,
                        tier === "grand" && "font-bold text-[#0E1E38] dark:text-white",
                        tier === "group" && "font-semibold text-[#0E1E38] dark:text-slate-100",
                        tier === "sub" && "pl-6 font-normal text-slate-700 dark:text-slate-300",
                        tier === "detail" && "pl-9 font-normal text-slate-600 dark:text-slate-400"
                      )}
                    >
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 shrink-0 select-all">
                          {code}
                        </span>
                        <span className="truncate">{tr}</span>
                      </div>
                    </td>

                    {orderedSelectedPeriods.map((pKey, colIdx) => {
                      const pIdx = periodIndexMap.get(pKey);
                      const rawVal = pIdx !== undefined ? vals[pIdx] : null;
                      const formatted = formatCellValue(rawVal, unitScale, perShare);
                      const isZero = rawVal === 0;
                      const isNeg = typeof rawVal === "number" && rawVal < 0;
                      const isNull = rawVal === null || rawVal === undefined;

                      return (
                        <td
                          key={pKey}
                          className={cn(
                            "py-2.5 px-4 text-right whitespace-nowrap tabular-nums",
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
                              : "text-[#0E1E38] dark:text-slate-100"
                          )}
                        >
                          {formatted}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ALT BİLGİ ŞERİDİ */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 dark:text-slate-500 pt-1">
        <span>
          Gösterilen: <strong className="text-slate-600 dark:text-slate-300">{visibleRows.length}</strong> /{" "}
          {dataset.kalemler.length} resmi kalem (tüm 0 değerli satırlar dahil)
        </span>
        <span>
          Kaynak: BIST Resmi Mali Tablolar (İş Yatırım) • Son Güncelleme: {dataset.guncelleme}
        </span>
      </div>
    </div>
  );
}
