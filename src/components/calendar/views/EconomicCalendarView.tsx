"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, Clock, ExternalLink, Loader2 } from "lucide-react";
import { CalendarFavoriteButton } from "@/components/watchlist/CalendarFavoriteButton";
import { CalendarHeroBanner } from "./CalendarHeroBanner";
import { CalendarPaginationBar } from "./CalendarPaginationBar";
import {
    ActiveFilterChip,
    CalendarActiveFilterChips,
    CalendarDateSelector,
    CalendarSearchInput,
    CalendarSelect,
    EducationalTermInfo,
} from "./CalendarFilterPrimitives";
import {
    CustomDateRange,
    PageSizeOption,
    formatEconomicCountryCode,
    getEconomicImpactLevel,
    isEconomicEventReleased,
} from "./calendar-utils";

interface EconomicCalendarViewProps {
    items: any[];
    totalCount: number;
    loading: boolean;
    search: string;
    dateFilter: string;
    customDateRange: CustomDateRange | null;
    countryFilter: string;
    importanceFilter: string;
    statusFilter: string;
    sort: string;
    activeChips: ActiveFilterChip[];
    currentPage: number;
    totalPages: number;
    itemsPerPage: PageSizeOption;
    onBack: () => void;
    onSearchChange: (v: string) => void;
    onDateChange: (preset: string, customRange?: CustomDateRange | null) => void;
    onCountryChange: (v: string) => void;
    onImportanceChange: (v: string) => void;
    onStatusChange: (v: string) => void;
    onSortChange: (v: string) => void;
    onClearAll: () => void;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (size: PageSizeOption) => void;
    isPublic?: boolean;
    bannerTitle?: string;
}

const COUNTRY_QUICK_LINKS: { id: string; label: string }[] = [
    { id: "tr", label: "TR" },
    { id: "uk", label: "UK" },
    { id: "eu", label: "AB" },
    { id: "us", label: "ABD" },
];

function ImportanceDots({ level }: { level: 1 | 2 | 3 }) {
    const label = level === 3 ? "3/3 Yüksek" : level === 2 ? "2/3 Orta" : "1/3 Düşük";
    return (
        <div className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="inline-flex items-center gap-1" aria-hidden="true">
                {[1, 2, 3].map((idx) => (
                    <span
                        key={idx}
                        className={`w-2 h-2 rounded-full ${
                            idx <= level
                                ? "bg-[#0E1E38] dark:bg-[#78B8F5]"
                                : "border border-slate-400/80 dark:border-slate-600 bg-transparent"
                        }`}
                    />
                ))}
            </span>
            <span className="font-numbers text-xs text-slate-700 dark:text-slate-200">
                {label}
            </span>
        </div>
    );
}

export function EconomicCalendarView({
    items,
    totalCount,
    loading,
    search,
    dateFilter,
    customDateRange,
    countryFilter,
    importanceFilter,
    statusFilter,
    sort,
    activeChips,
    currentPage,
    totalPages,
    itemsPerPage,
    onBack,
    onSearchChange,
    onDateChange,
    onCountryChange,
    onImportanceChange,
    onStatusChange,
    onSortChange,
    onClearAll,
    onPageChange,
    onItemsPerPageChange,
    isPublic = false,
    bannerTitle,
}: EconomicCalendarViewProps) {
    return (
        <div className="w-full min-h-dvh bg-white dark:bg-[#02041A]">
            <CalendarHeroBanner
                theme="economic"
                title={bannerTitle || "Ekonomik Takvim ve Makro Veri Rehberi"}
                showBackButton={!isPublic}
                onBack={onBack}
            >
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#0E1E38] dark:text-slate-200">
                    {/* Importance legend */}
                    <div className="inline-flex items-center gap-4 flex-wrap">
                        <button
                            type="button"
                            onClick={() => onImportanceChange(importanceFilter === "high" ? "all" : "high")}
                            className={`inline-flex items-center gap-1.5 py-2 px-1 transition-opacity cursor-pointer ${
                                importanceFilter === "high" ? "font-semibold underline" : "hover:opacity-80"
                            }`}
                        >
                            <span className="inline-flex gap-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0E1E38] dark:bg-white" />
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0E1E38] dark:bg-white" />
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0E1E38] dark:bg-white" />
                            </span>
                            <span>Yüksek (3/3)</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => onImportanceChange(importanceFilter === "medium" ? "all" : "medium")}
                            className={`inline-flex items-center gap-1.5 py-2 px-1 transition-opacity cursor-pointer ${
                                importanceFilter === "medium" ? "font-semibold underline" : "hover:opacity-80"
                            }`}
                        >
                            <span className="inline-flex gap-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0E1E38] dark:bg-white" />
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0E1E38] dark:bg-white" />
                                <span className="w-1.5 h-1.5 rounded-full border border-[#0E1E38] dark:border-slate-300" />
                            </span>
                            <span>Orta (2/3)</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => onImportanceChange(importanceFilter === "low" ? "all" : "low")}
                            className={`inline-flex items-center gap-1.5 py-2 px-1 transition-opacity cursor-pointer ${
                                importanceFilter === "low" ? "font-semibold underline" : "hover:opacity-80"
                            }`}
                        >
                            <span className="inline-flex gap-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#0E1E38] dark:bg-white" />
                                <span className="w-1.5 h-1.5 rounded-full border border-[#0E1E38] dark:border-slate-300" />
                                <span className="w-1.5 h-1.5 rounded-full border border-[#0E1E38] dark:border-slate-300" />
                            </span>
                            <span>Düşük (1/3)</span>
                        </button>
                    </div>

                    {/* Country Quick Shortcuts */}
                    <div className="inline-flex items-center gap-3 pl-1 border-l border-slate-400/40">
                        {COUNTRY_QUICK_LINKS.map((c) => {
                            const active = countryFilter === c.id;
                            return (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => onCountryChange(active ? "all" : c.id)}
                                    className={`font-numbers text-xs px-2.5 py-2 md:px-1.5 md:py-0.5 rounded transition-colors cursor-pointer ${
                                        active
                                            ? "bg-[#0E1E38] text-white dark:bg-[#2563EB]"
                                            : "text-[#0E1E38] dark:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800"
                                    }`}
                                >
                                    {c.label}
                                </button>
                            );
                        })}
                    </div>

                    <EducationalTermInfo
                        label="Beklenti vs. Açıklanan Nasıl Okunur?"
                        explanation="Makroekonomik veriler piyasa beklentisinden belirgin biçimde saptığında kur, tahvil ve borsa endekslerinde oynaklık artar. 3/3 yüksek önemdeki veriler merkez bankası faiz kararlarını doğrudan etkiler."
                    />
                </div>
            </CalendarHeroBanner>

            <div className="w-full px-4 sm:px-6 lg:px-10 py-6 space-y-5">
                {/* Horizontal Filter Bar */}
                <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
                    <CalendarDateSelector
                        value={dateFilter}
                        customRange={customDateRange}
                        onChange={onDateChange}
                        options={[
                            { value: "all", label: "Tüm Tarihler" },
                            { value: "today", label: "Bugün" },
                            { value: "tomorrow", label: "Yarın" },
                            { value: "this-week", label: "Bu Hafta" },
                            { value: "this-month", label: "Bu Ay" },
                        ]}
                    />

                    <div className="flex flex-wrap items-center gap-2.5">
                        <CalendarSelect
                            ariaLabel="Ülke filtresi"
                            value={countryFilter}
                            onChange={onCountryChange}
                            options={[
                                { value: "all", label: "Tüm Ülkeler" },
                                { value: "tr", label: "Türkiye (TR)" },
                                { value: "us", label: "ABD (USD)" },
                                { value: "eu", label: "Euro Bölgesi (AB)" },
                                { value: "uk", label: "İngiltere (UK)" },
                            ]}
                        />
                        <CalendarSelect
                            ariaLabel="Önem düzeyi filtresi"
                            value={importanceFilter}
                            onChange={onImportanceChange}
                            options={[
                                { value: "all", label: "Tüm Önem Düzeyleri" },
                                { value: "high", label: "Yüksek Önem (3/3)" },
                                { value: "medium", label: "Orta Önem (2/3)" },
                                { value: "low", label: "Düşük Önem (1/3)" },
                            ]}
                        />
                        <CalendarSelect
                            ariaLabel="Durum filtresi"
                            value={statusFilter}
                            onChange={onStatusChange}
                            options={[
                                { value: "all", label: "Tüm Durumlar" },
                                { value: "pending", label: "Bekleniyor" },
                                { value: "announced", label: "Açıklandı" },
                            ]}
                        />
                        <CalendarSelect
                            ariaLabel="Sıralama"
                            value={sort}
                            onChange={onSortChange}
                            options={[
                                { value: "default", label: "Sıralama: Varsayılan" },
                                { value: "date-asc", label: "Sıralama: En Yakın Tarih" },
                                { value: "importance-desc", label: "Önem: Yüksek → Düşük" },
                                { value: "name-asc", label: "Veri Adı (A–Z)" },
                            ]}
                        />
                    </div>
                </div>

                <CalendarActiveFilterChips chips={activeChips} onClearAll={onClearAll} />

                {/* En Yakın Tarih Info Strip */}
                {sort === "date-asc" && (
                    <div className="flex items-start sm:items-center gap-2.5 px-4 py-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900 text-xs text-[#0E1E38] dark:text-slate-200">
                        <AlertCircle className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5 sm:mt-0" />
                        <p>
                            <strong>En Yakın Tarih</strong> sıralamasında yalnızca henüz açıklanmamış ekonomik veriler gösterilir. Tüm kayıtları görmek için{" "}
                            <button
                                type="button"
                                onClick={() => onSortChange("default")}
                                className="underline font-medium text-[#1D4ED8] dark:text-[#78B8F5] cursor-pointer"
                            >
                                Varsayılan sıralama
                            </button>{" "}
                            moduna dönebilirsiniz.
                        </p>
                    </div>
                )}

                {/* Count + Inline Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm font-medium text-[#0E1E38] dark:text-white">
                        Toplam <span className="font-numbers">{totalCount}</span> Ekonomik Veri Kaydı
                    </p>
                    <CalendarSearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Veri Adı, Ülke veya Para Birimi Ara..."
                    />
                </div>

                {/* Clean Editorial Table */}
                {loading ? (
                    <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                        <span>Ekonomik takvim verileri yükleniyor...</span>
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-14 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center gap-2 text-center">
                        <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-[#0E1E38] dark:text-slate-200">
                            Seçili filtrelere uygun ekonomik veri bulunamadı.
                        </p>
                        <button
                            type="button"
                            onClick={onClearAll}
                            className="mt-1 px-4 py-2 text-xs text-white bg-[#0E1E38] hover:bg-[#162C52] rounded-lg transition-colors cursor-pointer"
                        >
                            Filtreleri Temizle
                        </button>
                    </div>
                ) : (
                    <div className="w-full">
                        {/* Mobil Kart Görünümü (Yatay Kaydırma Yok) */}
                        <div className="md:hidden space-y-2.5">
                            {items.map((item, idx) => {
                                const isReleased = isEconomicEventReleased(item);
                                const impactLevel = getEconomicImpactLevel(item.impact);
                                const countryCode = formatEconomicCountryCode(item.country, item.currency);
                                const detailHref = `/dashboard/economic-calendar/${encodeURIComponent(
                                    item.id || item.event
                                )}`;
                                const rawIso =
                                    typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(item.date)
                                        ? item.date.slice(0, 10)
                                        : undefined;
                                const ecoSubtitleParts: string[] = [];
                                if (item.forecast && item.forecast !== "-") ecoSubtitleParts.push(`Beklenti: ${item.forecast}`);
                                if (item.previous && item.previous !== "-") ecoSubtitleParts.push(`Önceki: ${item.previous}`);

                                return (
                                    <div
                                        key={`m-${item.id || `${item.event}-${idx}`}`}
                                        className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#050A24] p-3.5 space-y-2.5"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#0E1E38] text-white dark:bg-[#2563EB] shrink-0">
                                                    {countryCode}
                                                </span>
                                                <span className="font-numbers text-xs text-slate-500 dark:text-slate-400 truncate">
                                                    {item.dateFormatted || "—"} {item.time || ""}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <ImportanceDots level={impactLevel} />
                                                {!isReleased && (
                                                    <CalendarFavoriteButton
                                                        event={{
                                                            eventKey: `ECONOMIC:${String(item.id || `${countryCode}-${rawIso || item.dateFormatted || ""}-${item.event || ""}`)}`,
                                                            type: "ECONOMIC",
                                                            typeLabel: "Ekonomik Veri",
                                                            title: `${item.event || "Ekonomik Veri"}`,
                                                            subtitle: ecoSubtitleParts.join(" · ") || undefined,
                                                            countryCode,
                                                            dateStr: item.dateFormatted || rawIso || "Yakında",
                                                            isoDate: rawIso,
                                                            timeStr: item.time || undefined,
                                                            href: isPublic ? "/takvim" : detailHref,
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        </div>

                                        <div>
                                            {isPublic ? (
                                                <p className="text-[13px] font-semibold text-[#0E1E38] dark:text-white leading-snug">
                                                    {item.event}
                                                </p>
                                            ) : (
                                                <Link
                                                    href={detailHref}
                                                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0E1E38] dark:text-white hover:text-[#2563EB] leading-snug"
                                                >
                                                    <span>{item.event}</span>
                                                    <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                                                </Link>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                                            <div>
                                                <span className="block text-[11px] text-slate-400">Önceki</span>
                                                <span className="font-numbers font-medium text-slate-600 dark:text-slate-300">
                                                    {item.previous || "—"}
                                                </span>
                                            </div>
                                            <div className="text-center">
                                                <span className="block text-[11px] text-slate-400">Beklenti</span>
                                                <span className="font-numbers font-medium text-[#0E1E38] dark:text-slate-200">
                                                    {item.forecast || "—"}
                                                </span>
                                            </div>
                                            <div className="text-right">
                                                <span className="block text-[11px] text-slate-400">Açıklanan</span>
                                                {isReleased ? (
                                                    <span className="font-numbers font-bold text-[#0E1E38] dark:text-white">
                                                        {item.actual}
                                                    </span>
                                                ) : (
                                                    <span className="font-numbers text-slate-400 dark:text-slate-500">
                                                        {item.actual && item.actual !== "Bekleniyor" ? item.actual : "-"}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Masaüstü Tablo Görünümü */}
                        <div className="hidden md:block w-full border border-slate-200/80 dark:border-slate-800 rounded-xl bg-white dark:bg-[#050A24] overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        <th className="py-3.5 pl-5 pr-4 whitespace-nowrap">Tarih / Saat</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Ülke</th>
                                        <th className="py-3.5 px-4">Veri</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Önem (1-3)</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap text-right">Önceki</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap text-right">Beklenti</th>
                                        <th className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right">Açıklanan</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                                    {items.map((item, idx) => {
                                        const isReleased = isEconomicEventReleased(item);
                                        const impactLevel = getEconomicImpactLevel(item.impact);
                                        const countryCode = formatEconomicCountryCode(item.country, item.currency);
                                        const detailHref = `/dashboard/economic-calendar/${encodeURIComponent(
                                            item.id || item.event
                                        )}`;
                                        const rawIso =
                                            typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}/.test(item.date)
                                                ? item.date.slice(0, 10)
                                                : undefined;
                                        const ecoSubtitleParts: string[] = [];
                                        if (item.forecast && item.forecast !== "-") ecoSubtitleParts.push(`Beklenti: ${item.forecast}`);
                                        if (item.previous && item.previous !== "-") ecoSubtitleParts.push(`Önceki: ${item.previous}`);

                                        return (
                                            <tr
                                                key={item.id || `${item.event}-${idx}`}
                                                className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                                            >
                                                <td className="py-3.5 pl-4 pr-4 whitespace-nowrap font-numbers text-[13px] text-[#0E1E38] dark:text-slate-100">
                                                    <div className="inline-flex items-center gap-2">
                                                        {!isReleased ? (
                                                            <CalendarFavoriteButton
                                                                event={{
                                                                    eventKey: `ECONOMIC:${String(item.id || `${countryCode}-${rawIso || item.dateFormatted || ""}-${item.event || ""}`)}`,
                                                                    type: "ECONOMIC",
                                                                    typeLabel: "Ekonomik Veri",
                                                                    title: `${item.event || "Ekonomik Veri"}`,
                                                                    subtitle: ecoSubtitleParts.join(" · ") || undefined,
                                                                    countryCode,
                                                                    dateStr: item.dateFormatted || rawIso || "Yakında",
                                                                    isoDate: rawIso,
                                                                    timeStr: item.time || undefined,
                                                                    href: isPublic ? "/takvim" : detailHref,
                                                                }}
                                                            />
                                                        ) : (
                                                            <span className="w-7 h-7 shrink-0 inline-block" aria-hidden="true" />
                                                        )}
                                                        <span>
                                                            {item.dateFormatted || "—"} {item.time || ""}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] font-medium text-[#0E1E38] dark:text-slate-200">
                                                    {countryCode}
                                                </td>
                                                <td className="py-3.5 px-4 min-w-[220px] max-w-[380px]">
                                                    {isPublic ? (
                                                        <span className="text-[13px] sm:text-sm font-medium text-[#0E1E38] dark:text-white leading-snug">
                                                            {item.event}
                                                        </span>
                                                    ) : (
                                                        <Link
                                                            href={detailHref}
                                                            className="inline-flex items-center gap-1.5 text-[13px] sm:text-sm text-[#0E1E38] dark:text-white hover:text-[#2563EB] dark:hover:text-[#78B8F5] hover:underline transition-colors group"
                                                        >
                                                            <span className="leading-snug">{item.event}</span>
                                                            <ExternalLink className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                                        </Link>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    <ImportanceDots level={impactLevel} />
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap text-right font-numbers text-[13px] text-slate-600 dark:text-slate-300">
                                                    {item.previous || "—"}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap text-right font-numbers text-[13px] text-[#0E1E38] dark:text-slate-200">
                                                    {item.forecast || "—"}
                                                </td>
                                                <td className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right font-numbers text-[13px]">
                                                    {isReleased ? (
                                                        <span className="font-semibold text-[#0E1E38] dark:text-white">
                                                            {item.actual}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400 dark:text-slate-500">
                                                            {item.actual && item.actual !== "Bekleniyor"
                                                                ? item.actual
                                                                : "-"}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        </div>
                    </div>
                )}

                <CalendarPaginationBar
                    currentPage={currentPage}
                    totalPages={totalPages}
                    totalItems={totalCount}
                    itemsPerPage={itemsPerPage}
                    onPageChange={onPageChange}
                    onItemsPerPageChange={onItemsPerPageChange}
                />
            </div>
        </div>
    );
}
