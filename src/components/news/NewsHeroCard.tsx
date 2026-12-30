"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Clock, ArrowRight, Zap } from "lucide-react";
import { EnrichedNewsItem } from "@/app/api/news/route";
import { NewsThumbnail } from "@/components/news/NewsThumbnail";

interface NewsHeroCardProps {
    mainNews: EnrichedNewsItem;
    subNews: EnrichedNewsItem[];
    isPublic?: boolean;
}

export function NewsHeroCard({ mainNews, subNews, isPublic = false }: NewsHeroCardProps) {
    const [bgImageError, setBgImageError] = useState(false);

    useEffect(() => {
        setBgImageError(false);
    }, [mainNews?.imageUrl]);

    if (!mainNews) return null;

    const formatTimeAgo = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            const now = new Date();
            const diffMs = now.getTime() - date.getTime();
            const diffMin = Math.floor(diffMs / 60000);
            if (diffMin < 60) return `${Math.max(1, diffMin)} dk önce`;
            const diffHours = Math.floor(diffMin / 60);
            if (diffHours < 24) return `${diffHours} saat önce`;
            return date.toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" });
        } catch {
            return "Bugün";
        }
    };

    const formatClockTime = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
        } catch {
            return "";
        }
    };

    const hasValidBg = mainNews.imageUrl && !bgImageError;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
            {/* SOL KART: %60 Genişlik (lg:col-span-7) - Günün Öne Çıkanı */}
            <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="lg:col-span-7 rounded-2xl sm:rounded-3xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between group border border-slate-200/90 min-h-[380px] sm:min-h-[420px] bg-slate-900"
            >
                {/* 1. Arka Plan Görseli (object-cover) */}
                {hasValidBg && (
                    <div className="absolute inset-0 w-full h-full z-0 overflow-hidden">
                        <img
                            src={mainNews.imageUrl!}
                            alt={mainNews.title}
                            loading="eager"
                            fetchPriority="high"
                            decoding="async"
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                            onError={() => setBgImageError(true)}
                        />
                    </div>
                )}

                {/* 2. REFERANS TASARIMDAKİ KONTROLLÜ YATAY GRADIENT:
                    Sol taraftaki metinlerin arkası koyu lacivert/siyah, sağ taraftaki fotoğraf ise tamamen aydınlık ve görünür */}
                <div 
                    className={`absolute inset-0 z-[1] transition-opacity duration-300 ${
                        hasValidBg 
                            ? "bg-gradient-to-r from-slate-950/95 via-slate-950/70 md:via-slate-950/60 to-transparent"
                            : "bg-gradient-to-br from-[#0E1E38] via-[#000066] to-[#0a1e3d]"
                    }`} 
                />

                {/* Ek olarak alttaki CTA buton ve zaman alanının okunabilirliği için çok hafif alt gradient */}
                {hasValidBg && (
                    <div className="absolute inset-0 z-[1] bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                )}

                {/* Görselsiz manşet haberleri için kurumsal FinAi logo filigranı */}
                {!hasValidBg && (
                    <div className="absolute inset-y-0 right-6 sm:right-10 z-[2] flex items-center pointer-events-none select-none">
                        <img
                            src="/logo.png"
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            className="w-32 h-32 sm:w-44 sm:h-44 object-contain opacity-[0.16]"
                        />
                    </div>
                )}

                {/* 3. Üst Etiketler (Kategori Rozeti) */}
                <div className="relative z-10 p-5 sm:p-7 md:p-8 flex items-center justify-between gap-3">
                    <span className="text-[#5B80FF] text-[11px] sm:text-xs clash-subtitle font-[325] uppercase tracking-wider drop-shadow-sm">
                        {mainNews.categoryLabel || "Küresel Piyasalar"}
                    </span>
                </div>

                {/* 4. Başlık ve Kısa Özet (Sol %65 genişlik alanı ile sınırlı) */}
                <div className="relative z-10 px-5 sm:px-7 md:px-8 my-auto max-w-xl space-y-2.5">
                    <Link href={isPublic && mainNews.link ? mainNews.link : `/haberler/${mainNews.slug}`} target={isPublic && mainNews.link ? "_blank" : undefined} rel={isPublic && mainNews.link ? "noopener noreferrer" : undefined} className="block group/link">
                        <h2 className="text-xl sm:text-2xl md:text-[28px] font-normal leading-snug tracking-tight text-white group-hover/link:text-blue-200 transition-colors line-clamp-3 drop-shadow-md">
                            {mainNews.title}
                        </h2>
                    </Link>

                    {mainNews.description &&
                        mainNews.description.trim().toLowerCase() !== mainNews.title.trim().toLowerCase() &&
                        !mainNews.title.trim().toLowerCase().startsWith(mainNews.description.trim().toLowerCase()) && (
                        <p className="text-slate-200/90 text-xs sm:text-[13px] font-normal leading-relaxed line-clamp-2 max-w-lg drop-shadow-sm">
                            {mainNews.description.trim().toLowerCase().startsWith(mainNews.title.trim().toLowerCase())
                                ? mainNews.description.trim().slice(mainNews.title.trim().length).replace(/^[\s:–—-]+/, "")
                                : mainNews.description}
                        </p>
                    )}
                </div>

                {/* 5. Alt Bölüm: Kaynak, Zaman ve "Haberi Oku →" Butonu */}
                <div className="relative z-10 p-5 sm:p-7 md:p-8 pt-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-xs text-slate-300 font-medium drop-shadow-sm">
                        <span className="font-bold text-white">{mainNews.source}</span>
                        <span className="text-white/50">•</span>
                        <span className="flex items-center gap-1 text-slate-300" suppressHydrationWarning>
                            <Clock className="w-3.5 h-3.5 text-slate-300" />
                            {formatTimeAgo(mainNews.pubDate)}
                        </span>
                    </div>
                </div>
            </motion.div>

            {/* SAĞ PANEL: %40 Genişlik (lg:col-span-5) - Son Dakika Haberleri */}
            <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between">
                {/* Panel Başlığı */}
                <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-2 shrink-0">
                    <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-blue-600 fill-current" />
                        <h3 className="text-sm sm:text-[15px] font-bold text-[#0E1E38] tracking-tight">
                            Son Dakika Haberleri
                        </h3>
                    </div>

                    <Link
                        href="#all-news"
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
                    >
                        Tümünü Gör <ArrowRight className="w-3 h-3" />
                    </Link>
                </div>

                {/* 4 Son Haber Satırı */}
                <div className="divide-y divide-slate-100 flex-1 flex flex-col justify-around">
                    {subNews.slice(0, 4).map((item, idx) => (
                        <Link
                            key={item.id || idx}
                            href={isPublic && item.link ? item.link : `/haberler/${item.slug}`} target={isPublic && item.link ? "_blank" : undefined} rel={isPublic && item.link ? "noopener noreferrer" : undefined}
                            className="group py-2.5 first:pt-1 last:pb-1 flex items-center gap-3 hover:bg-slate-50/70 rounded-xl px-2 -mx-2 transition-colors cursor-pointer"
                        >
                            {/* Sabit Ölçü ve Aspect Ratio'da Thumbnail (Referans görseldeki kompakt ölçü) */}
                            <NewsThumbnail
                                imageUrl={item.imageUrl}
                                title={item.title}
                                className="w-[72px] h-[52px] sm:w-[80px] sm:h-[56px] rounded-xl shrink-0"
                            />

                            {/* Metin Alanı */}
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 mb-1">
                                    <span className="text-[11px] clash-subtitle font-[325] text-[#004BFA] uppercase tracking-wider">
                                        {item.categoryLabel || "Dünya"}
                                    </span>
                                </div>

                                <h4 className="text-xs sm:text-[13px] font-bold text-[#0E1E38] group-hover:text-blue-600 transition-colors line-clamp-1 leading-snug">
                                    {item.title}
                                </h4>

                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-1">
                                    <span className="font-medium text-slate-500">{item.source}</span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1" suppressHydrationWarning>
                                        <Clock className="w-2.5 h-2.5 text-slate-400" />
                                        {formatTimeAgo(item.pubDate)}
                                    </span>
                                </div>
                            </div>

                            {/* Sağ Saat & Yön Oku */}
                            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 group-hover:text-blue-600 transition-colors shrink-0 ml-1">
                                <span className="hidden sm:inline-block font-semibold text-slate-400" suppressHydrationWarning>
                                    {formatClockTime(item.pubDate)}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
