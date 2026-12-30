"use client";

import { useState, useEffect, useMemo } from "react";
import { 
    Calendar as CalendarIcon, 
    ArrowRight, 
    Clock, 
    Loader2, 
    AlertCircle 
} from "lucide-react";
import Link from "next/link";
import StockLogo from "@/components/StockLogo";

export interface DailyAgendaItem {
    id: string;
    category: 'all' | 'ipo' | 'dividends' | 'earnings' | 'economic';
    categoryLabel: string;
    time?: string;
    symbolOrCountry: string;
    title: string;
    badgeColor: string;
    impact?: 'low' | 'medium' | 'high' | 'critical';
    auxiliaryText?: string;
    link?: string;
    sortKey: string;
}

const CATEGORY_TABS = [
    { id: 'all', label: 'Tümü' },
    { id: 'ipo', label: 'Halka Arz' },
    { id: 'dividends', label: 'Temettü' },
    { id: 'earnings', label: 'Bilanço' },
    { id: 'economic', label: 'Ekonomik' }
] as const;

// Tümü sekmesinde kategori sıralama önceliği:
// 1. Ekonomik Gelişmeler (En üstte, saatleriyle)
// 2. Halka Arzlar (Alt alta, saatsiz)
// 3. Temettüler (Alt alta, saatsiz)
// 4. Bilançolar (Alt alta, saatsiz)
const CATEGORY_PRIORITY: Record<string, number> = {
    economic: 1,
    ipo: 2,
    dividends: 3,
    earnings: 4
};

function resolveCountryCode(raw: string): string {
    const val = (raw || "").trim();
    if (!val) return "TR";
    // Unicode regional indicator emoji -> 2-letter ISO code (e.g. 🇹🇷 -> TR)
    const chars = Array.from(val);
    if (chars.length >= 2) {
        const c0 = chars[0].codePointAt(0) || 0;
        const c1 = chars[1].codePointAt(0) || 0;
        if (c0 >= 0x1f1e6 && c0 <= 0x1f1ff && c1 >= 0x1f1e6 && c1 <= 0x1f1ff) {
            return String.fromCharCode(65 + (c0 - 0x1f1e6), 65 + (c1 - 0x1f1e6));
        }
    }
    const upper = val.toUpperCase();
    if (upper.includes("TURK") || upper === "TR" || upper === "TRY") return "TR";
    if (upper.includes("USA") || upper === "US" || upper === "USD" || upper.includes("ABD")) return "US";
    if (upper === "EU" || upper === "EUR" || upper.includes("EURO") || upper.includes("AVRUPA")) return "EU";
    if (upper === "GB" || upper === "UK" || upper === "GBP" || upper.includes("ING")) return "GB";
    if (upper === "DE" || upper.includes("ALM") || upper.includes("GERM")) return "DE";
    if (upper === "JP" || upper === "JPY" || upper.includes("JAP")) return "JP";
    if (upper === "CN" || upper === "CNY" || upper.includes("CIN") || upper.includes("ÇİN") || upper.includes("CHIN")) return "CN";
    if (upper === "CH" || upper === "CHF") return "CH";
    if (upper === "FR") return "FR";
    if (upper === "CA" || upper === "CAD") return "CA";
    if (upper === "AU" || upper === "AUD") return "AU";
    if (upper === "IT") return "IT";
    return upper.slice(0, 2);
}

function CountryFlagSvg({ value }: { value: string }) {
    const code = resolveCountryCode(value);
    const baseClass = "w-6 h-4 rounded-[3px] shadow-xs ring-1 ring-slate-900/10 shrink-0 overflow-hidden";

    switch (code) {
        case "TR":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Türkiye">
                    <rect width="24" height="16" fill="#E30A17" />
                    <circle cx="9.6" cy="8" r="4.2" fill="#FFFFFF" />
                    <circle cx="10.8" cy="8" r="3.35" fill="#E30A17" />
                    <polygon
                        points="14.9,8 16.45,8.5 15.5,7.18 15.5,8.82 16.45,7.5"
                        fill="#FFFFFF"
                        transform="rotate(-15 15.4 8)"
                    />
                </svg>
            );
        case "US":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="ABD">
                    <rect width="24" height="16" fill="#FFFFFF" />
                    <rect y="0" width="24" height="1.23" fill="#B22234" />
                    <rect y="2.46" width="24" height="1.23" fill="#B22234" />
                    <rect y="4.92" width="24" height="1.23" fill="#B22234" />
                    <rect y="7.38" width="24" height="1.23" fill="#B22234" />
                    <rect y="9.84" width="24" height="1.23" fill="#B22234" />
                    <rect y="12.3" width="24" height="1.23" fill="#B22234" />
                    <rect y="14.77" width="24" height="1.23" fill="#B22234" />
                    <rect width="10.5" height="8.6" fill="#3C3B6E" />
                    <g fill="#FFFFFF">
                        <circle cx="2.2" cy="2" r="0.55" /><circle cx="5.2" cy="2" r="0.55" /><circle cx="8.2" cy="2" r="0.55" />
                        <circle cx="3.7" cy="4.2" r="0.55" /><circle cx="6.7" cy="4.2" r="0.55" />
                        <circle cx="2.2" cy="6.4" r="0.55" /><circle cx="5.2" cy="6.4" r="0.55" /><circle cx="8.2" cy="6.4" r="0.55" />
                    </g>
                </svg>
            );
        case "EU":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Avrupa Birliği">
                    <rect width="24" height="16" fill="#003399" />
                    <g fill="#FFCC00">
                        <circle cx="12" cy="3.5" r="0.7" />
                        <circle cx="14.2" cy="4.1" r="0.7" />
                        <circle cx="15.8" cy="5.7" r="0.7" />
                        <circle cx="16.4" cy="8" r="0.7" />
                        <circle cx="15.8" cy="10.3" r="0.7" />
                        <circle cx="14.2" cy="11.9" r="0.7" />
                        <circle cx="12" cy="12.5" r="0.7" />
                        <circle cx="9.8" cy="11.9" r="0.7" />
                        <circle cx="8.2" cy="10.3" r="0.7" />
                        <circle cx="7.6" cy="8" r="0.7" />
                        <circle cx="8.2" cy="5.7" r="0.7" />
                        <circle cx="9.8" cy="4.1" r="0.7" />
                    </g>
                </svg>
            );
        case "GB":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Birleşik Krallık">
                    <rect width="24" height="16" fill="#012169" />
                    <path d="M0,0 L24,16 M24,0 L0,16" stroke="#FFFFFF" strokeWidth="2.8" />
                    <path d="M0,0 L24,16 M24,0 L0,16" stroke="#C8102E" strokeWidth="1.2" />
                    <path d="M12,0 V16 M0,8 H24" stroke="#FFFFFF" strokeWidth="4.2" />
                    <path d="M12,0 V16 M0,8 H24" stroke="#C8102E" strokeWidth="2.4" />
                </svg>
            );
        case "DE":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Almanya">
                    <rect y="0" width="24" height="5.34" fill="#111111" />
                    <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
                    <rect y="10.66" width="24" height="5.34" fill="#FFCE00" />
                </svg>
            );
        case "JP":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Japonya">
                    <rect width="24" height="16" fill="#FFFFFF" />
                    <circle cx="12" cy="8" r="4.5" fill="#BC002D" />
                </svg>
            );
        case "CN":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Çin">
                    <rect width="24" height="16" fill="#DE2910" />
                    <circle cx="5.2" cy="5.2" r="2" fill="#FFDE00" />
                    <circle cx="9.2" cy="3" r="0.65" fill="#FFDE00" />
                    <circle cx="10.3" cy="4.8" r="0.65" fill="#FFDE00" />
                    <circle cx="10.3" cy="6.8" r="0.65" fill="#FFDE00" />
                    <circle cx="9.1" cy="8.4" r="0.65" fill="#FFDE00" />
                </svg>
            );
        case "CH":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="İsviçre">
                    <rect width="24" height="16" fill="#DA291C" />
                    <rect x="10.4" y="3.5" width="3.2" height="9" fill="#FFFFFF" />
                    <rect x="7.5" y="6.4" width="9" height="3.2" fill="#FFFFFF" />
                </svg>
            );
        case "FR":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Fransa">
                    <rect x="0" width="8" height="16" fill="#002395" />
                    <rect x="8" width="8" height="16" fill="#FFFFFF" />
                    <rect x="16" width="8" height="16" fill="#ED2939" />
                </svg>
            );
        case "IT":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="İtalya">
                    <rect x="0" width="8" height="16" fill="#009246" />
                    <rect x="8" width="8" height="16" fill="#FFFFFF" />
                    <rect x="16" width="8" height="16" fill="#CE2B37" />
                </svg>
            );
        case "CA":
            return (
                <svg viewBox="0 0 24 16" className={baseClass} aria-label="Kanada">
                    <rect x="0" width="6" height="16" fill="#FF0000" />
                    <rect x="6" width="12" height="16" fill="#FFFFFF" />
                    <rect x="18" width="6" height="16" fill="#FF0000" />
                    <polygon points="12,4 13.4,7.5 16,7 14,9.5 15,11.5 12.4,10.8 12.4,13 11.6,13 11.6,10.8 9,11.5 10,9.5 8,7 10.6,7.5" fill="#FF0000" />
                </svg>
            );
        default:
            return (
                <span className="inline-flex items-center justify-center w-6 h-4 rounded-[3px] bg-[#D6E4FF]/60 text-[#040989] text-[9px] font-bold tracking-tight shrink-0">
                    {code}
                </span>
            );
    }
}

export function DailyAgendaWidget() {
    const [activeCategory, setActiveCategory] = useState<string>('all');
    const [loading, setLoading] = useState(false);

    // Ham veri setleri (Haberler tamamen kaldırıldı)
    const [economicData, setEconomicData] = useState<any[]>([]);
    const [earningsData, setEarningsData] = useState<any[]>([]);
    const [dividendsData, setDividendsData] = useState<any[]>([]);
    const [ipoData, setIpoData] = useState<any[]>([]);

    useEffect(() => {
        let isMounted = true;

        async function fetchAgendaData() {
            setLoading(true);
            try {
                // FinAi Takvim sayfasıyla birebir aynı API endpoint'lerinden taze veri çekimi
                const [ecoRes, earnRes, divRes, ipoRes] = await Promise.all([
                    fetch('/api/calendar', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ data: [] })),
                    fetch('/api/halkarz-earnings', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ data: [] })),
                    fetch('/api/halkarz-dividends', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ data: [] })),
                    fetch('/api/halkarz-ipo', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ data: [] }))
                ]);

                if (isMounted) {
                    setEconomicData(Array.isArray(ecoRes?.data) ? ecoRes.data : []);
                    setEarningsData(Array.isArray(earnRes?.data) ? earnRes.data : []);
                    setDividendsData(Array.isArray(divRes?.data) ? divRes.data : []);
                    setIpoData(Array.isArray(ipoRes?.data) ? ipoRes.data : []);
                }
            } catch (err) {
                console.error("DailyAgenda fetch error:", err);
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        fetchAgendaData();
        return () => { isMounted = false; };
    }, []);

    // Bugünün Tarih Bilgileri (TR Yerel Saati / Europe/Istanbul)
    const now = new Date();
    const todayFormattedDate = now.toLocaleDateString('tr-TR', {
        timeZone: 'Europe/Istanbul',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });

    // Takvim sayfasıyla birebir aynı kesin tarih eşleme kontrolleri (SADECE BUGÜN)
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const targetIso = `${year}-${month}-${day}`;
    const targetTr = `${day}.${month}.${year}`;
    const targetTrShort = `${parseInt(day, 10)}.${parseInt(month, 10)}.${year}`;

    // Takvim sayfasından gelen verileri ajanda formatında birleştirme (SADECE BUGÜNÜN TARİHİ)
    const agendaItems = useMemo(() => {
        const unified: DailyAgendaItem[] = [];

        // 1. EKONOMİK TAKVİM (Sadece Bugünün Tarihindeki Olaylar)
        const todayEco = economicData.filter((item: any) => {
            if (item.isToday) return true;
            if (item.dateFormatted && (item.dateFormatted.trim() === targetTr || item.dateFormatted.includes(targetTr) || item.dateFormatted.trim() === targetTrShort)) return true;
            if (item.event_date && item.event_date === targetIso) return true;
            if (item.date && (item.date === targetIso || item.date === targetTr || item.date === targetTrShort)) return true;
            return false;
        });

        todayEco.forEach((item: any, idx: number) => {
            let aux = '';
            if (item.actual && item.actual !== '-' && item.actual !== 'Bekleniyor') {
                aux = `Açıklanan: ${item.actual}`;
            } else if (item.forecast) {
                aux = `Beklenti: ${item.forecast}`;
            } else if (item.previous) {
                aux = `Önceki: ${item.previous}`;
            }

            unified.push({
                id: `eco-${item.id || idx}`,
                category: 'economic',
                categoryLabel: 'Ekonomik',
                time: item.time || '14:00',
                symbolOrCountry: item.flag || item.country || 'TR',
                title: item.event || 'Ekonomik Gelişme',
                badgeColor: 'bg-blue-50 text-blue-700 border border-blue-200/60',
                impact: item.impact || 'high',
                auxiliaryText: aux,
                link: item.id ? `/dashboard/economic-calendar/${encodeURIComponent(item.id)}` : '/dashboard/calendar?type=economic',
                sortKey: item.time || '14:00'
            });
        });

        // 2. HALKA ARZ TAKVİMİ (Sadece Bugün Talep Toplama / İşlem Sürecinde Olanlar)
        const todayIpo = ipoData.filter((item: any) => {
            if (Array.isArray(item.dates) && item.dates.includes(targetIso)) return true;
            if (item.startDate && item.endDate) {
                return targetIso >= item.startDate && targetIso <= item.endDate;
            }
            return false;
        });

        todayIpo.forEach((item: any, idx: number) => {
            const statusLabel = item.status || 'Talep Toplama';
            const dateText = item.dateRange || '';
            const aux = dateText ? `${dateText} • ${statusLabel}` : statusLabel;

            unified.push({
                id: `ipo-${item.id || idx}`,
                category: 'ipo',
                categoryLabel: 'Halka Arz',
                symbolOrCountry: item.symbol || 'IPO',
                title: `${item.companyName || item.symbol} Halka Arz`,
                badgeColor: 'bg-emerald-50 text-emerald-700 border border-emerald-200/60',
                auxiliaryText: aux,
                link: '/dashboard/calendar?type=ipo',
                sortKey: 'ipo'
            });
        });

        // 3. TEMETTÜ TAKVİMİ (Sadece Bugün Ödemesi Gerçekleşenler)
        const todayDiv = dividendsData.filter((item: any) => {
            if (item.parsedDate && item.parsedDate === targetIso) return true;
            if (item.paymentDate) {
                const trimmed = item.paymentDate.trim();
                if (trimmed === targetTr || trimmed === targetTrShort) return true;
            }
            return false;
        });

        todayDiv.forEach((item: any, idx: number) => {
            const netStr = item.netAmountFormatted ? `Net: ${item.netAmountFormatted}` : '';
            const dateStr = item.paymentDate && item.paymentDate !== 'Açıklanmadı' ? item.paymentDate : '';
            const aux = [netStr, dateStr].filter(Boolean).join(' • ');

            unified.push({
                id: `div-${item.symbol || idx}`,
                category: 'dividends',
                categoryLabel: 'Temettü',
                symbolOrCountry: item.symbol || 'BİST',
                title: `${item.companyName || item.symbol} Temettü Dağıtımı`,
                badgeColor: 'bg-amber-50 text-amber-700 border border-amber-200/60',
                auxiliaryText: aux || 'Temettü Dağıtımı',
                link: '/dashboard/calendar?type=dividend',
                sortKey: 'div'
            });
        });

        // 4. BİLANÇO TAKVİMİ (Sadece Bugün Açıklanan Bilançolar)
        const todayEarn = earningsData.filter((item: any) => {
            if (item.parsedDate && item.parsedDate === targetIso) return true;
            if (item.earningsDate) {
                const trimmed = item.earningsDate.trim();
                if (trimmed === targetTr || trimmed === targetTrShort) return true;
            }
            return false;
        });

        todayEarn.forEach((item: any, idx: number) => {
            const dateStr = item.earningsDate ? `Tarih: ${item.earningsDate}` : '';
            const aux = [dateStr, 'Seans Sonu'].filter(Boolean).join(' • ');

            unified.push({
                id: `earn-${item.symbol || idx}`,
                category: 'earnings',
                categoryLabel: 'Bilanço',
                symbolOrCountry: item.symbol || 'BİST',
                title: `${item.companyName || item.symbol} Bilanço Açıklaması`,
                badgeColor: 'bg-purple-50 text-purple-700 border border-purple-200/60',
                auxiliaryText: aux,
                link: '/dashboard/calendar?type=earnings',
                sortKey: 'earn'
            });
        });

        // Kategori hiyerarşisine göre sıralama:
        // 1. Ekonomik Gelişmeler (En üstte, saat sırasına göre)
        // 2. Halka Arzlar
        // 3. Temettüler
        // 4. Bilançolar
        return unified.sort((a, b) => {
            const orderA = CATEGORY_PRIORITY[a.category] ?? 99;
            const orderB = CATEGORY_PRIORITY[b.category] ?? 99;
            if (orderA !== orderB) {
                return orderA - orderB;
            }
            if (a.category === 'economic') {
                return (a.time || '').localeCompare(b.time || '');
            }
            return 0;
        });
    }, [economicData, earningsData, dividendsData, ipoData, targetIso, targetTr, targetTrShort]);

    // Seçili sekmeye göre filtreleme
    const filteredItems = useMemo(() => {
        if (activeCategory === 'all') return agendaItems;
        return agendaItems.filter(item => item.category === activeCategory);
    }, [agendaItems, activeCategory]);

    // Etki sinyal barları (Ekonomik veriler için açık tema)
    const renderImpactBars = (impact?: string) => {
        if (!impact) return null;
        const isHigh = impact === 'high' || impact === 'critical';
        const isMedium = impact === 'medium';

        return (
            <div className="flex items-end gap-[2px] h-3 w-3 shrink-0" title={isHigh ? "Yüksek Etki" : (isMedium ? "Orta Etki" : "Düşük Etki")}>
                <div className={`w-[2.5px] rounded-xs ${isHigh || isMedium ? 'h-1.5 bg-blue-600' : 'h-1 bg-slate-200'}`} />
                <div className={`w-[2.5px] rounded-xs ${isHigh || isMedium ? 'h-2 bg-blue-600' : 'h-1 bg-slate-200'}`} />
                <div className={`w-[2.5px] rounded-xs ${isHigh ? 'h-3 bg-blue-600' : 'h-1 bg-slate-200'}`} />
            </div>
        );
    };

    return (
        <div className="bg-transparent py-2 px-1 transition-all duration-300 flex flex-col justify-between h-[395px] lg:h-full lg:min-h-[430px] group relative overflow-hidden">
            {/* 1. Üst Başlık & Kategori Filtreleri */}
            <div className="relative z-10 shrink-0">
                {/* Başlık Satırı */}
                <div className="flex items-center justify-between pb-2.5 border-b border-[#D6E4FF]/50">
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-xs sm:text-[13px] clash-subtitle font-[325] text-[#040989] tracking-tight">
                                Günlük Ajanda
                            </h3>
                        </div>
                    </div>

                    <Link
                        href={activeCategory !== 'all' ? `/dashboard/calendar?type=${activeCategory === 'dividends' ? 'dividend' : activeCategory}` : "/dashboard/calendar"}
                        className="inline-flex items-center gap-1 text-xs clash-subtitle font-[325] text-[#040989] hover:text-[#040989]/80 transition-colors group/link"
                    >
                        <span>Tümünü Gör</span>
                        <ArrowRight className="w-3 h-3 transform group-hover/link:translate-x-0.5 transition-transform" />
                    </Link>
                </div>

                {/* Kategori Filtre Sekmeleri (Kutusuz Editoryal Alt Çizgi) */}
                <div className="flex items-center gap-4 sm:gap-5 overflow-x-auto border-b border-[#D6E4FF]/50 dark:border-white/10 pt-2 custom-scrollbar">
                    {CATEGORY_TABS.map((tab) => {
                        const isActive = activeCategory === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveCategory(tab.id)}
                                className={`relative pb-2 text-[11px] min-[360px]:text-xs clash-subtitle tracking-tight transition-colors shrink-0 cursor-pointer ${
                                    isActive
                                        ? "text-[#004BFA] dark:text-[#93C5FD] font-medium"
                                        : "text-[#040989]/55 dark:text-[#D6E4FF]/55 hover:text-[#040989] dark:hover:text-white font-[325]"
                                }`}
                            >
                                {tab.label}
                                {isActive && (
                                    <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#004BFA] dark:bg-[#93C5FD]" />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* 2. Ajanda Satırları */}
            <div className="relative z-10 flex-1 min-h-0 my-2 overflow-y-auto pr-1.5 custom-scrollbar [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
                {loading ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
                        <Loader2 className="w-5 h-5 text-[#040989] animate-spin" />
                        <span className="text-xs clash-desc font-[225] text-[#040989]/60">Günün gelişmeleri yükleniyor...</span>
                    </div>
                ) : filteredItems.length > 0 ? (
                    <div className="divide-y divide-[#D6E4FF]/40 space-y-0.5">
                        {filteredItems.map((item, idx) => (
                            <Link
                                key={item.id}
                                href={item.link || '/dashboard/calendar'}
                                className={`${idx >= 4 ? "hidden md:flex" : "flex"} items-center justify-between gap-2.5 py-2 px-1.5 hover:bg-[#D6E4FF]/20 rounded-xl transition-colors group/item`}
                            >
                                {/* Sol: Saat + Ülke / Sembol */}
                                <div className="flex items-center gap-2 shrink-0">
                                    {item.category === 'economic' && item.time ? (
                                        <span className="text-xs font-mono font-numbers font-normal text-[#040989]/80 w-11 shrink-0">
                                            {item.time}
                                        </span>
                                    ) : null}
                                    {item.category === 'economic' ? (
                                        <span className="inline-flex items-center justify-center shrink-0 min-w-[28px]">
                                            <CountryFlagSvg value={item.symbolOrCountry} />
                                        </span>
                                    ) : (
                                        <div className="flex items-center justify-center shrink-0">
                                            <StockLogo symbol={item.symbolOrCountry} className="w-8 h-8 ring-1 ring-slate-200 shadow-xs" />
                                        </div>
                                    )}
                                </div>

                                {/* Orta: Başlık + Kutusuz Kategori & Önem Derecesi */}
                                <div className="flex-1 min-w-0 pr-2">
                                    <div className="text-xs clash-subtitle font-[325] text-[#040989] dark:text-[#F5F7FA] truncate group-hover/item:text-[#004BFA] transition-colors">
                                        {item.title}
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <span className="text-[10px] clash-desc font-[225] text-[#040989]/60 dark:text-[#D6E4FF]/65">
                                            {item.categoryLabel}
                                        </span>
                                        {renderImpactBars(item.impact)}
                                    </div>
                                </div>

                                {/* Sağ: Açıklanan / Beklenti Verisi */}
                                {item.auxiliaryText && (
                                    <div className="flex items-center shrink-0 text-right">
                                        <span className="text-[11px] font-numbers font-medium text-[#040989] dark:text-[#F5F7FA] tabular-nums whitespace-nowrap">
                                            {item.auxiliaryText}
                                        </span>
                                    </div>
                                )}
                            </Link>
                        ))}
                    </div>
                ) : (
                    /* Boş Durum (Empty State) */
                    <div className="py-10 flex flex-col items-center justify-center text-center gap-1.5 px-4">
                        <div className="w-8 h-8 rounded-xl bg-slate-50 border border-[#D6E4FF]/60 flex items-center justify-center text-[#040989]/60 mb-1">
                            <AlertCircle className="w-4 h-4 text-[#040989]/60" />
                        </div>
                        <p className="text-xs clash-subtitle font-[325] text-[#040989]">
                            Bugün bu kategoride planlanmış bir gelişme bulunmuyor.
                        </p>
                        <p className="text-[10px] clash-desc font-[225] text-[#040989]/60 max-w-[240px]">
                            Gelecek günlerin takvimi ve tüm şirket olayları için takvim sayfasına göz atabilirsiniz.
                        </p>
                    </div>
                )}
            </div>

            {/* 3. Alt Bilgi & Yönlendirme */}
            <div className="relative z-10 shrink-0 pt-2.5 border-t border-[#D6E4FF]/50 flex items-center justify-end text-xs">
                <Link
                    href={activeCategory !== 'all' ? `/dashboard/calendar?type=${activeCategory === 'dividends' ? 'dividend' : activeCategory}` : "/dashboard/calendar"}
                    className="text-[11px] clash-subtitle font-[325] text-[#040989] hover:text-[#040989]/80 transition-colors inline-flex items-center gap-1"
                >
                    <span>Tüm Takvim</span>
                    <ArrowRight className="w-3 h-3" />
                </Link>
            </div>
        </div>
    );
}
