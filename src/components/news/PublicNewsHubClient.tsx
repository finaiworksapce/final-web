"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Newspaper,
  RefreshCw,
  Zap,
  TrendingUp,
  Globe,
  Coins,
  Flame,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Filter,
  Check,
  Calendar,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { EnrichedNewsItem } from "@/app/api/news/route";
import { NewsHeroCard } from "@/components/news/NewsHeroCard";
import { NewsCard } from "@/components/news/NewsCard";

const PUBLIC_CATEGORIES = [
  { id: "all", label: "Tüm Haberler", sectionTitle: "Günün Tüm Haberleri", icon: Newspaper },
  { id: "bist", label: "Borsa İstanbul", sectionTitle: "Borsa İstanbul Gelişmeleri", icon: TrendingUp },
  { id: "macro", label: "Makro Ekonomi", sectionTitle: "Makro Ekonomi & Para Politikası", icon: Zap },
  { id: "commodity", label: "Altın & Emtia", sectionTitle: "Altın & Emtia Piyasaları", icon: Flame },
  { id: "global", label: "Küresel Piyasalar", sectionTitle: "Küresel Piyasa Gelişmeleri", icon: Globe },
  { id: "crypto", label: "Kripto Varlıklar", sectionTitle: "Kripto Para Haberleri", icon: Coins },
];

const QUICK_CALENDAR_LINKS = [
  { href: "/haberler/bilanco", label: "Bilanço Takvimi & Yeni Bilançolar" },
  { href: "/haberler/halka-arz", label: "Halka Arz Takvimi" },
  { href: "/haberler/temettu", label: "Temettü Takvimi" },
  { href: "/haberler/ekonomi", label: "Ekonomik Takvim" },
  { href: "/varlik", label: "Tüm BIST Hisseleri" },
];

const ITEMS_PER_PAGE = 9;

export default function PublicNewsHubClient({
  initialNews,
}: {
  initialNews: EnrichedNewsItem[];
}) {
  const [news, setNews] = useState<EnrichedNewsItem[]>(initialNews);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/news?refresh=true");
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setNews(json.data);
      }
    } catch {
      // keep existing SSR news
    } finally {
      setRefreshing(false);
    }
  };

  const filteredNews = useMemo(() => {
    if (selectedCategory === "all") return news;
    return news.filter((item) => item.category === selectedCategory);
  }, [news, selectedCategory]);

  const { featuredStory, subStories } = useMemo(() => {
    const main = news[0] || null;
    const subs = news.slice(1, 5);
    return { featuredStory: main, subStories: subs };
  }, [news]);

  const streamNews = useMemo(() => {
    if (selectedCategory === "all") {
      const featuredIds = new Set([featuredStory?.id, ...subStories.map((s) => s.id)].filter(Boolean));
      return filteredNews.filter((n) => !featuredIds.has(n.id));
    }
    return filteredNews;
  }, [filteredNews, featuredStory, subStories, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(streamNews.length / ITEMS_PER_PAGE));
  const paginatedNews = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return streamNews.slice(start, start + ITEMS_PER_PAGE);
  }, [streamNews, currentPage]);

  const currentTabInfo =
    PUBLIC_CATEGORIES.find((t) => t.id === selectedCategory) || PUBLIC_CATEGORIES[0];

  return (
    <div className="min-h-screen relative pb-16 bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9]/60 to-[#e2e8f0]/30 dark:from-[#02041A] dark:via-[#02041A] dark:to-[#040989]/20">
      <div className="relative z-10 p-4 sm:p-6 md:p-8 space-y-7 max-w-7xl mx-auto">
        {/* ÜST BAŞLIK ALANI (Dashboard /news ile birebir görsel dil) */}
        <div className="space-y-2.5 pt-1">
          <div className="inline-flex items-center gap-1.5 text-[#004BFA] text-xs clash-subtitle font-[325] tracking-wide uppercase">
            <Newspaper className="w-3.5 h-3.5 text-[#004BFA]" />
            <span>FinAI Haberler & Piyasa Gündemi</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-normal text-[#0E1E38] dark:text-white tracking-tight">
                Ekonomi ve Borsa İstanbul Haberleri
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                Türkiye ekonomisi, Borsa İstanbul şirket gelişmeleri, makro piyasa gündemi ve canlı takvimler tek ekranda.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs transition-all disabled:opacity-50 cursor-pointer self-start sm:self-auto shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${refreshing ? "animate-spin" : ""}`} />
              <span>Yenile</span>
            </button>
          </div>

          {/* TAKVİM & BİLANÇO HIZLI GEÇİŞ ÇİPLERİ (İÇ LİNKLEME) */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              Canlı Takvimler:
            </span>
            {QUICK_CALENDAR_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 text-xs font-semibold text-[#0E1E38] dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 transition-colors shadow-2xs"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* ANA ÜST HABER ALANI (Dashboard'daki birebir NewsHeroCard) */}
        {selectedCategory === "all" && featuredStory && (
          <NewsHeroCard mainNews={featuredStory} subNews={subStories} isPublic />
        )}

        {/* GÜNÜN TÜM HABERLERİ */}
        <div className="space-y-5" id="all-news">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white tracking-tight">
                {selectedCategory === "all" ? "Günün Tüm Haberleri" : currentTabInfo.sectionTitle}
              </h2>
            </div>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-400 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs transition-all cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-slate-400 font-medium">Kategori:</span>
                <span className="text-[#0E1E38] dark:text-white font-bold">{currentTabInfo.label}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {isDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    className="absolute right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-xl p-1.5 z-50"
                  >
                    <div className="space-y-0.5">
                      {PUBLIC_CATEGORIES.map((option) => {
                        const Icon = option.icon;
                        const isSelected = selectedCategory === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              setSelectedCategory(option.id);
                              setCurrentPage(1);
                              setIsDropdownOpen(false);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                              isSelected
                                ? "bg-blue-600 text-white"
                                : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Icon className="w-3.5 h-3.5" />
                              <span>{option.label}</span>
                            </div>
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {paginatedNews.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {paginatedNews.map((item, idx) => (
                  <NewsCard key={item.id || idx} item={item} index={idx} isPublic />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-4 border-t border-slate-200/60 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-30 hover:bg-slate-50 flex items-center gap-1 text-xs cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> Önceki
                  </button>
                  <span className="px-3 text-xs font-semibold text-slate-500">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold disabled:opacity-30 hover:bg-slate-50 flex items-center gap-1 text-xs cursor-pointer"
                  >
                    Sonraki <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#0B1228] rounded-2xl p-12 text-center space-y-2 border border-slate-200/80 dark:border-slate-800">
              <Newspaper className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Bu kategoride şu an haber bulunmuyor.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
