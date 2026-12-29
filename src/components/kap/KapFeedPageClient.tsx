'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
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
  Calendar,
  Sparkles,
  Bell,
} from 'lucide-react';
import type { MynetKapItem, KapDetailResult } from '@/lib/kap-mynet-storage';
import { getKapUrl } from '@/lib/kap-member-map';
import KapTablesRenderer, { KapDocumentRenderer } from '@/components/kap/KapTablesRenderer';
import { KapFeedTour } from '@/components/kap/KapFeedTour';
import { StockLogo, isVerifiedBistStock } from '@/components/StockLogo';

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

type DateRangeKey = 'all' | 'today' | '7d' | '30d';

const ITEMS_PER_PAGE = 25;
const DATE_RANGE_OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: 'all', label: 'Tümü' },
  { key: 'today', label: 'Son 24 Saat' },
  { key: '7d', label: 'Son 7 Gün' },
  { key: '30d', label: 'Son 30 Gün' },
];

const TR_MONTH_LABELS: Record<string, string> = {
  '01': 'Ocak',
  '02': 'Şubat',
  '03': 'Mart',
  '04': 'Nisan',
  '05': 'Mayıs',
  '06': 'Haziran',
  '07': 'Temmuz',
  '08': 'Ağustos',
  '09': 'Eylül',
  '10': 'Ekim',
  '11': 'Kasım',
  '12': 'Aralık',
};

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  return TR_MONTH_LABELS[m] ? `${TR_MONTH_LABELS[m]} ${y}` : ym;
}

function buildPaginationSlots(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const slots: (number | 'ellipsis')[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) slots.push('ellipsis');
  for (let p = left; p <= right; p++) slots.push(p);
  if (right < total - 1) slots.push('ellipsis');
  slots.push(total);
  return slots;
}

/**
 * Resmi bildirimden halüsinasyonsuz, %100 gerçek veri tabanlı kısa "Hızlı Bakış" özeti çıkarır.
 */
function extractQuickTakeaway(item: MynetKapItem, detail: KapDetailResult | null): { headline: string; points: string[] } | null {
  if (!detail) return null;
  const points: string[] = [];

  if (detail.summaryInfo && detail.summaryInfo.length >= 10) {
    points.push(detail.summaryInfo);
  }

  // Pull up to 2 high-signal KV facts (amounts, dates, rates, decisions)
  const highSignalRe = /(tutar|bedel|oran|karar tarihi|ödeme tarihi|pay sayısı|nominal|toplam|geri alım|kâr payı|temettü|sermaye)/i;
  for (const kv of detail.keyValues || []) {
    if (points.length >= 3) break;
    if (kv.label === 'Özet Bilgi') continue;
    if (highSignalRe.test(kv.label) && kv.value && kv.value !== '-' && kv.value.length <= 120) {
      points.push(`${kv.label}: ${kv.value}`);
    }
  }

  // Fallback to first clean Turkish narrative sentence if no summary/KV hits
  if (points.length === 0 && detail.paragraphs.length > 0) {
    const first = detail.paragraphs[0];
    if (first && first.length >= 25) {
      points.push(first.length > 210 ? `${first.slice(0, 207).trim()}...` : first);
    }
  }

  if (points.length === 0) return null;

  const categoryHints: Record<string, string> = {
    'Sermaye & Temettü': 'Sermaye / Temettü / Geri Alım Özeti',
    'Yeni İş & Sözleşme': 'Yeni İş / Yatırım Özeti',
    'Bilanço & Finansal': 'Finansal Rapor Özeti',
    'Pay Alım Satım': 'Ortaklık / Pay İşlemi Özeti',
    'SPK & Denetim': 'Kurul / Tedbir Özeti',
    'Genel Kurul': 'Genel Kurul Özeti',
  };

  return {
    headline: categoryHints[item.category] || 'Bildirim Özeti (Hızlı Bakış)',
    points: points.slice(0, 3),
  };
}

export default function KapFeedPageClient() {
  const [items, setItems] = useState<MynetKapItem[]>([]);
  const [meta, setMeta] = useState<KapFeedMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & URL-hydrated state
  const [hydrated, setHydrated] = useState(false);
  const [onlyMaterial, setOnlyMaterial] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeKey>('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [isCatOpen, setIsCatOpen] = useState(false);
  const catDropdownRef = useRef<HTMLDivElement>(null);
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(1);

  // Selected disclosure detail reader + mobile modal state
  const [selectedItem, setSelectedItem] = useState<MynetKapItem | null>(null);
  const [pendingUrlKapId, setPendingUrlKapId] = useState<string | null>(null);
  const pendingUrlKapIdRef = useRef<string | null>(null);
  const pinnedKapIdRef = useRef<string | null>(null);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [detail, setDetail] = useState<KapDetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailRetryTick, setDetailRetryTick] = useState(0);

  // Live freshness & user feedback pills
  const [refreshNotice, setRefreshNotice] = useState<string | null>(null);
  const [hasNewItemsBanner, setHasNewItemsBanner] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // AbortControllers & freshness tracking
  const feedAbortRef = useRef<AbortController | null>(null);
  const detailAbortRef = useRef<AbortController | null>(null);
  const lastManualRefreshMsRef = useRef<number>(0);
  const latestSeenTopIdRef = useRef<string | null>(null);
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
    const rangeParam = sp.get('range') as DateRangeKey | null;
    const monthParam = sp.get('month');
    const pageParam = parseInt(sp.get('page') || '1', 10);
    const idParam = sp.get('id');

    if (modeParam === 'all') setOnlyMaterial(false);
    else if (modeParam === 'material') setOnlyMaterial(true);

    if (catParam && catParam.trim()) setSelectedCategory(catParam.trim());
    if (rangeParam && ['today', '7d', '30d'].includes(rangeParam)) setDateRange(rangeParam);
    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) setSelectedMonth(monthParam);
    if (qParam && qParam.trim()) {
      setSearchInput(qParam.trim());
      setAppliedQuery(qParam.trim());
    }
    if (Number.isFinite(pageParam) && pageParam > 1) {
      setPage(pageParam);
    }
    if (idParam && /^(?:[a-f0-9]{24}|\d{5,12})$/i.test(idParam.trim())) {
      const cleanId = idParam.trim();
      pendingUrlKapIdRef.current = cleanId;
      setPendingUrlKapId(cleanId);
    }
    setHydrated(true);
  }, []);

  // Sync current state back to URL cleanly (NEVER strip pendingUrlKapId before it resolves or on transient error!)
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const sp = new URLSearchParams();
    if (!onlyMaterial) sp.set('mode', 'all');
    if (selectedCategory !== 'all') sp.set('cat', selectedCategory);
    if (dateRange !== 'all') sp.set('range', dateRange);
    if (selectedMonth !== 'all') sp.set('month', selectedMonth);
    if (appliedQuery.trim()) sp.set('q', appliedQuery.trim());
    if (page > 1) sp.set('page', String(page));

    const activeId = selectedItem?.id || pendingUrlKapId;
    if (activeId) sp.set('id', activeId);

    const qs = sp.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [hydrated, onlyMaterial, selectedCategory, dateRange, selectedMonth, appliedQuery, page, selectedItem?.id, pendingUrlKapId]);

  // Close Category dropdown / Mobile modal on outside click OR Escape key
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

  // Hard-lock background scroll (including wheel over modal header/backdrop) when mobile sheet is open
  useEffect(() => {
    if (!mobileModalOpen || typeof document === 'undefined' || typeof window === 'undefined') return;
    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyLeft = body.style.left;
    const prevBodyRight = body.style.right;
    const prevBodyWidth = body.style.width;

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.left = prevBodyLeft;
      body.style.right = prevBodyRight;
      body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
    };
  }, [mobileModalOpen]);

  const fetchWithTransientRetry = useCallback(async (url: string, init: RequestInit): Promise<Response> => {
    const res = await fetch(url, init);
    if ((res.status === 502 || res.status === 503) && !init.signal?.aborted) {
      await new Promise((r) => window.setTimeout(r, 650));
      if (init.signal?.aborted) return res;
      return fetch(url, init);
    }
    return res;
  }, []);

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
        if (dateRange !== 'all') params.set('range', dateRange);
        if (selectedMonth !== 'all') params.set('month', selectedMonth);
        if (appliedQuery.trim()) params.set('q', appliedQuery.trim());
        const requestedId = pendingUrlKapIdRef.current;
        if (requestedId) params.set('id', requestedId);
        if (forceRefresh) {
          params.set('refresh', '1');
          params.set('nocache', '1');
        } else if (Date.now() - lastManualRefreshMsRef.current < 120_000) {
          params.set('nocache', '1');
        }

        const res = await fetchWithTransientRetry(`/api/finai/kap-feed?${params.toString()}`, {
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
        const pinnedItem = (json.pinnedItem || null) as MynetKapItem | null;
        const nextMeta = (json.meta || null) as KapFeedMeta | null;

        setItems(list);
        setMeta(nextMeta);
        setHasNewItemsBanner(false);

        if (page === 1 && !appliedQuery.trim() && selectedCategory === 'all' && dateRange === 'all' && selectedMonth === 'all' && list[0]?.id) {
          latestSeenTopIdRef.current = list[0].id;
        }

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

        if (requestedId) {
          pendingUrlKapIdRef.current = null;
          setPendingUrlKapId(null);
          const fromPage = list.find((x) => x.id === requestedId);
          const resolved = fromPage || pinnedItem;
          if (resolved) {
            pinnedKapIdRef.current = resolved.id;
            setSelectedItem(resolved);
            if (typeof window !== 'undefined' && window.innerWidth < 1024) {
              setMobileModalOpen(true);
            }
          } else {
            pinnedKapIdRef.current = null;
            setSelectedItem(list[0] || null);
          }
        } else {
          setSelectedItem((prev) => {
            if (prev && (list.some((x) => x.id === prev.id) || (pinnedKapIdRef.current && prev.id === pinnedKapIdRef.current))) {
              return prev;
            }
            pinnedKapIdRef.current = null;
            return list[0] || null;
          });
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'KAP akışına erişilemedi.');
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [
      page,
      onlyMaterial,
      selectedCategory,
      dateRange,
      selectedMonth,
      appliedQuery,
      showRefreshNotice,
      fetchWithTransientRetry,
    ]
  );

  useEffect(() => {
    if (!hydrated) return;
    loadFeed();
    return () => {
      feedAbortRef.current?.abort();
    };
  }, [hydrated, loadFeed]);

  // Polite live check every 3 minutes when tab is visible (alerts user to new disclosures without jumping scroll!)
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return;
    const interval = window.setInterval(async () => {
      if (document.visibilityState !== 'visible') return;
      if (!latestSeenTopIdRef.current) return;
      try {
        const res = await fetch(
          `/api/finai/kap-feed?page=1&limit=1&onlyMaterial=${String(onlyMaterial)}&nocache=1`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const json = (await res.json()) as any;
        const newestId = json?.data?.[0]?.id;
        if (newestId && newestId !== latestSeenTopIdRef.current) {
          setHasNewItemsBanner(true);
        }
      } catch {
        // Silent background check
      }
    }, 180_000);
    return () => window.clearInterval(interval);
  }, [hydrated, onlyMaterial]);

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

  // Fetch v7 clean Turkish-only & answer-safe disclosure detail with AbortController + 1-time retry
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
        const res = await fetchWithTransientRetry(`/api/finai/kap-feed/${kapId}?v=8`, {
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
  }, [selectedItem, detailRetryTick, fetchWithTransientRetry]);

  const handleSelectItem = useCallback((item: MynetKapItem) => {
    pinnedKapIdRef.current = null;
    setSelectedItem(item);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileModalOpen(true);
    }
  }, []);

  const applyTickerFilter = useCallback((sym: string) => {
    pinnedKapIdRef.current = null;
    setSearchInput(sym);
    setAppliedQuery(sym);
    setSelectedCategory('all');
    setPage(1);
    setMobileModalOpen(false);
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

  const selectedIndex = useMemo(() => {
    if (!selectedItem) return -1;
    return items.findIndex((x) => x.id === selectedItem.id);
  }, [items, selectedItem]);

  const handleStepModalDisclosure = useCallback(
    (delta: -1 | 1) => {
      if (selectedIndex === -1) return;
      const nextIdx = selectedIndex + delta;
      if (nextIdx >= 0 && nextIdx < items.length) {
        setSelectedItem(items[nextIdx]);
      }
    },
    [items, selectedIndex]
  );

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
      timeZone: 'Europe/Istanbul',
    });
  };

  const activeCategoryLabel =
    selectedCategory === 'all' ? 'Tüm Kategoriler' : selectedCategory;

  const activeGuideText =
    selectedCategory !== 'all'
      ? meta?.categoryGuide?.[selectedCategory]
      : onlyMaterial
        ? 'Önemli Bildirimler görünümünde devre kesici, rutin bono/repo ve teknik bilgi formları gizlenerek yatırımcı kararını etkileyen açıklamalar öne çıkarılır.'
        : 'Tüm KAP Akışı görünümünde devre kesici, bono/tahvil ve teknik bildirimler dahil tüm kayıtlar eksiksiz listelenir.';

  const getOfficialKapPortalLink = (item: MynetKapItem): { url: string; label: string } => {
    if (detail?.officialKapUrl) {
      return { url: detail.officialKapUrl, label: 'Resmi KAP Bildirimi' };
    }
    // Only link to a single company's KAP page when the disclosure belongs to 1 company;
    // for multi-ticker items (e.g. AVTUR MGROS THYAO), route to KAP's official disclosure search.
    if (item.symbols.length === 1) {
      const memberUrl = getKapUrl(item.symbols[0], 'bildirimler');
      if (memberUrl) {
        return { url: memberUrl, label: `${item.symbols[0]} KAP Bildirimleri` };
      }
    }
    return { url: 'https://www.kap.org.tr/tr/bildirim-sorgu', label: 'KAP.org.tr Bildirim Sorgu' };
  };

  const paginationSlots = useMemo(
    () => buildPaginationSlots(page, meta?.totalPages ?? 1),
    [page, meta?.totalPages]
  );

  // Shared disclosure reader body (used inside desktop aside AND mobile full-screen sheet)
  const renderReaderContent = (item: MynetKapItem, isMobileSheet = false) => {
    const kapLink = getOfficialKapPortalLink(item);
    const takeaway = extractQuickTakeaway(item, detail);

    return (
      <>
        {/* Bildirim Başlık Alanı */}
        <div className="space-y-3 pb-4 sm:pb-5 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
            <span className="text-[#004BFA] dark:text-blue-400 font-semibold tracking-wide">
              {item.category}
            </span>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-slate-600 dark:text-slate-300">
                {item.dateTr}
              </span>
              <button
                type="button"
                onClick={() => handleCopyShareLink(item)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200/80 dark:border-white/15 text-[11px] text-slate-600 dark:text-slate-200 hover:border-[#004BFA]/60 hover:text-[#004BFA] dark:hover:text-blue-300 transition-colors cursor-pointer"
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
                    <span>Paylaş</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <h2 className="text-lg sm:text-2xl font-normal text-[#0E1E38] dark:text-white leading-snug tracking-tight">
            {item.header}
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-sans">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-200 font-medium">
              <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400 dark:text-slate-300" />
              <span>{item.companyTitle}</span>
            </div>

            {item.symbols.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5">
                {item.symbols.slice(0, 4).map((sym) => {
                  const verified = isVerifiedBistStock(sym);
                  return (
                    <div key={sym} className="inline-flex items-center gap-1">
                      {verified ? (
                        <Link
                          href={`/varlik/${sym}#kap`}
                          prefetch={false}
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
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E1E38] dark:text-slate-100">
                          <StockLogo
                            symbol={sym}
                            className="w-6 h-6 ring-1 ring-slate-200 dark:ring-white/15"
                          />
                          <span className="tracking-wide">{sym}</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => applyTickerFilter(sym)}
                        className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-[10.5px] font-medium text-slate-600 dark:text-slate-200 hover:bg-[#004BFA] hover:text-white transition-colors cursor-pointer"
                        title={`${sym} bildirimlerini aynı ekranda süz`}
                      >
                        Süz
                      </button>
                    </div>
                  );
                })}
                {item.symbols.length > 4 && (
                  <span className="text-[11px] font-mono text-slate-400 dark:text-slate-300">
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
            <div className="py-16 flex items-center justify-center gap-2.5 text-xs text-slate-500 dark:text-slate-300 font-sans">
              <Loader2 className="w-4 h-4 animate-spin text-[#004BFA]" />
              <span>Resmi bildirim yükleniyor...</span>
            </div>
          ) : detailError ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-sans">
              <div className="flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-200">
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
              {/* FinAi Hızlı Bakış — Resmi Veriden Gerçek Özet */}
              {takeaway && (
                <div className="rounded-lg border border-blue-200/80 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-950/35 px-4 py-3 space-y-1.5 font-sans">
                  <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#004BFA] dark:text-blue-300">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{takeaway.headline}</span>
                  </div>
                  <ul className="space-y-1 text-xs text-[#0E1E38] dark:text-slate-100 leading-relaxed">
                    {takeaway.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-1.5">
                        <span className="text-[#004BFA] dark:text-blue-400 mt-0.5">•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {detail.isFinancialTableTruncated && (
                <p className="text-xs font-sans text-amber-800 dark:text-amber-200 bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-700/50 rounded-lg px-4 py-3 leading-relaxed">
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
                        className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/15 text-xs text-[#004BFA] dark:text-blue-300 hover:border-[#004BFA] transition-colors"
                      >
                        <span className="truncate">{att.label}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Metinde Ekli Belge Referansı Varsa Şeffaf KAP İndirme Yönlendirmesi */}
              {detail.mentionsExternalAttachment && (!detail.attachments || detail.attachments.length === 0) && (
                <div className="rounded-lg border border-slate-200/90 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 font-sans text-xs">
                  <div className="flex items-start gap-2 text-slate-700 dark:text-slate-200">
                    <Paperclip className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400 shrink-0 mt-0.5" />
                    <span>
                      Bu bildirimde ekli bir dosya (özgeçmiş, rapor veya PDF) referans verilmektedir. Ek dosyalar resmi KAP portalında barındırılmaktadır.
                    </span>
                  </div>
                  <a
                    href={kapLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#004BFA] dark:text-blue-300 font-semibold hover:underline shrink-0"
                  >
                    <span>KAP&apos;ta İncele</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              {(!detail.blocks || detail.blocks.length === 0) &&
                !detail.summaryInfo &&
                detail.tables.length === 0 &&
                detail.paragraphs.length === 0 &&
                detail.keyValues.length === 0 &&
                (!detail.attachments || detail.attachments.length === 0) && (
                  <p className="text-xs font-sans text-slate-600 dark:text-slate-300 leading-relaxed">
                    Bu bildirim yalnızca ekli PDF veya harici form olarak yayımlanmıştır. Aşağıdaki resmi KAP veya kaynak bağlantısından belgeyi görüntüleyebilirsiniz.
                  </p>
                )}
            </div>
          ) : null}
        </div>

        {/* Şeffaf Kaynak Satırı (Resmi KAP.org.tr + Kaynak Metin) */}
        <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300 font-sans">
          <span>
            FinAi KAP Arşivi · {detail?.fromArchive ? 'Kalıcı Arşiv' : 'Arşive Kaydedildi'}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={kapLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#004BFA] dark:text-blue-300 hover:underline font-medium"
            >
              <span>{kapLink.label}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <a
              href={item.detailUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white transition-colors"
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
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl font-normal">
              Borsa İstanbul şirketlerinin resmi bildirimlerini ve işlem tablolarını hisse bazında tek tek inceleyin.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {meta?.archive && (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/15 text-slate-600 dark:text-slate-300">
                <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-300 shrink-0" />
                <span>{formatSyncTime(meta.archive.lastSyncedAt)}</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span className="text-[#0E1E38] dark:text-white font-mono">
                  {meta.archive.totalCount.toLocaleString('tr-TR')} kayıt
                </span>
              </span>
            )}
            <KapFeedTour />
            <Link
              href="/haberler"
              prefetch={false}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/[0.06] hover:bg-slate-50 dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/15 text-[#0E1E38] dark:text-slate-100 transition-colors font-medium"
            >
              <span>Haberler</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-300" />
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

        {/* Canlı Yeni Bildirim Geldi Uyarısı */}
        {hasNewItemsBanner && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/90 dark:border-emerald-700/50 text-xs text-emerald-900 dark:text-emerald-200 font-sans"
          >
            <div className="flex items-center gap-2 font-medium">
              <Bell className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Yeni KAP bildirimleri yayımlandı.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setPage(1);
                loadFeed(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Akışı Güncelle</span>
            </button>
          </div>
        )}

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

        {/* 2. Zarif Filtre, Tarih ve Arama Şeridi */}
        <section id="finai-kap-filters" className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Segmented Switch */}
              <div
                className="inline-flex rounded-lg border border-slate-200/80 dark:border-white/15 bg-white dark:bg-white/[0.04] p-0.5"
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
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white'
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
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white'
                  }`}
                >
                  Tüm KAP Akışı
                </button>
              </div>

              {/* Kategori Dropdown (Arama ve tarih filtresine göre canlı adetler!) */}
              <div className="relative" ref={catDropdownRef}>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={isCatOpen}
                  onClick={() => setIsCatOpen((v) => !v)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/15 hover:border-[#004BFA]/60 rounded-lg text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <Filter className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400" />
                  <span className="text-slate-500 dark:text-slate-300">Kategori:</span>
                  <span className="text-[#0E1E38] dark:text-white font-medium">{activeCategoryLabel}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isCatOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isCatOpen && (
                  <div
                    role="listbox"
                    aria-label="KAP Kategorileri"
                    className="absolute left-0 mt-1.5 w-64 max-w-[calc(100vw-2rem)] max-h-80 overflow-y-auto bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-white/15 rounded-xl shadow-xl p-1.5 z-50"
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
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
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
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                          }`}
                        >
                          <span>{cat.name}</span>
                          <span className={`font-mono text-[11px] ${isSel ? 'text-blue-100' : 'text-slate-500 dark:text-slate-300'}`}>
                            {cat.count.toLocaleString('tr-TR')}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tarih / Dönem Hızlı Seçici */}
              <div
                className="inline-flex items-center rounded-lg border border-slate-200/80 dark:border-white/15 bg-white dark:bg-white/[0.04] p-0.5"
                role="group"
                aria-label="Tarih aralığı"
              >
                {DATE_RANGE_OPTIONS.map((opt) => {
                  const active = dateRange === opt.key && selectedMonth === 'all';
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setDateRange(opt.key);
                        setSelectedMonth('all');
                        setPage(1);
                      }}
                      className={`px-2.5 py-1.5 rounded-md text-[11.5px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0E1E38] text-white dark:bg-[#004BFA]'
                          : 'text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Arşiv Ay Seçici (birden fazla ay varsa) */}
              {meta?.archive?.months && meta.archive.months.length > 1 && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/15 rounded-lg text-xs">
                  <Calendar className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400 shrink-0" />
                  <select
                    aria-label="Ay seçimi"
                    value={selectedMonth}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedMonth(val);
                      if (val !== 'all') setDateRange('all');
                      setPage(1);
                    }}
                    className="bg-transparent text-xs text-[#0E1E38] dark:text-white focus:outline-none cursor-pointer"
                  >
                    <option value="all" className="text-slate-900">Tüm Aylar</option>
                    {meta.archive.months.map((m) => (
                      <option key={m} value={m} className="text-slate-900">
                        {formatMonthLabel(m)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Arama Alanı */}
            <div className="relative w-full lg:w-80 shrink-0">
              <Search className="w-4 h-4 text-slate-400 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Hisse kodu (THYAO) veya konu ara..."
                aria-label="KAP bildirimlerinde hisse kodu veya konu ara"
                className="w-full pl-9 pr-8 py-2 bg-white dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/15 rounded-lg text-xs text-[#0E1E38] dark:text-white placeholder-slate-400 dark:placeholder-slate-400 focus:outline-none focus:border-[#004BFA]"
              />
              {searchInput.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setAppliedQuery('');
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-white cursor-pointer"
                  aria-label="Aramayı temizle"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Kategori / Kapsam Açıklama Satırı (Karanlık modda yüksek kontrastlı) */}
          {activeGuideText && (
            <p className="text-[11.5px] text-slate-600 dark:text-slate-300 font-sans flex items-start gap-1.5 leading-relaxed">
              <Info className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400 shrink-0 mt-0.5" />
              <span>{activeGuideText}</span>
            </p>
          )}
        </section>

        {/* Akış Hata Bandı — Mevcut veriyi silmeden Tekrar Dene sunar */}
        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm font-sans"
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

              <div className="relative z-10 px-4 py-3.5 border-b border-white/10 flex items-center justify-between text-xs text-blue-100/90 font-sans">
                <span>
                  <strong className="font-semibold text-white">
                    {(meta?.total ?? 0).toLocaleString('tr-TR')}
                  </strong>{' '}
                  bildirim
                </span>
                <span className="font-mono text-[11px] text-blue-100/80">
                  Sayfa {meta?.page ?? 1} / {meta?.totalPages ?? 1}
                </span>
              </div>

              {loading && items.length === 0 ? (
                <div className="relative z-10 py-24 flex flex-col items-center justify-center gap-3 text-blue-100/80 text-xs font-sans">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-300" />
                  <span>Bildirimler yükleniyor...</span>
                </div>
              ) : items.length === 0 ? (
                <div className="relative z-10 py-16 px-6 text-center space-y-2.5 font-sans">
                  <p className="text-sm text-white">
                    Arama kriterlerine uygun bildirim bulunamadı.
                  </p>
                  <p className="text-xs text-blue-100/75">
                    Farklı bir hisse kodu, tarih aralığı veya kategori seçebilirsiniz.
                  </p>
                  {(appliedQuery || selectedCategory !== 'all' || dateRange !== 'all' || selectedMonth !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput('');
                        setAppliedQuery('');
                        setSelectedCategory('all');
                        setDateRange('all');
                        setSelectedMonth('all');
                        setPage(1);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-medium transition-colors cursor-pointer mt-2"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Filtreleri Sıfırla</span>
                    </button>
                  )}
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
                        id={idx === 0 ? 'finai-kap-list-sample' : undefined}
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
                            {item.symbols.slice(0, 3).map((sym) => {
                              const verified = isVerifiedBistStock(sym);
                              if (verified) {
                                return (
                                  <Link
                                    key={sym}
                                    href={`/varlik/${sym}#kap`}
                                    prefetch={false}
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
                                );
                              }
                              // Non-equity fund / bond / issuer code -> safe in-place KAP filter instead of broken /varlik page!
                              return (
                                <button
                                  key={sym}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    applyTickerFilter(sym);
                                  }}
                                  className="inline-flex items-center gap-1.5 text-blue-100 hover:text-white transition-colors group cursor-pointer"
                                  title={`${sym} bildirimlerini akışta süz`}
                                >
                                  <StockLogo
                                    symbol={sym}
                                    className="w-5 h-5 ring-1 ring-white/25"
                                  />
                                  <span className="text-[12px] font-semibold tracking-wide group-hover:underline">
                                    {sym}
                                  </span>
                                </button>
                              );
                            })}
                            {item.symbols.length > 3 && (
                              <span className="text-[11px] text-blue-200/80 font-mono">
                                +{item.symbols.length - 3}
                              </span>
                            )}
                            <span className="text-[11px] text-blue-200/80 truncate">
                              · {item.category}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-blue-200/80 shrink-0">
                            {item.dateTr}
                          </span>
                        </div>

                        <p className="text-[13.5px] font-medium text-white leading-snug">
                          {item.header}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <p className="text-[11.5px] text-blue-100/75 truncate">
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

              {/* Sayfa Numaralı Hızlı Sayfalama */}
              {meta && meta.totalPages > 1 && (
                <div className="relative z-10 px-3 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 bg-black/15 font-sans">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-xs text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Önceki</span>
                  </button>

                  <div className="flex items-center gap-1 flex-wrap justify-center">
                    {paginationSlots.map((slot, sIdx) =>
                      slot === 'ellipsis' ? (
                        <span key={`el-${sIdx}`} className="px-1 text-xs text-blue-200/70 select-none">
                          …
                        </span>
                      ) : (
                        <button
                          key={slot}
                          type="button"
                          disabled={loading}
                          aria-current={slot === page ? 'page' : undefined}
                          onClick={() => {
                            if (slot !== page) {
                              setPage(slot);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                          }}
                          className={`min-w-[28px] h-7 px-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                            slot === page
                              ? 'bg-white text-[#0E1E38] font-semibold shadow-xs'
                              : 'text-blue-100 hover:bg-white/15'
                          }`}
                        >
                          {slot}
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={page >= meta.totalPages || loading}
                    onClick={() => {
                      setPage((p) => Math.min(meta.totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/15 bg-white/[0.08] hover:bg-white/[0.15] text-xs text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <span className="hidden sm:inline">Sonraki</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* SAĞ SÜTUN (7/12 — Yalnızca Masaüstü lg+): Geniş, Ferah Resmi KAP Okuma Paneli */}
            <aside
              id="finai-kap-reader"
              className="hidden lg:block lg:col-span-7 lg:sticky lg:top-20 bg-white dark:bg-[#070E24] border border-slate-200/80 dark:border-white/15 rounded-xl p-6 sm:p-7 space-y-5 shadow-sm"
            >
              {!selectedItem ? (
                <div className="py-24 text-center text-xs text-slate-500 dark:text-slate-300 space-y-2 font-sans">
                  <FileText className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-600" />
                  <p>Resmi bildirimi ve tablolarını incelemek için soldan bir kayıt seçin.</p>
                </div>
              ) : (
                renderReaderContent(selectedItem, false)
              )}
            </aside>
          </div>
        )}
      </div>

      {/* MOBİL / TABLET (<1024px, 700px FinAi Mobil Standardı): Tek Scroll + Önceki/Sonraki Geçişli Tam Ekran Detay Modalı */}
      {mobileModalOpen && selectedItem && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/65 backdrop-blur-[2px] flex flex-col overscroll-none"
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.header}
          onClick={() => setMobileModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-auto sm:my-auto sm:mx-auto w-full sm:max-w-2xl h-[93dvh] sm:h-auto sm:max-h-[90dvh] bg-white dark:bg-[#070E24] rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200/80 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Sabit Üst Kapatma Şeridi */}
            <div className="shrink-0 px-4 py-3 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-[#050A1B] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileModalOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E1E38] dark:text-slate-100 hover:text-[#004BFA] cursor-pointer py-1 pr-2"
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

            {/* Tek Dikey Kaydırmalı Ferah İçerik Alanı */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5">
              {renderReaderContent(selectedItem, true)}
            </div>

            {/* Sabit Alt Önceki / Sonraki Bildirim Geçiş Şeridi */}
            {selectedIndex !== -1 && items.length > 1 && (
              <div className="shrink-0 px-4 py-2.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#050A1B] flex items-center justify-between gap-2 text-xs font-sans">
                <button
                  type="button"
                  disabled={selectedIndex <= 0}
                  onClick={() => handleStepModalDisclosure(-1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-white/15 bg-white dark:bg-white/[0.06] text-[#0E1E38] dark:text-slate-100 font-medium disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Önceki</span>
                </button>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-300">
                  {selectedIndex + 1} / {items.length}
                </span>
                <button
                  type="button"
                  disabled={selectedIndex >= items.length - 1}
                  onClick={() => handleStepModalDisclosure(1)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200/90 dark:border-white/15 bg-white dark:bg-white/[0.06] text-[#0E1E38] dark:text-slate-100 font-medium disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <span>Sonraki</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
