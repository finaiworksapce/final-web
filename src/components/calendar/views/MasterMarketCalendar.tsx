"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
    ChevronLeft,
    ChevronRight,
    ListFilter,
    ArrowUpRight,
    ArrowRight,
    Building2,
    Coins,
    TrendingUp,
    Globe2,
    Clock,
    Loader2,
} from "lucide-react";
import { CalendarHeroBanner } from "./CalendarHeroBanner";
import {
    CalendarTab,
    getIpoPhase,
    getItemTimestamp,
    isDividendDateAnnounced,
    isDividendDateMatch,
    isEarningsDateMatch,
    isEconomicDateMatch,
    isEconomicEventReleased,
    isIpoDateMatch,
    normalizeSymbol,
    getIpoStatusLabel,
    formatEconomicCountryCode,
    toTrDate,
} from "./calendar-utils";

interface MasterMarketCalendarProps {
    earnings: any[];
    dividends: any[];
    ipos: any[];
    economicEvents: any[];
    portfolioSymbols: Set<string>;
    loading: boolean;
    viewDate: Date;
    selectedDate: Date;
    isPrevMonthDisabled: boolean;
    isNextMonthDisabled: boolean;
    onSelectDate: (date: Date) => void;
    onChangeViewDate: (date: Date) => void;
    onPrevMonth: () => void;
    onNextMonth: () => void;
    onToday: () => void;
    onSelectCategory: (tab: CalendarTab) => void;
}

interface DaySummaryLine {
    category: "earnings" | "dividends" | "ipo" | "economic";
    barColor: string;
    textColor: string;
    text: string;
    count: number;
}

interface DetailedDayItem {
    category: "earnings" | "dividends" | "ipo" | "economic";
    categoryLabel: string;
    barColor: string;
    badgeClass: string;
    time?: string;
    symbol: string;
    title: string;
    meta: string;
    href?: string;
}

const WEEKDAYS = [
    "Pazartesi",
    "Salı",
    "Çarşamba",
    "Perşembe",
    "Cuma",
    "Cumartesi",
    "Pazar",
];

function isSameDay(a: Date, b: Date): boolean {
    return (
        a.getDate() === b.getDate() &&
        a.getMonth() === b.getMonth() &&
        a.getFullYear() === b.getFullYear()
    );
}

export function MasterMarketCalendar({
    earnings,
    dividends,
    ipos,
    economicEvents,
    portfolioSymbols,
    loading,
    viewDate,
    selectedDate,
    isPrevMonthDisabled,
    isNextMonthDisabled,
    onSelectDate,
    onChangeViewDate,
    onPrevMonth,
    onNextMonth,
    onToday,
    onSelectCategory,
}: MasterMarketCalendarProps) {
    const [viewMode, setViewMode] = useState<"monthly" | "weekly">("monthly");
    const [portfolioOnly, setPortfolioOnly] = useState(false);

    const today = useMemo(() => new Date(), []);

    // Filter datasets when Portföyümdekiler toggle is active
    const visibleEarnings = useMemo(() => {
        if (!portfolioOnly) return earnings;
        return earnings.filter((e) => portfolioSymbols.has(normalizeSymbol(e.symbol)));
    }, [earnings, portfolioOnly, portfolioSymbols]);

    const visibleDividends = useMemo(() => {
        if (!portfolioOnly) return dividends;
        return dividends.filter((d) => portfolioSymbols.has(normalizeSymbol(d.symbol)));
    }, [dividends, portfolioOnly, portfolioSymbols]);

    const visibleIpos = useMemo(() => {
        if (!portfolioOnly) return ipos;
        return ipos.filter((i) => portfolioSymbols.has(normalizeSymbol(i.symbol)));
    }, [ipos, portfolioOnly, portfolioSymbols]);

    const visibleEconomic = useMemo(() => {
        if (portfolioOnly) return [];
        // Keep consistent with economic view country filter (exclude CN/JP/DE)
        return economicEvents.filter((item) => {
            const c = (item.country || item.currency || "").toLowerCase();
            if (
                c.includes("cn") ||
                c.includes("cny") ||
                c.includes("çin") ||
                c.includes("jp") ||
                c.includes("jpy") ||
                c.includes("japonya") ||
                c.includes("de") ||
                c.includes("almanya")
            ) {
                return false;
            }
            return true;
        });
    }, [economicEvents, portfolioOnly]);

    // Monthly 7-column grid (Monday first)
    const monthGrid = useMemo(() => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const firstDayOfMonth = new Date(year, month, 1);
        const lastDayOfMonth = new Date(year, month + 1, 0);

        let firstDayIndex = firstDayOfMonth.getDay() - 1;
        if (firstDayIndex === -1) firstDayIndex = 6;

        const daysInMonth = lastDayOfMonth.getDate();
        const cells: { date: Date; isCurrentMonth: boolean; dayNum: number }[] = [];

        const prevMonthLastDay = new Date(year, month, 0).getDate();
        for (let i = firstDayIndex - 1; i >= 0; i--) {
            cells.push({
                date: new Date(year, month - 1, prevMonthLastDay - i),
                isCurrentMonth: false,
                dayNum: prevMonthLastDay - i,
            });
        }

        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({
                date: new Date(year, month, d),
                isCurrentMonth: true,
                dayNum: d,
            });
        }

        const totalCells = cells.length <= 35 ? 35 : 42;
        const remaining = totalCells - cells.length;
        for (let i = 1; i <= remaining; i++) {
            cells.push({
                date: new Date(year, month + 1, i),
                isCurrentMonth: false,
                dayNum: i,
            });
        }

        return cells;
    }, [viewDate]);

    // Weekly 7-day range (Monday -> Sunday containing selectedDate)
    const weekDays = useMemo(() => {
        const ref = selectedDate;
        const dow = ref.getDay();
        const diffMon = dow === 0 ? -6 : 1 - dow;
        const monday = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + diffMon);
        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
            return d;
        });
    }, [selectedDate]);

    // Build compact cell preview lines matching Mockup 1
    const getCellSummaryLines = (cellDate: Date): DaySummaryLine[] => {
        const lines: DaySummaryLine[] = [];

        const dayEco = visibleEconomic.filter((ev) => isEconomicDateMatch(ev, cellDate));
        if (dayEco.length > 0) {
            const firstEvent = dayEco[0].event || "Ekonomik Veri";
            lines.push({
                category: "economic",
                barColor: "bg-amber-400",
                textColor: "text-slate-700 dark:text-slate-200",
                text: dayEco.length === 1 ? firstEvent : `${firstEvent} (+${dayEco.length - 1})`,
                count: dayEco.length,
            });
        }

        const dayDiv = visibleDividends.filter((d) => isDividendDateMatch(d, cellDate));
        if (dayDiv.length > 0) {
            const symbols = dayDiv.map((d) => normalizeSymbol(d.symbol)).filter(Boolean);
            const text =
                symbols.length === 1
                    ? `${symbols[0]} temettü`
                    : symbols.length <= 3
                    ? symbols.join(", ")
                    : `${symbols.slice(0, 2).join(", ")} +${symbols.length - 2}`;
            lines.push({
                category: "dividends",
                barColor: "bg-emerald-500",
                textColor: "text-slate-800 dark:text-slate-100",
                text,
                count: dayDiv.length,
            });
        }

        const dayEarn = visibleEarnings.filter((e) => isEarningsDateMatch(e, cellDate));
        if (dayEarn.length > 0) {
            const symbols = dayEarn.map((e) => normalizeSymbol(e.symbol)).filter(Boolean);
            const text =
                symbols.length === 1
                    ? `${symbols[0]} bilanço`
                    : symbols.length <= 3
                    ? symbols.join(", ")
                    : `${symbols.slice(0, 2).join(", ")} +${symbols.length - 2}`;
            lines.push({
                category: "earnings",
                barColor: "bg-[#2563EB]",
                textColor: "text-slate-800 dark:text-slate-100",
                text,
                count: dayEarn.length,
            });
        }

        const dayIpo = visibleIpos.filter((i) => isIpoDateMatch(i, cellDate));
        if (dayIpo.length > 0) {
            const labels = dayIpo
                .map((i) => {
                    const sym = normalizeSymbol(i.symbol);
                    return sym && sym !== "-" ? sym : (i.companyName || "Halka Arz").split(" ")[0];
                })
                .filter(Boolean);
            const text =
                labels.length === 1
                    ? `${labels[0]} halka arz`
                    : labels.length <= 3
                    ? labels.join(", ")
                    : `${labels.slice(0, 2).join(", ")} +${labels.length - 2}`;
            lines.push({
                category: "ipo",
                barColor: "bg-purple-600",
                textColor: "text-slate-800 dark:text-slate-100",
                text,
                count: dayIpo.length,
            });
        }

        return lines;
    };

    // Detailed items for any given day (used in Day Detail strip & Weekly View)
    const getDayDetailedItems = (targetDate: Date): DetailedDayItem[] => {
        const items: DetailedDayItem[] = [];

        visibleEconomic.forEach((ev) => {
            if (isEconomicDateMatch(ev, targetDate)) {
                items.push({
                    category: "economic",
                    categoryLabel: "Ekonomik Veri",
                    barColor: "bg-amber-400",
                    badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
                    time: ev.time || "",
                    symbol: formatEconomicCountryCode(ev.country, ev.currency),
                    title: ev.event || "Makroekonomik Veri",
                    meta: `Önceki: ${ev.previous || "—"} · Beklenti: ${ev.forecast || "—"}`,
                    href: `/dashboard/economic-calendar/${encodeURIComponent(ev.id || ev.event)}`,
                });
            }
        });

        visibleDividends.forEach((d) => {
            if (isDividendDateMatch(d, targetDate)) {
                const sym = normalizeSymbol(d.symbol);
                items.push({
                    category: "dividends",
                    categoryLabel: "Temettü",
                    barColor: "bg-emerald-500",
                    badgeClass: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
                    symbol: sym || "-",
                    title: d.companyName || sym,
                    meta: `${d.netAmountFormatted || "-"} · Verim: %${Number(d.yieldPercent || 0).toFixed(2)}`,
                    href: sym && sym !== "-" ? `/dashboard/varlik/${sym}` : undefined,
                });
            }
        });

        visibleEarnings.forEach((e) => {
            if (isEarningsDateMatch(e, targetDate)) {
                const sym = normalizeSymbol(e.symbol);
                items.push({
                    category: "earnings",
                    categoryLabel: "Bilanço",
                    barColor: "bg-[#2563EB]",
                    badgeClass: "bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300",
                    symbol: sym || "-",
                    title: e.companyName || sym,
                    meta: `${e.period || "Dönem"} Finansal Sonuçları`,
                    href: sym && sym !== "-" ? `/dashboard/varlik/${sym}` : undefined,
                });
            }
        });

        visibleIpos.forEach((ipo) => {
            if (isIpoDateMatch(ipo, targetDate)) {
                const sym = normalizeSymbol(ipo.symbol);
                items.push({
                    category: "ipo",
                    categoryLabel: "Halka Arz",
                    barColor: "bg-purple-600",
                    badgeClass: "bg-purple-50 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300",
                    symbol: sym && sym !== "-" ? sym : "IPO",
                    title: ipo.companyName || sym,
                    meta: `${ipo.dateRange || "Talep Toplama"} · ${getIpoStatusLabel(ipo)}`,
                    href: sym && sym !== "-" && sym.length >= 2 ? `/dashboard/varlik/${sym}` : undefined,
                });
            }
        });

        return items;
    };

    const selectedDayItems = useMemo(
        () => getDayDetailedItems(selectedDate),
        [selectedDate, visibleEconomic, visibleDividends, visibleEarnings, visibleIpos]
    );

    const handlePrevPeriod = () => {
        if (viewMode === "monthly") {
            onPrevMonth();
        } else {
            const prev = new Date(selectedDate);
            prev.setDate(prev.getDate() - 7);
            onSelectDate(prev);
            onChangeViewDate(new Date(prev.getFullYear(), prev.getMonth(), 1));
        }
    };

    const handleNextPeriod = () => {
        if (viewMode === "monthly") {
            onNextMonth();
        } else {
            const next = new Date(selectedDate);
            next.setDate(next.getDate() + 7);
            onSelectDate(next);
            onChangeViewDate(new Date(next.getFullYear(), next.getMonth(), 1));
        }
    };

    const periodLabel = useMemo(() => {
        if (viewMode === "monthly") {
            return viewDate.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
        }
        return `${toTrDate(weekDays[0])} – ${toTrDate(weekDays[6])}`;
    }, [viewMode, viewDate, weekDays]);

    const formattedSelectedDay = selectedDate.toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        weekday: "long",
    });

    // Live real summary counts for the 4-way navigation strip (computed from existing live data)
    const navStats = useMemo(() => {
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

        const upcomingEarnings = earnings.filter((e) => {
            const ts = getItemTimestamp(e, "earningsDate");
            return ts > 0 ? ts >= todayStart : (e.daysLeft ?? -1) >= 0;
        }).length;

        const upcomingDividends = dividends.filter((d) => {
            if (!isDividendDateAnnounced(d)) return false;
            return getItemTimestamp(d, "paymentDate") >= todayStart;
        }).length;

        const activeOrUpcomingIpos = ipos.filter((i) => {
            const phase = getIpoPhase(i);
            return phase === "active" || phase === "upcoming";
        }).length;

        const pendingEconomic = visibleEconomic.filter((ev) => !isEconomicEventReleased(ev)).length;

        return {
            earningsMeta:
                upcomingEarnings > 0
                    ? `${upcomingEarnings} yaklaşan`
                    : `${earnings.length} kayıt`,
            dividendsMeta:
                upcomingDividends > 0
                    ? `${upcomingDividends} yaklaşan`
                    : `${dividends.length} kayıt`,
            iposMeta:
                activeOrUpcomingIpos > 0
                    ? `${activeOrUpcomingIpos} aktif / yaklaşan`
                    : `${ipos.length} kayıt`,
            economicMeta:
                pendingEconomic > 0
                    ? `${pendingEconomic} beklenen`
                    : `${visibleEconomic.length} kayıt`,
        };
    }, [earnings, dividends, ipos, visibleEconomic]);

    const categoryGateways: {
        id: CalendarTab;
        title: string;
        descriptor: string;
        stat: string;
        accentBar: string;
        iconBg: string;
        hoverBorder: string;
        icon: React.ElementType;
    }[] = [
        {
            id: "earnings",
            title: "Bilanço Takvimi",
            descriptor: "Şirket Kârlılığı",
            stat: navStats.earningsMeta,
            accentBar: "bg-[#2563EB]",
            iconBg: "text-[#2563EB] dark:text-[#78B8F5]",
            hoverBorder: "hover:border-[#2563EB]/70 dark:hover:border-[#78B8F5]/60",
            icon: Building2,
        },
        {
            id: "dividends",
            title: "Temettü Takvimi",
            descriptor: "Kâr Payı",
            stat: navStats.dividendsMeta,
            accentBar: "bg-emerald-500",
            iconBg: "text-emerald-600 dark:text-emerald-400",
            hoverBorder: "hover:border-emerald-500/70 dark:hover:border-emerald-400/60",
            icon: Coins,
        },
        {
            id: "ipo",
            title: "Halka Arz Takvimi",
            descriptor: "Yeni Pay Satışı",
            stat: navStats.iposMeta,
            accentBar: "bg-purple-600",
            iconBg: "text-purple-600 dark:text-purple-400",
            hoverBorder: "hover:border-purple-600/70 dark:hover:border-purple-400/60",
            icon: TrendingUp,
        },
        {
            id: "economic",
            title: "Ekonomik Takvim",
            descriptor: "Makro Göstergeler",
            stat: navStats.economicMeta,
            accentBar: "bg-amber-400",
            iconBg: "text-amber-600 dark:text-amber-400",
            hoverBorder: "hover:border-amber-500/70 dark:hover:border-amber-400/60",
            icon: Globe2,
        },
    ];

    return (
        <div className="w-full min-h-screen bg-white dark:bg-[#02041A]">
            {/* Editorial Full-Width Hero Banner */}
            <CalendarHeroBanner
                theme="master"
                title="Genel Piyasa Takvimi ve Rehberi"
            >
                {/* Solid 4-Column Calendar Navigation Gateway Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 pt-2">
                    {categoryGateways.map((item) => {
                        const IconComp = item.icon;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onSelectCategory(item.id)}
                                className={`group relative flex items-center justify-between gap-3 w-full text-left pl-4 pr-3.5 py-3 rounded-lg bg-white/95 dark:bg-[#07112E] border border-slate-200/90 dark:border-slate-800 ${item.hoverBorder} hover:bg-white dark:hover:bg-[#0B1940] transition-all cursor-pointer overflow-hidden`}
                            >
                                <span
                                    className={`absolute left-0 top-0 bottom-0 w-1 ${item.accentBar}`}
                                    aria-hidden="true"
                                />
                                <div className="flex items-center gap-3 min-w-0">
                                    <IconComp className={`w-4 h-4 shrink-0 ${item.iconBg}`} />
                                    <div className="min-w-0">
                                        <span className="block text-[13px] font-semibold text-[#0E1E38] dark:text-white leading-tight truncate">
                                            {item.title}
                                        </span>
                                        <span className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                            <span>{item.descriptor}</span>
                                            <span aria-hidden="true">·</span>
                                            <span className="font-numbers text-[#0E1E38]/80 dark:text-slate-300">
                                                {loading ? "..." : item.stat}
                                            </span>
                                        </span>
                                    </div>
                                </div>
                                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#0E1E38] dark:group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
                            </button>
                        );
                    })}
                </div>
            </CalendarHeroBanner>

            {/* Full-Viewport Main Content */}
            <div className="w-full px-4 sm:px-6 lg:px-10 py-5 space-y-5">
                {/* Clean Horizontal Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-3">
                    {/* Left: View Mode Tabs */}
                    <div className="flex items-center gap-6">
                        <button
                            type="button"
                            onClick={() => setViewMode("monthly")}
                            className={`pb-3 -mb-[13px] text-sm font-medium transition-colors cursor-pointer border-b-2 ${
                                viewMode === "monthly"
                                    ? "text-[#2563EB] dark:text-[#78B8F5] border-[#2563EB] dark:border-[#78B8F5]"
                                    : "text-slate-500 hover:text-[#0E1E38] dark:text-slate-400 dark:hover:text-white border-transparent"
                            }`}
                        >
                            Aylık Görünüm
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode("weekly")}
                            className={`pb-3 -mb-[13px] text-sm font-medium transition-colors cursor-pointer border-b-2 ${
                                viewMode === "weekly"
                                    ? "text-[#2563EB] dark:text-[#78B8F5] border-[#2563EB] dark:border-[#78B8F5]"
                                    : "text-slate-500 hover:text-[#0E1E38] dark:text-slate-400 dark:hover:text-white border-transparent"
                            }`}
                        >
                            Haftalık Görünüm
                        </button>
                    </div>

                    {/* Right: Portföyümdekiler + Month/Week Navigation + Bugün */}
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                        <button
                            type="button"
                            onClick={() => setPortfolioOnly((prev) => !prev)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm transition-colors cursor-pointer ${
                                portfolioOnly
                                    ? "bg-[#0E1E38] text-white dark:bg-[#2563EB]"
                                    : "text-[#0E1E38] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                        >
                            <ListFilter className="w-4 h-4 shrink-0" />
                            <span>Portföyümdekiler</span>
                        </button>

                        <div className="inline-flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handlePrevPeriod}
                                disabled={viewMode === "monthly" && isPrevMonthDisabled}
                                aria-label={viewMode === "monthly" ? "Önceki Ay" : "Önceki Hafta"}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-[#0E1E38] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>

                            <span className="font-numbers text-sm font-medium text-[#0E1E38] dark:text-white min-w-[125px] text-center capitalize">
                                {periodLabel}
                            </span>

                            <button
                                type="button"
                                onClick={handleNextPeriod}
                                disabled={viewMode === "monthly" && isNextMonthDisabled}
                                aria-label={viewMode === "monthly" ? "Sonraki Ay" : "Sonraki Hafta"}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-[#0E1E38] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={onToday}
                            className="px-3.5 py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm text-[#0E1E38] dark:text-slate-100 transition-colors cursor-pointer"
                        >
                            Bugün
                        </button>
                    </div>
                </div>

                {/* Loading indicator */}
                {loading && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                        <span>Canlı piyasa takvim verileri senkronize ediliyor...</span>
                    </div>
                )}

                {/* ========================================= */}
                {/* MONTHLY FULL-WIDTH GRID VIEW */}
                {/* ========================================= */}
                {viewMode === "monthly" && (
                    <div className="w-full overflow-x-auto">
                        <div className="min-w-[780px] border border-slate-200/90 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-[#050A24]">
                            {/* Day of week header */}
                            <div className="grid grid-cols-7 border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                                {WEEKDAYS.map((day, idx) => (
                                    <div
                                        key={day}
                                        className={`py-2.5 px-3 text-center text-xs sm:text-[13px] font-medium text-[#0E1E38] dark:text-slate-200 ${
                                            idx >= 5 ? "bg-[#EEF3FB]/80 dark:bg-slate-900/90" : ""
                                        } ${idx > 0 ? "border-l border-slate-200/70 dark:border-slate-800" : ""}`}
                                    >
                                        {day}
                                    </div>
                                ))}
                            </div>

                            {/* Calendar Cells */}
                            <div className="grid grid-cols-7">
                                {monthGrid.map((cell, idx) => {
                                    const colIndex = idx % 7;
                                    const isWeekend = colIndex >= 5;
                                    const isTodayCell = isSameDay(cell.date, today);
                                    const isSelected = isSameDay(cell.date, selectedDate);
                                    const lines = getCellSummaryLines(cell.date);

                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => onSelectDate(cell.date)}
                                            className={`min-h-[112px] lg:min-h-[126px] p-2.5 text-left align-top flex flex-col justify-start gap-1.5 transition-colors cursor-pointer relative ${
                                                colIndex > 0
                                                    ? "border-l border-slate-200/70 dark:border-slate-800"
                                                    : ""
                                            } ${
                                                idx >= 7
                                                    ? "border-t border-slate-200/70 dark:border-slate-800"
                                                    : ""
                                            } ${
                                                isSelected
                                                    ? "bg-[#EFF6FF]/65 dark:bg-blue-950/35 ring-1 ring-inset ring-[#2563EB]/60 z-10"
                                                    : isWeekend
                                                    ? "bg-[#F3F6FC]/85 dark:bg-slate-900/45 hover:bg-[#EAF0FA]/80 dark:hover:bg-slate-900/70"
                                                    : "bg-white dark:bg-[#050A24] hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                                            }`}
                                        >
                                            {/* Day Number */}
                                            <div className="flex items-center justify-between w-full">
                                                <span
                                                    className={`font-numbers text-xs sm:text-[13px] leading-none inline-flex items-center justify-center ${
                                                        isTodayCell
                                                            ? "w-6 h-6 rounded-full bg-[#2563EB] text-white font-semibold"
                                                            : cell.isCurrentMonth
                                                            ? "text-[#0E1E38] dark:text-slate-100 font-medium"
                                                            : "text-slate-300 dark:text-slate-600"
                                                    }`}
                                                >
                                                    {cell.dayNum}
                                                </span>
                                            </div>

                                            {/* Category Event Lines (Vertical left accent bar — zero nested boxes) */}
                                            {lines.length > 0 && (
                                                <div className="w-full space-y-1.5 mt-0.5">
                                                    {lines.slice(0, 3).map((line) => (
                                                        <div
                                                            key={line.category}
                                                            className="flex items-start gap-1.5 min-w-0"
                                                            title={line.text}
                                                        >
                                                            <span
                                                                className={`w-[3px] min-h-[14px] self-stretch rounded-full shrink-0 ${line.barColor}`}
                                                            />
                                                            <span
                                                                className={`text-[11px] sm:text-xs leading-snug truncate ${line.textColor}`}
                                                            >
                                                                {line.text}
                                                            </span>
                                                        </div>
                                                    ))}
                                                    {lines.length > 3 && (
                                                        <span className="block text-[10px] font-numbers text-slate-400 pl-2">
                                                            +{lines.length - 3} kategori daha
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                )}

                {/* ========================================= */}
                {/* WEEKLY FULL-WIDTH VIEW */}
                {/* ========================================= */}
                {viewMode === "weekly" && (
                    <div className="grid grid-cols-1 md:grid-cols-7 border border-slate-200/90 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-[#050A24]">
                        {weekDays.map((dayDate, idx) => {
                            const isWeekend = idx >= 5;
                            const isTodayCell = isSameDay(dayDate, today);
                            const isSelected = isSameDay(dayDate, selectedDate);
                            const dayItems = getDayDetailedItems(dayDate);

                            return (
                                <div
                                    key={idx}
                                    onClick={() => onSelectDate(dayDate)}
                                    className={`min-h-[260px] flex flex-col cursor-pointer transition-colors ${
                                        idx > 0
                                            ? "border-t md:border-t-0 md:border-l border-slate-200/80 dark:border-slate-800"
                                            : ""
                                    } ${
                                        isSelected
                                            ? "bg-[#EFF6FF]/45 dark:bg-blue-950/25"
                                            : isWeekend
                                            ? "bg-[#F3F6FC]/85 dark:bg-slate-900/45"
                                            : "bg-white dark:bg-[#050A24]"
                                    }`}
                                >
                                    <div className="px-3 py-2.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                            {WEEKDAYS[idx]}
                                        </span>
                                        <span
                                            className={`font-numbers text-xs inline-flex items-center justify-center ${
                                                isTodayCell
                                                    ? "w-6 h-6 rounded-full bg-[#2563EB] text-white font-semibold"
                                                    : "text-[#0E1E38] dark:text-slate-100 font-medium"
                                            }`}
                                        >
                                            {dayDate.getDate()}
                                        </span>
                                    </div>

                                    <div className="p-2.5 space-y-2.5 flex-1">
                                        {dayItems.length === 0 ? (
                                            <span className="block text-[11px] text-slate-400 dark:text-slate-500 pt-2">
                                                Kayıtlı etkinlik yok
                                            </span>
                                        ) : (
                                            dayItems.map((item, iIdx) => (
                                                <div
                                                    key={iIdx}
                                                    className="flex items-start gap-2 text-xs min-w-0"
                                                >
                                                    <span
                                                        className={`w-[3px] self-stretch rounded-full shrink-0 ${item.barColor}`}
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-center gap-1.5">
                                                            {item.time && (
                                                                <span className="font-numbers text-[10px] text-slate-400 shrink-0">
                                                                    {item.time}
                                                                </span>
                                                            )}
                                                            <span className="font-medium text-[#0E1E38] dark:text-white truncate">
                                                                {item.symbol}
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                                                            {item.title}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* ========================================= */}
                {/* SELECTED DAY EDITORIAL AGENDA STRIP (Flat, zero nested cards) */}
                {/* ========================================= */}
                <section className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                    <div>
                        <h2 className="clash-title text-lg text-[#0E1E38] dark:text-white capitalize">
                            {formattedSelectedDay}
                        </h2>
                    </div>

                    {selectedDayItems.length === 0 ? (
                        <div className="py-8 flex items-center gap-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                            <span>
                                Bu tarih için kayıtlı piyasa etkinliği bulunmuyor. Üstteki kategorilerden birine tıklayarak tüm dönem kayıtlarını inceleyebilirsiniz.
                            </span>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-b border-slate-200/70 dark:border-slate-800">
                            {selectedDayItems.map((item, idx) => (
                                <div
                                    key={idx}
                                    className="py-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
                                >
                                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                                        <span
                                            className={`w-[3px] h-7 rounded-full shrink-0 ${item.barColor}`}
                                        />
                                        <span
                                            className={`px-2 py-0.5 rounded-md text-[11px] font-medium shrink-0 ${item.badgeClass}`}
                                        >
                                            {item.categoryLabel}
                                        </span>
                                        {item.time && (
                                            <span className="font-numbers text-xs text-slate-500 dark:text-slate-400 shrink-0">
                                                {item.time}
                                            </span>
                                        )}
                                        <span className="font-numbers text-xs font-semibold text-[#0E1E38] dark:text-white shrink-0">
                                            {item.symbol}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-xs sm:text-sm text-[#0E1E38] dark:text-slate-100 truncate">
                                                {item.title}
                                            </p>
                                            <p className="font-numbers text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                                {item.meta}
                                            </p>
                                        </div>
                                    </div>

                                    {item.href && (
                                        <Link
                                            href={item.href}
                                            className="inline-flex items-center gap-1 text-xs text-[#2563EB] dark:text-[#78B8F5] hover:underline shrink-0 self-end sm:self-center"
                                        >
                                            <span>İncele</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </Link>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
