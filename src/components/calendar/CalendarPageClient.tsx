"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import { fetchWithSwr, getCached } from "@/lib/client-swr-cache";
import { useSearchParams, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useUser } from "@/components/providers/UserProvider";
import {
    CalendarTab,
    CustomDateRange,
    PageSizeOption,
    compareCapitalItemsDefault,
    compareIposByTalepToplama,
    formatIsoToTr,
    getCapitalTimeRange,
    getEconomicEventTimestamp,
    getEconomicImpactLevel,
    getIpoTimeRange,
    getItemAmount,
    getItemTimestamp,
    getItemYield,
    isCapitalDateAnnounced,
    isDividendDateAnnounced,
    isEconomicDateMatch,
    isEconomicEventReleased,
    isIpoDateAnnounced,
    isTimestampInCustomRange,
    normalizeSymbol,
} from "@/components/calendar/views/calendar-utils";
import { ActiveFilterChip } from "@/components/calendar/views/CalendarFilterPrimitives";
import { MasterMarketCalendar } from "@/components/calendar/views/MasterMarketCalendar";
import { EconomicCalendarView } from "@/components/calendar/views/EconomicCalendarView";
import { EarningsCalendarView } from "@/components/calendar/views/EarningsCalendarView";
import { IpoCalendarView } from "@/components/calendar/views/IpoCalendarView";
import { DividendCalendarView } from "@/components/calendar/views/DividendCalendarView";
import { CapitalIncreaseCalendarView } from "@/components/calendar/views/CapitalIncreaseCalendarView";

export interface CalendarPageClientProps {
    initialTab?: CalendarTab;
    initialEarnings?: any[];
    initialDividends?: any[];
    initialIpos?: any[];
    initialEconomicEvents?: any[];
    initialCapitalIncreases?: any[];
}

const TAB_TO_PATH: Record<CalendarTab, string> = {
    all: "/takvim",
    economic: "/takvim/ekonomi",
    dividends: "/takvim/temettu",
    earnings: "/takvim/bilanco",
    ipo: "/takvim/halka-arz",
    capital: "/takvim/sermaye-artirimi",
};

function CalendarContent({
    initialTab,
    initialEarnings,
    initialDividends,
    initialIpos,
    initialEconomicEvents,
    initialCapitalIncreases,
}: CalendarPageClientProps) {
    const { myAssets = [] } = useUser();
    const searchParams = useSearchParams();
    const router = useRouter();

    const getInitialFilter = (): CalendarTab => {
        const typeParam = searchParams
            ? searchParams.get("type") || searchParams.get("focus")
            : null;
        if (typeParam) {
            const p = typeParam.toLowerCase();
            if (p === "dividend" || p === "dividends" || p === "temettu") return "dividends";
            if (p === "earnings" || p === "earning" || p === "bilanco") return "earnings";
            if (p === "ipo" || p === "halka-arz") return "ipo";
            if (p === "economic" || p === "ekonomik") return "economic";
            if (p === "capital" || p === "sermaye" || p === "sermaye-artirimi") return "capital";
        }
        return initialTab || "all";
    };

    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [viewDate, setViewDate] = useState<Date>(new Date());
    const [activeFilter, setActiveFilter] = useState<CalendarTab>(getInitialFilter);

    // Live Data States (untouched API contracts + Sermaye Artırımı)
    const hasInitialData =
        (initialEarnings && initialEarnings.length > 0) ||
        (initialDividends && initialDividends.length > 0) ||
        (initialIpos && initialIpos.length > 0) ||
        (initialEconomicEvents && initialEconomicEvents.length > 0) ||
        (initialCapitalIncreases && initialCapitalIncreases.length > 0);
    const [earnings, setEarnings] = useState<any[]>(initialEarnings || []);
    const [dividends, setDividends] = useState<any[]>(initialDividends || []);
    const [ipos, setIpos] = useState<any[]>(initialIpos || []);
    const [economicEvents, setEconomicEvents] = useState<any[]>(initialEconomicEvents || []);
    const [capitalIncreases, setCapitalIncreases] = useState<any[]>(initialCapitalIncreases || []);
    const [loading, setLoading] = useState(!hasInitialData);

    // ==========================================
    // 1. TEMETTÜ STATE'LERİ
    // ==========================================
    const [divSearch, setDivSearch] = useState<string>(() => searchParams?.get("search") || "");
    const [divDateFilter, setDivDateFilter] = useState<string>(
        () => searchParams?.get("date") || "all"
    );
    const [divCustomRange, setDivCustomRange] = useState<CustomDateRange | null>(null);
    const [divStatusFilter, setDivStatusFilter] = useState<string>(
        () => searchParams?.get("status") || "all"
    );
    const [divYieldFilter, setDivYieldFilter] = useState<string>(
        () => searchParams?.get("yield") || "all"
    );
    const [divAmountFilter, setDivAmountFilter] = useState<string>(
        () => searchParams?.get("amount") || "all"
    );
    const [divPortfolioOnly, setDivPortfolioOnly] = useState<boolean>(
        () => searchParams?.get("portfolio") === "true"
    );
    const [divSort, setDivSort] = useState<string>(
        () => searchParams?.get("sort") || "default"
    );

    // ==========================================
    // 2. BİLANÇO STATE'LERİ
    // ==========================================
    const [earnSearch, setEarnSearch] = useState<string>(() => searchParams?.get("search") || "");
    const [earnDateFilter, setEarnDateFilter] = useState<string>(
        () => searchParams?.get("date") || "all"
    );
    const [earnCustomRange, setEarnCustomRange] = useState<CustomDateRange | null>(null);
    const [earnPeriodFilter, setEarnPeriodFilter] = useState<string>(
        () => searchParams?.get("period") || "all"
    );
    const [earnStatusFilter, setEarnStatusFilter] = useState<string>(
        () => searchParams?.get("status") || "all"
    );
    const [earnPortfolioOnly, setEarnPortfolioOnly] = useState<boolean>(
        () => searchParams?.get("portfolio") === "true"
    );
    const [earnSort, setEarnSort] = useState<string>(
        () => searchParams?.get("sort") || "date-asc"
    );

    // ==========================================
    // 3. HALKA ARZ STATE'LERİ
    // ==========================================
    const [ipoSearch, setIpoSearch] = useState<string>(() => searchParams?.get("search") || "");
    const [ipoDateFilter, setIpoDateFilter] = useState<string>(
        () => searchParams?.get("date") || "all"
    );
    const [ipoCustomRange, setIpoCustomRange] = useState<CustomDateRange | null>(null);
    const [ipoStatusFilter, setIpoStatusFilter] = useState<string>(
        () => searchParams?.get("status") || "all"
    );
    const [ipoPriceFilter, setIpoPriceFilter] = useState<string>(
        () => searchParams?.get("price") || "all"
    );
    const [ipoSort, setIpoSort] = useState<string>(
        () => searchParams?.get("sort") || "default"
    );

    // ==========================================
    // 4. EKONOMİK TAKVİM STATE'LERİ
    // ==========================================
    const [ecoSearch, setEcoSearch] = useState<string>(() => searchParams?.get("search") || "");
    const [ecoDateFilter, setEcoDateFilter] = useState<string>(
        () => searchParams?.get("date") || "all"
    );
    const [ecoCustomRange, setEcoCustomRange] = useState<CustomDateRange | null>(null);
    const [ecoCountryFilter, setEcoCountryFilter] = useState<string>(
        () => searchParams?.get("country") || "all"
    );
    const [ecoImportanceFilter, setEcoImportanceFilter] = useState<string>(
        () => searchParams?.get("importance") || "all"
    );
    const [ecoStatusFilter, setEcoStatusFilter] = useState<string>(
        () => searchParams?.get("status") || "all"
    );
    const [ecoSort, setEcoSort] = useState<string>(
        () => searchParams?.get("sort") || "default"
    );

    // ==========================================
    // 5. SERMAYE ARTIRIMI STATE'LERİ
    // ==========================================
    const [capSearch, setCapSearch] = useState<string>(() => searchParams?.get("search") || "");
    const [capDateFilter, setCapDateFilter] = useState<string>(
        () => searchParams?.get("date") || "all"
    );
    const [capCustomRange, setCapCustomRange] = useState<CustomDateRange | null>(null);
    const [capTypeFilter, setCapTypeFilter] = useState<string>(
        () => searchParams?.get("kind") || "all"
    );
    const [capStatusFilter, setCapStatusFilter] = useState<string>(
        () => searchParams?.get("status") || "all"
    );
    const [capPortfolioOnly, setCapPortfolioOnly] = useState<boolean>(
        () => searchParams?.get("portfolio") === "true"
    );
    const [capSort, setCapSort] = useState<string>(
        () => searchParams?.get("sort") || "default"
    );

    // ==========================================
    // DİNAMİK SAYFALAMA (10 / 20 / 50 / 100)
    // ==========================================
    const [pageSize, setPageSize] = useState<PageSizeOption>(10);
    const [divPage, setDivPage] = useState<number>(1);
    const [earnPage, setEarnPage] = useState<number>(1);
    const [ipoPage, setIpoPage] = useState<number>(1);
    const [ecoPage, setEcoPage] = useState<number>(1);
    const [capPage, setCapPage] = useState<number>(1);

    const handlePageSizeChange = (size: PageSizeOption) => {
        setPageSize(size);
        setDivPage(1);
        setEarnPage(1);
        setIpoPage(1);
        setEcoPage(1);
        setCapPage(1);
    };

    // URL search params -> state sync
    useEffect(() => {
        const typeParam = searchParams
            ? searchParams.get("type") || searchParams.get("focus")
            : null;
        if (typeParam) {
            const p = typeParam.toLowerCase();
            if (p === "dividend" || p === "dividends" || p === "temettu") {
                setActiveFilter("dividends");
            } else if (p === "earnings" || p === "earning" || p === "bilanco") {
                setActiveFilter("earnings");
            } else if (p === "ipo" || p === "halka-arz") {
                setActiveFilter("ipo");
            } else if (p === "economic" || p === "ekonomik") {
                setActiveFilter("economic");
            } else if (p === "capital" || p === "sermaye" || p === "sermaye-artirimi") {
                setActiveFilter("capital");
            } else {
                setActiveFilter("all");
            }
        } else {
            setActiveFilter(initialTab || "all");
        }

        if (!searchParams) return;

        if (typeParam === "dividend" || typeParam === "dividends" || typeParam === "temettu" || (!typeParam && initialTab === "dividends")) {
            setDivSearch(searchParams.get("search") || "");
            setDivDateFilter(searchParams.get("date") || "all");
            setDivStatusFilter(searchParams.get("status") || "all");
            setDivYieldFilter(searchParams.get("yield") || "all");
            setDivAmountFilter(searchParams.get("amount") || "all");
            setDivPortfolioOnly(searchParams.get("portfolio") === "true");
            setDivSort(searchParams.get("sort") || "default");
        }

        if (typeParam === "earnings" || typeParam === "earning" || typeParam === "bilanco" || (!typeParam && initialTab === "earnings")) {
            setEarnSearch(searchParams.get("search") || "");
            setEarnDateFilter(searchParams.get("date") || "all");
            setEarnPeriodFilter(searchParams.get("period") || "all");
            setEarnStatusFilter(searchParams.get("status") || "all");
            setEarnPortfolioOnly(searchParams.get("portfolio") === "true");
            setEarnSort(searchParams.get("sort") || "date-asc");
        }

        if (typeParam === "ipo" || typeParam === "halka-arz" || (!typeParam && initialTab === "ipo")) {
            setIpoSearch(searchParams.get("search") || "");
            setIpoDateFilter(searchParams.get("date") || "all");
            setIpoStatusFilter(searchParams.get("status") || "all");
            setIpoPriceFilter(searchParams.get("price") || "all");
            setIpoSort(searchParams.get("sort") || "default");
        }

        if (typeParam === "economic" || typeParam === "ekonomik" || (!typeParam && initialTab === "economic")) {
            setEcoSearch(searchParams.get("search") || "");
            setEcoDateFilter(searchParams.get("date") || "all");
            setEcoCountryFilter(searchParams.get("country") || "all");
            setEcoImportanceFilter(searchParams.get("importance") || "all");
            setEcoStatusFilter(searchParams.get("status") || "all");
            setEcoSort(searchParams.get("sort") || "default");
        }

        if (typeParam === "capital" || typeParam === "sermaye" || typeParam === "sermaye-artirimi" || (!typeParam && initialTab === "capital")) {
            setCapSearch(searchParams.get("search") || "");
            setCapDateFilter(searchParams.get("date") || "all");
            setCapTypeFilter(searchParams.get("kind") || "all");
            setCapStatusFilter(searchParams.get("status") || "all");
            setCapPortfolioOnly(searchParams.get("portfolio") === "true");
            setCapSort(searchParams.get("sort") || "default");
        }
    }, [searchParams, initialTab]);

    // URL Parametre Güncelleme Fonksiyonları (UI -> URL)
    const updateDividendUrlParams = (newParams: Partial<Record<string, any>>) => {
        setDivPage(1);
        const params = new URLSearchParams(window.location.search);
        params.set("type", "dividend");
        const s = newParams.search !== undefined ? newParams.search : divSearch;
        const d = newParams.date !== undefined ? newParams.date : divDateFilter;
        const st = newParams.status !== undefined ? newParams.status : divStatusFilter;
        const y = newParams.yield !== undefined ? newParams.yield : divYieldFilter;
        const a = newParams.amount !== undefined ? newParams.amount : divAmountFilter;
        const p = newParams.portfolio !== undefined ? newParams.portfolio : divPortfolioOnly;
        const so = newParams.sort !== undefined ? newParams.sort : divSort;

        if (s) params.set("search", s); else params.delete("search");
        if (d && d !== "all" && d !== "custom") params.set("date", d); else params.delete("date");
        if (st && st !== "all") params.set("status", st); else params.delete("status");
        if (y && y !== "all") params.set("yield", y); else params.delete("yield");
        if (a && a !== "all") params.set("amount", a); else params.delete("amount");
        if (p) params.set("portfolio", "true"); else params.delete("portfolio");
        if (so && so !== "default") params.set("sort", so); else params.delete("sort");
        const basePath = TAB_TO_PATH[activeFilter] || "/takvim"; params.delete("type"); const qs = params.toString(); router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    };

    const updateEarningsUrlParams = (newParams: Partial<Record<string, any>>) => {
        setEarnPage(1);
        const params = new URLSearchParams(window.location.search);
        params.set("type", "earnings");
        const s = newParams.search !== undefined ? newParams.search : earnSearch;
        const d = newParams.date !== undefined ? newParams.date : earnDateFilter;
        const pe = newParams.period !== undefined ? newParams.period : earnPeriodFilter;
        const st = newParams.status !== undefined ? newParams.status : earnStatusFilter;
        const p = newParams.portfolio !== undefined ? newParams.portfolio : earnPortfolioOnly;
        const so = newParams.sort !== undefined ? newParams.sort : earnSort;

        if (s) params.set("search", s); else params.delete("search");
        if (d && d !== "all" && d !== "custom") params.set("date", d); else params.delete("date");
        if (pe && pe !== "all") params.set("period", pe); else params.delete("period");
        if (st && st !== "all") params.set("status", st); else params.delete("status");
        if (p) params.set("portfolio", "true"); else params.delete("portfolio");
        if (so && so !== "date-asc") params.set("sort", so); else params.delete("sort");
        const basePath = TAB_TO_PATH[activeFilter] || "/takvim"; params.delete("type"); const qs = params.toString(); router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    };

    const updateIpoUrlParams = (newParams: Partial<Record<string, any>>) => {
        setIpoPage(1);
        const params = new URLSearchParams(window.location.search);
        params.set("type", "ipo");
        const s = newParams.search !== undefined ? newParams.search : ipoSearch;
        const d = newParams.date !== undefined ? newParams.date : ipoDateFilter;
        const st = newParams.status !== undefined ? newParams.status : ipoStatusFilter;
        const pr = newParams.price !== undefined ? newParams.price : ipoPriceFilter;
        const so = newParams.sort !== undefined ? newParams.sort : ipoSort;

        if (s) params.set("search", s); else params.delete("search");
        if (d && d !== "all" && d !== "custom") params.set("date", d); else params.delete("date");
        if (st && st !== "all") params.set("status", st); else params.delete("status");
        if (pr && pr !== "all") params.set("price", pr); else params.delete("price");
        params.delete("portfolio");
        if (so && so !== "default") params.set("sort", so); else params.delete("sort");
        const basePath = TAB_TO_PATH[activeFilter] || "/takvim"; params.delete("type"); const qs = params.toString(); router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    };

    const updateEconomicUrlParams = (newParams: Partial<Record<string, any>>) => {
        setEcoPage(1);
        const params = new URLSearchParams(window.location.search);
        params.set("type", "economic");
        const s = newParams.search !== undefined ? newParams.search : ecoSearch;
        const d = newParams.date !== undefined ? newParams.date : ecoDateFilter;
        const c = newParams.country !== undefined ? newParams.country : ecoCountryFilter;
        const i = newParams.importance !== undefined ? newParams.importance : ecoImportanceFilter;
        const st = newParams.status !== undefined ? newParams.status : ecoStatusFilter;
        const so = newParams.sort !== undefined ? newParams.sort : ecoSort;

        if (s) params.set("search", s); else params.delete("search");
        if (d && d !== "all" && d !== "custom") params.set("date", d); else params.delete("date");
        if (c && c !== "all") params.set("country", c); else params.delete("country");
        if (i && i !== "all") params.set("importance", i); else params.delete("importance");
        if (st && st !== "all") params.set("status", st); else params.delete("status");
        if (so && so !== "default") params.set("sort", so); else params.delete("sort");
        const basePath = TAB_TO_PATH[activeFilter] || "/takvim"; params.delete("type"); const qs = params.toString(); router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    };

    const updateCapitalUrlParams = (newParams: Partial<Record<string, any>>) => {
        setCapPage(1);
        const params = new URLSearchParams(window.location.search);
        const s = newParams.search !== undefined ? newParams.search : capSearch;
        const d = newParams.date !== undefined ? newParams.date : capDateFilter;
        const k = newParams.kind !== undefined ? newParams.kind : capTypeFilter;
        const st = newParams.status !== undefined ? newParams.status : capStatusFilter;
        const p = newParams.portfolio !== undefined ? newParams.portfolio : capPortfolioOnly;
        const so = newParams.sort !== undefined ? newParams.sort : capSort;

        if (s) params.set("search", s); else params.delete("search");
        if (d && d !== "all" && d !== "custom") params.set("date", d); else params.delete("date");
        if (k && k !== "all") params.set("kind", k); else params.delete("kind");
        if (st && st !== "all") params.set("status", st); else params.delete("status");
        if (p) params.set("portfolio", "true"); else params.delete("portfolio");
        if (so && so !== "default") params.set("sort", so); else params.delete("sort");
        params.delete("type");
        const basePath = TAB_TO_PATH.capital;
        const qs = params.toString();
        router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
    };

    const handleFilterSelect = (filterId: CalendarTab) => {
        setActiveFilter(filterId);
        setDivPage(1);
        setEarnPage(1);
        setIpoPage(1);
        setEcoPage(1);
        setCapPage(1);
        router.push(TAB_TO_PATH[filterId] || "/takvim");
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // Veri Çekimi & Canlı Periyodik Yenileme (Akıllı 5 dk SWR Hafıza ile — dönüşte 0ms anında açılır)
    useEffect(() => {
        let isMounted = true;
        const CALENDAR_CACHE_KEY = "public:calendar:all:v2";
        const CALENDAR_TTL_MS = 5 * 60_000;

        interface CalendarBundle {
            earnings: any[];
            dividends: any[];
            ipos: any[];
            economic: any[];
            capital: any[];
        }

        const cached = getCached<CalendarBundle>(CALENDAR_CACHE_KEY, {
            persistSession: true,
            ttlMs: CALENDAR_TTL_MS,
        });
        if (cached?.data) {
            setEarnings(cached.data.earnings);
            setDividends(cached.data.dividends);
            setIpos(cached.data.ipos);
            setEconomicEvents(cached.data.economic);
            if (Array.isArray(cached.data.capital)) {
                setCapitalIncreases(cached.data.capital);
            }
            setLoading(false);
        }

        async function loadData(isInitial = false, forceRefresh = false) {
            if (isInitial && !cached?.data) setLoading(true);
            try {
                const bundle = await fetchWithSwr<CalendarBundle>(
                    CALENDAR_CACHE_KEY,
                    async () => {
                        const [earningsRes, divRes, ipoRes, ecoRes, capRes] = await Promise.all([
                            fetch("/api/halkarz-earnings")
                                .then((r) => r.json() as Promise<{ data?: any[] }>)
                                .catch((): { data?: any[] } => ({ data: [] })),
                            fetch("/api/halkarz-dividends")
                                .then((r) => r.json() as Promise<{ data?: any[] }>)
                                .catch((): { data?: any[] } => ({ data: [] })),
                            fetch("/api/halkarz-ipo")
                                .then((r) => r.json() as Promise<{ data?: any[] }>)
                                .catch((): { data?: any[] } => ({ data: [] })),
                            fetch("/api/calendar")
                                .then((r) => r.json() as Promise<{ data?: any[] }>)
                                .catch((): { data?: any[] } => ({ data: [] })),
                            fetch("/api/halkarz-capital")
                                .then((r) => r.json() as Promise<{ data?: any[] }>)
                                .catch((): { data?: any[] } => ({ data: [] })),
                        ]);
                        return {
                            earnings: earningsRes.data || [],
                            dividends: divRes.data || [],
                            ipos: ipoRes.data || [],
                            economic: ecoRes.data || [],
                            capital: capRes.data || [],
                        };
                    },
                    CALENDAR_TTL_MS,
                    { force: forceRefresh, persistSession: true }
                );

                if (isMounted && bundle) {
                    setEarnings(bundle.earnings);
                    setDividends(bundle.dividends);
                    setIpos(bundle.ipos);
                    setEconomicEvents(bundle.economic);
                    setCapitalIncreases(bundle.capital || []);
                }
            } catch (e) {
                console.error("Calendar data fetch error:", e);
            } finally {
                if (isMounted && isInitial) setLoading(false);
            }
        }

        if (!cached?.isFresh) {
            loadData(!hasInitialData && !cached?.data, false);
        }

        const interval = setInterval(() => {
            if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
            loadData(false, true);
        }, CALENDAR_TTL_MS);

        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                const latest = getCached<CalendarBundle>(CALENDAR_CACHE_KEY, { ttlMs: CALENDAR_TTL_MS });
                if (!latest?.isFresh) {
                    loadData(false, false);
                }
            }
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            isMounted = false;
            clearInterval(interval);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, []);

    // Ay Navigasyon Sınırları
    const minNavDate = useMemo(() => {
        const d = new Date();
        return new Date(d.getFullYear() - 1, d.getMonth(), 1);
    }, []);

    const maxNavDate = useMemo(() => {
        const d = new Date();
        return new Date(d.getFullYear() + 1, d.getMonth() + 2, 1);
    }, []);

    const isPrevMonthDisabled = useMemo(() => {
        const prev = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
        return prev < minNavDate;
    }, [viewDate, minNavDate]);

    const isNextMonthDisabled = useMemo(() => {
        const next = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
        return next > maxNavDate;
    }, [viewDate, maxNavDate]);

    const handlePrevMonth = () => {
        if (isPrevMonthDisabled) return;
        const d = new Date(viewDate);
        d.setMonth(d.getMonth() - 1);
        setViewDate(d);
    };

    const handleNextMonth = () => {
        if (isNextMonthDisabled) return;
        const d = new Date(viewDate);
        d.setMonth(d.getMonth() + 1);
        setViewDate(d);
    };

    const handleToday = () => {
        const today = new Date();
        setSelectedDate(today);
        setViewDate(today);
    };

    // Portföy Sembol Seti
    const portfolioSymbols = useMemo(() => {
        return new Set((myAssets || []).map((a: any) => normalizeSymbol(a.symbol)));
    }, [myAssets]);

    // ==========================================
    // 1. TEMETTÜ FİLTRELEME & SIRALAMA
    // ==========================================
    const filteredDividends = useMemo(() => {
        let list = [...dividends];
        if (divSearch.trim()) {
            const q = divSearch.trim().toLowerCase();
            list = list.filter(
                (item) =>
                    (item.symbol || "").toLowerCase().includes(q) ||
                    (item.companyName || "").toLowerCase().includes(q)
            );
        }
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

        if (divDateFilter !== "all") {
            list = list.filter((item) => {
                if (!isDividendDateAnnounced(item)) return false;
                const ts = getItemTimestamp(item, "paymentDate");
                if (!ts) return false;
                if (divDateFilter === "custom") {
                    return isTimestampInCustomRange(ts, divCustomRange);
                }
                const itemDate = new Date(ts);
                if (divDateFilter === "today") return itemDate.toDateString() === now.toDateString();
                if (divDateFilter === "this-week") {
                    const diffDays = (itemDate.getTime() - now.getTime()) / (1000 * 3600 * 24);
                    return diffDays >= -1 && diffDays <= 7;
                }
                if (divDateFilter === "this-month") {
                    return (
                        itemDate.getMonth() === now.getMonth() &&
                        itemDate.getFullYear() === now.getFullYear()
                    );
                }
                return true;
            });
        }

        if (divStatusFilter !== "all") {
            list = list.filter((item) => {
                const isAnnounced = isDividendDateAnnounced(item);
                if (!isAnnounced) return divStatusFilter === "upcoming";
                const ts = getItemTimestamp(item, "paymentDate");
                return divStatusFilter === "upcoming" ? ts >= todayStart : ts < todayStart;
            });
        }
        if (divYieldFilter !== "all") {
            list = list.filter((item) => {
                const y = getItemYield(item);
                if (divYieldFilter === "0-2") return y > 0 && y <= 2;
                if (divYieldFilter === "2-5") return y > 2 && y <= 5;
                if (divYieldFilter === "5plus") return y > 5;
                return true;
            });
        }
        if (divAmountFilter !== "all") {
            list = list.filter((item) => {
                const amt = getItemAmount(item);
                if (divAmountFilter === "low") return amt > 0 && amt < 2;
                if (divAmountFilter === "medium") return amt >= 2 && amt <= 10;
                if (divAmountFilter === "high") return amt > 10;
                return true;
            });
        }
        if (divPortfolioOnly) {
            list = list.filter((item) => portfolioSymbols.has(normalizeSymbol(item.symbol)));
        }

        if (divSort === "date-asc" || divSort === "date-desc") {
            list = list.filter((item) => isDividendDateAnnounced(item));
        }

        list.sort((a, b) => {
            const hasDateA = isDividendDateAnnounced(a);
            const hasDateB = isDividendDateAnnounced(b);
            const tsA = getItemTimestamp(a, "paymentDate");
            const tsB = getItemTimestamp(b, "paymentDate");
            const yA = getItemYield(a);
            const yB = getItemYield(b);
            const amtA = getItemAmount(a);
            const amtB = getItemAmount(b);

            if (divSort === "default") {
                if (hasDateA && !hasDateB) return -1;
                if (!hasDateA && hasDateB) return 1;
                if (!hasDateA && !hasDateB) return (a.symbol || "").localeCompare(b.symbol || "");
                return tsA - tsB;
            }
            if (divSort === "date-asc") return tsA - tsB;
            if (divSort === "date-desc") return tsB - tsA;

            if (hasDateA && !hasDateB) return -1;
            if (!hasDateA && hasDateB) return 1;

            if (divSort === "yield-desc") return yB - yA;
            if (divSort === "yield-asc") return yA - yB;
            if (divSort === "amount-desc") return amtB - amtA;
            if (divSort === "name-asc") return (a.companyName || "").localeCompare(b.companyName || "");
            if (divSort === "name-desc") return (b.companyName || "").localeCompare(a.companyName || "");
            return 0;
        });

        return list;
    }, [
        dividends,
        divSearch,
        divDateFilter,
        divCustomRange,
        divStatusFilter,
        divYieldFilter,
        divAmountFilter,
        divPortfolioOnly,
        divSort,
        portfolioSymbols,
    ]);

    const divActiveChips = useMemo<ActiveFilterChip[]>(() => {
        const chips: ActiveFilterChip[] = [];
        if (divSearch.trim()) {
            chips.push({
                id: "search",
                label: `Arama: "${divSearch}"`,
                clear: () => {
                    setDivSearch("");
                    updateDividendUrlParams({ search: "" });
                },
            });
        }
        if (divDateFilter !== "all") {
            const labels: Record<string, string> = {
                today: "Bugün",
                "this-week": "Bu Hafta",
                "this-month": "Bu Ay",
                custom: divCustomRange
                    ? `${formatIsoToTr(divCustomRange.start)} - ${formatIsoToTr(divCustomRange.end)}`
                    : "Özel Aralık",
            };
            chips.push({
                id: "date",
                label: `Tarih: ${labels[divDateFilter] || divDateFilter}`,
                clear: () => {
                    setDivDateFilter("all");
                    setDivCustomRange(null);
                    updateDividendUrlParams({ date: "all" });
                },
            });
        }
        if (divStatusFilter !== "all") {
            chips.push({
                id: "status",
                label: `Durum: ${divStatusFilter === "upcoming" ? "Yaklaşan" : "Ödendi"}`,
                clear: () => {
                    setDivStatusFilter("all");
                    updateDividendUrlParams({ status: "all" });
                },
            });
        }
        if (divYieldFilter !== "all") {
            const labels: Record<string, string> = { "0-2": "%0–2", "2-5": "%2–5", "5plus": "%5+" };
            chips.push({
                id: "yield",
                label: `Verim: ${labels[divYieldFilter]}`,
                clear: () => {
                    setDivYieldFilter("all");
                    updateDividendUrlParams({ yield: "all" });
                },
            });
        }
        if (divAmountFilter !== "all") {
            const labels: Record<string, string> = {
                low: "Düşük (<2 TL)",
                medium: "Orta (2–10 TL)",
                high: "Yüksek (>10 TL)",
            };
            chips.push({
                id: "amount",
                label: `Tutar: ${labels[divAmountFilter]}`,
                clear: () => {
                    setDivAmountFilter("all");
                    updateDividendUrlParams({ amount: "all" });
                },
            });
        }
        if (divPortfolioOnly) {
            chips.push({
                id: "portfolio",
                label: "Portföyümdekiler",
                clear: () => {
                    setDivPortfolioOnly(false);
                    updateDividendUrlParams({ portfolio: false });
                },
            });
        }
        return chips;
    }, [divSearch, divDateFilter, divCustomRange, divStatusFilter, divYieldFilter, divAmountFilter, divPortfolioOnly]);

    const divTotalPages = Math.ceil(filteredDividends.length / pageSize) || 1;
    const paginatedDividends = useMemo(() => {
        const start = (divPage - 1) * pageSize;
        return filteredDividends.slice(start, start + pageSize);
    }, [filteredDividends, divPage, pageSize]);

    const clearAllDividendFilters = () => {
        setDivSearch("");
        setDivDateFilter("all");
        setDivCustomRange(null);
        setDivStatusFilter("all");
        setDivYieldFilter("all");
        setDivAmountFilter("all");
        setDivPortfolioOnly(false);
        setDivSort("default");
        setDivPage(1);
        router.replace("/dashboard/calendar?type=dividend", { scroll: false });
    };

    // ==========================================
    // 2. BİLANÇO FİLTRELEME & SIRALAMA
    // ==========================================
    const filteredEarnings = useMemo(() => {
        let list = [...earnings];
        if (earnSearch.trim()) {
            const q = earnSearch.trim().toLowerCase();
            list = list.filter(
                (item) =>
                    (item.symbol || "").toLowerCase().includes(q) ||
                    (item.companyName || "").toLowerCase().includes(q)
            );
        }
        const now = new Date();
        if (earnDateFilter !== "all") {
            list = list.filter((item) => {
                const ts = getItemTimestamp(item, "earningsDate");
                if (!ts) return false;
                if (earnDateFilter === "custom") {
                    return isTimestampInCustomRange(ts, earnCustomRange);
                }
                const itemDate = new Date(ts);
                if (earnDateFilter === "today") return itemDate.toDateString() === now.toDateString();
                if (earnDateFilter === "this-week") {
                    const diffDays = (itemDate.getTime() - now.getTime()) / (1000 * 3600 * 24);
                    return diffDays >= -1 && diffDays <= 7;
                }
                if (earnDateFilter === "this-month") {
                    return (
                        itemDate.getMonth() === now.getMonth() &&
                        itemDate.getFullYear() === now.getFullYear()
                    );
                }
                if (earnDateFilter === "next-3-months") {
                    const diffDays = (itemDate.getTime() - now.getTime()) / (1000 * 3600 * 24);
                    return diffDays >= 0 && diffDays <= 90;
                }
                return true;
            });
        }
        if (earnPeriodFilter !== "all") {
            list = list.filter((item) => {
                const str = (item.earningsDate || item.period || "").toLowerCase();
                if (earnPeriodFilter === "1q") return str.includes("1ç") || str.includes("1q");
                if (earnPeriodFilter === "2q") return str.includes("2ç") || str.includes("2q");
                if (earnPeriodFilter === "3q") return str.includes("3ç") || str.includes("3q");
                if (earnPeriodFilter === "4q")
                    return str.includes("4ç") || str.includes("4q") || str.includes("yıllık");
                return true;
            });
        }
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

        if (earnStatusFilter !== "all") {
            list = list.filter((item) => {
                const ts = getItemTimestamp(item, "earningsDate");
                if (!ts) return true;
                return earnStatusFilter === "upcoming" ? ts >= todayStart : ts < todayStart;
            });
        }
        if (earnPortfolioOnly) {
            list = list.filter((item) => portfolioSymbols.has(normalizeSymbol(item.symbol)));
        }

        // En Yakın Tarih seçiliyken yalnızca yaklaşan bilançolar (açıklananlar hariç) en yakından uzağa gösterilir
        if (earnSort === "date-asc" && earnStatusFilter !== "completed") {
            list = list.filter((item) => {
                const ts = getItemTimestamp(item, "earningsDate");
                if (ts > 0) return ts >= todayStart;
                return item.daysLeft !== undefined ? item.daysLeft >= 0 : true;
            });
        }

        list.sort((a, b) => {
            const tsA = getItemTimestamp(a, "earningsDate");
            const tsB = getItemTimestamp(b, "earningsDate");
            if (earnSort === "date-asc") return (tsA || Infinity) - (tsB || Infinity);
            if (earnSort === "date-desc") return tsB - tsA;
            if (earnSort === "name-asc") return (a.companyName || "").localeCompare(b.companyName || "");
            if (earnSort === "name-desc") return (b.companyName || "").localeCompare(a.companyName || "");

            // Varsayılan (Tümü): Yaklaşanlar en yakından uzağa, ardından açıklananlar en yeniden eskiye
            const upA = tsA >= todayStart;
            const upB = tsB >= todayStart;
            if (upA && !upB) return -1;
            if (!upA && upB) return 1;
            if (upA && upB) return tsA - tsB;
            return tsB - tsA;
        });
        return list;
    }, [
        earnings,
        earnSearch,
        earnDateFilter,
        earnCustomRange,
        earnPeriodFilter,
        earnStatusFilter,
        earnPortfolioOnly,
        earnSort,
        portfolioSymbols,
    ]);

    const earnActiveChips = useMemo<ActiveFilterChip[]>(() => {
        const chips: ActiveFilterChip[] = [];
        if (earnSearch.trim()) {
            chips.push({
                id: "search",
                label: `Arama: "${earnSearch}"`,
                clear: () => {
                    setEarnSearch("");
                    updateEarningsUrlParams({ search: "" });
                },
            });
        }
        if (earnDateFilter !== "all") {
            const labels: Record<string, string> = {
                today: "Bugün",
                "this-week": "Bu Hafta",
                "this-month": "Bu Ay",
                "next-3-months": "Önümüzdeki 3 Ay",
                custom: earnCustomRange
                    ? `${formatIsoToTr(earnCustomRange.start)} - ${formatIsoToTr(earnCustomRange.end)}`
                    : "Özel Aralık",
            };
            chips.push({
                id: "date",
                label: `Tarih: ${labels[earnDateFilter] || earnDateFilter}`,
                clear: () => {
                    setEarnDateFilter("all");
                    setEarnCustomRange(null);
                    updateEarningsUrlParams({ date: "all" });
                },
            });
        }
        if (earnPeriodFilter !== "all") {
            const labels: Record<string, string> = {
                "1q": "1. Çeyrek (1Ç)",
                "2q": "2. Çeyrek (2Ç)",
                "3q": "3. Çeyrek (3Ç)",
                "4q": "4. Çeyrek (Yıllık)",
            };
            chips.push({
                id: "period",
                label: `Dönem: ${labels[earnPeriodFilter]}`,
                clear: () => {
                    setEarnPeriodFilter("all");
                    updateEarningsUrlParams({ period: "all" });
                },
            });
        }
        if (earnStatusFilter !== "all") {
            chips.push({
                id: "status",
                label: `Durum: ${earnStatusFilter === "upcoming" ? "Yaklaşan" : "Açıklanan"}`,
                clear: () => {
                    setEarnStatusFilter("all");
                    updateEarningsUrlParams({ status: "all" });
                },
            });
        }
        if (earnPortfolioOnly) {
            chips.push({
                id: "portfolio",
                label: "Portföyümdekiler",
                clear: () => {
                    setEarnPortfolioOnly(false);
                    updateEarningsUrlParams({ portfolio: false });
                },
            });
        }
        return chips;
    }, [earnSearch, earnDateFilter, earnCustomRange, earnPeriodFilter, earnStatusFilter, earnPortfolioOnly]);

    const earnTotalPages = Math.ceil(filteredEarnings.length / pageSize) || 1;
    const paginatedEarnings = useMemo(() => {
        const start = (earnPage - 1) * pageSize;
        return filteredEarnings.slice(start, start + pageSize);
    }, [filteredEarnings, earnPage, pageSize]);

    const clearAllEarningsFilters = () => {
        setEarnSearch("");
        setEarnDateFilter("all");
        setEarnCustomRange(null);
        setEarnPeriodFilter("all");
        setEarnStatusFilter("all");
        setEarnPortfolioOnly(false);
        setEarnSort("date-asc");
        setEarnPage(1);
        router.replace("/dashboard/calendar?type=earnings", { scroll: false });
    };

    // ==========================================
    // 3. HALKA ARZ FİLTRELEME & SIRALAMA
    // ==========================================
    const filteredIpos = useMemo(() => {
        let list = [...ipos];
        if (ipoSearch.trim()) {
            const q = ipoSearch.trim().toLowerCase();
            list = list.filter(
                (item) =>
                    (item.symbol || "").toLowerCase().includes(q) ||
                    (item.companyName || "").toLowerCase().includes(q)
            );
        }
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const todayEnd = todayStart + 24 * 60 * 60 * 1000 - 1;

        if (ipoDateFilter !== "all") {
            list = list.filter((item) => {
                const range = getIpoTimeRange(item);
                if (!range) return false;
                if (ipoDateFilter === "custom" && ipoCustomRange?.start && ipoCustomRange?.end) {
                    const cs = new Date(`${ipoCustomRange.start}T00:00:00`).getTime();
                    const ce = new Date(`${ipoCustomRange.end}T23:59:59`).getTime();
                    return range.start <= ce && range.end >= cs;
                }
                if (ipoDateFilter === "today") {
                    return range.start <= todayEnd && range.end >= todayStart;
                }
                if (ipoDateFilter === "this-week") {
                    const dayOfWeek = now.getDay();
                    const diffMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
                    const weekStart = new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate() + diffMon
                    ).getTime();
                    const weekEnd = weekStart + 7 * 24 * 60 * 60 * 1000 - 1;
                    return range.start <= weekEnd && range.end >= weekStart;
                }
                if (ipoDateFilter === "this-month") {
                    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
                    const monthEnd = new Date(
                        now.getFullYear(),
                        now.getMonth() + 1,
                        0,
                        23,
                        59,
                        59,
                        999
                    ).getTime();
                    return range.start <= monthEnd && range.end >= monthStart;
                }
                return true;
            });
        }

        if (ipoStatusFilter !== "all") {
            list = list.filter((item) => {
                const st = `${item.status || ""} ${item.badge || ""}`.toLowerCase();
                if (ipoStatusFilter === "talep-toplama") return isIpoDateAnnounced(item);
                if (ipoStatusFilter === "taslak") return st.includes("taslak");
                if (ipoStatusFilter === "basvuru")
                    return (
                        st.includes("başvuru") ||
                        st.includes("basvuru") ||
                        st.includes("spk onay") ||
                        st.includes("onay")
                    );
                if (ipoStatusFilter === "ertelendi")
                    return st.includes("ertelendi") || st.includes("ertele");
                if (ipoStatusFilter === "reddedildi")
                    return st.includes("reddedildi") || st.includes("ret");
                if (ipoStatusFilter === "iptal-edildi") return st.includes("iptal");
                return true;
            });
        }

        if (ipoPriceFilter !== "all") {
            list = list.filter((item) => {
                const p = parseFloat(item.priceFormatted || item.offerPrice || "0");
                if (ipoPriceFilter === "0-25") return p > 0 && p <= 25;
                if (ipoPriceFilter === "25-50") return p > 25 && p <= 50;
                if (ipoPriceFilter === "50-100") return p > 50 && p <= 100;
                if (ipoPriceFilter === "100plus") return p > 100;
                return true;
            });
        }

        if (ipoSort === "date-asc" || ipoSort === "date-desc") {
            list = list.filter((item) => isIpoDateAnnounced(item));
        }

        list.sort((a, b) => {
            if (ipoSort === "name-asc") return (a.companyName || "").localeCompare(b.companyName || "");
            if (ipoSort === "name-desc") return (b.companyName || "").localeCompare(a.companyName || "");
            if (ipoSort === "date-desc") return compareIposByTalepToplama(b, a);
            return compareIposByTalepToplama(a, b);
        });

        return list;
    }, [ipos, ipoSearch, ipoDateFilter, ipoCustomRange, ipoStatusFilter, ipoPriceFilter, ipoSort]);

    const ipoActiveChips = useMemo<ActiveFilterChip[]>(() => {
        const chips: ActiveFilterChip[] = [];
        if (ipoSearch.trim()) {
            chips.push({
                id: "search",
                label: `Arama: "${ipoSearch}"`,
                clear: () => {
                    setIpoSearch("");
                    updateIpoUrlParams({ search: "" });
                },
            });
        }
        if (ipoDateFilter !== "all") {
            const labels: Record<string, string> = {
                today: "Bugün",
                "this-week": "Bu Hafta",
                "this-month": "Bu Ay",
                custom: ipoCustomRange
                    ? `${formatIsoToTr(ipoCustomRange.start)} - ${formatIsoToTr(ipoCustomRange.end)}`
                    : "Özel Aralık",
            };
            chips.push({
                id: "date",
                label: `Tarih: ${labels[ipoDateFilter] || ipoDateFilter}`,
                clear: () => {
                    setIpoDateFilter("all");
                    setIpoCustomRange(null);
                    updateIpoUrlParams({ date: "all" });
                },
            });
        }
        if (ipoStatusFilter !== "all") {
            const labels: Record<string, string> = {
                "talep-toplama": "Talep Toplama",
                taslak: "Taslak",
                basvuru: "Başvuru Sürecinde",
                ertelendi: "Ertelendi",
                reddedildi: "Reddedildi",
                "iptal-edildi": "İptal Edildi",
            };
            chips.push({
                id: "status",
                label: `Durum: ${labels[ipoStatusFilter] || ipoStatusFilter}`,
                clear: () => {
                    setIpoStatusFilter("all");
                    updateIpoUrlParams({ status: "all" });
                },
            });
        }
        if (ipoPriceFilter !== "all") {
            const labels: Record<string, string> = {
                "0-25": "0–25 TL",
                "25-50": "25–50 TL",
                "50-100": "50–100 TL",
                "100plus": "100 TL+",
            };
            chips.push({
                id: "price",
                label: `Fiyat: ${labels[ipoPriceFilter]}`,
                clear: () => {
                    setIpoPriceFilter("all");
                    updateIpoUrlParams({ price: "all" });
                },
            });
        }
        return chips;
    }, [ipoSearch, ipoDateFilter, ipoCustomRange, ipoStatusFilter, ipoPriceFilter]);

    const ipoTotalPages = Math.ceil(filteredIpos.length / pageSize) || 1;
    const paginatedIpos = useMemo(() => {
        const start = (ipoPage - 1) * pageSize;
        return filteredIpos.slice(start, start + pageSize);
    }, [filteredIpos, ipoPage, pageSize]);

    const clearAllIpoFilters = () => {
        setIpoSearch("");
        setIpoDateFilter("all");
        setIpoCustomRange(null);
        setIpoStatusFilter("all");
        setIpoPriceFilter("all");
        setIpoSort("default");
        setIpoPage(1);
        router.replace("/dashboard/calendar?type=ipo", { scroll: false });
    };

    // ==========================================
    // 4. EKONOMİK TAKVİM FİLTRELEME & SIRALAMA
    // ==========================================
    const filteredEconomicEvents = useMemo(() => {
        let list = [...economicEvents];

        // Mevcut kural: Çin, Japonya ve Almanya verilerini filtrele
        list = list.filter((item) => {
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

        if (ecoSearch.trim()) {
            const q = ecoSearch.trim().toLowerCase();
            list = list.filter(
                (item) =>
                    (item.event || "").toLowerCase().includes(q) ||
                    (item.country || "").toLowerCase().includes(q) ||
                    (item.currency || "").toLowerCase().includes(q)
            );
        }

        const now = new Date();
        if (ecoDateFilter !== "all") {
            list = list.filter((item) => {
                if (ecoDateFilter === "custom") {
                    const ts = getEconomicEventTimestamp(item);
                    return isTimestampInCustomRange(ts, ecoCustomRange);
                }
                if (ecoDateFilter === "today") return isEconomicDateMatch(item, now);
                if (ecoDateFilter === "tomorrow") {
                    const tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
                    return isEconomicDateMatch(item, tom);
                }
                if (ecoDateFilter === "this-week") {
                    const ts = getEconomicEventTimestamp(item);
                    if (!ts) return false;
                    const dayOfWeek = now.getDay();
                    const diffMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
                    const weekStart = new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate() + diffMon
                    ).getTime();
                    const weekEnd = weekStart + 7 * 24 * 60 * 60 * 1000 - 1;
                    return ts >= weekStart && ts <= weekEnd;
                }
                if (ecoDateFilter === "this-month") {
                    const ts = getEconomicEventTimestamp(item);
                    if (!ts) return false;
                    const d = new Date(ts);
                    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                }
                return true;
            });
        }

        if (ecoCountryFilter !== "all") {
            list = list.filter((item) => {
                const c = (item.country || item.currency || "").toLowerCase();
                if (ecoCountryFilter === "tr")
                    return c.includes("tr") || c.includes("try") || c.includes("türkiye");
                if (ecoCountryFilter === "us")
                    return c.includes("us") || c.includes("usd") || c.includes("abd");
                if (ecoCountryFilter === "eu")
                    return c.includes("eu") || c.includes("eur") || c.includes("euro");
                if (ecoCountryFilter === "uk")
                    return c.includes("uk") || c.includes("gbp") || c.includes("ingiltere");
                return true;
            });
        }

        if (ecoImportanceFilter !== "all") {
            list = list.filter((item) => {
                const lvl = getEconomicImpactLevel(item.impact);
                if (ecoImportanceFilter === "high") return lvl === 3;
                if (ecoImportanceFilter === "medium") return lvl === 2;
                if (ecoImportanceFilter === "low") return lvl === 1;
                return true;
            });
        }

        if (ecoStatusFilter !== "all") {
            list = list.filter((item) => {
                const hasActual = isEconomicEventReleased(item);
                return ecoStatusFilter === "announced" ? hasActual : !hasActual;
            });
        }

        if (ecoSort === "date-asc") {
            list = list.filter((item) => !isEconomicEventReleased(item));
        }

        list.sort((a, b) => {
            if (ecoSort === "importance-desc") {
                return getEconomicImpactLevel(b.impact) - getEconomicImpactLevel(a.impact);
            }
            if (ecoSort === "name-asc") {
                return (a.event || "").localeCompare(b.event || "");
            }
            if (ecoSort === "date-asc") {
                const tsA = getEconomicEventTimestamp(a);
                const tsB = getEconomicEventTimestamp(b);
                return (tsA || Infinity) - (tsB || Infinity);
            }
            const tsA = getEconomicEventTimestamp(a);
            const tsB = getEconomicEventTimestamp(b);
            if (tsA && tsB) return tsA - tsB;
            return 0;
        });

        return list;
    }, [
        economicEvents,
        ecoSearch,
        ecoDateFilter,
        ecoCustomRange,
        ecoCountryFilter,
        ecoImportanceFilter,
        ecoStatusFilter,
        ecoSort,
    ]);

    const ecoActiveChips = useMemo<ActiveFilterChip[]>(() => {
        const chips: ActiveFilterChip[] = [];
        if (ecoSearch.trim()) {
            chips.push({
                id: "search",
                label: `Arama: "${ecoSearch}"`,
                clear: () => {
                    setEcoSearch("");
                    updateEconomicUrlParams({ search: "" });
                },
            });
        }
        if (ecoDateFilter !== "all") {
            const labels: Record<string, string> = {
                today: "Bugün",
                tomorrow: "Yarın",
                "this-week": "Bu Hafta",
                "this-month": "Bu Ay",
                custom: ecoCustomRange
                    ? `${formatIsoToTr(ecoCustomRange.start)} - ${formatIsoToTr(ecoCustomRange.end)}`
                    : "Özel Aralık",
            };
            chips.push({
                id: "date",
                label: `Tarih: ${labels[ecoDateFilter] || ecoDateFilter}`,
                clear: () => {
                    setEcoDateFilter("all");
                    setEcoCustomRange(null);
                    updateEconomicUrlParams({ date: "all" });
                },
            });
        }
        if (ecoCountryFilter !== "all") {
            const labels: Record<string, string> = {
                tr: "Türkiye (TR)",
                us: "ABD (USD)",
                eu: "Euro Bölgesi (AB)",
                uk: "İngiltere (UK)",
            };
            chips.push({
                id: "country",
                label: `Ülke: ${labels[ecoCountryFilter] || ecoCountryFilter}`,
                clear: () => {
                    setEcoCountryFilter("all");
                    updateEconomicUrlParams({ country: "all" });
                },
            });
        }
        if (ecoImportanceFilter !== "all") {
            const labels: Record<string, string> = {
                high: "Yüksek Önem",
                medium: "Orta Önem",
                low: "Düşük Önem",
            };
            chips.push({
                id: "importance",
                label: `Önem: ${labels[ecoImportanceFilter]}`,
                clear: () => {
                    setEcoImportanceFilter("all");
                    updateEconomicUrlParams({ importance: "all" });
                },
            });
        }
        if (ecoStatusFilter !== "all") {
            chips.push({
                id: "status",
                label: `Durum: ${ecoStatusFilter === "announced" ? "Açıklandı" : "Bekleniyor"}`,
                clear: () => {
                    setEcoStatusFilter("all");
                    updateEconomicUrlParams({ status: "all" });
                },
            });
        }
        return chips;
    }, [ecoSearch, ecoDateFilter, ecoCustomRange, ecoCountryFilter, ecoImportanceFilter, ecoStatusFilter]);

    const ecoTotalPages = Math.ceil(filteredEconomicEvents.length / pageSize) || 1;
    const paginatedEconomicEvents = useMemo(() => {
        const start = (ecoPage - 1) * pageSize;
        return filteredEconomicEvents.slice(start, start + pageSize);
    }, [filteredEconomicEvents, ecoPage, pageSize]);

    const clearAllEconomicFilters = () => {
        setEcoSearch("");
        setEcoDateFilter("all");
        setEcoCustomRange(null);
        setEcoCountryFilter("all");
        setEcoImportanceFilter("all");
        setEcoStatusFilter("all");
        setEcoSort("default");
        setEcoPage(1);
        router.replace("/dashboard/calendar?type=economic", { scroll: false });
    };

    // ==========================================
    // 5. SERMAYE ARTIRIMI FİLTRELEME & SIRALAMA
    // ==========================================
    const capitalTypeCounts = useMemo(
        () => ({
            bedelsiz: capitalIncreases.filter((i) => i.type === "bedelsiz").length,
            bedelli: capitalIncreases.filter((i) => i.type === "bedelli").length,
            tahsisli: capitalIncreases.filter((i) => i.type === "tahsisli").length,
        }),
        [capitalIncreases]
    );

    const filteredCapitalIncreases = useMemo(() => {
        let list = [...capitalIncreases];

        if (capSearch.trim()) {
            const q = capSearch.trim().toLowerCase();
            list = list.filter(
                (item) =>
                    (item.symbol || "").toLowerCase().includes(q) ||
                    (item.companyName || "").toLowerCase().includes(q)
            );
        }

        if (capTypeFilter !== "all") {
            list = list.filter((item) => item.type === capTypeFilter);
        }

        if (capStatusFilter !== "all") {
            list = list.filter((item) => {
                if (capStatusFilter === "dated") return isCapitalDateAnnounced(item);
                if (capStatusFilter === "spk-approved") return Boolean(item.isSpkApproved);
                if (capStatusFilter === "pending") return !item.isSpkApproved && !isCapitalDateAnnounced(item);
                return true;
            });
        }

        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const todayEnd = todayStart + 24 * 60 * 60 * 1000 - 1;

        if (capDateFilter !== "all") {
            list = list.filter((item) => {
                const range = getCapitalTimeRange(item);
                if (!range) return false;
                if (capDateFilter === "custom" && capCustomRange?.start && capCustomRange?.end) {
                    const cs = new Date(`${capCustomRange.start}T00:00:00`).getTime();
                    const ce = new Date(`${capCustomRange.end}T23:59:59`).getTime();
                    return range.start <= ce && range.end >= cs;
                }
                if (capDateFilter === "today") {
                    return range.start <= todayEnd && range.end >= todayStart;
                }
                if (capDateFilter === "this-week") {
                    const dayOfWeek = now.getDay();
                    const diffMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
                    const weekStart = new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate() + diffMon
                    ).getTime();
                    const weekEnd = weekStart + 7 * 24 * 60 * 60 * 1000 - 1;
                    return range.start <= weekEnd && range.end >= weekStart;
                }
                if (capDateFilter === "this-month") {
                    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
                    const monthEnd = new Date(
                        now.getFullYear(),
                        now.getMonth() + 1,
                        0,
                        23,
                        59,
                        59,
                        999
                    ).getTime();
                    return range.start <= monthEnd && range.end >= monthStart;
                }
                return true;
            });
        }

        if (capPortfolioOnly) {
            list = list.filter((item) => portfolioSymbols.has(normalizeSymbol(item.symbol)));
        }

        if (capSort === "date-asc") {
            list = list.filter((item) => Boolean(getCapitalTimeRange(item)));
        }

        list.sort((a, b) => {
            if (capSort === "rate-desc") return (b.ratePercent || 0) - (a.ratePercent || 0);
            if (capSort === "ykk-desc") return (b.ykkTimestamp || 0) - (a.ykkTimestamp || 0);
            if (capSort === "name-asc") return (a.companyName || "").localeCompare(b.companyName || "");
            if (capSort === "date-asc") {
                const ra = getCapitalTimeRange(a)?.start || Infinity;
                const rb = getCapitalTimeRange(b)?.start || Infinity;
                return ra - rb;
            }
            return compareCapitalItemsDefault(a, b);
        });

        return list;
    }, [
        capitalIncreases,
        capSearch,
        capDateFilter,
        capCustomRange,
        capTypeFilter,
        capStatusFilter,
        capPortfolioOnly,
        capSort,
        portfolioSymbols,
    ]);

    const capActiveChips = useMemo<ActiveFilterChip[]>(() => {
        const chips: ActiveFilterChip[] = [];
        if (capSearch.trim()) {
            chips.push({
                id: "search",
                label: `Arama: "${capSearch}"`,
                clear: () => {
                    setCapSearch("");
                    updateCapitalUrlParams({ search: "" });
                },
            });
        }
        if (capDateFilter !== "all") {
            const labels: Record<string, string> = {
                today: "Bugün",
                "this-week": "Bu Hafta",
                "this-month": "Bu Ay",
                custom: capCustomRange
                    ? `${formatIsoToTr(capCustomRange.start)} - ${formatIsoToTr(capCustomRange.end)}`
                    : "Özel Aralık",
            };
            chips.push({
                id: "date",
                label: `Tarih: ${labels[capDateFilter] || capDateFilter}`,
                clear: () => {
                    setCapDateFilter("all");
                    setCapCustomRange(null);
                    updateCapitalUrlParams({ date: "all" });
                },
            });
        }
        if (capTypeFilter !== "all") {
            const labels: Record<string, string> = {
                bedelsiz: "Bedelsiz",
                bedelli: "Bedelli",
                tahsisli: "Tahsisli",
            };
            chips.push({
                id: "kind",
                label: `Tür: ${labels[capTypeFilter] || capTypeFilter}`,
                clear: () => {
                    setCapTypeFilter("all");
                    updateCapitalUrlParams({ kind: "all" });
                },
            });
        }
        if (capStatusFilter !== "all") {
            const labels: Record<string, string> = {
                dated: "Tarih Kesinleşti",
                "spk-approved": "SPK Onaylı",
                pending: "Onay Bekliyor",
            };
            chips.push({
                id: "status",
                label: `Durum: ${labels[capStatusFilter] || capStatusFilter}`,
                clear: () => {
                    setCapStatusFilter("all");
                    updateCapitalUrlParams({ status: "all" });
                },
            });
        }
        if (capPortfolioOnly) {
            chips.push({
                id: "portfolio",
                label: "Portföyümdekiler",
                clear: () => {
                    setCapPortfolioOnly(false);
                    updateCapitalUrlParams({ portfolio: false });
                },
            });
        }
        return chips;
    }, [capSearch, capDateFilter, capCustomRange, capTypeFilter, capStatusFilter, capPortfolioOnly]);

    const capTotalPages = Math.ceil(filteredCapitalIncreases.length / pageSize) || 1;
    const paginatedCapitalIncreases = useMemo(() => {
        const start = (capPage - 1) * pageSize;
        return filteredCapitalIncreases.slice(start, start + pageSize);
    }, [filteredCapitalIncreases, capPage, pageSize]);

    const clearAllCapitalFilters = () => {
        setCapSearch("");
        setCapDateFilter("all");
        setCapCustomRange(null);
        setCapTypeFilter("all");
        setCapStatusFilter("all");
        setCapPortfolioOnly(false);
        setCapSort("default");
        setCapPage(1);
        router.replace("/takvim/sermaye-artirimi", { scroll: false });
    };

    // ==========================================
    // VIEW DISPATCH (6 Dedicated Editorial Views)
    // ==========================================
    if (activeFilter === "capital") {
        return (
            <CapitalIncreaseCalendarView
                isPublic={true}
                items={paginatedCapitalIncreases}
                totalCount={filteredCapitalIncreases.length}
                typeCounts={capitalTypeCounts}
                loading={loading}
                search={capSearch}
                dateFilter={capDateFilter}
                customDateRange={capCustomRange}
                typeFilter={capTypeFilter}
                statusFilter={capStatusFilter}
                portfolioOnly={capPortfolioOnly}
                sort={capSort}
                activeChips={capActiveChips}
                currentPage={capPage}
                totalPages={capTotalPages}
                itemsPerPage={pageSize}
                onBack={() => handleFilterSelect("all")}
                onSearchChange={(v) => {
                    setCapSearch(v);
                    updateCapitalUrlParams({ search: v });
                }}
                onDateChange={(preset, customRange) => {
                    setCapDateFilter(preset);
                    setCapCustomRange(customRange || null);
                    updateCapitalUrlParams({ date: preset });
                }}
                onTypeChange={(v) => {
                    setCapTypeFilter(v);
                    updateCapitalUrlParams({ kind: v });
                }}
                onStatusChange={(v) => {
                    setCapStatusFilter(v);
                    updateCapitalUrlParams({ status: v });
                }}
                onPortfolioToggle={() => {
                    const next = !capPortfolioOnly;
                    setCapPortfolioOnly(next);
                    updateCapitalUrlParams({ portfolio: next });
                }}
                onSortChange={(v) => {
                    setCapSort(v);
                    updateCapitalUrlParams({ sort: v });
                }}
                onClearAll={clearAllCapitalFilters}
                onPageChange={setCapPage}
                onItemsPerPageChange={handlePageSizeChange}
            />
        );
    }

    if (activeFilter === "economic") {
        return (
            <EconomicCalendarView
                isPublic={true}
                items={paginatedEconomicEvents}
                totalCount={filteredEconomicEvents.length}
                loading={loading}
                search={ecoSearch}
                dateFilter={ecoDateFilter}
                customDateRange={ecoCustomRange}
                countryFilter={ecoCountryFilter}
                importanceFilter={ecoImportanceFilter}
                statusFilter={ecoStatusFilter}
                sort={ecoSort}
                activeChips={ecoActiveChips}
                currentPage={ecoPage}
                totalPages={ecoTotalPages}
                itemsPerPage={pageSize}
                onBack={() => handleFilterSelect("all")}
                onSearchChange={(v) => {
                    setEcoSearch(v);
                    updateEconomicUrlParams({ search: v });
                }}
                onDateChange={(preset, customRange) => {
                    setEcoDateFilter(preset);
                    setEcoCustomRange(customRange || null);
                    updateEconomicUrlParams({ date: preset });
                }}
                onCountryChange={(v) => {
                    setEcoCountryFilter(v);
                    updateEconomicUrlParams({ country: v });
                }}
                onImportanceChange={(v) => {
                    setEcoImportanceFilter(v);
                    updateEconomicUrlParams({ importance: v });
                }}
                onStatusChange={(v) => {
                    setEcoStatusFilter(v);
                    updateEconomicUrlParams({ status: v });
                }}
                onSortChange={(v) => {
                    setEcoSort(v);
                    updateEconomicUrlParams({ sort: v });
                }}
                onClearAll={clearAllEconomicFilters}
                onPageChange={setEcoPage}
                onItemsPerPageChange={handlePageSizeChange}
            />
        );
    }

    if (activeFilter === "earnings") {
        return (
            <EarningsCalendarView
                isPublic={true}
                items={paginatedEarnings}
                totalCount={filteredEarnings.length}
                loading={loading}
                search={earnSearch}
                dateFilter={earnDateFilter}
                customDateRange={earnCustomRange}
                periodFilter={earnPeriodFilter}
                statusFilter={earnStatusFilter}
                portfolioOnly={earnPortfolioOnly}
                sort={earnSort}
                activeChips={earnActiveChips}
                currentPage={earnPage}
                totalPages={earnTotalPages}
                itemsPerPage={pageSize}
                onBack={() => handleFilterSelect("all")}
                onSearchChange={(v) => {
                    setEarnSearch(v);
                    updateEarningsUrlParams({ search: v });
                }}
                onDateChange={(preset, customRange) => {
                    setEarnDateFilter(preset);
                    setEarnCustomRange(customRange || null);
                    updateEarningsUrlParams({ date: preset });
                }}
                onPeriodChange={(v) => {
                    setEarnPeriodFilter(v);
                    updateEarningsUrlParams({ period: v });
                }}
                onStatusChange={(v) => {
                    setEarnStatusFilter(v);
                    if (v === "completed" && earnSort === "date-asc") {
                        setEarnSort("default");
                        updateEarningsUrlParams({ status: v, sort: "default" });
                    } else {
                        updateEarningsUrlParams({ status: v });
                    }
                }}
                onPortfolioToggle={() => {
                    const next = !earnPortfolioOnly;
                    setEarnPortfolioOnly(next);
                    updateEarningsUrlParams({ portfolio: next });
                }}
                onSortChange={(v) => {
                    setEarnSort(v);
                    updateEarningsUrlParams({ sort: v });
                }}
                onClearAll={clearAllEarningsFilters}
                onPageChange={setEarnPage}
                onItemsPerPageChange={handlePageSizeChange}
            />
        );
    }

    if (activeFilter === "ipo") {
        return (
            <IpoCalendarView
                isPublic={true}
                items={paginatedIpos}
                totalCount={filteredIpos.length}
                loading={loading}
                search={ipoSearch}
                dateFilter={ipoDateFilter}
                customDateRange={ipoCustomRange}
                statusFilter={ipoStatusFilter}
                priceFilter={ipoPriceFilter}
                sort={ipoSort}
                activeChips={ipoActiveChips}
                currentPage={ipoPage}
                totalPages={ipoTotalPages}
                itemsPerPage={pageSize}
                onBack={() => handleFilterSelect("all")}
                onSearchChange={(v) => {
                    setIpoSearch(v);
                    updateIpoUrlParams({ search: v });
                }}
                onDateChange={(preset, customRange) => {
                    setIpoDateFilter(preset);
                    setIpoCustomRange(customRange || null);
                    updateIpoUrlParams({ date: preset });
                }}
                onStatusChange={(v) => {
                    setIpoStatusFilter(v);
                    updateIpoUrlParams({ status: v });
                }}
                onPriceChange={(v) => {
                    setIpoPriceFilter(v);
                    updateIpoUrlParams({ price: v });
                }}
                onSortChange={(v) => {
                    setIpoSort(v);
                    updateIpoUrlParams({ sort: v });
                }}
                onClearAll={clearAllIpoFilters}
                onPageChange={setIpoPage}
                onItemsPerPageChange={handlePageSizeChange}
            />
        );
    }

    if (activeFilter === "dividends") {
        return (
            <DividendCalendarView
                isPublic={true}
                items={paginatedDividends}
                totalCount={filteredDividends.length}
                loading={loading}
                search={divSearch}
                dateFilter={divDateFilter}
                customDateRange={divCustomRange}
                statusFilter={divStatusFilter}
                yieldFilter={divYieldFilter}
                amountFilter={divAmountFilter}
                portfolioOnly={divPortfolioOnly}
                sort={divSort}
                activeChips={divActiveChips}
                currentPage={divPage}
                totalPages={divTotalPages}
                itemsPerPage={pageSize}
                onBack={() => handleFilterSelect("all")}
                onSearchChange={(v) => {
                    setDivSearch(v);
                    updateDividendUrlParams({ search: v });
                }}
                onDateChange={(preset, customRange) => {
                    setDivDateFilter(preset);
                    setDivCustomRange(customRange || null);
                    updateDividendUrlParams({ date: preset });
                }}
                onStatusChange={(v) => {
                    setDivStatusFilter(v);
                    updateDividendUrlParams({ status: v });
                }}
                onYieldChange={(v) => {
                    setDivYieldFilter(v);
                    updateDividendUrlParams({ yield: v });
                }}
                onAmountChange={(v) => {
                    setDivAmountFilter(v);
                    updateDividendUrlParams({ amount: v });
                }}
                onPortfolioToggle={() => {
                    const next = !divPortfolioOnly;
                    setDivPortfolioOnly(next);
                    updateDividendUrlParams({ portfolio: next });
                }}
                onSortChange={(v) => {
                    setDivSort(v);
                    updateDividendUrlParams({ sort: v });
                }}
                onClearAll={clearAllDividendFilters}
                onPageChange={setDivPage}
                onItemsPerPageChange={handlePageSizeChange}
            />
        );
    }

    return (
        <MasterMarketCalendar
            earnings={earnings}
            dividends={dividends}
            ipos={ipos}
            economicEvents={economicEvents}
            capitalIncreases={capitalIncreases}
            portfolioSymbols={portfolioSymbols}
            loading={loading}
            viewDate={viewDate}
            selectedDate={selectedDate}
            isPrevMonthDisabled={isPrevMonthDisabled}
            isNextMonthDisabled={isNextMonthDisabled}
            onSelectDate={setSelectedDate}
            onChangeViewDate={setViewDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onToday={handleToday}
            onSelectCategory={handleFilterSelect}
        />
    );
}

export default function CalendarPageClient(props: CalendarPageClientProps = {}) {
    return (
        <Suspense
            fallback={
                <div className="w-full min-h-screen bg-white dark:bg-[#02041A] p-8 flex items-center justify-center">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#0E1E38] dark:text-slate-200">
                        <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
                        <span>Takvim yükleniyor...</span>
                    </div>
                </div>
            }
        >
            <CalendarContent {...props} />
        </Suspense>
    );
}
