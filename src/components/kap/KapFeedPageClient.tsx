'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  FileText,
  Search,
  RefreshCw,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Building2,
  X,
  Clock,
  Filter,
  Check,
  AlertCircle,
  Loader2,
  ArrowUpRight,
} from 'lucide-react';
import type { MynetKapItem, KapDetailResult } from '@/lib/kap-mynet-storage';
import KapTablesRenderer, { KapDocumentRenderer } from '@/components/kap/KapTablesRenderer';
import { StockLogo } from '@/components/StockLogo';

interface KapFeedMeta {
  total: number;
  page: number;
  totalPages: number;
  limit: number;
  categories: { name: string; count: number }[];
  archive: {
    lastSyncedAt: string;
    sinceDate: string;
    totalCount: number;
    totalMaterialCount: number;
    months: string[];
  } | null;
}

const ITEMS_PER_PAGE = 25;

export default function KapFeedPageClient() {
  const [items, setItems] = useState<MynetKapItem[]>([]);
  const [meta, setMeta] = useState<KapFeedMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [onlyMaterial, setOnlyMaterial] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isCatOpen, setIsCatOpen] = useState(false);
  const catDropdownRef = useRef<HTMLDivElement>(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  // Selected disclosure detail reader
  const [selectedItem, setSelectedItem] = useState<MynetKapItem | null>(null);
  const [detail, setDetail] = useState<KapDetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node)) {
        setIsCatOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const loadFeed = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(ITEMS_PER_PAGE),
        onlyMaterial: String(onlyMaterial),
      });
      if (selectedCategory !== 'all') params.set('category', selectedCategory);
      if (appliedQuery.trim()) params.set('q', appliedQuery.trim());
      if (forceRefresh) params.set('refresh', '1');

      const res = await fetch(`/api/finai/kap-feed?${params.toString()}`, {
        cache: forceRefresh ? 'no-store' : 'default',
      });
      if (!res.ok) throw new Error(`KAP akışı geçici olarak yanıt vermedi (HTTP ${res.status}).`);
      const json = (await res.json()) as any;
      if (!json.success) {
        throw new Error(json.error || 'KAP akışı yüklenemedi.');
      }
      const list = (json.data || []) as MynetKapItem[];
      setItems(list);
      setMeta(json.meta || null);

      setSelectedItem((prev) => {
        if (prev && list.some((x) => x.id === prev.id)) return prev;
        return list[0] || null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'KAP akışına erişilemedi.');
    } finally {
      setLoading(false);
    }
  }, [page, onlyMaterial, selectedCategory, appliedQuery]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (searchInput !== appliedQuery) {
        setAppliedQuery(searchInput);
        setPage(1);
      }
    }, 320);
    return () => clearTimeout(t);
  }, [searchInput, appliedQuery]);

  // Fetch v3 clean Turkish-only & boilerplate-free disclosure detail
  useEffect(() => {
    if (!selectedItem) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    async function loadDetail(kapId: string) {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const res = await fetch(`/api/finai/kap-feed/${kapId}?v=5`);
        if (!res.ok) throw new Error(`KAP detayı geçici olarak alınamadı (HTTP ${res.status}).`);
        const json = (await res.json()) as any;
        if (!cancelled) {
          if (json.success && json.data) {
            setDetail(json.data);
          } else {
            setDetailError(json.error || 'KAP detayı alınamadı.');
          }
        }
      } catch (err) {
        if (!cancelled) {
          setDetailError(err instanceof Error ? err.message : 'Detay yüklenirken hata oluştu.');
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }
    loadDetail(selectedItem.id);
    return () => {
      cancelled = true;
    };
  }, [selectedItem]);

  const formatSyncTime = (iso?: string) => {
    if (!iso) return 'Henüz senkronize edilmedi';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const activeCategoryLabel =
    selectedCategory === 'all' ? 'Tüm Kategoriler' : selectedCategory;

  return (
    <div className="min-h-screen relative pb-20">
      {/* FinAi /haberler ile birebir uyumlu ferah editoryal zemin */}
      <div className="fixed inset-0 pointer-events-none z-0 bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9]/60 to-[#e2e8f0]/30 dark:from-[#02041A] dark:via-[#02041A] dark:to-[#040989]/25" />

      <div className="relative z-10 w-full max-w-[1640px] mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-8 space-y-6">
        {/* 1. Üst Editoryal Başlık — FinAi Tipografi Sistemi */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/10">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-[#004BFA] dark:text-blue-400 text-xs clash-subtitle font-[325] tracking-wide uppercase">
              <FileText className="w-3.5 h-3.5" />
              <span>Kamuyu Aydınlatma Platformu</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-normal text-[#0E1E38] dark:text-white tracking-tight">
              KAP Haber Akışı
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal">
              Borsa İstanbul şirketlerinin resmi bildirimlerini ve işlem tablolarını hisse bazında tek tek inceleyin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {meta?.archive && (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{formatSyncTime(meta.archive.lastSyncedAt)}</span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-[#0E1E38] dark:text-slate-200 font-mono">
                  {meta.archive.totalCount.toLocaleString('tr-TR')} kayıt
                </span>
              </span>
            )}
            <Link
              href="/haberler"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] border border-slate-200/80 dark:border-white/10 text-[#0E1E38] dark:text-slate-200 transition-colors font-medium"
            >
              <span>Haberler</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </Link>
            <button
              type="button"
              onClick={() => loadFeed(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0E1E38] dark:bg-[#004BFA] text-white hover:opacity-90 transition-opacity font-medium disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
          </div>
        </header>

        {/* 2. Zarif Filtre ve Arama Şeridi (Yatay Scrollbar Olmadan!) */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Segmented Switch */}
            <div className="inline-flex rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-white/[0.03] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setOnlyMaterial(true);
                  setSelectedCategory('all');
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  onlyMaterial
                    ? 'bg-[#0E1E38] text-white dark:bg-[#004BFA]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white'
                }`}
              >
                Önemli Bildirimler
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlyMaterial(false);
                  setSelectedCategory('all');
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  !onlyMaterial
                    ? 'bg-[#0E1E38] text-white dark:bg-[#004BFA]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white'
                }`}
              >
                Tüm KAP Akışı
              </button>
            </div>

            {/* Kategori Dropdown (/haberler ile birebir tasarım dili) */}
            <div className="relative" ref={catDropdownRef}>
              <button
                type="button"
                onClick={() => setIsCatOpen((v) => !v)}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 hover:border-[#004BFA]/60 rounded-lg text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <Filter className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400" />
                <span className="text-slate-400">Kategori:</span>
                <span className="text-[#0E1E38] dark:text-white font-medium">{activeCategoryLabel}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isCatOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isCatOpen && (
                <div className="absolute left-0 mt-1.5 w-60 bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-white/10 rounded-xl shadow-xl p-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setPage(1);
                      setIsCatOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-[#0E1E38] dark:bg-[#004BFA] text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>Tüm Kategoriler</span>
                    {selectedCategory === 'all' && <Check className="w-3.5 h-3.5" />}
                  </button>
                  {(meta?.categories || []).map((cat) => {
                    const isSel = selectedCategory === cat.name;
                    return (
                      <button
                        key={cat.name}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(cat.name);
                          setPage(1);
                          setIsCatOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          isSel
                            ? 'bg-[#0E1E38] dark:bg-[#004BFA] text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        <span>{cat.name}</span>
                        <span className={`font-mono text-[11px] ${isSel ? 'text-blue-100' : 'text-slate-400'}`}>
                          {cat.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Arama Alanı */}
          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Hisse kodu (THYAO) veya konu ara..."
              className="w-full pl-9 pr-8 py-2 bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 rounded-lg text-xs text-[#0E1E38] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#004BFA]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Aramayı temizle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* 3. Full-Viewport 2 Sütunlu Editoryal Okuma Alanı */}
        {error ? (
          <div className="p-5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* SOL SÜTUN (5/12): FinAi İmza Lacivert Gradyan Kronolojik KAP Listesi */}
            <div className="lg:col-span-5 relative overflow-hidden bg-gradient-to-b from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/10 rounded-xl shadow-xl shadow-[#0E1E38]/15">
              <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none z-0" />

              <div className="relative z-10 px-4 py-3.5 border-b border-white/10 flex items-center justify-between text-xs text-blue-100/80 font-sans">
                <span>
                  <strong className="font-semibold text-white">
                    {(meta?.total ?? 0).toLocaleString('tr-TR')}
                  </strong>{' '}
                  bildirim
                </span>
                <span className="font-mono text-[11px] text-blue-200/75">
                  Sayfa {meta?.page ?? 1} / {meta?.totalPages ?? 1}
                </span>
              </div>

              {loading ? (
                <div className="relative z-10 py-24 flex flex-col items-center justify-center gap-3 text-blue-100/75 text-xs font-sans">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-300" />
                  <span>Bildirimler yükleniyor...</span>
                </div>
              ) : items.length === 0 ? (
                <div className="relative z-10 py-16 px-6 text-center space-y-2 font-sans">
                  <p className="text-sm text-white">
                    Arama kriterlerine uygun bildirim bulunamadı.
                  </p>
                  <p className="text-xs text-blue-200/70">
                    Farklı bir hisse kodu veya kategori seçebilirsiniz.
                  </p>
                </div>
              ) : (
                <ul className="relative z-10 divide-y divide-white/10 font-sans">
                  {items.map((item) => {
                    const isSelected = selectedItem?.id === item.id;
                    return (
                      <li
                        key={item.id}
                        onClick={() => setSelectedItem(item)}
                        className={`px-4 py-3.5 cursor-pointer transition-colors border-l-[3px] ${
                          isSelected
                            ? 'bg-white/[0.14] border-l-blue-300'
                            : 'hover:bg-white/[0.06] border-l-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
                            {item.symbols.slice(0, 3).map((sym) => (
                              <Link
                                key={sym}
                                href={`/varlik/${sym}#kap`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 text-white hover:text-blue-200 transition-colors group"
                                title={`${sym} hisse sayfasına git`}
                              >
                                <StockLogo
                                  symbol={sym}
                                  className="w-5 h-5 ring-1 ring-white/25"
                                />
                                <span className="text-[12px] font-semibold tracking-wide group-hover:underline">
                                  {sym}
                                </span>
                              </Link>
                            ))}
                            {item.symbols.length > 3 && (
                              <span className="text-[11px] text-blue-200/75 font-mono">
                                +{item.symbols.length - 3}
                              </span>
                            )}
                            <span className="text-[11px] text-blue-200/70 truncate">
                              · {item.category}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-blue-200/75 shrink-0">
                            {item.dateTr}
                          </span>
                        </div>

                        <p className="text-[13.5px] font-medium text-white leading-snug">
                          {item.header}
                        </p>
                        <p className="mt-1 text-[11.5px] text-blue-100/70 truncate">
                          {item.companyTitle}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}

              {meta && meta.totalPages > 1 && (
                <div className="relative z-10 px-4 py-3 border-t border-white/10 flex items-center justify-between bg-black/15 font-sans">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-xs text-white disabled:opacity-35 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Önceki</span>
                  </button>
                  <span className="text-xs font-mono text-blue-100/80">
                    {page} / {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-xs text-white disabled:opacity-35 cursor-pointer transition-colors"
                  >
                    <span>Sonraki</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* SAĞ SÜTUN (7/12): Geniş, Ferah Resmi KAP Okuma ve Tablo Paneli */}
            <aside className="lg:col-span-7 lg:sticky lg:top-20 bg-white dark:bg-[#070E24] border border-slate-200/80 dark:border-white/10 rounded-xl p-6 sm:p-7 space-y-5 shadow-sm">
              {!selectedItem ? (
                <div className="py-24 text-center text-xs text-slate-400 space-y-2 font-sans">
                  <FileText className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-700" />
                  <p>Resmi bildirimi ve tablolarını incelemek için soldan bir kayıt seçin.</p>
                </div>
              ) : (
                <>
                  {/* Bildirim Başlık Alanı — Birebir Resmi Başlık + Zarif Logolu Hisse Bağlantıları */}
                  <div className="space-y-3 pb-5 border-b border-slate-200/80 dark:border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                      <span className="text-[#004BFA] dark:text-blue-400 font-semibold tracking-wide">
                        {selectedItem.category}
                      </span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {selectedItem.dateTr}
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-normal text-[#0E1E38] dark:text-white leading-snug tracking-tight">
                      {selectedItem.header}
                    </h2>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-sans">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                        <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span>{selectedItem.companyTitle}</span>
                      </div>

                      {selectedItem.symbols.length > 0 && (
                        <div className="flex flex-wrap items-center gap-3">
                          {selectedItem.symbols.slice(0, 4).map((sym) => (
                            <Link
                              key={sym}
                              href={`/varlik/${sym}#kap`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1E38] dark:text-slate-100 hover:text-[#004BFA] dark:hover:text-blue-400 transition-colors group"
                              title={`${sym} hisse detayına git`}
                            >
                              <StockLogo
                                symbol={sym}
                                className="w-6 h-6 ring-1 ring-slate-200 dark:ring-white/15"
                              />
                              <span className="tracking-wide">{sym}</span>
                              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#004BFA] dark:group-hover:text-blue-400 transition-colors" />
                            </Link>
                          ))}
                          {selectedItem.symbols.length > 4 && (
                            <span className="text-[11px] font-mono text-slate-400">
                              +{selectedItem.symbols.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Resmi KAP Bölüm Sıralı Belge Görüntüleyici */}
                  <div className="space-y-5">
                    {detailLoading ? (
                      <div className="py-16 flex items-center justify-center gap-2.5 text-xs text-slate-400 font-sans">
                        <Loader2 className="w-4 h-4 animate-spin text-[#004BFA]" />
                        <span>Resmi bildirim yükleniyor...</span>
                      </div>
                    ) : detailError ? (
                      <p className="text-xs text-rose-600 dark:text-rose-400 font-sans">{detailError}</p>
                    ) : detail ? (
                      <div className="space-y-5 max-h-[680px] overflow-y-auto pr-1.5">
                        {detail.isFinancialTableTruncated && (
                          <p className="text-xs font-sans text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 rounded-lg px-4 py-3 leading-relaxed">
                            Bu bildirim çok sayfalı finansal rapor tablosudur. Tüm bilanço ve gelir tablosu kalemlerini hissenin Bilanço sekmesinden eksiksiz inceleyebilirsiniz.
                          </p>
                        )}

                        {detail.blocks && detail.blocks.length > 0 ? (
                          <KapDocumentRenderer blocks={detail.blocks} maxInitialRows={20} />
                        ) : (
                          <>
                            <KapTablesRenderer tables={detail.tables} maxInitialRows={20} />

                            {detail.paragraphs.length > 0 && (
                              <div className="space-y-3 font-sans text-[14.5px] text-[#0E1E38] dark:text-slate-100 leading-[1.75]">
                                {detail.paragraphs.map((p, idx) => (
                                  <p key={idx}>{p}</p>
                                ))}
                              </div>
                            )}

                            {detail.keyValues.length > 0 && (
                              <dl className="divide-y divide-slate-100 dark:divide-white/[0.06] text-[13px] font-sans rounded-lg border border-slate-200/80 dark:border-white/10 overflow-hidden">
                                {detail.keyValues.map((kv, idx) => (
                                  <div
                                    key={idx}
                                    className="px-4 py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 odd:bg-slate-50/90 even:bg-white dark:odd:bg-white/[0.03] dark:even:bg-transparent"
                                  >
                                    <dt className="sm:col-span-4 font-semibold text-[#0E1E38] dark:text-slate-200 break-words">
                                      {kv.label}
                                    </dt>
                                    <dd className="sm:col-span-8 text-slate-800 dark:text-slate-100 break-words">
                                      {kv.value}
                                    </dd>
                                  </div>
                                ))}
                              </dl>
                            )}
                          </>
                        )}

                        {(!detail.blocks || detail.blocks.length === 0) &&
                          !detail.summaryInfo &&
                          detail.tables.length === 0 &&
                          detail.paragraphs.length === 0 &&
                          detail.keyValues.length === 0 && (
                            <p className="text-xs font-sans text-slate-500 dark:text-slate-400 leading-relaxed">
                              Bu bildirim ekli PDF veya harici form olarak yayımlanmıştır. Orijinal KAP sayfasından tam belgeyi görüntüleyebilirsiniz.
                            </p>
                          )}
                      </div>
                    ) : null}
                  </div>

                  {/* Sade Alt Kaynak Satırı */}
                  <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-sans">
                    <span>
                      Resmi KAP · {detail?.fromArchive ? 'Kalıcı Arşiv' : 'Arşive Kaydedildi'}
                    </span>
                    <a
                      href={selectedItem.detailUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#004BFA] dark:text-blue-400 hover:underline font-medium"
                    >
                      <span>Orijinal KAP Sayfası</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
