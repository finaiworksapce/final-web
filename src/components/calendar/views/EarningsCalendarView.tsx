"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, Clock, Loader2 } from "lucide-react";
import StockLogo from "@/components/StockLogo";
import { CalendarFavoriteButton } from "@/components/watchlist/CalendarFavoriteButton";
import { CalendarHeroBanner } from "./CalendarHeroBanner";
import { CalendarPaginationBar } from "./CalendarPaginationBar";
import {
    ActiveFilterChip,
    CalendarActiveFilterChips,
    CalendarDateSelector,
    CalendarPortfolioToggle,
    CalendarSearchInput,
    CalendarSelect,
    EducationalTermInfo,
} from "./CalendarFilterPrimitives";
import {
    CustomDateRange,
    PageSizeOption,
    getItemTimestamp,
    normalizeSymbol,
} from "./calendar-utils";

interface EarningsCalendarViewProps {
    items: any[];
    totalCount: number;
    loading: boolean;
    search: string;
    dateFilter: string;
    customDateRange: CustomDateRange | null;
    periodFilter: string;
    statusFilter: string;
    portfolioOnly: boolean;
    sort: string;
    activeChips: ActiveFilterChip[];
    currentPage: number;
    totalPages: number;
    itemsPerPage: PageSizeOption;
    onBack: () => void;
    onSearchChange: (v: string) => void;
    onDateChange: (preset: string, customRange?: CustomDateRange | null) => void;
    onPeriodChange: (v: string) => void;
    onStatusChange: (v: string) => void;
    onPortfolioToggle: () => void;
    onSortChange: (v: string) => void;
    onClearAll: () => void;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (size: PageSizeOption) => void;
    isPublic?: boolean;
    bannerTitle?: string;
    hideBanner?: boolean;
}

export function EarningsCalendarView({
    items,
    totalCount,
    loading,
    search,
    dateFilter,
    customDateRange,
    periodFilter,
    statusFilter,
    portfolioOnly,
    sort,
    activeChips,
    currentPage,
    totalPages,
    itemsPerPage,
    onBack,
    onSearchChange,
    onDateChange,
    onPeriodChange,
    onStatusChange,
    onPortfolioToggle,
    onSortChange,
    onClearAll,
    onPageChange,
    onItemsPerPageChange,
    isPublic = false,
    bannerTitle,
    hideBanner = false,
}: EarningsCalendarViewProps) {
    return (
        <div className="w-full min-h-screen bg-white dark:bg-[#02041A]">
            {!hideBanner && (
            <CalendarHeroBanner
                theme="earnings"
                title={bannerTitle || "Bilanço Takvimi ve Finansal Sonuç Rehberi"}
                showBackButton={!isPublic}
                onBack={onBack}
            >
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#0E1E38] dark:text-slate-200">
                    <button
                        type="button"
                        onClick={() => onStatusChange(statusFilter === "completed" ? "all" : "completed")}
                        className={`inline-flex items-center gap-1.5 cursor-pointer ${
                            statusFilter === "completed" ? "font-semibold underline" : "hover:opacity-80"
                        }`}
                    >
                        <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                        <span>Açıklandı</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onStatusChange(statusFilter === "upcoming" ? "all" : "upcoming")}
                        className={`inline-flex items-center gap-1.5 cursor-pointer ${
                            statusFilter === "upcoming" ? "font-semibold underline" : "hover:opacity-80"
                        }`}
                    >
                        <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                        <span>Yaklaşan / Açıklanacak</span>
                    </button>

                    <EducationalTermInfo
                        label="Bilanço Dönemi (1Ç–4Ç) Ne İfade Eder?"
                        explanation="BIST şirketleri finansal tablolarını yılda dört çeyrek (1Ç, 2Ç, 3Ç, 4Ç) olarak KAP üzerinden yayımlar. Satır içi şirket koduna tıklayarak şirketin detaylı bilanço ve oran analizine geçebilirsiniz."
                    />
                </div>
            </CalendarHeroBanner>
            )}

            <div className="w-full px-4 sm:px-6 lg:px-10 py-6 space-y-5">
                {/* Filter Bar */}
                <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
                    <CalendarDateSelector
                        value={dateFilter}
                        customRange={customDateRange}
                        onChange={onDateChange}
                        options={[
                            { value: "all", label: "Tüm Tarihler (Tüm Dönem)" },
                            { value: "today", label: "Bugün" },
                            { value: "this-week", label: "Bu Hafta" },
                            { value: "this-month", label: "Bu Ay" },
                            { value: "next-3-months", label: "Önümüzdeki 3 Ay" },
                        ]}
                    />

                    <div className="flex flex-wrap items-center gap-2.5">
                        <CalendarSelect
                            ariaLabel="Dönem filtresi"
                            value={periodFilter}
                            onChange={onPeriodChange}
                            options={[
                                { value: "all", label: "Tüm Dönemler" },
                                { value: "1q", label: "1. Çeyrek (1Ç)" },
                                { value: "2q", label: "2. Çeyrek (2Ç)" },
                                { value: "3q", label: "3. Çeyrek (3Ç)" },
                                { value: "4q", label: "4. Çeyrek (Yıllık)" },
                            ]}
                        />

                        <CalendarSelect
                            ariaLabel="Durum filtresi"
                            value={statusFilter}
                            onChange={onStatusChange}
                            options={[
                                { value: "all", label: "Tüm Durumlar" },
                                { value: "upcoming", label: "Yaklaşan" },
                                { value: "completed", label: "Açıklanan" },
                            ]}
                        />

                        <CalendarPortfolioToggle
                            active={portfolioOnly}
                            onToggle={onPortfolioToggle}
                            accent="blue"
                        />

                        <CalendarSelect
                            ariaLabel="Sıralama"
                            value={sort}
                            onChange={onSortChange}
                            options={[
                                { value: "date-asc", label: "Sıralama: En Yakın Tarih (Yaklaşanlar)" },
                                { value: "default", label: "Sıralama: Varsayılan (Tümü)" },
                                { value: "date-desc", label: "Sıralama: En Uzak Tarih" },
                                { value: "name-asc", label: "Şirket (A–Z)" },
                                { value: "name-desc", label: "Şirket (Z–A)" },
                            ]}
                        />
                    </div>
                </div>

                <CalendarActiveFilterChips chips={activeChips} onClearAll={onClearAll} />

                {sort === "date-asc" && statusFilter !== "completed" && (
                    <div className="flex items-start sm:items-center gap-2.5 px-4 py-3 rounded-lg bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900 text-xs text-[#0E1E38] dark:text-slate-200">
                        <AlertCircle className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5 sm:mt-0" />
                        <p>
                            <strong>En Yakın Tarih</strong> sıralamasında yalnızca henüz açıklanmamış (yaklaşan) bilançolar en yakın tarihten başlayarak listelenir. Açıklanan geçmiş bilançoları da görmek için{" "}
                            <button
                                type="button"
                                onClick={() => onSortChange("default")}
                                className="underline font-medium text-[#1D4ED8] dark:text-[#78B8F5] cursor-pointer"
                            >
                                Varsayılan (Tümü)
                            </button>{" "}
                            sıralamasını seçebilirsiniz.
                        </p>
                    </div>
                )}

                {/* Count + Inline Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm font-medium text-[#0E1E38] dark:text-white">
                        Toplam <span className="font-numbers">{totalCount}</span> Bilanço Kaydı
                    </p>
                    <CalendarSearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Hisse Kodu veya Şirket Ara (örn: THYAO)..."
                    />
                </div>

                {/* Clean Editorial Table */}
                {loading ? (
                    <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                        <span>Bilanço takvimi yükleniyor...</span>
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-14 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center gap-2 text-center">
                        <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-[#0E1E38] dark:text-slate-200">
                            Seçili filtrelere uygun bilanço kaydı bulunamadı.
                        </p>
                        <button
                            type="button"
                            onClick={onClearAll}
                            className="mt-1 px-4 py-2 text-xs text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
                        >
                            Filtreleri Temizle
                        </button>
                    </div>
                ) : (
                    <div className="w-full border border-slate-200/80 dark:border-slate-800 rounded-xl bg-white dark:bg-[#050A24] overflow-hidden">
                        {/* Mobile Compact Card View (< md) */}
                        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                            {items.map((item, idx) => {
                                const now = new Date();
                                const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                                const ts = getItemTimestamp(item, "earningsDate");
                                const isAnnounced = ts > 0 ? ts < todayStart : item.daysLeft !== undefined && item.daysLeft < 0;
                                const isToday = ts > 0 && ts >= todayStart && ts < todayStart + 24 * 60 * 60 * 1000;
                                const cleanSym = normalizeSymbol(item.symbol);
                                const hasLink = Boolean(cleanSym && cleanSym !== "-");

                                return (
                                    <div key={`m-${cleanSym}-${item.earningsDate}-${idx}`} className="p-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0 flex-1">
                                                {!isAnnounced && (
                                                    <CalendarFavoriteButton
                                                        event={{
                                                            eventKey: `EARNINGS:${cleanSym || item.companyName}:${item.period || "p"}:${item.earningsDate || "tbd"}`,
                                                            type: "EARNINGS",
                                                            typeLabel: "Bilanço",
                                                            title: `${cleanSym || item.companyName} ${item.period || ""} Bilanço`.trim(),
                                                            subtitle: item.companyName || undefined,
                                                            symbol: hasLink ? cleanSym : undefined,
                                                            dateStr: item.earningsDate || "Yakında",
                                                            isoDate: ts > 0 ? new Date(ts).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }) : undefined,
                                                            href: hasLink ? (isPublic ? `/varlik/${cleanSym}/bilanco` : `/dashboard/varlik/${cleanSym}`) : "/takvim/bilanco",
                                                        }}
                                                    />
                                                )}
                                                <StockLogo symbol={item.symbol || ""} className="w-8 h-8 shrink-0" />
                                                <div className="min-w-0">
                                                    {hasLink ? (
                                                        <Link
                                                            href={isPublic ? `/varlik/${cleanSym}/bilanco` : `/dashboard/varlik/${cleanSym}`}
                                                            className="font-numbers text-xs font-semibold text-[#0E1E38] dark:text-white block truncate"
                                                        >
                                                            {cleanSym}
                                                        </Link>
                                                    ) : (
                                                        <span className="font-numbers text-xs font-semibold text-[#0E1E38] dark:text-white block truncate">
                                                            {item.symbol || "-"}
                                                        </span>
                                                    )}
                                                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
                                                        {item.companyName}
                                                    </span>
                                                </div>
                                            </div>
                                            <span
                                                className={`inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0 ${
                                                    isAnnounced
                                                        ? "text-[#1D4ED8] dark:text-[#78B8F5]"
                                                        : "text-teal-700 dark:text-teal-400"
                                                }`}
                                            >
                                                <span
                                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                        isAnnounced ? "bg-[#2563EB]" : "bg-teal-600"
                                                    }`}
                                                    aria-hidden="true"
                                                />
                                                <span>{isAnnounced ? "Açıklandı" : "Bekleniyor"}</span>
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/70 text-[11px]">
                                            <div className="min-w-0">
                                                <span className="block text-slate-400 text-[10px]">Dönem</span>
                                                <span className="font-numbers text-[#0E1E38] dark:text-slate-200 block truncate">
                                                    {item.period || "2026/3Ç"}
                                                </span>
                                            </div>
                                            <div className="min-w-0">
                                                <span className="block text-slate-400 text-[10px]">Tarih</span>
                                                <span className="font-numbers text-slate-700 dark:text-slate-300 block truncate">
                                                    {item.earningsDate || "Belirtilmedi"}
                                                </span>
                                            </div>
                                            <div className="min-w-0 text-right">
                                                <span className="block text-slate-400 text-[10px]">Kalan Süre</span>
                                                <span className="font-numbers text-slate-600 dark:text-slate-400 block truncate">
                                                    {isToday ? "Bugün" : item.daysLeft !== undefined && item.daysLeft > 0 ? `${item.daysLeft} gün` : isAnnounced ? "Açıklandı" : "Yakında"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        <th className="py-3.5 pl-5 pr-4">Hisse / Şirket</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Bilanço Dönemi</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Açıklama Tarihi</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Kalan Süre</th>
                                        <th className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right">Durum</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                                    {items.map((item, idx) => {
                                        const now = new Date();
                                        const todayStart = new Date(
                                            now.getFullYear(),
                                            now.getMonth(),
                                            now.getDate()
                                        ).getTime();
                                        const ts = getItemTimestamp(item, "earningsDate");
                                        const isAnnounced =
                                            ts > 0
                                                ? ts < todayStart
                                                : item.daysLeft !== undefined && item.daysLeft < 0;
                                        const isToday =
                                            ts > 0 &&
                                            ts >= todayStart &&
                                            ts < todayStart + 24 * 60 * 60 * 1000;
                                        const cleanSym = normalizeSymbol(item.symbol);
                                        const hasLink = Boolean(cleanSym && cleanSym !== "-");

                                        return (
                                            <tr
                                                key={`${cleanSym}-${item.earningsDate}-${idx}`}
                                                className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                                            >
                                                <td className="py-3.5 pl-4 pr-4 min-w-[240px]">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        {!isAnnounced ? (
                                                            <CalendarFavoriteButton
                                                                event={{
                                                                    eventKey: `EARNINGS:${cleanSym || item.companyName}:${item.period || "p"}:${item.earningsDate || "tbd"}`,
                                                                    type: "EARNINGS",
                                                                    typeLabel: "Bilanço",
                                                                    title: `${cleanSym || item.companyName} ${item.period || ""} Bilanço`.trim(),
                                                                    subtitle: item.companyName || undefined,
                                                                    symbol: hasLink ? cleanSym : undefined,
                                                                    dateStr: item.earningsDate || "Yakında",
                                                                    isoDate: ts > 0 ? new Date(ts).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }) : undefined,
                                                                    href: hasLink ? (isPublic ? `/varlik/${cleanSym}/bilanco` : `/dashboard/varlik/${cleanSym}`) : "/takvim/bilanco",
                                                                }}
                                                            />
                                                        ) : (
                                                            <span className="w-7 h-7 shrink-0 inline-block" aria-hidden="true" />
                                                        )}
                                                        <StockLogo
                                                            symbol={item.symbol || ""}
                                                            className="w-8 h-8 shrink-0"
                                                        />
                                                        <div className="min-w-0">
                                                            {hasLink ? (
                                                                <Link
                                                                    href={isPublic ? `/varlik/${cleanSym}/bilanco` : `/dashboard/varlik/${cleanSym}`}
                                                                    className="font-numbers text-[13px] font-semibold text-[#0E1E38] dark:text-white hover:text-[#2563EB] dark:hover:text-[#78B8F5] hover:underline block leading-tight"
                                                                    title={`${cleanSym} Şirket Detayına Git`}
                                                                >
                                                                    {cleanSym}
                                                                </Link>
                                                            ) : (
                                                                <span className="font-numbers text-[13px] font-semibold text-[#0E1E38] dark:text-white block leading-tight">
                                                                    {item.symbol || "-"}
                                                                </span>
                                                            )}
                                                            <span
                                                                className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 max-w-[300px]"
                                                                title={item.companyName}
                                                            >
                                                                {item.companyName}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] text-[#0E1E38] dark:text-slate-200">
                                                    {item.period || "2026/3Ç"}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] text-slate-700 dark:text-slate-300">
                                                    {item.earningsDate || "Belirtilmedi"}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] text-slate-600 dark:text-slate-400">
                                                    {isToday
                                                        ? "Bugün"
                                                        : item.daysLeft !== undefined && item.daysLeft > 0
                                                        ? `${item.daysLeft} gün kaldı`
                                                        : isAnnounced
                                                        ? "Açıklandı"
                                                        : "Yakında"}
                                                </td>
                                                <td className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right">
                                                    <span
                                                        className={`inline-flex items-center justify-end gap-1.5 text-xs font-medium ${
                                                            isAnnounced
                                                                ? "text-[#1D4ED8] dark:text-[#78B8F5]"
                                                                : "text-teal-700 dark:text-teal-400"
                                                        }`}
                                                    >
                                                        <span
                                                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                                                isAnnounced ? "bg-[#2563EB]" : "bg-teal-600"
                                                            }`}
                                                            aria-hidden="true"
                                                        />
                                                        <span>{isAnnounced ? "Açıklandı" : "Bekleniyor"}</span>
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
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
