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
    CalendarSearchInput,
    CalendarSelect,
    EducationalTermInfo,
} from "./CalendarFilterPrimitives";
import {
    CustomDateRange,
    PageSizeOption,
    getIpoPhase,
    getIpoStatusLabel,
    normalizeSymbol,
} from "./calendar-utils";

interface IpoCalendarViewProps {
    items: any[];
    totalCount: number;
    loading: boolean;
    search: string;
    dateFilter: string;
    customDateRange: CustomDateRange | null;
    statusFilter: string;
    priceFilter: string;
    sort: string;
    activeChips: ActiveFilterChip[];
    currentPage: number;
    totalPages: number;
    itemsPerPage: PageSizeOption;
    onBack: () => void;
    onSearchChange: (v: string) => void;
    onDateChange: (preset: string, customRange?: CustomDateRange | null) => void;
    onStatusChange: (v: string) => void;
    onPriceChange: (v: string) => void;
    onSortChange: (v: string) => void;
    onClearAll: () => void;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (size: PageSizeOption) => void;
    isPublic?: boolean;
    bannerTitle?: string;
}

export function IpoCalendarView({
    items,
    totalCount,
    loading,
    search,
    dateFilter,
    customDateRange,
    statusFilter,
    priceFilter,
    sort,
    activeChips,
    currentPage,
    totalPages,
    itemsPerPage,
    onBack,
    onSearchChange,
    onDateChange,
    onStatusChange,
    onPriceChange,
    onSortChange,
    onClearAll,
    onPageChange,
    onItemsPerPageChange,
    isPublic = false,
    bannerTitle,
}: IpoCalendarViewProps) {
    return (
        <div className="w-full min-h-screen bg-white dark:bg-[#02041A]">
            <CalendarHeroBanner
                theme="ipo"
                title={bannerTitle || "Halka Arz Takvimi ve Talep Toplama Rehberi"}
                showBackButton={!isPublic}
                onBack={onBack}
            >
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#0E1E38] dark:text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                        <span>Talep Toplama Aktif</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                        <span>SPK Onaylı / Yaklaşan</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#3730A3] dark:bg-indigo-400" />
                        <span>Talep Toplama Tamamlandı</span>
                    </span>

                    <EducationalTermInfo
                        label="Talep Toplama Süreci Nedir?"
                        explanation="SPK onayı sonrası şirket hisselerinin yatırımcılardan ön talep topladığı resmi tarih aralığıdır. Kesin tarih açıklanmamış taslak başvurular varsayılan sıralamada listenin alt bölümünde yer alır."
                    />
                </div>
            </CalendarHeroBanner>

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
                        ]}
                    />

                    <div className="flex flex-wrap items-center gap-2.5">
                        <CalendarSelect
                            ariaLabel="Durum filtresi"
                            value={statusFilter}
                            onChange={onStatusChange}
                            options={[
                                { value: "all", label: "Tüm Durumlar" },
                                { value: "talep-toplama", label: "Talep Toplama" },
                                { value: "taslak", label: "Taslak" },
                                { value: "basvuru", label: "Başvuru Sürecinde" },
                                { value: "ertelendi", label: "Ertelendi" },
                                { value: "reddedildi", label: "Reddedildi" },
                                { value: "iptal-edildi", label: "İptal Edildi" },
                            ]}
                        />

                        <CalendarSelect
                            ariaLabel="Fiyat aralığı filtresi"
                            value={priceFilter}
                            onChange={onPriceChange}
                            options={[
                                { value: "all", label: "Tüm Fiyatlar" },
                                { value: "0-25", label: "0 – 25 TL" },
                                { value: "25-50", label: "25 – 50 TL" },
                                { value: "50-100", label: "50 – 100 TL" },
                                { value: "100plus", label: "100 TL ve Üzeri" },
                            ]}
                        />

                        <CalendarSelect
                            ariaLabel="Sıralama"
                            value={sort}
                            onChange={onSortChange}
                            options={[
                                { value: "default", label: "Sıralama: Varsayılan" },
                                { value: "date-asc", label: "Sıralama: En Yakın Tarih" },
                                { value: "date-desc", label: "Sıralama: En Uzak Tarih" },
                                { value: "name-asc", label: "Şirket (A–Z)" },
                                { value: "name-desc", label: "Şirket (Z–A)" },
                            ]}
                        />
                    </div>
                </div>

                <CalendarActiveFilterChips chips={activeChips} onClearAll={onClearAll} />

                {(sort === "date-asc" || sort === "date-desc") && (
                    <div className="flex items-start sm:items-center gap-2.5 px-4 py-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900 text-xs text-amber-950 dark:text-amber-200">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
                        <p>
                            <strong>{sort === "date-asc" ? "En Yakın Tarih" : "En Uzak Tarih"}</strong> sıralamasında yalnızca talep toplama tarihleri resmi olarak açıklanmış şirketler listelenir. Taslak başvuruları da görmek için{" "}
                            <button
                                type="button"
                                onClick={() => onSortChange("default")}
                                className="underline font-medium cursor-pointer"
                            >
                                Varsayılan sıralama
                            </button>{" "}
                            moduna geçebilirsiniz.
                        </p>
                    </div>
                )}

                {/* Count + Inline Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm font-medium text-[#0E1E38] dark:text-white">
                        Toplam <span className="font-numbers">{totalCount}</span> Halka Arz Kaydı
                    </p>
                    <CalendarSearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Hisse / Şirket Arama..."
                    />
                </div>

                {/* Clean Editorial Table */}
                {loading ? (
                    <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                        <span>Halka arz takvimi yükleniyor...</span>
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-14 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center gap-2 text-center">
                        <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-[#0E1E38] dark:text-slate-200">
                            Seçili filtrelere uygun halka arz kaydı bulunamadı.
                        </p>
                        <button
                            type="button"
                            onClick={onClearAll}
                            className="mt-1 px-4 py-2 text-xs text-white bg-purple-700 hover:bg-purple-800 rounded-lg transition-colors cursor-pointer"
                        >
                            Filtreleri Temizle
                        </button>
                    </div>
                ) : (
                    <div className="w-full border border-slate-200/80 dark:border-slate-800 rounded-xl bg-white dark:bg-[#050A24] overflow-hidden">
                        {/* Mobile Compact Card View (< md) */}
                        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                            {items.map((item, idx) => {
                                const phase = getIpoPhase(item);
                                const statusLabel = getIpoStatusLabel(item);
                                const cleanSym = normalizeSymbol(item.symbol);
                                const hasLink = Boolean(cleanSym && cleanSym !== "-" && cleanSym.length >= 2);
                                const statusStyle =
                                    phase === "active"
                                        ? { dot: "bg-[#2563EB]", text: "text-[#1D4ED8] dark:text-[#78B8F5] font-semibold" }
                                        : phase === "upcoming"
                                        ? { dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400 font-medium" }
                                        : phase === "completed"
                                        ? { dot: "bg-indigo-600 dark:bg-indigo-400", text: "text-indigo-800 dark:text-indigo-300 font-medium" }
                                        : { dot: "bg-slate-300 dark:bg-slate-600", text: "text-slate-500 dark:text-slate-400 font-normal" };

                                return (
                                    <div key={`m-${cleanSym}-${item.companyName}-${idx}`} className="p-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0 flex-1">
                                                {phase !== "completed" && (
                                                    <CalendarFavoriteButton
                                                        event={{
                                                            eventKey: `IPO:${cleanSym || item.companyName}:${item.dateRange || "draft"}`,
                                                            type: "IPO",
                                                            typeLabel: "Halka Arz",
                                                            title: `${cleanSym && cleanSym !== "-" ? `${cleanSym} · ` : ""}${item.companyName || "Halka Arz"}`,
                                                            subtitle: item.price ? `Fiyat: ${item.price} TL · ${statusLabel}` : statusLabel,
                                                            symbol: hasLink ? cleanSym : undefined,
                                                            dateStr: item.dateRange || "Tarih Bekleniyor",
                                                            href: hasLink ? (isPublic ? `/varlik/${cleanSym}` : `/dashboard/varlik/${cleanSym}`) : "/takvim/halka-arz",
                                                        }}
                                                    />
                                                )}
                                                <StockLogo symbol={item.symbol || ""} className="w-8 h-8 shrink-0" />
                                                <div className="min-w-0">
                                                    {hasLink ? (
                                                        <Link
                                                            href={isPublic ? `/varlik/${cleanSym}` : `/dashboard/varlik/${cleanSym}`}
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
                                            <span className={`inline-flex items-center gap-1.5 text-[11px] shrink-0 ${statusStyle.text}`}>
                                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusStyle.dot}`} aria-hidden="true" />
                                                <span>{statusLabel}</span>
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/70 text-[11px]">
                                            <div className="min-w-0">
                                                <span className="block text-slate-400 text-[10px]">Talep Toplama</span>
                                                <span className="font-numbers text-[#0E1E38] dark:text-slate-200 block truncate">
                                                    {item.dateRange || "Tarih Bekleniyor"}
                                                </span>
                                            </div>
                                            <div className="min-w-0 text-right">
                                                <span className="block text-slate-400 text-[10px]">Halka Arz Fiyatı</span>
                                                <span className="font-numbers font-medium text-[#0E1E38] dark:text-white block truncate">
                                                    {item.price ? `${item.price} TL` : "Belirlenmedi"}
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
                                        <th className="py-3.5 px-4 whitespace-nowrap">Talep Toplama Tarihleri</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Halka Arz Fiyatı</th>
                                        <th className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right">Durum</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                                    {items.map((item, idx) => {
                                        const phase = getIpoPhase(item);
                                        const statusLabel = getIpoStatusLabel(item);
                                        const cleanSym = normalizeSymbol(item.symbol);
                                        const hasLink = Boolean(
                                            cleanSym && cleanSym !== "-" && cleanSym.length >= 2
                                        );

                                        const statusStyle =
                                            phase === "active"
                                                ? { dot: "bg-[#2563EB]", text: "text-[#1D4ED8] dark:text-[#78B8F5] font-semibold" }
                                                : phase === "upcoming"
                                                ? { dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-400 font-medium" }
                                                : phase === "completed"
                                                ? { dot: "bg-indigo-600 dark:bg-indigo-400", text: "text-indigo-800 dark:text-indigo-300 font-medium" }
                                                : { dot: "bg-slate-300 dark:bg-slate-600", text: "text-slate-500 dark:text-slate-400 font-normal" };

                                        return (
                                            <tr
                                                key={`${cleanSym}-${item.companyName}-${idx}`}
                                                className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                                            >
                                                <td className="py-3.5 pl-4 pr-4 min-w-[240px]">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        {phase !== "completed" ? (
                                                            <CalendarFavoriteButton
                                                                event={{
                                                                    eventKey: `IPO:${cleanSym || item.companyName}:${item.dateRange || "draft"}`,
                                                                    type: "IPO",
                                                                    typeLabel: "Halka Arz",
                                                                    title: `${cleanSym && cleanSym !== "-" ? `${cleanSym} · ` : ""}${item.companyName || "Halka Arz"}`,
                                                                    subtitle: item.price ? `Fiyat: ${item.price} TL · ${statusLabel}` : statusLabel,
                                                                    symbol: hasLink ? cleanSym : undefined,
                                                                    dateStr: item.dateRange || "Tarih Bekleniyor",
                                                                    href: hasLink ? (isPublic ? `/varlik/${cleanSym}` : `/dashboard/varlik/${cleanSym}`) : "/takvim/halka-arz",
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
                                                                    href={isPublic ? `/varlik/${cleanSym}` : `/dashboard/varlik/${cleanSym}`}
                                                                    className="font-numbers text-[13px] font-semibold text-[#0E1E38] dark:text-white hover:text-purple-700 dark:hover:text-purple-300 hover:underline block leading-tight"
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
                                                                className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 max-w-[320px]"
                                                                title={item.companyName}
                                                            >
                                                                {item.companyName}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] text-[#0E1E38] dark:text-slate-200">
                                                    {item.dateRange || "Tarih Bekleniyor"}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] font-medium text-[#0E1E38] dark:text-slate-100">
                                                    {item.price ? `${item.price} TL` : "Belirlenmedi"}
                                                </td>
                                                <td className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right">
                                                    <span
                                                        className={`inline-flex items-center justify-end gap-1.5 text-xs ${statusStyle.text}`}
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusStyle.dot}`} aria-hidden="true" />
                                                        <span>{statusLabel}</span>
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
