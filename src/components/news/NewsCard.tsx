"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import { EnrichedNewsItem } from "@/app/api/news/route";
import { NewsThumbnail } from "@/components/news/NewsThumbnail";

interface NewsCardProps {
    item: EnrichedNewsItem;
    index: number;
    isPublic?: boolean;
}

export function NewsCard({ item, index, isPublic = false }: NewsCardProps) {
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

    return (
        <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.04, 0.3) }}
            className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100/90 hover:border-blue-200/90 shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between group h-full relative"
        >
            <div>
                {/* Üst Kısım: Yatay Thumbnail + Sağ tarafta Kategori & Başlık */}
                <div className="flex items-start gap-3 sm:gap-3.5 mb-2.5">
                    {/* Referans görseldeki gibi temiz orantılı thumbnail */}
                    <NewsThumbnail
                        imageUrl={item.imageUrl}
                        title={item.title}
                        className="w-[96px] h-[72px] sm:w-[104px] sm:h-[78px] rounded-xl shrink-0"
                    />

                    {/* Sağ Taraf: Kategori & Başlık */}
                    <div className="min-w-0 flex-1">
                        <span className="inline-block text-[11px] clash-subtitle font-[325] text-[#004BFA] uppercase tracking-wider mb-0.5">
                            {item.categoryLabel || "Küresel Piyasalar"}
                        </span>

                        <Link href={isPublic && item.link ? item.link : `/haberler/${item.slug}`} target={isPublic && item.link ? "_blank" : undefined} rel={isPublic && item.link ? "noopener noreferrer" : undefined} className="block">
                            <h3 className="text-xs sm:text-[13px] font-bold text-[#0E1E38] group-hover:text-blue-600 leading-snug transition-colors line-clamp-2">
                                {item.title}
                            </h3>
                        </Link>
                    </div>
                </div>

                {/* Kısa Açıklama */}
                <p className="text-xs text-slate-500 font-normal leading-relaxed line-clamp-2 mt-1 mb-3">
                    {item.description}
                </p>
            </div>

            {/* Alt Kontroller: Kaynak, Zaman & "Haberi Oku →" Butonu */}
            <div className="mt-auto pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium truncate pr-2">
                    <span className="text-slate-600 font-semibold truncate">{item.source}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 shrink-0 text-slate-400" suppressHydrationWarning>
                        <Clock className="w-2.5 h-2.5" />
                        {formatTimeAgo(item.pubDate)}
                    </span>
                </div>
            </div>
        </motion.div>
    );
}
