"use client";

// Dashboard v1.3.1 - Refined Top Section Faithful to Design Reference
import { TrendingUp, Activity, Newspaper, Loader2, ArrowRight, Plus, Search, Calendar } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useUser } from "@/components/providers/UserProvider";

import { DashboardSummaryCards } from "@/components/DashboardSummaryCards";
import { DynamicAssetAllocationContainer } from "@/components/dashboard/DynamicAssetAllocationContainer";
import { SamplePortfolioWidget } from "@/components/dashboard/SamplePortfolioWidget";
import { FinAiAkademiWidget } from "@/components/dashboard/FinAiAkademiWidget";
import { DashboardKapFeedWidget } from "@/components/dashboard/DashboardKapFeedWidget";
import { PortfolioMoversWidget } from "@/components/dashboard/PortfolioMoversWidget";
import { DailyAgendaWidget } from "@/components/dashboard/DailyAgendaWidget";
import { LatestNewsWidget } from "@/components/dashboard/LatestNewsWidget";
import { DashboardTour } from "@/components/dashboard/DashboardTour";
import Link from "next/link";

export default function DashboardPage() {
    const router = useRouter();
    const isDev = process.env.NODE_ENV === 'development';
    const { user, email: userEmail, userName, isAuthenticated, authState, isDataLoaded, globalNews, myAssets = [], prices = {} } = useUser();
    const [news, setNews] = useState<any[]>([]);

    // Kullanıcının hiç aktif varlığı yok ise sadece Örnek Portföy ve FinAi Akademi widgetları gösterilir
    const hasActiveAssets = useMemo(() => {
        if (!myAssets || myAssets.length === 0) return false;

        return myAssets.some((asset: any) => {
            const qty = Number(asset.quantity) || 0;
            if (qty <= 0) return false;
            const rawSymbol = asset.symbol ? asset.symbol.toUpperCase().trim() : "";
            const cleanSymbol = rawSymbol.replace(/\.IS$/, "");
            const isCash = asset.type === "CASH" || cleanSymbol === "NAKİT" || cleanSymbol === "TRY_CASH";
            const currentPrice = isCash
                ? asset.avgCost || 1
                : prices[rawSymbol] ?? prices[cleanSymbol] ?? prices[`${cleanSymbol}.IS`] ?? asset.avgCost ?? 0;
            return currentPrice * qty > 0;
        });
    }, [myAssets, prices]);

    useEffect(() => {
        if (globalNews && globalNews.length > 0 && news.length === 0) {
            setNews(globalNews);
        }
    }, [globalNews, news.length]);

    useEffect(() => {
        if (globalNews && globalNews.length > 0) return;
        const fetchNews = async () => {
            try {
                const url = user?.id ? `/api/news?userId=${user.id}` : `/api/news`;
                const res = await fetch(url);
                const data = await res.json();
                if (data.success) {
                    const items = data.news || data.data || [];
                    if (items.length > 0) {
                        setNews(items);
                    }
                } else if (globalNews && globalNews.length > 0) {
                    setNews(globalNews);
                }
            } catch (error) {
                console.error("Dashboard news fetch error:", error);
                if (globalNews && globalNews.length > 0) setNews(globalNews);
            }
        };
        fetchNews();
    }, [user?.id, globalNews]);

    const [loadingStep, setLoadingStep] = useState(0);
    const loadingMessages = [
        "Portföy verileri hazırlanıyor...",
        "Piyasa fiyatları güncelleniyor...",
        "Varlık dağılımı hesaplanıyor...",
        "Analiz tamamlanıyor..."
    ];

    useEffect(() => {
        if (!isDataLoaded) {
            const interval = setInterval(() => {
                setLoadingStep((prev) => (prev + 1) % loadingMessages.length);
            }, 1200);
            return () => clearInterval(interval);
        }
    }, [isDataLoaded]);

    const shouldRedirectToLogin = !isDev && authState === 'UNAUTHENTICATED' && isAuthenticated === false && isDataLoaded;

    useEffect(() => {
        if (shouldRedirectToLogin) {
            router.replace("/login?next=%2Fdashboard");
        }
    }, [shouldRedirectToLogin, router]);

    if (shouldRedirectToLogin) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#040989]"></div>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-[calc(100vh-3.5rem)] bg-gradient-to-b from-[#F5F7FA] via-[#F5F7FA] to-[#D6E4FF]/25 dark:from-[#02041A] dark:via-[#02041A] dark:to-[#040989]/30 text-[#040989] dark:text-[#F5F7FA] w-full mx-auto relative overflow-x-clip font-clash">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-[#D6E4FF]/30 dark:bg-[#004BFA]/10 blur-[120px] pointer-events-none" />

            <div className="w-full max-w-[2500px] mx-auto px-2 min-[360px]:px-3 sm:px-6 md:px-8 xl:px-10 py-2 min-[360px]:py-3 lg:py-6 flex flex-col justify-between gap-3.5 sm:gap-5 xl:gap-6 relative z-10 flex-1 min-h-[calc(100vh-3.5rem)] pb-6 md:pb-10">
                <AnimatePresence>
                    {!isDev && !isDataLoaded && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-white/60 backdrop-blur-md px-4"
                        >
                            <div className="w-full max-w-md p-8 sm:p-10 rounded-[2.5rem] bg-white border border-slate-100 text-[#040989] shadow-2xl text-center">
                                <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-6 sm:mb-8 relative">
                                    <Loader2 className="w-20 h-20 sm:w-24 sm:h-24 text-[#040989] animate-spin opacity-20" />
                                    <TrendingUp className="w-8 h-8 sm:w-10 sm:h-10 text-[#040989] absolute inset-0 m-auto animate-pulse" />
                                </div>
                                <h2 className="text-xl sm:text-2xl font-normal mb-2 tracking-tighter">FinAi Hazırlanıyor</h2>
                                <p className="text-xs sm:text-sm font-normal text-slate-400 animate-pulse">{loadingMessages[loadingStep]}</p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Header Welcome Area (Zodiak Hierarchy 500/325/225 + 60-30-10) */}
                <div className="relative z-10 mb-1 md:mb-2 flex items-center justify-between gap-2 md:gap-4 flex-nowrap md:flex-wrap min-w-0">
                    <h1 className="text-base min-[360px]:text-lg sm:text-3xl lg:text-4xl clash-title font-[500] text-[#040989] dark:text-[#F5F7FA] tracking-tight truncate min-w-0 flex-1 md:flex-none">
                        Hoş Geldiniz, {userName || userEmail?.split('@')[0] || "Yatırımcı"}
                    </h1>
                    <div className="shrink-0">
                        <DashboardTour hasActiveAssets={hasActiveAssets} news={news} />
                    </div>
                </div>

                {/* UNIFIED RESPONSIVE LAYOUT (250px to 2500px) */}
                <div className="flex flex-col gap-3.5 sm:gap-5 xl:gap-6 w-full relative z-10">
                    {/* 1. ÜST BÖLÜM: KULLANICININ HİÇBİR VARLIĞI YOKSA SADECE ÖRNEK PORTFÖY VE FİNAİ AKADEMİ */}
                    {!hasActiveAssets ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4 xl:gap-5 items-stretch w-full">
                            {/* Mobil Hızlı İşlem Butonları */}
                            <div className="grid md:hidden grid-cols-4 gap-2">
                                <Link
                                    href="/dashboard/portfolio"
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#004BFA] text-white flex items-center justify-center">
                                        <Plus className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Varlık Ekle</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent("finai:open-mobile-search"))}
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#D6E4FF]/60 text-[#040989] flex items-center justify-center">
                                        <Search className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Hisse Ara</span>
                                </button>
                                <Link
                                    href="/takvim"
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#D6E4FF]/60 text-[#040989] flex items-center justify-center">
                                        <Calendar className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Takvim</span>
                                </Link>
                                <Link
                                    href="/haberler"
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#D6E4FF]/60 text-[#040989] flex items-center justify-center">
                                        <Newspaper className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Haberler</span>
                                </Link>
                            </div>
                            <div id="finai-widget-sample-portfolio" className="flex flex-col min-w-0">
                                <SamplePortfolioWidget />
                            </div>
                            <div id="finai-widget-academy" className="flex flex-col min-w-0">
                                <FinAiAkademiWidget />
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 xl:gap-5 items-stretch w-full">
                            <div id="finai-widget-summary" className="flex flex-col min-w-0 lg:col-span-12 xl:col-span-5 2xl:col-span-5">
                                <DashboardSummaryCards />
                            </div>
                            {/* Mobil Hızlı İşlem Butonları (Bakiye kartının hemen altında) */}
                            <div className="grid md:hidden grid-cols-4 gap-2">
                                <Link
                                    href="/dashboard/portfolio"
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#004BFA] text-white flex items-center justify-center">
                                        <Plus className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Varlık Ekle</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => window.dispatchEvent(new CustomEvent("finai:open-mobile-search"))}
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#D6E4FF]/60 text-[#040989] flex items-center justify-center">
                                        <Search className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Hisse Ara</span>
                                </button>
                                <Link
                                    href="/takvim"
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#D6E4FF]/60 text-[#040989] flex items-center justify-center">
                                        <Calendar className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Takvim</span>
                                </Link>
                                <Link
                                    href="/haberler"
                                    className="flex flex-col items-center justify-center gap-1.5 py-3 px-1.5 rounded-2xl bg-white border border-[#D6E4FF]/70 shadow-xs text-[#040989] active:scale-95 transition-transform min-h-[68px]"
                                >
                                    <span className="w-8 h-8 rounded-xl bg-[#D6E4FF]/60 text-[#040989] flex items-center justify-center">
                                        <Newspaper className="w-4 h-4" />
                                    </span>
                                    <span className="text-[10px] clash-subtitle text-center leading-tight">Haberler</span>
                                </Link>
                            </div>
                            <div id="finai-widget-movers" className="flex flex-col min-w-0 lg:col-span-12 xl:col-span-7 2xl:col-span-7">
                                <PortfolioMoversWidget />
                            </div>
                        </div>
                    )}

                    {/* 2. İKİNCİ BÖLÜM: GÜNLÜK AJANDA (%42) & SAĞ BLOK (%58) */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 xl:gap-6 items-stretch w-full">
                        <div id="finai-widget-agenda" className="flex flex-col min-w-0 lg:col-span-5">
                            <DailyAgendaWidget />
                        </div>
                        {!hasActiveAssets ? (
                            <div id="finai-widget-kap-feed" className="flex flex-col min-w-0 lg:col-span-7">
                                <DashboardKapFeedWidget fullHeight />
                            </div>
                        ) : (
                            <div className="flex flex-col gap-3.5 sm:gap-4 min-w-0 lg:col-span-7">
                                <div id="finai-widget-academy" className="flex flex-col min-w-0 shrink-0">
                                    <FinAiAkademiWidget banner />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 flex-1 min-h-0 items-stretch">
                                    <div id="finai-widget-allocation" className="flex flex-col min-w-0">
                                        <DynamicAssetAllocationContainer />
                                    </div>
                                    <div id="finai-widget-kap-feed" className="flex flex-col min-w-0">
                                        <DashboardKapFeedWidget compact />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 3. ÜÇÜNCÜ BÖLÜM: SON HABERLER (%100) */}
                    <div id="finai-widget-news" className="w-full">
                        <LatestNewsWidget news={news} />
                    </div>
                </div>
            </div>
        </div>
    );
}
