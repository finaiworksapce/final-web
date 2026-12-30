"use client";

import { useMemo, useState } from "react";
import { Wallet, TrendingUp, TrendingDown } from "lucide-react";
import { useUser } from "@/components/providers/UserProvider";

const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("tr-TR", {
        style: "currency",
        currency: "TRY",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(val);
};

export function DashboardSummaryCards({ layout = "grid", compact = false }: { layout?: "grid" | "stacked"; compact?: boolean }) {
    const { myAssets = [], prices = {}, isDataLoaded, isAuthenticated } = useUser();
    const [isBalanceHidden, setIsBalanceHidden] = useState(false);

    const sampleAssets = useMemo(() => [
        { symbol: 'THYAO', quantity: 350, avgCost: 285.50, type: 'STOCK' },
        { symbol: 'ASELS', quantity: 500, avgCost: 61.20, type: 'STOCK' },
        { symbol: 'TUPRS', quantity: 200, avgCost: 165.00, type: 'STOCK' },
        { symbol: 'TI2', quantity: 25000, avgCost: 0.25, type: 'FUND' },
    ], []);

    const samplePrices: Record<string, number> = useMemo(() => ({
        'THYAO': 324.50,
        'ASELS': 69.80,
        'TUPRS': 182.40,
        'TI2': 0.298,
    }), []);

    // Oturum açmış kullanıcının henüz varlığı yoksa 0 TL gösterilir (sampleAssets atanmaz)
    const effectiveAssets = isAuthenticated ? (myAssets || []) : (myAssets && myAssets.length > 0 ? myAssets : sampleAssets);
    const effectivePrices = (prices && Object.keys(prices).length > 0) ? prices : (isAuthenticated ? {} : samplePrices);

    // Portföyüm sayfasıyla %100 aynı hesaplama mantığı
    const { totalValue, totalCost, totalProfit, profitRatio } = useMemo(() => {
        let val = 0;
        let cost = 0;

        effectiveAssets.forEach((asset: any) => {
            const symKey = asset.symbol ? asset.symbol.toUpperCase().trim() : "";
            const cleanSymKey = symKey.replace(/\.IS$/, '');
            const currentPrice = effectivePrices[symKey] ?? effectivePrices[cleanSymKey] ?? effectivePrices[`${cleanSymKey}.IS`] ?? asset.avgCost ?? 0;

            val += currentPrice * asset.quantity;
            cost += asset.avgCost * asset.quantity;
        });

        const profit = val - cost;
        const ratio = cost > 0 ? (profit / cost) * 100 : 0;

        return {
            totalValue: val,
            totalCost: cost,
            totalProfit: profit,
            profitRatio: ratio
        };
    }, [effectiveAssets, effectivePrices]);

    if (!isDataLoaded) {
        return (
            <div className={`bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] rounded-3xl p-5 flex flex-col justify-between animate-pulse ${compact ? 'min-h-[160px]' : 'min-h-[250px]'}`}>
                <div className="flex items-center justify-between">
                    <div className="h-4 w-32 bg-white/20 rounded-lg" />
                    <div className="h-4 w-14 bg-white/20 rounded-lg" />
                </div>
                <div className="h-10 w-48 bg-white/20 rounded-xl my-auto" />
                <div className="h-6 w-full bg-white/20 rounded-lg pt-1" />
            </div>
        );
    }

    const isPositive = totalProfit >= 0;

    return (
        <div className={`bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white shadow-xl shadow-[#0E1E38]/25 ring-1 ring-inset ring-white/12 relative overflow-hidden flex flex-col justify-between h-full group ${
            compact 
                ? 'rounded-2xl p-3 sm:p-4 min-h-0' 
                : 'rounded-2xl min-[360px]:rounded-3xl p-4 sm:p-5 min-h-[196px] md:min-h-[250px]'
        }`}>
            {/* Top Specular Metallic Edge */}
            <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none z-10" />

            {/* Ambient Private-Banking Satin Sheen & Depth Glow */}
            <div className="absolute -top-16 -right-12 w-56 h-56 bg-[#3B6BFF]/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -left-12 w-52 h-52 bg-[#004BFA]/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.07)_0%,rgba(255,255,255,0.015)_34%,transparent_54%,rgba(142,168,255,0.05)_100%)] pointer-events-none z-0" />

            {/* Executive Balance Wallet & Fine Guilloché Background */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
                <svg
                    viewBox="0 0 520 220"
                    className="w-full h-full"
                    preserveAspectRatio="xMaxYMid slice"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="walletCardBody" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.11" />
                            <stop offset="55%" stopColor="#8EA8FF" stopOpacity="0.045" />
                            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.015" />
                        </linearGradient>
                        <linearGradient id="walletCardStroke" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                            <stop offset="55%" stopColor="#A6BDFF" stopOpacity="0.12" />
                            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
                        </linearGradient>
                        <linearGradient id="walletBackCard" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#A6BDFF" stopOpacity="0.09" />
                            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.01" />
                        </linearGradient>
                        <linearGradient id="guillocheStroke" x1="0" y1="1" x2="1" y2="0">
                            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                            <stop offset="50%" stopColor="#B8CAFF" stopOpacity="0.12" />
                            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
                        </linearGradient>
                    </defs>

                    {/* Fine Banknote / Guilloché Concentric Arcs */}
                    <g fill="none" stroke="url(#guillocheStroke)" strokeWidth="0.9">
                        <circle cx="475" cy="195" r="145" />
                        <circle cx="475" cy="195" r="168" />
                        <circle cx="475" cy="195" r="191" />
                        <circle cx="475" cy="195" r="214" />
                        <circle cx="475" cy="195" r="237" />
                    </g>

                    {/* Subtle Architectural Balance Wallet Silhouette (Right Side) */}
                    <g transform="translate(324, 30) rotate(-6 88 64)">
                        {/* Peeking Secondary Card Layer */}
                        <rect
                            x="14"
                            y="-10"
                            width="148"
                            height="92"
                            rx="14"
                            fill="url(#walletBackCard)"
                            stroke="#FFFFFF"
                            strokeOpacity="0.10"
                            strokeWidth="1"
                            transform="rotate(-5 88 36)"
                        />

                        {/* Main Leather/Metal Wallet Body */}
                        <rect
                            x="0"
                            y="10"
                            width="174"
                            height="112"
                            rx="18"
                            fill="url(#walletCardBody)"
                            stroke="url(#walletCardStroke)"
                            strokeWidth="1.25"
                        />

                        {/* Fine Top Inner Seam Line */}
                        <line
                            x1="14"
                            y1="26"
                            x2="160"
                            y2="26"
                            stroke="#FFFFFF"
                            strokeOpacity="0.11"
                            strokeWidth="0.85"
                            strokeDasharray="3 4"
                        />

                        {/* Minimalist EMV / Vault Chip Motif */}
                        <rect
                            x="18"
                            y="44"
                            width="26"
                            height="19"
                            rx="4.5"
                            fill="#FFFFFF"
                            fillOpacity="0.06"
                            stroke="#FFFFFF"
                            strokeOpacity="0.18"
                            strokeWidth="0.9"
                        />
                        <path
                            d="M 18 53.5 H 44 M 31 44 V 63"
                            stroke="#FFFFFF"
                            strokeOpacity="0.13"
                            strokeWidth="0.75"
                        />

                        {/* Wallet Clasp Tab on Right Edge */}
                        <rect
                            x="130"
                            y="50"
                            width="46"
                            height="32"
                            rx="11"
                            fill="#040989"
                            fillOpacity="0.45"
                            stroke="#FFFFFF"
                            strokeOpacity="0.22"
                            strokeWidth="1.1"
                        />
                        <circle
                            cx="145"
                            cy="66"
                            r="3.2"
                            fill="#FFFFFF"
                            fillOpacity="0.42"
                        />

                        {/* Bottom Balance Bar Micro-Accent */}
                        <rect
                            x="18"
                            y="95"
                            width="64"
                            height="4"
                            rx="2"
                            fill="#FFFFFF"
                            fillOpacity="0.11"
                        />
                        <rect
                            x="18"
                            y="104"
                            width="38"
                            height="3"
                            rx="1.5"
                            fill="#FFFFFF"
                            fillOpacity="0.07"
                        />
                    </g>
                </svg>
            </div>

            <div className="relative z-10 flex flex-col justify-between h-full">
                {/* 1. Üst Başlık */}
                <div className={`flex items-center justify-between gap-1.5 flex-wrap border-b border-white/10 ${compact ? 'pb-1.5' : 'pb-2.5'}`}>
                    <div className="flex items-center gap-2">
                        <h3 className={`clash-subtitle font-[325] text-[#F5F7FA] tracking-tight ${compact ? 'text-[11px] min-[360px]:text-xs' : 'text-[11px] min-[360px]:text-xs sm:text-[13px]'}`}>
                            Toplam Varlık Değeri
                        </h3>
                    </div>
                </div>

                {/* 2. Büyük Rakam ve Değişim Rozeti (Orta Bölüm) */}
                <div className={compact ? "py-1.5 my-auto" : "my-auto py-2"}>
                    <h2 className={`font-numbers font-normal text-white tracking-tight truncate leading-none ${
                        compact ? 'text-xl min-[360px]:text-2xl sm:text-3xl' : 'text-[22px] min-[320px]:text-[26px] min-[380px]:text-3xl sm:text-4xl lg:text-[40px] 2xl:text-[44px]'
                    }`}>
                        {isBalanceHidden ? "₺ ••••••••" : formatCurrency(totalValue)}
                    </h2>

                    {/* Değişim Rozeti */}
                    <div className={`flex items-center gap-2 ${compact ? 'mt-1.5' : 'mt-2.5'}`}>
                        <div className={`inline-flex items-center gap-1 clash-subtitle font-[325] ${
                            compact ? 'text-[11px]' : 'text-xs'
                        }`}>
                            {isPositive ? <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> : <TrendingDown className="w-3.5 h-3.5 text-rose-400" />}
                            <span className={`font-numbers font-medium ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {isPositive ? "+" : "-"}%{Math.abs(profitRatio).toFixed(2)}
                            </span>
                        </div>
                        <span className={`clash-desc font-[225] text-[#D6E4FF] ${compact ? 'text-[10px]' : 'text-xs'}`}>
                            (Toplam Net Getiri)
                        </span>
                    </div>
                </div>

                {/* 3. Alt Bilgi Şeridi (Mobil: 2 rahat sütun, Masaüstü: 3 sütun) */}
                <div className="grid md:hidden grid-cols-2 gap-3 border-t border-white/15 text-left pt-2.5">
                    <div className="min-w-0">
                        <span className="clash-desc text-[11px] text-[#D6E4FF]/85 block">
                            Toplam Yatırım
                        </span>
                        <span className="font-numbers font-normal text-white block truncate text-xs min-[360px]:text-sm mt-0.5">
                            {isBalanceHidden ? "₺ ••••••" : formatCurrency(totalCost)}
                        </span>
                    </div>
                    <div className="min-w-0">
                        <span className="clash-desc text-[11px] text-[#D6E4FF]/85 block">
                            Toplam Kâr / Zarar
                        </span>
                        <span className={`font-numbers font-normal block truncate text-xs min-[360px]:text-sm mt-0.5 ${isPositive ? "text-emerald-300" : "text-rose-300"}`}>
                            {isBalanceHidden
                                ? (isPositive ? "+₺ •••" : "-₺ •••")
                                : `${isPositive ? "+" : ""}${formatCurrency(totalProfit)}`}
                        </span>
                    </div>
                </div>

                <div className={`hidden md:grid grid-cols-3 gap-1 min-[340px]:gap-2 border-t border-white/15 text-left ${compact ? 'pt-1.5' : 'pt-2.5'}`}>
                    <div>
                        <span className={`clash-desc font-[225] text-[#D6E4FF]/80 block ${compact ? 'text-[9px]' : 'text-[9px] min-[360px]:text-[10px] sm:text-[11px]'}`}>
                            <span className="hidden min-[340px]:inline">Toplam </span>Yatırım
                        </span>
                        <span className={`font-numbers font-normal text-white block truncate ${compact ? 'text-[10px] min-[360px]:text-xs mt-0.5' : 'text-[10px] min-[340px]:text-xs sm:text-[13px] 2xl:text-sm mt-0.5'}`}>
                            {isBalanceHidden ? "₺ ••••••" : formatCurrency(totalCost)}
                        </span>
                    </div>

                    <div>
                        <span className={`clash-desc font-[225] text-[#D6E4FF]/80 block ${compact ? 'text-[9px]' : 'text-[9px] min-[360px]:text-[10px] sm:text-[11px]'}`}>
                            <span className="hidden min-[340px]:inline">Toplam </span>Kar / Zarar
                        </span>
                        <span className={`clash-title font-normal text-white block truncate ${compact ? 'text-[10px] min-[360px]:text-xs mt-0.5' : 'text-[10px] min-[340px]:text-xs sm:text-[13px] 2xl:text-sm mt-0.5'}`}>
                            {isBalanceHidden
                                ? (isPositive ? "+₺ •••" : "-₺ •••")
                                : `${isPositive ? "+" : ""}${formatCurrency(totalProfit)}`}
                        </span>
                    </div>

                    <div>
                        <span className={`clash-desc font-[225] text-[#D6E4FF]/80 block ${compact ? 'text-[9px]' : 'text-[9px] min-[360px]:text-[10px] sm:text-[11px]'}`}>
                            <span className="hidden min-[340px]:inline">Portföy </span>Pozisyon
                        </span>
                        <span className={`clash-title font-normal text-white block truncate ${compact ? 'text-[10px] min-[360px]:text-xs mt-0.5' : 'text-[10px] min-[340px]:text-xs sm:text-[13px] 2xl:text-sm mt-0.5'}`}>
                            {effectiveAssets.length} Aktif Varlık
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
