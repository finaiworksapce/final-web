"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    ChevronLeft,
    ChevronRight,
    ListFilter,
    ArrowUpRight,
    ArrowRight,
    Clock,
    Loader2,
    X,
    Briefcase,
} from "lucide-react";
import StockLogo from "@/components/StockLogo";
import { CalendarHeroBanner } from "./CalendarHeroBanner";
import { PageTour, type PageTourStep } from "@/components/tour/PageTour";

const CALENDAR_TOUR_STEPS: PageTourStep[] = [
    {
        element: "#finai-calendar-categories",
        title: "5'li Piyasa Takvimi Kategorileri",
        description:
            "Bilanço, Temettü, Sermaye Artırımı, Halka Arz ve Ekonomik Takvim sayfalarına tek tıkla geçiş yapabilir, yaklaşan kayıt sayılarını anlık görebilirsin.",
        placement: "bottom",
    },
    {
        element: "#finai-calendar-toolbar",
        title: "Görünüm & Portföyümdekiler Filtresi",
        description:
            "Aylık veya haftalık görünüm arasında geçiş yapabilir, 'Portföyümdekiler' filtresiyle sadece elindeki hisselere ait kritik tarihleri öne çıkarabilirsin.",
        placement: "bottom",
    },
    {
        element: "#finai-calendar-grid",
        title: "İnteraktif Piyasa Takvimi",
        description:
            "Takvimde herhangi bir güne tıklayarak o günkü tüm bilanço, temettü, halka arz ve makroekonomik veri detaylarını yan panelde anında açabilirsin.",
        placement: "top",
    },
];
import {
    CalendarTab,
    getCapitalCalendarMatchKind,
    getCapitalPhase,
    getCapitalStatusLabel,
    getEconomicEventTimestamp,
    getEconomicImpactLevel,
    getIpoPhase,
    getItemTimestamp,
    getItemYield,
    isCapitalDateMatch,
    isDividendDateAnnounced,
    isDividendDateMatch,
    isEarningsDateMatch,
    isEconomicDateMatch,
    isEconomicEventReleased,
    isIpoDateAnnounced,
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
    capitalIncreases: any[];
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
    category: "earnings" | "dividends" | "ipo" | "economic" | "capital";
    barColor: string;
    textColor: string;
    text: string;
    count: number;
}

interface DetailedDayItem {
    category: "earnings" | "dividends" | "ipo" | "economic" | "capital";
    categoryLabel: string;
    barColor: string;
    badgeClass: string;
    inPortfolio: boolean;
    time?: string;
    symbol: string;
    title: string;
    href?: string;
    linkLabel?: string;
    // Structured real metrics
    impactLevel?: 1 | 2 | 3;
    previous?: string;
    forecast?: string;
    actual?: string;
    isReleased?: boolean;
    metrics?: { label: string; value: string }[];
    educationalNote?: string;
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

const WEEKDAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

function isSameDay(a: Date, b: Date): boolean {
    return (
        a.getDate() === b.getDate() &&
        a.getMonth() === b.getMonth() &&
        a.getFullYear() === b.getFullYear()
    );
}

function PanelImportanceDots({ level }: { level: 1 | 2 | 3 }) {
    const label = level === 3 ? "3/3" : level === 2 ? "2/3" : "1/3";
    return (
        <span
            className="inline-flex items-center gap-1 text-[10px] font-numbers text-[#D6E4FF]/85"
            title={level === 3 ? "Yüksek Önem (3/3)" : level === 2 ? "Orta Önem (2/3)" : "Düşük Önem (1/3)"}
        >
            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3].map((idx) => (
                    <span
                        key={idx}
                        className={`w-1.5 h-1.5 rounded-full ${
                            idx <= level
                                ? "bg-[#78B8F5]"
                                : "border border-white/30 bg-transparent"
                        }`}
                    />
                ))}
            </span>
            <span>{label}</span>
        </span>
    );
}

export function MasterMarketCalendar({
    earnings,
    dividends,
    ipos,
    economicEvents,
    capitalIncreases,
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
    const [isDayPanelOpen, setIsDayPanelOpen] = useState(false);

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

    const visibleCapital = useMemo(() => {
        if (!portfolioOnly) return capitalIncreases;
        return capitalIncreases.filter((c) => portfolioSymbols.has(normalizeSymbol(c.symbol)));
    }, [capitalIncreases, portfolioOnly, portfolioSymbols]);

    const visibleEconomic = useMemo(() => {
        if (portfolioOnly) return [];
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

    // Step day inside right panel (syncs viewDate if month changes)
    const handleStepDay = (delta: number) => {
        const next = new Date(
            selectedDate.getFullYear(),
            selectedDate.getMonth(),
            selectedDate.getDate() + delta
        );
        onSelectDate(next);
        if (
            next.getMonth() !== viewDate.getMonth() ||
            next.getFullYear() !== viewDate.getFullYear()
        ) {
            onChangeViewDate(new Date(next.getFullYear(), next.getMonth(), 1));
        }
    };

    // Keyboard navigation when panel is open (ESC to close, Left/Right to step days)
    useEffect(() => {
        if (!isDayPanelOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.tagName === "SELECT" ||
                    target.isContentEditable)
            ) {
                return;
            }
            if (e.key === "Escape") {
                setIsDayPanelOpen(false);
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                handleStepDay(-1);
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                handleStepDay(1);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    });

    const handleDayCellClick = (cellDate: Date) => {
        if (isDayPanelOpen && isSameDay(cellDate, selectedDate)) {
            setIsDayPanelOpen(false);
            return;
        }
        onSelectDate(cellDate);
        if (
            cellDate.getMonth() !== viewDate.getMonth() ||
            cellDate.getFullYear() !== viewDate.getFullYear()
        ) {
            onChangeViewDate(new Date(cellDate.getFullYear(), cellDate.getMonth(), 1));
        }
        setIsDayPanelOpen(true);
    };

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
            return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
        });
    }, [selectedDate]);

    // Compact cell preview lines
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

        const dayCap = visibleCapital.filter((c) => isCapitalDateMatch(c, cellDate));
        if (dayCap.length > 0) {
            const labels = dayCap.map((c) => normalizeSymbol(c.symbol)).filter(Boolean);
            let text = "";
            if (dayCap.length === 1) {
                const matchKind = getCapitalCalendarMatchKind(dayCap[0], cellDate);
                const kindSuffix =
                    matchKind === "spk"
                        ? "SPK onay"
                        : (dayCap[0].typeLabel || "sermaye").toLowerCase();
                text = `${labels[0]} ${kindSuffix}`;
            } else if (labels.length <= 3) {
                text = labels.join(", ");
            } else {
                text = `${labels.slice(0, 2).join(", ")} +${labels.length - 2}`;
            }
            lines.push({
                category: "capital",
                barColor: "bg-cyan-500",
                textColor: "text-slate-800 dark:text-slate-100",
                text,
                count: dayCap.length,
            });
        }

        return lines;
    };

    // Detailed items for any given day (Portfolio matches float to the top!)
    const getDayDetailedItems = (targetDate: Date): DetailedDayItem[] => {
        const items: DetailedDayItem[] = [];

        visibleEconomic.forEach((ev) => {
            if (isEconomicDateMatch(ev, targetDate)) {
                const impactLevel = getEconomicImpactLevel(ev.impact);
                const isReleased = isEconomicEventReleased(ev);
                items.push({
                    category: "economic",
                    categoryLabel: "Ekonomik",
                    barColor: "bg-amber-400",
                    badgeClass: "bg-amber-400/15 text-amber-200",
                    inPortfolio: false,
                    time: ev.time || "",
                    symbol: formatEconomicCountryCode(ev.country, ev.currency),
                    title: ev.event || "Makroekonomik Veri",
                    impactLevel,
                    previous: ev.previous || "—",
                    forecast: ev.forecast || "—",
                    actual: isReleased ? ev.actual : "Bekleniyor",
                    isReleased,
                    href: `/dashboard/economic-calendar/${encodeURIComponent(ev.id || ev.event)}`,
                    linkLabel: "İncele",
                });
            }
        });

        visibleDividends.forEach((d) => {
            if (isDividendDateMatch(d, targetDate)) {
                const sym = normalizeSymbol(d.symbol);
                const inPortfolio = Boolean(sym && portfolioSymbols.has(sym));
                const formattedNet =
                    d.netAmountFormatted ||
                    (d.netAmountPerShare
                        ? `${Number(d.netAmountPerShare).toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 4,
                          })} ₺`
                        : "—");
                const formattedYield = `%${getItemYield(d).toLocaleString("tr-TR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                })}`;
                items.push({
                    category: "dividends",
                    categoryLabel: "Temettü",
                    barColor: "bg-emerald-400",
                    badgeClass: "bg-emerald-400/15 text-emerald-200",
                    inPortfolio,
                    symbol: sym || "-",
                    title: d.companyName || sym,
                    metrics: [
                        { label: "Net", value: formattedNet },
                        { label: "Verim", value: formattedYield },
                    ],
                    href: sym && sym !== "-" ? `/dashboard/varlik/${sym}` : undefined,
                    linkLabel: "Detay",
                });
            }
        });

        visibleEarnings.forEach((e) => {
            if (isEarningsDateMatch(e, targetDate)) {
                const sym = normalizeSymbol(e.symbol);
                const inPortfolio = Boolean(sym && portfolioSymbols.has(sym));
                items.push({
                    category: "earnings",
                    categoryLabel: "Bilanço",
                    barColor: "bg-[#78B8F5]",
                    badgeClass: "bg-[#78B8F5]/15 text-[#D6E4FF]",
                    inPortfolio,
                    symbol: sym || "-",
                    title: e.companyName || sym,
                    metrics: [
                        { label: "Dönem", value: e.period || "2026/3Ç" },
                        { label: "Tarih", value: e.earningsDate || toTrDate(targetDate) },
                    ],
                    href: sym && sym !== "-" ? `/dashboard/varlik/${sym}` : undefined,
                    linkLabel: "Detay",
                });
            }
        });

        visibleIpos.forEach((ipo) => {
            if (isIpoDateMatch(ipo, targetDate)) {
                const sym = normalizeSymbol(ipo.symbol);
                const inPortfolio = Boolean(sym && portfolioSymbols.has(sym));
                items.push({
                    category: "ipo",
                    categoryLabel: "Halka Arz",
                    barColor: "bg-purple-400",
                    badgeClass: "bg-purple-400/20 text-purple-200",
                    inPortfolio,
                    symbol: sym && sym !== "-" ? sym : "IPO",
                    title: ipo.companyName || sym,
                    metrics: [
                        { label: "Tarih", value: ipo.dateRange || "—" },
                        { label: "Fiyat", value: ipo.price ? `${ipo.price} TL` : "Belirlenmedi" },
                        { label: "Durum", value: getIpoStatusLabel(ipo) },
                    ],
                    href: sym && sym !== "-" && sym.length >= 2 ? `/dashboard/varlik/${sym}` : undefined,
                    linkLabel: "Detay",
                });
            }
        });

        visibleCapital.forEach((cap) => {
            const matchKind = getCapitalCalendarMatchKind(cap, targetDate);
            if (matchKind) {
                const sym = normalizeSymbol(cap.symbol);
                const inPortfolio = Boolean(sym && portfolioSymbols.has(sym));
                const capMetrics: { label: string; value: string }[] = [
                    { label: "Tür", value: cap.typeLabel || "Sermaye Artırımı" },
                    { label: "Oran", value: cap.rateFormatted || "—" },
                ];
                if (cap.rightsPrice) {
                    capMetrics.push({ label: "Rüçhan", value: cap.rightsPrice });
                }
                if (matchKind === "spk") {
                    capMetrics.push({ label: "SPK Onay", value: cap.spkApprovalDate });
                } else {
                    capMetrics.push({ label: "Durum", value: getCapitalStatusLabel(cap) });
                }

                items.push({
                    category: "capital",
                    categoryLabel: "Sermaye Artırımı",
                    barColor: "bg-cyan-400",
                    badgeClass: "bg-cyan-400/20 text-cyan-200",
                    inPortfolio,
                    symbol: sym || "-",
                    title: cap.companyName || sym,
                    metrics: capMetrics,
                    href: sym && sym !== "-" ? `/dashboard/varlik/${sym}` : undefined,
                    linkLabel: "Detay",
                });
            }
        });

        // Float portfolio matches to the top while preserving order within each group
        return items.sort((a, b) => Number(b.inPortfolio) - Number(a.inPortfolio));
    };

    const selectedDayItems = useMemo(
        () => getDayDetailedItems(selectedDate),
        [
            selectedDate,
            visibleEconomic,
            visibleDividends,
            visibleEarnings,
            visibleIpos,
            visibleCapital,
            portfolioSymbols,
        ]
    );

    // Nearest upcoming event date after selectedDate (for smart empty-day jump)
    const nextUpcomingEventDate = useMemo(() => {
        const selectedEnd = new Date(
            selectedDate.getFullYear(),
            selectedDate.getMonth(),
            selectedDate.getDate(),
            23,
            59,
            59,
            999
        ).getTime();

        let bestTs = Infinity;
        let bestDate: Date | null = null;

        const consider = (ts: number) => {
            if (ts > selectedEnd && ts < bestTs) {
                bestTs = ts;
                const d = new Date(ts);
                bestDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
            }
        };

        visibleEconomic.forEach((ev) => {
            const ts = getEconomicEventTimestamp(ev);
            if (ts > 0) consider(ts);
        });
        visibleDividends.forEach((d) => {
            if (isDividendDateAnnounced(d)) {
                consider(getItemTimestamp(d, "paymentDate"));
            }
        });
        visibleEarnings.forEach((e) => {
            consider(getItemTimestamp(e, "earningsDate"));
        });
        visibleIpos.forEach((i) => {
            if (isIpoDateAnnounced(i) && i.startDate) {
                const ts = new Date(`${i.startDate}T00:00:00`).getTime();
                if (!isNaN(ts)) consider(ts);
            }
        });
        visibleCapital.forEach((c) => {
            if (Array.isArray(c.dates) && c.dates.length > 0) {
                c.dates.forEach((iso: string) => {
                    const ts = new Date(`${iso}T00:00:00`).getTime();
                    if (!isNaN(ts)) consider(ts);
                });
            } else if (c.spkApprovalIso) {
                const ts = new Date(`${c.spkApprovalIso}T00:00:00`).getTime();
                if (!isNaN(ts)) consider(ts);
            }
        });

        return bestDate as Date | null;
    }, [selectedDate, visibleEconomic, visibleDividends, visibleEarnings, visibleIpos, visibleCapital]);

    const handleJumpToDate = (target: Date) => {
        onSelectDate(target);
        onChangeViewDate(new Date(target.getFullYear(), target.getMonth(), 1));
    };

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

    // Live real summary counts for the elegant 4-column editorial strip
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

        const activeOrApprovedCapital = capitalIncreases.filter((c) => {
            const p = getCapitalPhase(c);
            return p === "active" || p === "upcoming" || p === "spk-approved";
        }).length;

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
                    ? `${activeOrUpcomingIpos} aktif`
                    : `${ipos.length} kayıt`,
            economicMeta:
                pendingEconomic > 0
                    ? `${pendingEconomic} beklenen`
                    : `${visibleEconomic.length} veri`,
            capitalMeta:
                activeOrApprovedCapital > 0
                    ? `${activeOrApprovedCapital} onaylı / ${capitalIncreases.length}`
                    : `${capitalIncreases.length} kayıt`,
        };
    }, [earnings, dividends, ipos, visibleEconomic, capitalIncreases]);

    const editorialCategories: {
        id: CalendarTab;
        title: string;
        descriptor: string;
        stat: string;
        dotColor: string;
        underlineColor: string;
    }[] = [
        {
            id: "earnings",
            title: "Bilanço Takvimi",
            descriptor: "Şirket Kârlılığı",
            stat: navStats.earningsMeta,
            dotColor: "bg-[#2563EB]",
            underlineColor: "bg-[#2563EB]",
        },
        {
            id: "dividends",
            title: "Temettü Takvimi",
            descriptor: "Kâr Payı",
            stat: navStats.dividendsMeta,
            dotColor: "bg-emerald-500",
            underlineColor: "bg-emerald-500",
        },
        {
            id: "capital",
            title: "Sermaye Artırımı",
            descriptor: "Bedelli / Bedelsiz",
            stat: navStats.capitalMeta,
            dotColor: "bg-cyan-500",
            underlineColor: "bg-cyan-500",
        },
        {
            id: "ipo",
            title: "Halka Arz Takvimi",
            descriptor: "Yeni Pay Satışı",
            stat: navStats.iposMeta,
            dotColor: "bg-purple-600",
            underlineColor: "bg-purple-600",
        },
        {
            id: "economic",
            title: "Ekonomik Takvim",
            descriptor: "Makro Göstergeler",
            stat: navStats.economicMeta,
            dotColor: "bg-amber-400",
            underlineColor: "bg-amber-400",
        },
    ];

    // Reusable Day Detail Panel content (FinAi Signature Navy Gradient + Compact Density)
    const renderDayPanelBody = () => (
        <>
            {/* Panel Header */}
            <div className="px-4 py-3 border-b border-white/12 flex items-start justify-between gap-2 shrink-0 bg-white/[0.03]">
                <div className="min-w-0">
                    <span className="block text-[10px] uppercase tracking-[0.14em] text-[#78B8F5]/80 font-medium">
                        Günlük Piyasa Gündemi
                    </span>
                    <h2 className="clash-title text-[17px] text-white capitalize leading-snug mt-0.5">
                        {formattedSelectedDay}
                    </h2>
                    <span className="block font-numbers text-[11px] text-[#D6E4FF]/70 mt-0.5">
                        {selectedDayItems.length > 0
                            ? `${selectedDayItems.length} kayıt`
                            : "Kayıtlı olay yok"}
                    </span>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                    <button
                        type="button"
                        onClick={() => handleStepDay(-1)}
                        aria-label="Önceki gün"
                        title="Önceki gün (←)"
                        className="p-1.5 rounded-md text-[#D6E4FF]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                        <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => handleStepDay(1)}
                        aria-label="Sonraki gün"
                        title="Sonraki gün (→)"
                        className="p-1.5 rounded-md text-[#D6E4FF]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                        <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsDayPanelOpen(false)}
                        aria-label="Paneli kapat"
                        title="Kapat (ESC)"
                        className="p-1.5 ml-0.5 rounded-md text-[#D6E4FF]/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Panel Body — Compact individual news/events */}
            <div className="flex-1 overflow-y-auto px-4 py-1">
                {selectedDayItems.length === 0 ? (
                    <div className="py-10 flex flex-col items-start gap-3">
                        <div className="flex items-center gap-2 text-[#D6E4FF]/80 text-xs">
                            <Clock className="w-4 h-4 shrink-0 text-[#78B8F5]" />
                            <span>Bu tarihte kayıtlı piyasa olayı bulunmuyor.</span>
                        </div>

                        {nextUpcomingEventDate && (
                            <button
                                type="button"
                                onClick={() => handleJumpToDate(nextUpcomingEventDate)}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/15 bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors cursor-pointer"
                            >
                                <span>
                                    Sonraki etkinlik:{" "}
                                    <span className="font-numbers">
                                        {nextUpcomingEventDate.toLocaleDateString("tr-TR", {
                                            day: "numeric",
                                            month: "long",
                                            year: "numeric",
                                        })}
                                    </span>
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#78B8F5]" />
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-white/10">
                        {selectedDayItems.map((item, idx) => (
                            <article key={idx} className="py-2.5 space-y-1.5">
                                {/* Top Meta Row + Compact Right Action */}
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                        <span
                                            className={`w-[2.5px] h-3 rounded-full shrink-0 ${item.barColor}`}
                                            aria-hidden="true"
                                        />
                                        <span
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium leading-none ${item.badgeClass}`}
                                        >
                                            {item.categoryLabel}
                                        </span>
                                        {item.time && (
                                            <span className="font-numbers text-[11px] text-[#D6E4FF]/75">
                                                {item.time}
                                            </span>
                                        )}
                                        {item.category === "economic" && (
                                            <span className="font-numbers text-[11px] font-semibold text-white">
                                                {item.symbol}
                                            </span>
                                        )}
                                        {item.impactLevel && (
                                            <PanelImportanceDots level={item.impactLevel} />
                                        )}
                                        {item.inPortfolio && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium leading-none border border-[#78B8F5]/35 bg-[#78B8F5]/15 text-[#D6E4FF]">
                                                <Briefcase className="w-2.5 h-2.5" />
                                                <span>Portföy</span>
                                            </span>
                                        )}
                                    </div>

                                    {item.href && (
                                        <Link
                                            href={item.href}
                                            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#78B8F5] hover:text-white transition-colors shrink-0"
                                        >
                                            <span>{item.linkLabel || "İncele"}</span>
                                            <ArrowUpRight className="w-3 h-3" />
                                        </Link>
                                    )}
                                </div>

                                {/* Title & Identity */}
                                {item.category === "economic" ? (
                                    <h3 className="text-[13px] font-medium text-white leading-snug">
                                        {item.title}
                                    </h3>
                                ) : (
                                    <div className="flex items-center gap-2 min-w-0">
                                        <StockLogo
                                            symbol={item.symbol === "IPO" ? "" : item.symbol}
                                            className="w-6 h-6 shrink-0 ring-1 ring-white/20"
                                        />
                                        <div className="min-w-0 flex items-baseline gap-1.5">
                                            <span className="font-numbers text-xs font-semibold text-white shrink-0">
                                                {item.symbol}
                                            </span>
                                            <h3 className="text-xs text-[#D6E4FF]/85 truncate" title={item.title}>
                                                {item.title}
                                            </h3>
                                        </div>
                                    </div>
                                )}

                                {/* Compact Economic 3-Column Numbers */}
                                {item.category === "economic" && (
                                    <div className="flex items-center gap-4 text-[11px] pt-0.5">
                                        <span className="text-[#D6E4FF]/65">
                                            Önc:{" "}
                                            <span className="font-numbers text-[#D6E4FF]">
                                                {item.previous}
                                            </span>
                                        </span>
                                        <span className="text-[#D6E4FF]/65">
                                            Bek:{" "}
                                            <span className="font-numbers text-white">
                                                {item.forecast}
                                            </span>
                                        </span>
                                        <span className="text-[#D6E4FF]/65">
                                            Açk:{" "}
                                            <span
                                                className={`font-numbers ${
                                                    item.isReleased
                                                        ? "font-semibold text-[#78B8F5]"
                                                        : "text-[#D6E4FF]/50"
                                                }`}
                                            >
                                                {item.actual}
                                            </span>
                                        </span>
                                    </div>
                                )}

                                {/* Compact Corporate Action Metrics */}
                                {item.metrics && item.metrics.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] pt-0.5">
                                        {item.metrics.map((m) => (
                                            <span key={m.label} className="text-[#D6E4FF]/65">
                                                {m.label}:{" "}
                                                <span className="font-numbers font-medium text-white">
                                                    {m.value}
                                                </span>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </>
    );

    return (
        <div className="w-full min-h-screen bg-white dark:bg-[#02041A]">
            {/* Editorial Full-Width Hero Banner */}
            <CalendarHeroBanner theme="master" title="Genel Piyasa Takvimi ve Rehberi">
                {/* Ultra-Elegant Hairline-Divided 5-Column Editorial Navigation Rail */}
                <nav
                    id="finai-calendar-categories"
                    aria-label="Alt takvim görünümleri"
                    className="mt-3 border-y border-[#0E1E38]/10 dark:border-slate-800/90 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#0E1E38]/10 dark:divide-slate-800/90"
                >
                    {editorialCategories.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectCategory(item.id)}
                            className="group relative flex flex-col justify-between text-left px-4 py-3.5 first:lg:pl-1 last:lg:pr-1 hover:bg-white/55 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                            {/* Top subtle metadata line */}
                            <div className="flex items-center justify-between gap-2 w-full">
                                <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] font-medium text-slate-500 dark:text-slate-400">
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.dotColor}`}
                                        aria-hidden="true"
                                    />
                                    <span>{item.descriptor}</span>
                                </span>
                                <span className="font-numbers text-[11px] text-slate-500 dark:text-slate-400 group-hover:text-[#0E1E38] dark:group-hover:text-slate-200 transition-colors">
                                    {loading ? "—" : item.stat}
                                </span>
                            </div>

                            {/* Bottom editorial serif title + glide arrow */}
                            <div className="flex items-center justify-between gap-2 mt-2">
                                <span className="clash-title text-[16px] sm:text-[17px] text-[#0E1E38] dark:text-white tracking-tight">
                                    {item.title}
                                </span>
                                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0E1E38] dark:group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                            </div>

                            {/* Crisp hover accent hairline */}
                            <span
                                className={`absolute bottom-0 left-0 right-0 h-[2px] ${item.underlineColor} scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-200`}
                                aria-hidden="true"
                            />
                        </button>
                    ))}
                </nav>
            </CalendarHeroBanner>

            {/* Full-Viewport Main Content */}
            <div className="w-full px-4 sm:px-6 lg:px-10 py-5 space-y-5">
                {/* Clean Horizontal Toolbar */}
                <div id="finai-calendar-toolbar" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-3">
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

                    {/* Right: Sayfa Rehberi + Portföyümdekiler + Month/Week Navigation + Bugün */}
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5">
                        <PageTour pageKey="calendar" steps={CALENDAR_TOUR_STEPS} ready={!loading} />
                        <button
                            type="button"
                            onClick={() => setPortfolioOnly((prev) => !prev)}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 md:py-1.5 rounded-lg text-xs sm:text-sm transition-colors cursor-pointer ${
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
                                className="w-10 h-10 md:w-auto md:h-auto flex items-center justify-center p-2 md:p-1.5 rounded-lg text-slate-600 hover:text-[#0E1E38] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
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
                                className="w-10 h-10 md:w-auto md:h-auto flex items-center justify-center p-2 md:p-1.5 rounded-lg text-slate-600 hover:text-[#0E1E38] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={onToday}
                            className="px-3.5 py-2 md:py-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm text-[#0E1E38] dark:text-slate-100 transition-colors cursor-pointer"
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
                {/* FLUID SPLIT CONTAINER: 100% -> 65% Calendar / 35% Right Day Panel */}
                {/* ========================================= */}
                <div id="finai-calendar-grid" className="w-full flex items-start gap-5">
                    {/* LEFT / MAIN CALENDAR AREA */}
                    <div
                        className={`min-w-0 transition-all duration-200 ${
                            isDayPanelOpen ? "w-full lg:w-[65%]" : "w-full"
                        }`}
                    >
                        {/* MONTHLY FULL-WIDTH GRID VIEW */}
                        {viewMode === "monthly" && (
                            <div className="w-full md:overflow-x-auto">
                                <div
                                    className={`w-full ${
                                        isDayPanelOpen ? "md:min-w-[600px]" : "md:min-w-[760px]"
                                    } border border-slate-200/90 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-[#050A24]`}
                                >
                                    {/* Day of week header */}
                                    <div className="grid grid-cols-7 border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                                        {WEEKDAYS.map((day, idx) => (
                                            <div
                                                key={day}
                                                className={`py-2 md:py-2.5 px-0.5 md:px-2 text-center text-[11px] md:text-[13px] font-medium text-[#0E1E38] dark:text-slate-200 ${
                                                    idx >= 5
                                                        ? "bg-[#EEF3FB]/80 dark:bg-slate-900/90"
                                                        : ""
                                                } ${
                                                    idx > 0
                                                        ? "border-l border-slate-200/70 dark:border-slate-800"
                                                        : ""
                                                }`}
                                            >
                                                <span className={isDayPanelOpen ? "hidden xl:inline" : "hidden md:inline"}>
                                                    {day}
                                                </span>
                                                <span className={isDayPanelOpen ? "xl:hidden" : "md:hidden"}>
                                                    {WEEKDAYS_SHORT[idx]}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Calendar Cells */}
                                    <div className="grid grid-cols-7">
                                        {monthGrid.map((cell, idx) => {
                                            const colIndex = idx % 7;
                                            const isWeekend = colIndex >= 5;
                                            const isTodayCell = isSameDay(cell.date, today);
                                            const isSelected =
                                                isDayPanelOpen && isSameDay(cell.date, selectedDate);
                                            const lines = getCellSummaryLines(cell.date);

                                            return (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    onClick={() => handleDayCellClick(cell.date)}
                                                    className={`min-h-[54px] md:min-h-[108px] lg:min-h-[122px] p-1 md:p-2.5 text-left align-top flex flex-col items-center md:items-start justify-start gap-1 md:gap-1.5 transition-colors cursor-pointer relative ${
                                                        colIndex > 0
                                                            ? "border-l border-slate-200/70 dark:border-slate-800"
                                                            : ""
                                                    } ${
                                                        idx >= 7
                                                            ? "border-t border-slate-200/70 dark:border-slate-800"
                                                            : ""
                                                    } ${
                                                        isSelected
                                                            ? "bg-[#EFF6FF]/75 dark:bg-blue-950/40 ring-1 ring-inset ring-[#2563EB]/70 z-10"
                                                            : isWeekend
                                                            ? "bg-[#F3F6FC]/85 dark:bg-slate-900/45 hover:bg-[#EAF0FA]/80 dark:hover:bg-slate-900/70"
                                                            : "bg-white dark:bg-[#050A24] hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                                                    }`}
                                                >
                                                    {/* Day Number */}
                                                    <div className="flex items-center justify-center md:justify-between w-full">
                                                        <span
                                                            className={`font-numbers text-[11px] md:text-[13px] leading-none inline-flex items-center justify-center ${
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

                                                    {/* Mobil: Kompakt renkli noktalar */}
                                                    {lines.length > 0 && (
                                                        <div className="flex md:hidden items-center justify-center flex-wrap gap-1 mt-auto pb-0.5">
                                                            {lines.slice(0, 4).map((line) => (
                                                                <span
                                                                    key={line.category}
                                                                    className={`w-1.5 h-1.5 rounded-full ${line.barColor}`}
                                                                />
                                                            ))}
                                                        </div>
                                                    )}

                                                    {/* Masaüstü: Category Event Lines */}
                                                    {lines.length > 0 && (
                                                        <div className="hidden md:block w-full space-y-1.5 mt-0.5">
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

                        {/* WEEKLY FULL-WIDTH VIEW */}
                        {viewMode === "weekly" && (
                            <div className="grid grid-cols-1 md:grid-cols-7 border border-slate-200/90 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-[#050A24]">
                                {weekDays.map((dayDate, idx) => {
                                    const isWeekend = idx >= 5;
                                    const isTodayCell = isSameDay(dayDate, today);
                                    const isSelected =
                                        isDayPanelOpen && isSameDay(dayDate, selectedDate);
                                    const dayItems = getDayDetailedItems(dayDate);

                                    return (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => handleDayCellClick(dayDate)}
                                            className={`min-h-[260px] text-left flex flex-col cursor-pointer transition-colors ${
                                                idx > 0
                                                    ? "border-t md:border-t-0 md:border-l border-slate-200/80 dark:border-slate-800"
                                                    : ""
                                            } ${
                                                isSelected
                                                    ? "bg-[#EFF6FF]/60 dark:bg-blue-950/35 ring-1 ring-inset ring-[#2563EB]/60"
                                                    : isWeekend
                                                    ? "bg-[#F3F6FC]/85 dark:bg-slate-900/45 hover:bg-[#EAF0FA]/80"
                                                    : "bg-white dark:bg-[#050A24] hover:bg-slate-50/70"
                                            }`}
                                        >
                                            <div className="px-3 py-2.5 border-b border-slate-200/70 dark:border-slate-800 flex items-center justify-between w-full">
                                                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                                                    {isDayPanelOpen ? WEEKDAYS_SHORT[idx] : WEEKDAYS[idx]}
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

                                            <div className="p-2.5 space-y-2.5 flex-1 w-full">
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
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* DESKTOP RIGHT-SIDE 35% STICKY DAY DETAIL PANEL (FinAi Brand Navy Gradient) */}
                    {isDayPanelOpen && (
                        <aside
                            aria-label="Seçili gün detay paneli"
                            className="hidden lg:flex w-[35%] shrink-0 sticky top-20 max-h-[calc(100vh-6rem)] flex-col border border-[#0E1E38]/40 rounded-xl bg-gradient-to-b from-[#02041A] via-[#040989] to-[#02041A] text-white shadow-lg overflow-hidden"
                        >
                            {renderDayPanelBody()}
                        </aside>
                    )}
                </div>
            </div>

            {/* MOBILE / TABLET SLIDE-OVER RIGHT DRAWER (< lg) */}
            {isDayPanelOpen && (
                <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
                    <div
                        className="fixed inset-0 bg-[#02041A]/45"
                        onClick={() => setIsDayPanelOpen(false)}
                        aria-hidden="true"
                    />
                    <aside
                        aria-label="Seçili gün detay paneli"
                        className="relative z-10 w-full max-w-md h-full bg-gradient-to-b from-[#02041A] via-[#040989] to-[#02041A] text-white border-l border-white/15 flex flex-col shadow-xl"
                    >
                        {renderDayPanelBody()}
                    </aside>
                </div>
            )}
        </div>
    );
}
