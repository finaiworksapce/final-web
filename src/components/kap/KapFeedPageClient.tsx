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
  Info,
  Link2,
  Paperclip,
  RotateCcw,
} from 'lucide-react';
import type { MynetKapItem, KapDetailResult } from '@/lib/kap-mynet-storage';
import { getKapUrl } from '@/lib/kap-member-map';
import KapTablesRenderer, { KapDocumentRenderer } from '@/components/kap/KapTablesRenderer';
import { KapFeedTour } from '@/components/kap/KapFeedTour';
import { StockLogo } from '@/components/StockLogo';

interface KapFeedMeta {
  total: number;
  page: number;
  totalPages: number;
  limit: number;
  categories: { name: string; count: number }[];
  categoryGuide?: Record<string, string>;
  autoSynced?: boolean;
  refreshStatus?: 'synced' | 'cooldown' | 'fresh';
  cooldownRemainingSec?: number;
  archive: {
    lastSyncedAt: string;
    sinceDate: string;
    totalCount: number;
    totalArchivedCount?: number;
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

  // Filters & URL-hydrated state
  const [hydrated, setHydrated] = useState(false);
  const [onlyMaterial, setOnlyMaterial] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isCatOpen, setIsCatOpen] = useState(false);
  const catDropdownRef = useRef<HTMLDivElement>(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  // Selected disclosure detail reader + mobile modal state
  const [selectedItem, setSelectedItem] = useState<MynetKapItem | null>(null);
  const [pendingUrlKapId, setPendingUrlKapId] = useState<string | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [detail, setDetail] = useState<KapDetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailRetryTick, setDetailRetryTick] = useState(0);

  // User feedback pills
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // AbortControllers & freshness tracking
  const feedAbortRef = useRef<AbortController | null>(null);
  const detailAbortRef = useRef<AbortController | null>(null);
  const lastManualRefreshMsRef = useRef<number>(0);
  const refreshNoticeTimerRef = useRef<number | null>(null);

  const showRefreshNotice = useCallback((msg: string) => {
    setRefreshNotice(msg);
    if (refreshNoticeTimerRef.current) {
      window.clearTimeout(refreshNoticeTimerRef.current);
    }
    refreshNoticeTimerRef.current = window.setTimeout(() => {
      setRefreshNotice(null);
    }, 4500);
  }, []);

  // Hydrate initial filter & disclosure state from URL query params on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const modeParam = sp.get('mode');
    const catParam = sp.get('cat');
    const qParam = sp.get('q');
    const pageParam = parseInt(sp.get('page') || '1', 10);
    const idParam = sp.get('id');

    if (modeParam === 'all') setOnlyMaterial(false);
    else if (modeParam === 'material') setOnlyMaterial(true);

    if (catParam && catParam.trim()) setSelectedCategory(catParam.trim());
    if (qParam && qParam.trim()) {
      setSearchInput(qParam.trim());
      setAppliedQuery(qParam.trim());
    }
    if (Number.isFinite(pageParam) && pageParam > 1) {
      setPage(pageParam);
    }
    if (idParam && /^(?:[a-f0-9]{24}|\d{5,12})$/i.test(idParam.trim())) {
      setPendingUrlKapId(idParam.trim());
    }
    setHydrated(true);
  }, []);

  // Sync current state back to URL cleanly without adding noisy history entries
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const sp = new URLSearchParams();
    if (!onlyMaterial) sp.set('mode', 'all');
    if (selectedCategory !== 'all') sp.set('cat', selectedCategory);
    if (appliedQuery.trim()) sp.set('q', appliedQuery.trim());
    if (page > 1) sp.set('page', String(page));
    if (selectedItem?.id) sp.set('id', selectedItem.id);

    const qs = sp.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [hydrated, onlyMaterial, selectedCategory, appliedQuery, page, selectedItem?.id]);

  // Close Category dropdown on outside click OR Escape key
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target as Node)) {
        setIsCatOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (isCatOpen) setIsCatOpen(false);
        else if (mobileModalOpen) setMobileModalOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isCatOpen, mobileModalOpen]);

  // Lock background scroll when mobile detail sheet is open
  useEffect(() => {
    if (!mobileModalOpen || typeof document === 'undefined') return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileModalOpen]);

  const loadFeed = useCallback(
    async (forceRefresh = false) => {
      feedAbortRef.current?.abort();
      const controller = new AbortController();
      feedAbortRef.current = controller;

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
        if (forceRefresh) {
          params.set('refresh', '1');
          params.set('nocache', '1');
        } else if (Date.now() - lastManualRefreshMsRef.current < 120_000) {
          params.set('nocache', '1');
        }

        const res = await fetch(`/api/finai/kap-feed?${params.toString()}`, {
          cache: forceRefresh ? 'no-store' : 'default',
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`KAP akışı geçici olarak yanıt vermedi (HTTP ${res.status}).`);
        }
        const json = (await res.json()) as any;
        if (!json.success) {
          throw new Error(json.error || 'KAP akışı yüklenemedi.');
        }

        const list = (json.data || []) as MynetKapItem[];
        const nextMeta = (json.meta || null) as KapFeedMeta | null;

        setItems(list);
        setMeta(nextMeta);

        if (nextMeta && nextMeta.page !== page) {
          setPage(nextMeta.page);
        }

        if (forceRefresh) {
          if (nextMeta?.refreshStatus === 'synced') {
            lastManualRefreshMsRef.current = Date.now();
            showRefreshNotice('KAP akışı en güncel kayıtlarla yenilendi.');
          } else if (nextMeta?.refreshStatus === 'cooldown') {
            const sec = nextMeta.cooldownRemainingSec || 30;
            showRefreshNotice(`Veriler zaten güncel · yeni kontrol için ${sec} sn bekleyin.`);
          } else {
            showRefreshNotice('Akış kontrol edildi · yeni bildirim bulunmuyor.');
          }
        }

        setSelectedItem((prev) => {
          if (pendingUrlKapId) {
            const fromUrl = list.find((x) => x.id === pendingUrlKapId);
            if (fromUrl) {
              setPendingUrlKapId(null);
              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                setMobileModalOpen(true);
              }
              return fromUrl;
            }
          }
          if (prev && list.some((x) => x.id === prev.id)) return prev;
          return list[0] || null;
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'KAP akışına erişilemedi.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [page, onlyMaterial, selectedCategory, appliedQuery, pendingUrlKapId, showRefreshNotice]
  );

  useEffect(() => {
    if (!hydrated) return;
    loadFeed();
    return () => {
      feedAbortRef.current?.abort();
    };
  }, [hydrated, loadFeed]);

  // Trim-aware debounced search (prevents whitespace-only queries from firing redundant requests)
  useEffect(() => {
    const trimmed = searchInput.trim();
    const t = window.setTimeout(() => {
      if (trimmed !== appliedQuery) {
        setAppliedQuery(trimmed);
        setPage(1);
      }
    }, 320);
    return () => window.clearTimeout(t);
  }, [searchInput, appliedQuery]);

  // Fetch v6 clean Turkish-only & unbroken-table disclosure detail with AbortController
  useEffect(() => {
    detailAbortRef.current?.abort();

    if (!selectedItem) {
      setDetail(null);
      setDetailError(null);
      setDetailLoading(false);
      return;
    }

    const controller = new AbortController();
    detailAbortRef.current = controller;

    async function loadDetail(kapId: string) {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const res = await fetch(`/api/finai/kap-feed/${kapId}?v=6`, {
          signal: controller.signal,
        });
        const json = (await res.json().catch(() => null)) as any;
        if (res.status === 404) {
          throw new Error(json?.error || 'Bu KAP bildirimi kaynakta bulunamadı.');
        }
        if (!res.ok) {
          throw new Error(json?.error || `KAP detayı geçici olarak alınamadı (HTTP ${res.status}).`);
        }
        if (!controller.signal.aborted) {
          if (json?.success && json.data) {
            setDetail(json.data);
          } else {
            setDetailError(json?.error || 'KAP detayı alınamadı.');
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setDetailError(err instanceof Error ? err.message : 'Detay yüklenirken hata oluştu.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setDetailLoading(false);
        }
      }
    }

    loadDetail(selectedItem.id);
    return () => {
      controller.abort();
    };
  }, [selectedItem, detailRetryTick]);

  const handleSelectItem = useCallback((item: MynetKapItem) => {
    setSelectedItem(item);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileModalOpen(true);
    }
  }, []);

  const handleCopyShareLink = useCallback((item: MynetKapItem) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('id', item.id);
    navigator.clipboard?.writeText(url.toString()).then(() => {
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    }).catch(() => {});
  }, []);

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

  const activeGuideText =
    selectedCategory !== 'all'
      ? meta?.categoryGuide?.[selectedCategory]
      : onlyMaterial
        ? 'Önemli Bildirimler görünümünde devre kesici, rutin bono/tahvil ve teknik bilgi formları gizlenerek yatırımcı kararını etkileyen açıklamalar öne çıkarılır.'
        : 'Tüm KAP Akışı görünümünde devre kesici, bono/tahvil ve teknik bildirimler dahil tüm kayıtlar eksiksiz listelenir.';

  const getOfficialKapPortalUrl = (item: MynetKapItem) => {
    if (detail?.officialKapUrl) return detail.officialKapUrl;
    for (const sym of item.symbols) {
      const memberUrl = getKapUrl(sym, 'bildirimler');
      if (memberUrl) return memberUrl;
    }
    return 'https://www.kap.org.tr/tr/bildirim-sorgu';
  };

  // Shared disclosure reader body (used inside desktop aside AND mobile full-screen sheet)
  const renderReaderContent = (item: MynetKapItem, isMobileSheet = false) => {
    const kapPortalUrl = getOfficialKapPortalUrl(item);
    const hasExactOfficialKap = Boolean(detail?.officialKapUrl);

    return (
      <>
        {/* Bildirim Başlık Alanı */}
        <div className="space-y-3 pb-4 sm:pb-5 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
            <span className="text-[#004BFA] dark:text-blue-400 font-semibold tracking-wide">
              {item.category}
            </span>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-slate-500 dark:text-slate-400">
                {item.dateTr}
              </span>
              <button
                type="button"
                onClick={() => handleCopyShareLink(item)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200/80 dark:border-white/10 text-[11px] text-slate-600 dark:text-slate-300 hover:border-[#004BFA]/60 hover:text-[#004BFA] dark:hover:text-blue-400 transition-colors cursor-pointer"
                title="Bu bildirimin bağlantısını kopyala"
              >
                {copiedId === item.id ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3 h-3" />
                    <span className="hidden sm:inline">Paylaş</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <h2 className="text-lg sm:text-2xl font-normal text-[#0E1E38] dark:text-white leading-snug tracking-tight">
            {item.header}
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-sans">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
              <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>{item.companyTitle}</span>
            </div>

            {item.symbols.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                {item.symbols.slice(0, 4).map((sym) => (
                  <Link
                    key={sym}
                    href={`/varlik/${sym}#kap`}
                    onClick={() => setMobileModalOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1E38] dark:text-slate-100 hover:text-[#004BFA] dark:hover:text-blue-400 transition-colors group"
                    title={`${sym} hisse KAP sekmesine git`}
                  >
                    <StockLogo
                      symbol={sym}
                      className="w-6 h-6 ring-1 ring-slate-200 dark:ring-white/15"
                    />
                    <span className="tracking-wide">{sym}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#004BFA] dark:group-hover:text-blue-400 transition-colors" />
                  </Link>
                ))}
                {item.symbols.length > 4 && (
                  <span className="text-[11px] font-mono text-slate-400">
                    +{item.symbols.length - 4}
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
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-sans">
              <div className="flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{detailError}</span>
              </div>
              <button
                type="button"
                onClick={() => setDetailRetryTick((t) => t + 1)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium shrink-0 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tekrar Dene</span>
              </button>
            </div>
          ) : detail ? (
            <div
              className={
                isMobileSheet
                  ? 'space-y-5'
                  : 'space-y-5 lg:max-h-[calc(100vh-15rem)] lg:overflow-y-auto lg:pr-1.5'
              }
            >
              {detail.isFinancialTableTruncated && (
                <p className="text-xs font-sans text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40 rounded-lg px-4 py-3 leading-relaxed">
                  Bu bildirim çok sayfalı finansal rapor tablosudur. Tüm bilanço ve gelir tablosu kalemlerini hissenin Bilanço sekmesinden eksiksiz inceleyebilirsiniz.
                </p>
              )}

              {detail.blocks && detail.blocks.length > 0 ? (
                <KapDocumentRenderer blocks={detail.blocks} maxInitialRows={20} docKey={item.id} />
              ) : (
                <>
                  <KapTablesRenderer tables={detail.tables} maxInitialRows={20} docKey={item.id} />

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

              {/* Ekli Resmi PDF Dokümanları */}
              {detail.attachments && detail.attachments.length > 0 && (
                <div className="rounded-lg border border-blue-200/80 dark:border-blue-800/40 bg-blue-50/60 dark:bg-blue-950/25 p-4 space-y-2.5 font-sans">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E1E38] dark:text-blue-200">
                    <Paperclip className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400" />
                    <span>Ekli Resmi Belgeler ({detail.attachments.length})</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {detail.attachments.map((att, aIdx) => (
                      <a
                        key={aIdx}
                        href={att.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-xs text-[#004BFA] dark:text-blue-300 hover:border-[#004BFA] transition-colors"
                      >
                        <span className="truncate">{att.label}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {(!detail.blocks || detail.blocks.length === 0) &&
                !detail.summaryInfo &&
                detail.tables.length === 0 &&
                detail.paragraphs.length === 0 &&
                detail.keyValues.length === 0 &&
                (!detail.attachments || detail.attachments.length === 0) && (
                  <p className="text-xs font-sans text-slate-500 dark:text-slate-400 leading-relaxed">
                    Bu bildirim yalnızca ekli PDF veya harici form olarak yayımlanmıştır. Aşağıdaki resmi KAP veya kaynak bağlantısından belgeyi görüntüleyebilirsiniz.
                  </p>
                )}
            </div>
          ) : null}
        </div>

        {/* Şeffaf Kaynak Satırı (Resmi KAP.org.tr + Kaynak Metin) */}
        <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 font-sans">
          <span>
            FinAi KAP Arşivi · {detail?.fromArchive ? 'Kalıcı Arşiv' : 'Arşive Kaydedildi'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={kapPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#004BFA] dark:text-blue-400 hover:underline font-medium"
            >
              <span>{hasExactOfficialKap ? 'Resmi KAP Bildirimi' : 'KAP.org.tr Bildirimleri'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <a
              href={item.detailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white transition-colors"
            >
              <span>Mynet Finans Kaynağı</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen relative pb-20">
      {/* FinAi /haberler ile birebir uyumlu ferah editoryal zemin */}
      <div className="fixed inset-0 pointer-events-none z-0 bg-gradient-to-b from-[#f8fafc] via-[#f1f5f9]/60 to-[#e2e8f0]/30 dark:from-[#02041A] dark:via-[#02041A] dark:to-[#040989]/25" />

      <div className="relative z-10 w-full max-w-[1640px] mx-auto px-4 sm:px-6 md:px-8 py-6 md:py-8 space-y-5">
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

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {meta?.archive && (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{formatSyncTime(meta.archive.lastSyncedAt)}</span>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <span className="text-[#0E1E38] dark:text-slate-200 font-mono">
                  {meta.archive.totalCount.toLocaleString('tr-TR')} kayıt
                </span>
              </span>
            )}
            <KapFeedTour />
            <Link
              href="/haberler"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] border border-slate-200/80 dark:border-white/10 text-[#0E1E38] dark:text-slate-200 transition-colors font-medium"
            >
              <span>Haberler</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
            </Link>
            <button
              type="button"
              onClick={() => loadFeed(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0E1E38] dark:bg-[#004BFA] text-white hover:opacity-90 transition-opacity font-medium disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Yenile</span>
            </button>
          </div>
        </header>

        {/* Yenile / Cooldown Kullanıcı Geri Bildirim Bandı */}
        {refreshNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/50 text-xs text-[#0E1E38] dark:text-blue-200 font-sans"
          >
            <div className="flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400 shrink-0" />
              <span>{refreshNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setRefreshNotice(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              aria-label="Bildirimi kapat"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* 2. Zarif Filtre ve Arama Şeridi */}
        <section id="finai-kap-filters" className="space-y-2.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Segmented Switch */}
              <div
                className="inline-flex rounded-lg border border-slate-200/80 dark:border-white/10 bg-white dark:bg-white/[0.03] p-0.5"
                role="group"
                aria-label="Bildirim kapsamı"
              >
                <button
                  type="button"
                  aria-pressed={onlyMaterial}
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
                  aria-pressed={!onlyMaterial}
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

              {/* Kategori Dropdown */}
              <div className="relative" ref={catDropdownRef}>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={isCatOpen}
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
                  <div
                    role="listbox"
                    aria-label="KAP Kategorileri"
                    className="absolute left-0 mt-1.5 w-64 max-w-[calc(100vw-2rem)] max-h-80 overflow-y-auto bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-white/10 rounded-xl shadow-xl p-1.5 z-50"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedCategory === 'all'}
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
                          role="option"
                          aria-selected={isSel}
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
                            {cat.count.toLocaleString('tr-TR')}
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
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Hisse kodu (THYAO) veya konu ara..."
                aria-label="KAP bildirimlerinde hisse kodu veya konu ara"
                className="w-full pl-9 pr-8 py-2 bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 rounded-lg text-xs text-[#0E1E38] dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#004BFA]"
              />
              {searchInput.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setAppliedQuery('');
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Aramayı temizle"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Kategori / Kapsam Açıklama Satırı */}
          {activeGuideText && (
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 font-sans flex items-start gap-1.5 leading-relaxed">
              <Info className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400 shrink-0 mt-0.5" />
              <span>{activeGuideText}</span>
            </p>
          )}
        </section>

        {/* Akış Hata Bandı — Mevcut veriyi silmeden Tekrar Dene sunar */}
        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm font-sans"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => loadFeed(false)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium shrink-0 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Tekrar Dene</span>
            </button>
          </div>
        )}

        {/* 3. 2 Sütunlu Editoryal Okuma Alanı (Mobilde Liste + Tıklayınca Tam Ekran Detay Modalı) */}
        {(!error || items.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* SOL SÜTUN (5/12): FinAi İmza Lacivert Gradyan Kronolojik KAP Listesi */}
            <div
              id="finai-kap-list"
              className="lg:col-span-5 relative overflow-hidden bg-gradient-to-b from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/10 rounded-xl shadow-xl shadow-[#0E1E38]/15"
            >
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

              {loading && items.length === 0 ? (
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
                <ul
                  className={`relative z-10 divide-y divide-white/10 font-sans transition-opacity ${loading ? 'opacity-65' : 'opacity-100'}`}
                  aria-label="KAP bildirim listesi"
                >
                  {items.map((item, idx) => {
                    const isSelected = selectedItem?.id === item.id;
                    return (
                      <li
                        key={item.id}
                        tabIndex={0}
                        role="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectItem(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectItem(item);
                          } else if (e.key === 'ArrowDown' && idx < items.length - 1) {
                            e.preventDefault();
                            const next = e.currentTarget.nextElementSibling as HTMLElement | null;
                            next?.focus();
                            setSelectedItem(items[idx + 1]);
                          } else if (e.key === 'ArrowUp' && idx > 0) {
                            e.preventDefault();
                            const prev = e.currentTarget.previousElementSibling as HTMLElement | null;
                            prev?.focus();
                            setSelectedItem(items[idx - 1]);
                          }
                        }}
                        className={`px-4 py-3.5 cursor-pointer transition-colors border-l-[3px] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-300 ${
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
                                title={`${sym} hisse KAP sekmesine git`}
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
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <p className="text-[11.5px] text-blue-100/70 truncate">
                            {item.companyTitle}
                          </p>
                          <span className="lg:hidden text-[11px] text-blue-200 font-medium shrink-0">
                            İncele →
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {meta && meta.totalPages > 1 && (
                <div className="relative z-10 px-4 py-3 border-t border-white/10 flex items-center justify-between bg-black/15 font-sans">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-xs text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Önceki</span>
                  </button>
                  <span className="text-xs font-mono text-blue-100/80">
                    {page} / {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= meta.totalPages || loading}
                    onClick={() => {
                      setPage((p) => Math.min(meta.totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-xs text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span>Sonraki</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* SAĞ SÜTUN (7/12 — Yalnızca Masaüstü lg+): Geniş, Ferah Resmi KAP Okuma Paneli */}
            <aside
              id="finai-kap-reader"
              className="hidden lg:block lg:col-span-7 lg:sticky lg:top-20 bg-white dark:bg-[#070E24] border border-slate-200/80 dark:border-white/10 rounded-xl p-6 sm:p-7 space-y-5 shadow-sm"
            >
              {!selectedItem ? (
                <div className="py-24 text-center text-xs text-slate-400 space-y-2 font-sans">
                  <FileText className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-700" />
                  <p>Resmi bildirimi ve tablolarını incelemek için soldan bir kayıt seçin.</p>
                </div>
              ) : (
                renderReaderContent(selectedItem, false)
              )}
            </aside>
          </div>
        )}
      </div>

      {/* MOBİL / TABLET (<1024px, 700px FinAi Mobil Standardı): Tam Ekran Tek Scroll Detay Modalı */}
      {mobileModalOpen && selectedItem && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-[2px] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.header}
          onClick={() => setMobileModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-auto sm:my-auto sm:mx-auto w-full sm:max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[90dvh] bg-white dark:bg-[#070E24] rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200/80 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Sabit Üst Kapatma Şeridi */}
            <div className="shrink-0 px-4 py-3 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-[#050A1B] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileModalOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E1E38] dark:text-slate-200 hover:text-[#004BFA] cursor-pointer py-1 pr-2"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Listeye Dön</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileModalOpen(false)}
                className="p-1.5 rounded-lg bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20 cursor-pointer"
                aria-label="Detayı kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tek Dikey Kaydırmalı Ferah İçerik Alanı (Çift Scroll Yok!) */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
              {renderReaderContent(selectedItem, true)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
