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
    getCapitalPhase,
    getCapitalStatusLabel,
    normalizeSymbol,
} from "./calendar-utils";

interface CapitalIncreaseCalendarViewProps {
    items: any[];
    totalCount: number;
    typeCounts: { bedelsiz: number; bedelli: number; tahsisli: number };
    loading: boolean;
    search: string;
    dateFilter: string;
    customDateRange: CustomDateRange | null;
    typeFilter: string;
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
    onTypeChange: (v: string) => void;
    onStatusChange: (v: string) => void;
    onPortfolioToggle: () => void;
    onSortChange: (v: string) => void;
    onClearAll: () => void;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (size: PageSizeOption) => void;
    isPublic?: boolean;
}

export function CapitalIncreaseCalendarView({
    items,
    totalCount,
    typeCounts,
    loading,
    search,
    dateFilter,
    customDateRange,
    typeFilter,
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
    onTypeChange,
    onStatusChange,
    onPortfolioToggle,
    onSortChange,
    onClearAll,
    onPageChange,
    onItemsPerPageChange,
    isPublic = false,
}: CapitalIncreaseCalendarViewProps) {
    return (
        <div className="w-full min-h-screen bg-white dark:bg-[#02041A]">
            <CalendarHeroBanner
                theme="capital"
                title="Sermaye Artırımı Takvimi ve Başvuru Rehberi"
                showBackButton
                onBack={onBack}
            >
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#0E1E38] dark:text-slate-200">
                    {/* Quick Type Shortcuts */}
                    <button
                        type="button"
                        onClick={() => onTypeChange(typeFilter === "bedelsiz" ? "all" : "bedelsiz")}
                        className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                            typeFilter === "bedelsiz" ? "font-semibold underline" : "hover:opacity-80"
                        }`}
                    >
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-600" />
                        <span>
                            Bedelsiz (<span className="font-numbers">{typeCounts.bedelsiz}</span>)
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onTypeChange(typeFilter === "bedelli" ? "all" : "bedelli")}
                        className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                            typeFilter === "bedelli" ? "font-semibold underline" : "hover:opacity-80"
                        }`}
                    >
                        <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                        <span>
                            Bedelli (<span className="font-numbers">{typeCounts.bedelli}</span>)
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => onTypeChange(typeFilter === "tahsisli" ? "all" : "tahsisli")}
                        className={`inline-flex items-center gap-1.5 cursor-pointer transition-opacity ${
                            typeFilter === "tahsisli" ? "font-semibold underline" : "hover:opacity-80"
                        }`}
                    >
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-600 dark:bg-slate-400" />
                        <span>
                            Tahsisli (<span className="font-numbers">{typeCounts.tahsisli}</span>)
                        </span>
                    </button>

                    <EducationalTermInfo
                        label="Bedelsiz, Bedelli ve Rüçhan Hakkı Nedir?"
                        explanation="Bedelsiz artırımda şirket iç kaynaklarından ek ödeme istemeden yeni pay dağıtır. Bedelli artırımda mevcut ortaklar rüçhan hakkını kullanarak (genellikle 1 TL nominal bedelle) nakit katılım sağlar. Tahsisli artırımda ise yeni paylar belirli nitelikli yatırımcılara tahsis edilir."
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
                            ariaLabel="Sermaye artırımı türü filtresi"
                            value={typeFilter}
                            onChange={onTypeChange}
                            options={[
                                { value: "all", label: "Tüm Türler" },
                                { value: "bedelsiz", label: "Bedelsiz" },
                                { value: "bedelli", label: "Bedelli" },
                                { value: "tahsisli", label: "Tahsisli" },
                            ]}
                        />

                        <CalendarSelect
                            ariaLabel="Durum filtresi"
                            value={statusFilter}
                            onChange={onStatusChange}
                            options={[
                                { value: "all", label: "Tüm Durumlar" },
                                { value: "dated", label: "Tarih Kesinleşenler" },
                                { value: "spk-approved", label: "SPK Onaylılar" },
                                { value: "pending", label: "SPK Onayı Bekleyenler" },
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
                                { value: "default", label: "Sıralama: Aktif & SPK Onaylı Önce" },
                                { value: "date-asc", label: "Sıralama: En Yakın Tarih" },
                                { value: "rate-desc", label: "En Yüksek Oran (%)" },
                                { value: "ykk-desc", label: "YKK Tarihi (En Yeni)" },
                                { value: "name-asc", label: "Şirket (A–Z)" },
                            ]}
                        />
                    </div>
                </div>

                <CalendarActiveFilterChips chips={activeChips} onClearAll={onClearAll} />

                {sort === "date-asc" && (
                    <div className="flex items-start sm:items-center gap-2.5 px-4 py-3 rounded-lg bg-cyan-50/75 dark:bg-cyan-950/30 border border-cyan-200/80 dark:border-cyan-900 text-xs text-[#0E1E38] dark:text-slate-200">
                        <AlertCircle className="w-4 h-4 text-cyan-700 dark:text-cyan-400 shrink-0 mt-0.5 sm:mt-0" />
                        <p>
                            <strong>En Yakın Tarih</strong> sıralamasında yalnızca bölünme/rüçhan kullanım tarihi veya SPK onay tarihi kesinleşmiş şirketler listelenir. Tüm başvuruları görmek için{" "}
                            <button
                                type="button"
                                onClick={() => onSortChange("default")}
                                className="underline font-medium text-cyan-800 dark:text-cyan-300 cursor-pointer"
                            >
                                Aktif & SPK Onaylı Önce
                            </button>{" "}
                            sıralamasını seçebilirsiniz.
                        </p>
                    </div>
                )}

                {/* Count + Inline Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-sm font-medium text-[#0E1E38] dark:text-white">
                        Toplam <span className="font-numbers">{totalCount}</span> Sermaye Artırımı Kaydı
                    </p>
                    <CalendarSearchInput
                        value={search}
                        onChange={onSearchChange}
                        placeholder="Hisse Kodu veya Şirket Ara (örn: BUCIM, KUVVA)..."
                    />
                </div>

                {/* Clean Editorial Table */}
                {loading ? (
                    <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
                        <Loader2 className="w-4 h-4 animate-spin text-cyan-600" />
                        <span>Sermaye artırımı takvimi yükleniyor...</span>
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-14 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center gap-2 text-center">
                        <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                        <p className="text-sm text-[#0E1E38] dark:text-slate-200">
                            Seçili filtrelere uygun sermaye artırımı kaydı bulunamadı.
                        </p>
                        <button
                            type="button"
                            onClick={onClearAll}
                            className="mt-1 px-4 py-2 text-xs text-white bg-cyan-700 hover:bg-cyan-800 rounded-lg transition-colors cursor-pointer"
                        >
                            Filtreleri Temizle
                        </button>
                    </div>
                ) : (
                    <div className="w-full border border-slate-200/80 dark:border-slate-800 rounded-xl bg-white dark:bg-[#050A24] overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                        <th className="py-3.5 pl-5 pr-4">Hisse / Şirket</th>
                                        <th className="py-3.5 px-3 whitespace-nowrap">Tür</th>
                                        <th className="py-3.5 px-3 whitespace-nowrap text-right">Oran (%)</th>
                                        <th className="py-3.5 px-3 whitespace-nowrap text-right">Tutar</th>
                                        <th className="py-3.5 px-3 whitespace-nowrap">Rüçhan</th>
                                        <th className="py-3.5 px-3 whitespace-nowrap">YKK</th>
                                        <th className="py-3.5 px-3 whitespace-nowrap">SPK Onay</th>
                                        <th className="py-3.5 px-3 whitespace-nowrap">Tarih</th>
                                        <th className="py-3.5 pl-3 pr-5 whitespace-nowrap text-right">Durum</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                                    {items.map((item, idx) => {
                                        const cleanSym = normalizeSymbol(item.symbol);
                                        const hasLink = Boolean(cleanSym && cleanSym !== "-");
                                        const phase = getCapitalPhase(item);
                                        const statusLabel = getCapitalStatusLabel(item);

                                        const typeTextClass =
                                            item.type === "bedelsiz"
                                                ? "text-cyan-700 dark:text-cyan-400"
                                                : item.type === "bedelli"
                                                ? "text-[#1D4ED8] dark:text-[#78B8F5]"
                                                : "text-slate-600 dark:text-slate-300";

                                        const statusStyle =
                                            phase === "active"
                                                ? { dot: "bg-cyan-600", text: "text-cyan-700 dark:text-cyan-400 font-semibold" }
                                                : phase === "upcoming"
                                                ? { dot: "bg-cyan-500", text: "text-cyan-800 dark:text-cyan-300 font-medium" }
                                                : phase === "spk-approved"
                                                ? { dot: "bg-emerald-600", text: "text-emerald-700 dark:text-emerald-400 font-medium" }
                                                : phase === "completed"
                                                ? { dot: "bg-slate-400", text: "text-slate-500 dark:text-slate-400 font-normal" }
                                                : { dot: "bg-slate-300 dark:bg-slate-600", text: "text-slate-500 dark:text-slate-400 font-normal" };

                                        return (
                                            <tr
                                                key={item.id || `${cleanSym}-${item.type}-${idx}`}
                                                className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                                            >
                                                <td className="py-3.5 pl-4 pr-4 min-w-[240px]">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        {phase !== "completed" ? (
                                                            <CalendarFavoriteButton
                                                                event={{
                                                                    eventKey: `CAPITAL:${item.id || `${cleanSym || item.companyName}-${item.type || "cap"}-${item.splitDate || item.spkDate || "tbd"}`}`,
                                                                    type: "CAPITAL",
                                                                    typeLabel: "Sermaye Artırımı",
                                                                    title: `${cleanSym || item.companyName} ${item.typeLabel || "Sermaye Artırımı"} (${item.rateFormatted || ""})`.trim(),
                                                                    subtitle: statusLabel || undefined,
                                                                    symbol: hasLink ? cleanSym : undefined,
                                                                    dateStr: item.splitDate || item.spkDate || "SPK Sürecinde",
                                                                    href: hasLink ? (isPublic ? `/varlik/${cleanSym}` : `/dashboard/varlik/${cleanSym}`) : "/takvim/sermaye-artirimi",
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
                                                                    className="font-numbers text-[13px] font-semibold text-[#0E1E38] dark:text-white hover:text-cyan-700 dark:hover:text-cyan-300 hover:underline block leading-tight"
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
                                                                className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 max-w-[260px]"
                                                                title={item.companyName}
                                                            >
                                                                {item.companyName}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap">
                                                    <span className={`text-[13px] font-medium ${typeTextClass}`}>
                                                        {item.typeLabel}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap text-right font-numbers text-[13px] font-semibold text-[#0E1E38] dark:text-white">
                                                    {item.rateFormatted}
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap text-right font-numbers text-[13px] text-slate-700 dark:text-slate-200">
                                                    {item.amountFormatted}
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap font-numbers text-[13px] text-slate-600 dark:text-slate-300">
                                                    {item.rightsPrice || "—"}
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap font-numbers text-[13px] text-slate-600 dark:text-slate-300">
                                                    {item.ykkDate || "—"}
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap font-numbers text-[13px]">
                                                    {item.isSpkApproved && item.spkApprovalDate !== "Bekleniyor" ? (
                                                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                                            {item.spkApprovalDate}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400 italic">
                                                            Bekleniyor
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-3 whitespace-nowrap font-numbers text-[13px]">
                                                    {item.startDate ? (
                                                        <span className="font-medium text-[#0E1E38] dark:text-slate-100">
                                                            {item.dateText}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400 italic">
                                                            Açıklanmadı
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 pl-3 pr-5 whitespace-nowrap text-right">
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
