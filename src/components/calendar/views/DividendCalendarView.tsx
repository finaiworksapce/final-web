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
    getItemYield,
    isDividendDateAnnounced,
    normalizeSymbol,
} from "./calendar-utils";

interface DividendCalendarViewProps {
    items: any[];
    totalCount: number;
    loading: boolean;
    search: string;
    dateFilter: string;
    customDateRange: CustomDateRange | null;
    statusFilter: string;
    yieldFilter: string;
    amountFilter: string;
    portfolioOnly: boolean;
    sort: string;
    activeChips: ActiveFilterChip[];
    currentPage: number;
    totalPages: number;
    itemsPerPage: PageSizeOption;
    onBack: () => void;
    onSearchChange: (v: string) => void;
    onDateChange: (preset: string, customRange?: CustomDateRange | null) => void;
    onStatusChange: (v: string) => void;
    onYieldChange: (v: string) => void;
    onAmountChange: (v: string) => void;
    onPortfolioToggle: () => void;
    onSortChange: (v: string) => void;
    onClearAll: () => void;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (size: PageSizeOption) => void;
    isPublic?: boolean;
    bannerTitle?: string;
}

export function DividendCalendarView({
    items,
    totalCount,
    loading,
    search,
    dateFilter,
    customDateRange,
    statusFilter,
    yieldFilter,
    amountFilter,
    portfolioOnly,
    sort,
    activeChips,
    currentPage,
    totalPages,
    itemsPerPage,
    onBack,
    onSearchChange,
    onDateChange,
    onStatusChange,
    onYieldChange,
    onAmountChange,
    onPortfolioToggle,
    onSortChange,
    onClearAll,
    onPageChange,
    onItemsPerPageChange,
    isPublic = false,
    bannerTitle,
}: DividendCalendarViewProps) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    return (
        <div className="w-full min-h-screen bg-white dark:bg-[#02041A]">
            <CalendarHeroBanner
                theme="dividends"
                title={bannerTitle || "Temettü Takvimi ve Kâr Payı Rehberi"}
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
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                        <span>Ödendi</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onStatusChange(statusFilter === "upcoming" ? "all" : "upcoming")}
                        className={`inline-flex items-center gap-1.5 cursor-pointer ${
                            statusFilter === "upcoming" ? "font-semibold underline" : "hover:opacity-80"
                        }`}
                    >
                        <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                        <span>Yaklaşan</span>
                    </button>

                    <EducationalTermInfo
                        label="Temettü Verimi: Kâr Payı / Hisse Fiyatı"
                        explanation="Temettü verimi, hisse başına ödenen nakit temettünün güncel hisse fiyatına bölünmesiyle hesaplanır. Hakediş tarihinden bir iş günü önce seans kapanışında hisseyi elinde tutan yatırımcılar temettü almaya hak kazanır."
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
                                { value: "upcoming", label: "Yaklaşan" },
                                { value: "completed", label: "Ödendi (Gerçekleşen)" },
                            ]}
                        />

                        <CalendarSelect
                            ariaLabel="Temettü verimi filtresi"
                            value={yieldFilter}
                            onChange={onYieldChange}
                            options={[
                                { value: "all", label: "Tüm Verimler" },
                                { value: "0-2", label: "%0 – %2" },
                                { value: "2-5", label: "%2 – %5" },
                                { value: "5plus", label: "%5 ve Üzeri" },
                            ]}
                        />

                        <CalendarSelect
                            ariaLabel="Net tutar filtresi"
                            value={amountFilter}
                            onChange={onAmountChange}
                            options={[
                                { value: "all", label: "Tüm Tutarlar" },
                                { value: "low", label: "Düşük (< 2 TL)" },
                                { value: "medium", label: "Orta (2 – 10 TL)" },
                                { value: "high", label: "Yüksek (> 10 TL)" },
                            ]}
                        />

                        <CalendarPortfolioToggle
                            active={portfolioOnly}
                            onToggle={onPortfolioToggle}
                            accent="emerald"
                        />

                        <CalendarSelect
                            ariaLabel="Sıralama"
                            value={sort}
                            onChange={onSortChange}
                            options={[
                                { value: "default", label: "Sıralama: Varsayılan" },
                                { value: "date-asc", label: "Sıralama: En Yakın Tarih" },
                                { value: "date-desc", label: "Sıralama: En Uzak Tarih" },
                                { value: "yield-desc", label: "En Yüksek Verim" },
                                { value: "yield-asc", label: "En Düşük Verim" },
                                { value: "amount-desc", label: "En Yüksek Net Tutar" },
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
                            <strong>{sort === "date-asc" ? "En Yakın Tarih" : "En Uzak Tarih"}</strong> sıralamasında kesin dağıtım tarihi henüz açıklanmayan şirketler listelenmez. Tüm kayıtları görmek için{" "}
                            <button
                                type="button"
                                onClick={() => onSortChange("default")}
                                className="underline font-medium cursor-pointer"
                            >
                                Varsayılan sıralama
                            </button>{" "}
                            modunu kullanabilirsiniz.
                        </p>
                    </div>
                )}

                {/* Count (single left) + Inline Search (right) */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm font-medium text-[#0E1E38] dark:text-white">
                        Toplam <span className="font-numbers">{totalCount}</span> Temettü Kaydı
                    </p>
                    <CalendarSearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Hisse Kodu veya Şirket Ara (örn: FROTO)..."
                    />
                </div>

                {/* Clean Editorial Table */}
                {loading ? (
                    <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                        <span>Temettü takvimi yükleniyor...</span>
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-14 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center gap-2 text-center">
                        <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-[#0E1E38] dark:text-slate-200">
                            Seçili filtrelere uygun temettü kaydı bulunamadı.
                        </p>
                        <button
                            type="button"
                            onClick={onClearAll}
                            className="mt-1 px-4 py-2 text-xs text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                        >
                            Filtreleri Temizle
                        </button>
                    </div>
                ) : (
                    <div className="w-full border border-slate-200/80 dark:border-slate-800 rounded-xl bg-white dark:bg-[#050A24] overflow-hidden">
                        {/* Mobile Compact Card View (< md) */}
                        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/80">
                            {items.map((item, idx) => {
                                const isAnnounced = isDividendDateAnnounced(item);
                                const ts = getItemTimestamp(item, "paymentDate");
                                const isPaid = isAnnounced && ts > 0 && ts < todayStart;
                                const cleanSym = normalizeSymbol(item.symbol);
                                const hasLink = Boolean(cleanSym && cleanSym !== "-");
                                const formattedAmount =
                                    item.netAmountFormatted ||
                                    `${
                                        item.netAmountPerShare
                                            ? Number(item.netAmountPerShare).toLocaleString("tr-TR", {
                                                  minimumFractionDigits: 2,
                                                  maximumFractionDigits: 4,
                                              })
                                            : "0,00"
                                    } ₺`;
                                const formattedYield = `%${getItemYield(item).toLocaleString("tr-TR", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                })}`;
                                const statusStyle = isPaid
                                    ? { dot: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-400 font-medium" }
                                    : !isAnnounced
                                    ? { dot: "bg-slate-300 dark:bg-slate-600", text: "text-slate-500 dark:text-slate-400 font-normal" }
                                    : { dot: "bg-[#2563EB]", text: "text-[#1D4ED8] dark:text-[#78B8F5] font-medium" };

                                return (
                                    <div key={`m-${cleanSym}-${item.paymentDate}-${idx}`} className="p-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0 flex-1">
                                                {!isPaid && (
                                                    <CalendarFavoriteButton
                                                        event={{
                                                            eventKey: `DIVIDEND:${cleanSym || item.companyName}:${item.paymentDate || "tbd"}`,
                                                            type: "DIVIDEND",
                                                            typeLabel: "Temettü",
                                                            title: `${cleanSym || item.companyName} Temettü (${formattedAmount})`,
                                                            subtitle: `Verim: ${formattedYield}`,
                                                            symbol: hasLink ? cleanSym : undefined,
                                                            dateStr: isAnnounced ? item.paymentDate : "Tarih Bekleniyor",
                                                            isoDate: ts > 0 ? new Date(ts).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }) : undefined,
                                                            href: hasLink ? (isPublic ? `/varlik/${cleanSym}/temettu` : `/dashboard/varlik/${cleanSym}`) : "/takvim/temettu",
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
                                                <span>{isPaid ? "Ödendi" : !isAnnounced ? "Açıklanmadı" : "Yaklaşan"}</span>
                                            </span>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/70 text-[11px]">
                                            <div className="min-w-0">
                                                <span className="block text-slate-400 text-[10px]">Tarih</span>
                                                <span className="font-numbers text-[#0E1E38] dark:text-slate-200 block truncate">
                                                    {isAnnounced ? item.paymentDate : "Açıklanmadı"}
                                                </span>
                                            </div>
                                            <div className="min-w-0">
                                                <span className="block text-slate-400 text-[10px]">Net Tutar</span>
                                                <span className="font-numbers font-medium text-[#0E1E38] dark:text-white block truncate">
                                                    {formattedAmount}
                                                </span>
                                            </div>
                                            <div className="min-w-0 text-right">
                                                <span className="block text-slate-400 text-[10px]">Verim</span>
                                                <span className="font-numbers font-medium text-emerald-600 dark:text-emerald-400 block truncate">
                                                    {formattedYield}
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
                                        <th className="py-3.5 px-4 whitespace-nowrap">Hakediş / Ödeme Tarihi</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Hisse Başına Net Tutar</th>
                                        <th className="py-3.5 px-4 whitespace-nowrap">Temettü Verimi</th>
                                        <th className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right">Durum</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                                    {items.map((item, idx) => {
                                        const isAnnounced = isDividendDateAnnounced(item);
                                        const ts = getItemTimestamp(item, "paymentDate");
                                        const isPaid = isAnnounced && ts > 0 && ts < todayStart;
                                        const cleanSym = normalizeSymbol(item.symbol);
                                        const hasLink = Boolean(cleanSym && cleanSym !== "-");

                                        const formattedAmount =
                                            item.netAmountFormatted ||
                                            `${
                                                item.netAmountPerShare
                                                    ? Number(item.netAmountPerShare).toLocaleString("tr-TR", {
                                                          minimumFractionDigits: 2,
                                                          maximumFractionDigits: 4,
                                                      })
                                                    : "0,00"
                                            } ₺`;

                                        const formattedYield = `%${getItemYield(item).toLocaleString("tr-TR", {
                                            minimumFractionDigits: 2,
                                            maximumFractionDigits: 2,
                                        })}`;

                                        const statusStyle = isPaid
                                            ? { dot: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-400 font-medium" }
                                            : !isAnnounced
                                            ? { dot: "bg-slate-300 dark:bg-slate-600", text: "text-slate-500 dark:text-slate-400 font-normal" }
                                            : { dot: "bg-[#2563EB]", text: "text-[#1D4ED8] dark:text-[#78B8F5] font-medium" };

                                        return (
                                            <tr
                                                key={`${cleanSym}-${item.paymentDate}-${idx}`}
                                                className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                                            >
                                                <td className="py-3.5 pl-4 pr-4 min-w-[240px]">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        {!isPaid ? (
                                                            <CalendarFavoriteButton
                                                                event={{
                                                                    eventKey: `DIVIDEND:${cleanSym || item.companyName}:${item.paymentDate || "tbd"}`,
                                                                    type: "DIVIDEND",
                                                                    typeLabel: "Temettü",
                                                                    title: `${cleanSym || item.companyName} Temettü (${formattedAmount})`,
                                                                    subtitle: `Verim: ${formattedYield}`,
                                                                    symbol: hasLink ? cleanSym : undefined,
                                                                    dateStr: isAnnounced ? item.paymentDate : "Tarih Bekleniyor",
                                                                    isoDate: ts > 0 ? new Date(ts).toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }) : undefined,
                                                                    href: hasLink ? (isPublic ? `/varlik/${cleanSym}/temettu` : `/dashboard/varlik/${cleanSym}`) : "/takvim/temettu",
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
                                                                    className="font-numbers text-[13px] font-semibold text-[#0E1E38] dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 hover:underline block leading-tight"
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
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px]">
                                                    {isAnnounced ? (
                                                        <span className="text-[#0E1E38] dark:text-slate-200">
                                                            {item.paymentDate}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400 italic">
                                                            Açıklanmadı
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] font-medium text-[#0E1E38] dark:text-slate-100">
                                                    {formattedAmount}
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap font-numbers text-[13px] font-medium text-[#0E1E38] dark:text-slate-100">
                                                    {formattedYield}
                                                </td>
                                                <td className="py-3.5 pl-4 pr-5 whitespace-nowrap text-right">
                                                    <span
                                                        className={`inline-flex items-center justify-end gap-1.5 text-xs ${statusStyle.text}`}
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusStyle.dot}`} aria-hidden="true" />
                                                        <span>
                                                            {isPaid
                                                                ? "Ödendi"
                                                                : !isAnnounced
                                                                ? "Açıklanmadı"
                                                                : "Yaklaşan"}
                                                        </span>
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
