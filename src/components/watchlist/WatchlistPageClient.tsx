'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Search,
  Plus,
  RefreshCw,
  Target,
  Calendar,
  FileText,
  Newspaper,
  Edit3,
  Briefcase,
  Trash2,
  FolderPlus,
  ExternalLink,
  AlertTriangle,
  SlidersHorizontal,
  ArrowUpRight,
  Coins,
  Building2,
  Loader2,
  X,
  ArrowUp,
  ArrowDown,
  Tag,
  WifiOff,
  Filter,
} from 'lucide-react';
import { WatchlistFlagIcon } from '@/components/watchlist/WatchlistFlagIcon';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import StockLogo from '@/components/StockLogo';
import { useUser } from '@/components/providers/UserProvider';
import { useWatchlist } from '@/components/providers/WatchlistProvider';
import { useToast } from '@/components/providers/ToastProvider';
import type { MynetKapItem } from '@/lib/kap-mynet-storage';
import {
  normalizeBistSymbol,
  type WatchlistCalendarEvent,
  type WatchlistGroup,
  type WatchlistItem,
  type WatchlistMarketQuote,
  type WatchlistNewsItem,
} from '@/types/watchlist';
import {
  computeAddedSincePerformance,
  computeBuyZoneStatus,
  formatTry,
} from '@/lib/watchlist-helpers';
import { WatchlistEditModal } from '@/components/watchlist/WatchlistEditModal';
import { WatchlistBuyBridgeModal } from '@/components/watchlist/WatchlistBuyBridgeModal';
import { WatchlistGroupManagerModal } from '@/components/watchlist/WatchlistGroupManagerModal';
import { WatchlistAddToGroupModal } from '@/components/watchlist/WatchlistAddToGroupModal';
import { WatchlistKapDetailModal } from '@/components/watchlist/WatchlistKapDetailModal';
import { WatchlistTour } from '@/components/watchlist/WatchlistTour';

type MainTab = 'overview' | 'kap' | 'calendar' | 'news';
type SortMode =
  | 'newest'
  | 'custom'
  | 'target_distance'
  | 'daily_desc'
  | 'added_perf_desc';

interface QuickSearchResult {
  symbol: string;
  shortname: string;
  sector?: string;
  exchange?: string;
  quoteType?: string;
}

const AUTO_REFRESH_INTERVAL_MS = 45 * 1000;

const LEGACY_AUTO_TEMPLATE_NAMES = new Set([
  'alım fırsatı',
  'temettü adayları',
  'bilanço radarı',
  'uzun vade büyüme',
]);

/**
 * BIST Pay Piyasası seans saatleri (TSİ hafta içi 09:40 – 18:15)
 * Borsa kapalıyken 45sn otomatik yenileme kesinlikle tetiklenmez.
 */
function isBistMarketOpenNow(): boolean {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Istanbul',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const weekday = parts.find((p) => p.type === 'weekday')?.value || '';
    if (weekday === 'Sat' || weekday === 'Sun') return false;
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const totalMinutes = hour * 60 + minute;
    return totalMinutes >= 9 * 60 + 40 && totalMinutes <= 18 * 60 + 15;
  } catch {
    return false;
  }
}

function parseTurkishDateToIso(
  raw: string
): { iso: string; daysUntil: number; isToday: boolean } | null {
  if (!raw || !raw.includes('.')) return null;
  const parts = raw.trim().split('.');
  if (parts.length !== 3) return null;
  const [d, m, y] = parts;
  if (!d || !m || !y || y.length !== 4) return null;
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  const todayIso = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
  const diffMs =
    new Date(`${iso}T00:00:00Z`).getTime() - new Date(`${todayIso}T00:00:00Z`).getTime();
  if (!Number.isFinite(diffMs)) return null;
  const daysUntil = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return { iso, daysUntil, isToday: daysUntil === 0 };
}

export function WatchlistPageClient() {
  const searchParams = useSearchParams();
  const { myAssets = [], prices = {}, globalNews = [] } = useUser();
  const {
    items,
    groups,
    portfolioSymbolSet,
    isLoading,
    migrationRequired,
    isFavorited,
    isInPortfolio,
    addFavorite,
    removeFavorite,
    updateFavorite,
    createGroup,
    updateGroup,
    deleteGroup,
    calendarFavorites,
    removeCalendarFavorite,
    refreshWatchlist,
  } = useWatchlist();
  const { addToast } = useToast();

  // Tabs, Group & Filters
  const [activeTab, setActiveTab] = useState<MainTab>('overview');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');
  const [onlyBuyZone, setOnlyBuyZone] = useState(false);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [listSearchQuery, setListSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [kapSymbolFilter, setKapSymbolFilter] = useState<string>('ALL');
  const [kapCategoryFilter, setKapCategoryFilter] = useState<string>('ALL');
  const [kapScopeFilter, setKapScopeFilter] = useState<'all' | 'material'>('all');
  const [kapSearchQuery, setKapSearchQuery] = useState<string>('');

  // Intelligence Data
  const [quotes, setQuotes] = useState<Record<string, WatchlistMarketQuote>>({});
  const [quoteSourceOk, setQuoteSourceOk] = useState<boolean>(true);
  const [kapItems, setKapItems] = useState<MynetKapItem[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<WatchlistCalendarEvent[]>([]);
  const [newsItems, setNewsItems] = useState<WatchlistNewsItem[]>([]);
  const [intelLoading, setIntelLoading] = useState(false);
  const lastFetchedMsRef = useRef<number>(0);

  // Quick BIST Add Search
  const [quickQuery, setQuickQuery] = useState('');
  const [quickResults, setQuickResults] = useState<QuickSearchResult[]>([]);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickLoading, setQuickLoading] = useState(false);
  const quickSearchRef = useRef<HTMLDivElement>(null);

  // Modals & Inline UX State
  const [editingItem, setEditingItem] = useState<WatchlistItem | null>(null);
  const [buyingItem, setBuyingItem] = useState<WatchlistItem | null>(null);
  const [selectedKapItem, setSelectedKapItem] = useState<MynetKapItem | null>(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [addToGroupTarget, setAddToGroupTarget] = useState<WatchlistGroup | null>(null);
  const [sessionCreatedGroupIds, setSessionCreatedGroupIds] = useState<string[]>([]);
  const [editingGroup, setEditingGroup] = useState<WatchlistGroup | null>(null);
  const [confirmDeleteSymbol, setConfirmDeleteSymbol] = useState<string | null>(null);
  const handledEditParamRef = useRef<string | null>(null);

  // Birleşik takip listesi: Manuel favoriler + kullanıcının portföyündeki tüm BIST hisseleri
  const allTrackedItems = useMemo<WatchlistItem[]>(() => {
    const existingSet = new Set(items.map((i) => i.symbol));
    const assetBySym = new Map<string, { avgCost?: number; dateAdded?: string }>();
    for (const a of myAssets || []) {
      const sym = normalizeBistSymbol(a.symbol || '');
      if (sym && !assetBySym.has(sym)) {
        assetBySym.set(sym, {
          avgCost: Number(a.avgCost) > 0 ? Number(a.avgCost) : undefined,
          dateAdded: a.dateAdded,
        });
      }
    }

    const virtualPortfolioItems: WatchlistItem[] = [];
    const nowIso = new Date().toISOString();
    for (const sym of Array.from(portfolioSymbolSet).sort()) {
      if (existingSet.has(sym)) continue;
      const meta = assetBySym.get(sym);
      virtualPortfolioItems.push({
        id: `portfolio-${sym}`,
        userId: 'portfolio',
        groupId: null,
        symbol: sym,
        displayName: sym,
        addedPrice: meta?.avgCost ?? null,
        targetBuyPrice: null,
        targetBuyLow: null,
        priority: 'medium',
        thesisTags: [],
        note: null,
        sortOrder: 9999,
        createdAt: meta?.dateAdded || nowIso,
        updatedAt: meta?.dateAdded || nowIso,
      });
    }

    return [...items, ...virtualPortfolioItems];
  }, [items, portfolioSymbolSet, myAssets]);

  const symbolsKey = useMemo(
    () =>
      allTrackedItems
        .map((i) => i.symbol)
        .sort()
        .join(','),
    [allTrackedItems]
  );

  // Auto-open Edit modal when arriving via ?edit=SYMBOL from quick toast action
  useEffect(() => {
    const editSym = searchParams?.get('edit');
    if (!editSym || allTrackedItems.length === 0) return;
    const clean = normalizeBistSymbol(editSym);
    if (handledEditParamRef.current === clean) return;
    const found = allTrackedItems.find((i) => i.symbol === clean);
    if (found) {
      handledEditParamRef.current = clean;
      setEditingItem(found);
    }
  }, [searchParams, allTrackedItems]);

  // Clear inline delete confirmation after 4 seconds
  useEffect(() => {
    if (!confirmDeleteSymbol) return;
    const t = setTimeout(() => setConfirmDeleteSymbol(null), 4000);
    return () => clearTimeout(t);
  }, [confirmDeleteSymbol]);

  // Fetch Intelligence (Authenticated Quotes + XU100 + Multi-Symbol KAP + Calendar + General & Stock-Specific News)
  const fetchIntelligence = useCallback(
    async (forceFresh = false) => {
      if (!symbolsKey) {
        setQuotes({});
        setKapItems([]);
        setCalendarEvents([]);
        setNewsItems([]);
        setQuoteSourceOk(true);
        return;
      }

      const symList = symbolsKey.split(',').filter(Boolean);
      const symSet = new Set(symList);
      setIntelLoading(true);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const authHeaders: Record<string, string> = session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {};

        const intelUrl = `/api/watchlist/intelligence?symbols=${encodeURIComponent(symbolsKey)}${
          forceFresh ? '&fresh=1' : ''
        }`;

        const [intelRes, divRes, earnRes, newsRes] = await Promise.all([
          fetch(intelUrl, { headers: authHeaders, cache: 'no-store' })
            .then((r) => r.json())
            .catch(() => ({ success: false, quotes: {}, kapItems: [], quoteSourceOk: false })),
          fetch('/api/halkarz-dividends', { cache: 'no-store' })
            .then((r) => r.json())
            .catch(() => ({ data: [] })),
          fetch('/api/halkarz-earnings', { cache: 'no-store' })
            .then((r) => r.json())
            .catch(() => ({ data: [] })),
          globalNews && globalNews.length > 0
            ? Promise.resolve({ success: true, news: globalNews })
            : fetch('/api/news')
                .then((r) => r.json())
                .catch(() => ({ news: [] })),
        ]);

        if (intelRes?.quotes) setQuotes(intelRes.quotes);
        setQuoteSourceOk(intelRes?.quoteSourceOk !== false);
        if (intelRes?.fetchedAt) {
          lastFetchedMsRef.current = Date.now();
        }
        if (Array.isArray(intelRes?.kapItems)) setKapItems(intelRes.kapItems);

        // Upcoming calendar events exclusively for favorited symbols
        const events: WatchlistCalendarEvent[] = [];

        if (Array.isArray(divRes?.data)) {
          for (const d of divRes.data) {
            const sym = normalizeBistSymbol(d.symbol || '');
            if (!symSet.has(sym)) continue;
            const parsed = parseTurkishDateToIso(d.paymentDate || '');
            if (!parsed || parsed.daysUntil < -1) continue;
            events.push({
              id: `div-${sym}-${parsed.iso}`,
              symbol: sym,
              companyName: d.companyName || sym,
              type: 'DIVIDEND',
              typeLabel: 'Temettü',
              title: `${sym} Net Temettü Ödemesi (${d.netAmountFormatted || ''})`,
              dateStr: d.paymentDate,
              isoDate: parsed.iso,
              daysUntil: parsed.daysUntil,
              isToday: parsed.isToday,
              valueFormatted: d.netAmountFormatted,
              yieldPercent: Number(d.yieldPercent) || undefined,
            });
          }
        }

        if (Array.isArray(earnRes?.data)) {
          for (const e of earnRes.data) {
            const sym = normalizeBistSymbol(e.symbol || '');
            if (!symSet.has(sym)) continue;
            const parsed = parseTurkishDateToIso(e.earningsDate || '');
            if (!parsed || parsed.daysUntil < -1) continue;
            events.push({
              id: `earn-${sym}-${parsed.iso}`,
              symbol: sym,
              companyName: e.companyName || sym,
              type: 'EARNINGS',
              typeLabel: 'Bilanço',
              title: `${sym} ${e.period ? `${e.period} ` : ''}Bilanço Açıklaması`,
              dateStr: e.earningsDate,
              isoDate: parsed.iso,
              daysUntil: parsed.daysUntil,
              isToday: parsed.isToday,
            });
          }
        }

        events.sort((a, b) => a.daysUntil - b.daysUntil);
        setCalendarEvents(events);

        // Filter general news matching favorited BIST symbols
        const rawNews: any[] = Array.isArray(newsRes?.news)
          ? newsRes.news
          : Array.isArray(newsRes?.data)
          ? newsRes.data
          : [];
        const matchedNews: WatchlistNewsItem[] = [];
        const seenTitles = new Set<string>();
        const coveredSymbols = new Set<string>();

        for (const n of rawNews) {
          const tickers: string[] = Array.isArray(n.tickers)
            ? n.tickers.map((t: string) => normalizeBistSymbol(t))
            : [];
          const titleUpper = String(n.title || '').toUpperCase();
          const hitSymbols = symList.filter(
            (sym) => tickers.includes(sym) || new RegExp(`\\b${sym}\\b`).test(titleUpper)
          );
          if (hitSymbols.length > 0) {
            const key = titleUpper.slice(0, 80);
            if (seenTitles.has(key)) continue;
            seenTitles.add(key);
            hitSymbols.forEach((s) => coveredSymbols.add(s));
            matchedNews.push({
              id: String(n.id || n.slug || Math.random()),
              slug: n.slug,
              symbol: hitSymbols[0],
              symbols: hitSymbols,
              title: String(n.title || ''),
              description: String(n.description || ''),
              link: n.link,
              source: String(n.source || 'FinAi Haber'),
              pubDate: String(n.pubDate || ''),
              sentiment:
                n.sentiment === 'bullish' || n.sentiment === 'bearish'
                  ? n.sentiment
                  : 'neutral',
              impact: n.impact === 'critical' || n.impact === 'high' ? n.impact : 'medium',
            });
          }
        }

        // Per-symbol /api/bist/news fallback for uncovered favorited stocks (up to 5) — STRICTLY real press articles only (zero synthetic templates, zero duplicate KAP)
        const missingNewsSymbols = symList.filter((s) => !coveredSymbols.has(s)).slice(0, 5);
        if (missingNewsSymbols.length > 0) {
          const perStockResults = await Promise.all(
            missingNewsSymbols.map((sym) =>
              fetch(`/api/bist/news?symbol=${encodeURIComponent(sym)}`)
                .then((r) => r.json())
                .catch(() => ({ articles: [] }))
            )
          );
          perStockResults.forEach((resObj, idx) => {
            const sym = missingNewsSymbols[idx];
            const arts: any[] = Array.isArray(resObj?.articles)
              ? resObj.articles
              : Array.isArray(resObj?.news)
              ? resObj.news
              : [];
            for (const a of arts.slice(0, 3)) {
              const rawId = String(a.id || '');
              const title = String(a.title || '').trim();
              const category = String(a.category || '').trim();
              if (!title) continue;
              // Sentetik varsayılan haberleri ve KAP tekrarlarını kesinlikle ele
              if (rawId.includes('-news-default-')) continue;
              if (category === 'KAP Bildirimi') continue;
              const rawDesc = String(a.content || a.summary || '').trim();
              const isTemplateFiller =
                rawDesc.includes('BIST piyasasındaki işlem hacmi ve yatırımcı ilgisi artış gösteriyor') ||
                rawDesc.includes('analist beklentilerini karşıladı');
              const key = title.toUpperCase().slice(0, 80);
              if (seenTitles.has(key)) continue;
              seenTitles.add(key);
              matchedNews.push({
                id: rawId || `${sym}-${Math.random()}`,
                symbol: sym,
                symbols: [sym],
                title,
                description: isTemplateFiller ? '' : rawDesc,
                source: category || 'Basın Haberi',
                pubDate: String(a.pubDate || 'Güncel'),
                sentiment: 'neutral',
                impact: 'medium',
              });
            }
          });
        }

        setNewsItems(matchedNews);
      } finally {
        setIntelLoading(false);
      }
    },
    [symbolsKey, globalNews]
  );

  // Favoriler sayfasına her girişte diğer cihazlarda (PC/tablet/mobil) yapılan değişiklikleri sessizce eşitle
  useEffect(() => {
    void refreshWatchlist({ silent: true });
  }, [refreshWatchlist]);

  // Initial fetch + 45s auto-polling ONLY when BIST market is open (09:40-18:15 TRT weekdays)
  useEffect(() => {
    fetchIntelligence(false);

    if (!symbolsKey) return;
    const interval = setInterval(() => {
      if (isBistMarketOpenNow() && (typeof document === 'undefined' || !document.hidden)) {
        fetchIntelligence(false);
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    const onVisibility = () => {
      if (
        isBistMarketOpenNow() &&
        !document.hidden &&
        Date.now() - lastFetchedMsRef.current >= AUTO_REFRESH_INTERVAL_MS
      ) {
        fetchIntelligence(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fetchIntelligence, symbolsKey]);

  // Quick BIST Search debounce
  useEffect(() => {
    const trimmed = quickQuery.trim();
    if (!trimmed) {
      setQuickResults([]);
      setQuickOpen(false);
      return;
    }
    setQuickLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          const bistOnly = (data.results || []).filter(
            (r: QuickSearchResult) => r.exchange === 'BIST' || r.quoteType === 'EQUITY'
          );
          setQuickResults(bistOnly.slice(0, 8));
          setQuickOpen(true);
        }
      } catch {
        setQuickResults([]);
      } finally {
        setQuickLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [quickQuery]);

  // Click outside quick search
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (quickSearchRef.current && !quickSearchRef.current.contains(e.target as Node)) {
        setQuickOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Only display user-created lists or legacy template lists that actually have items (never clutter with empty auto-templates)
  const visibleGroups = useMemo(() => {
    return groups.filter((grp) => {
      if (sessionCreatedGroupIds.includes(grp.id)) return true;
      const normName = grp.name.trim().toLocaleLowerCase('tr-TR');
      if (!LEGACY_AUTO_TEMPLATE_NAMES.has(normName)) return true;
      return items.some((i) => i.groupId === grp.id);
    });
  }, [groups, items, sessionCreatedGroupIds]);

  useEffect(() => {
    if (selectedGroupId === 'ALL') return;
    if (selectedGroupId === 'PORTFOLIO') {
      if (portfolioSymbolSet.size === 0) setSelectedGroupId('ALL');
      return;
    }
    if (!visibleGroups.some((g) => g.id === selectedGroupId)) {
      setSelectedGroupId('ALL');
    }
  }, [selectedGroupId, visibleGroups, portfolioSymbolSet.size]);

  // Group lookup map
  const groupById = useMemo(() => {
    const map = new Map<string, WatchlistGroup>();
    groups.forEach((g) => map.set(g.id, g));
    return map;
  }, [groups]);

  const activeGroup = useMemo(
    () =>
      selectedGroupId !== 'ALL' && selectedGroupId !== 'PORTFOLIO'
        ? groupById.get(selectedGroupId) || null
        : null,
    [selectedGroupId, groupById]
  );

  // Active group scope — consistently applies to ALL 4 TABS!
  const activeGroupItems = useMemo(() => {
    if (selectedGroupId === 'ALL') return allTrackedItems;
    if (selectedGroupId === 'PORTFOLIO') {
      return allTrackedItems.filter((i) => portfolioSymbolSet.has(i.symbol));
    }
    return allTrackedItems.filter((i) => i.groupId === selectedGroupId);
  }, [allTrackedItems, selectedGroupId, portfolioSymbolSet]);

  const activeGroupSymbolSet = useMemo(() => {
    const set = new Set<string>();
    activeGroupItems.forEach((i) => set.add(i.symbol));
    return set;
  }, [activeGroupItems]);

  // Reset kapSymbolFilter if not in active group
  useEffect(() => {
    if (kapSymbolFilter !== 'ALL' && !activeGroupSymbolSet.has(kapSymbolFilter)) {
      setKapSymbolFilter('ALL');
    }
  }, [kapSymbolFilter, activeGroupSymbolSet]);

  // Group-scoped Calendar, KAP, and News
  const scopedCalendarEvents = useMemo(
    () => calendarEvents.filter((ev) => activeGroupSymbolSet.has(ev.symbol)),
    [calendarEvents, activeGroupSymbolSet]
  );

  const scopedKapItems = useMemo(
    () => kapItems.filter((k) => k.symbols.some((s) => activeGroupSymbolSet.has(s))),
    [kapItems, activeGroupSymbolSet]
  );

  const scopedNewsItems = useMemo(
    () => newsItems.filter((n) => n.symbols.some((s) => activeGroupSymbolSet.has(s))),
    [newsItems, activeGroupSymbolSet]
  );

  // Nearest calendar event per symbol (for inline row badges)
  const nextEventBySymbol = useMemo(() => {
    const map = new Map<string, WatchlistCalendarEvent>();
    for (const ev of calendarEvents) {
      if (!map.has(ev.symbol)) {
        map.set(ev.symbol, ev);
      }
    }
    return map;
  }, [calendarEvents]);

  // Available thesis tags across active group items (for dynamic filter pills)
  const availableThesisTags = useMemo(() => {
    const counts = new Map<string, number>();
    activeGroupItems.forEach((it) => {
      it.thesisTags.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([tag, count]) => ({ tag, count }));
  }, [activeGroupItems]);

  // Enrich active group items
  const enrichedItems = useMemo(() => {
    return activeGroupItems.map((item) => {
      const quote = quotes[item.symbol];
      const livePrice = quote?.price ?? prices[item.symbol] ?? null;
      const buyZone = computeBuyZoneStatus(livePrice, item.targetBuyPrice, item.targetBuyLow);
      const addedPerf = computeAddedSincePerformance(livePrice, item.addedPrice);
      const nextEvent = nextEventBySymbol.get(item.symbol) || null;
      const group = item.groupId ? groupById.get(item.groupId) || null : null;

      return {
        item,
        quote,
        livePrice,
        buyZone,
        addedPerf,
        nextEvent,
        group,
      };
    });
  }, [activeGroupItems, quotes, prices, nextEventBySymbol, groupById]);

  // Filtered & Sorted rows (includes in-list search & thesis tag filter & custom sortOrder!)
  const filteredRows = useMemo(() => {
    let list = enrichedItems;

    if (onlyBuyZone) {
      list = list.filter(
        (e) =>
          e.buyZone.status === 'in_zone' ||
          e.buyZone.status === 'below_zone' ||
          e.buyZone.status === 'approaching'
      );
    }
    if (selectedTagFilter) {
      list = list.filter((e) => e.item.thesisTags.includes(selectedTagFilter));
    }
    const q = listSearchQuery.trim().toLocaleLowerCase('tr-TR');
    if (q) {
      list = list.filter((e) => {
        const sym = e.item.symbol.toLocaleLowerCase('tr-TR');
        const name = (e.quote?.name || e.item.displayName || '').toLocaleLowerCase('tr-TR');
        const note = (e.item.note || '').toLocaleLowerCase('tr-TR');
        const sector = (e.quote?.sector || '').toLocaleLowerCase('tr-TR');
        return sym.includes(q) || name.includes(q) || note.includes(q) || sector.includes(q);
      });
    }

    return [...list].sort((a, b) => {
      switch (sortMode) {
        case 'custom': {
          if (a.item.sortOrder !== b.item.sortOrder) return a.item.sortOrder - b.item.sortOrder;
          return new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
        }
        case 'target_distance': {
          const da = a.buyZone.distancePct ?? 9999;
          const db = b.buyZone.distancePct ?? 9999;
          return da - db;
        }
        case 'daily_desc': {
          return (b.quote?.changePercent ?? -999) - (a.quote?.changePercent ?? -999);
        }
        case 'added_perf_desc': {
          return (b.addedPerf ?? -999) - (a.addedPerf ?? -999);
        }
        case 'newest':
        default:
          return new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
      }
    });
  }, [
    enrichedItems,
    onlyBuyZone,
    selectedTagFilter,
    listSearchQuery,
    sortMode,
  ]);

  // Dynamic KAP categories available in active scope
  const availableKapCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const k of scopedKapItems) {
      if (kapSymbolFilter !== 'ALL' && !k.symbols.includes(kapSymbolFilter)) continue;
      if (kapScopeFilter === 'material' && !k.isMaterial) continue;
      const cat = (k.category || 'Diğer KAP').trim();
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([category, count]) => ({ category, count }));
  }, [scopedKapItems, kapSymbolFilter, kapScopeFilter]);

  useEffect(() => {
    if (
      kapCategoryFilter !== 'ALL' &&
      !availableKapCategories.some((c) => c.category === kapCategoryFilter)
    ) {
      setKapCategoryFilter('ALL');
    }
  }, [kapCategoryFilter, availableKapCategories]);

  const filteredKapItems = useMemo(() => {
    const q = kapSearchQuery.trim().toLocaleLowerCase('tr-TR');
    return scopedKapItems.filter((k) => {
      if (kapSymbolFilter !== 'ALL' && !k.symbols.includes(kapSymbolFilter)) return false;
      if (kapScopeFilter === 'material' && !k.isMaterial) return false;
      if (kapCategoryFilter !== 'ALL' && (k.category || 'Diğer KAP').trim() !== kapCategoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${k.header || ''} ${k.companyTitle || ''} ${k.category || ''} ${k.symbols.join(' ')}`.toLocaleLowerCase('tr-TR');
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedKapItems, kapSymbolFilter, kapScopeFilter, kapCategoryFilter, kapSearchQuery]);

  const handleQuickAdd = async (res: QuickSearchResult) => {
    const cleanSym = normalizeBistSymbol(res.symbol);
    const targetGroupId =
      selectedGroupId !== 'ALL' && selectedGroupId !== 'PORTFOLIO' ? selectedGroupId : null;

    if (isFavorited(cleanSym)) {
      const existing = items.find((i) => i.symbol === cleanSym);
      if (existing && targetGroupId && existing.groupId !== targetGroupId) {
        await updateFavorite(existing.id, { groupId: targetGroupId });
        addToast(`${cleanSym} seçili listeye eklendi.`, 'success');
      } else {
        addToast(`${cleanSym} zaten takip listenizde.`, 'success');
      }
      setQuickQuery('');
      setQuickOpen(false);
      return;
    }

    await addFavorite({
      symbol: cleanSym,
      displayName: res.shortname,
      groupId: targetGroupId,
    });
    setQuickQuery('');
    setQuickOpen(false);
  };

  // Safe delete: 2-step confirmation if item has personal note or target buy price
  const handleSafeRemove = async (item: WatchlistItem) => {
    const hasCustomStrategy = Boolean(item.note || item.targetBuyPrice || item.thesisTags.length > 0);
    if (hasCustomStrategy && confirmDeleteSymbol !== item.symbol) {
      setConfirmDeleteSymbol(item.symbol);
      return;
    }
    setConfirmDeleteSymbol(null);
    await removeFavorite(item.symbol);
  };

  // Persist custom ordering using sortOrder
  const handleMoveRow = async (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= filteredRows.length) return;

    const currentItem = filteredRows[index].item;
    const swapItem = filteredRows[targetIdx].item;
    if (currentItem.id.startsWith('portfolio-') || swapItem.id.startsWith('portfolio-')) {
      return;
    }
    if (sortMode !== 'custom') setSortMode('custom');

    const newCurrentOrder = targetIdx;
    const newSwapOrder = index;
    await Promise.all([
      updateFavorite(currentItem.id, { sortOrder: newCurrentOrder }),
      updateFavorite(swapItem.id, { sortOrder: newSwapOrder }),
    ]);
  };

  const showInitialSkeleton =
    isLoading || (allTrackedItems.length > 0 && intelLoading && Object.keys(quotes).length === 0);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-white dark:bg-[#02041A] text-[#0E1E38] dark:text-[#F5F7FA] overflow-x-clip">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-6 md:py-8 space-y-6 pb-20">
        {/* Migration notice */}
        {migrationRequired && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300/80 dark:border-amber-500/30 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <strong>Veritabanı Migration Gerekli:</strong> Canlı Supabase projesinde{' '}
              <code className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60">
                supabase/migrations/20261229_create_watchlist_system.sql
              </code>{' '}
              dosyası çalıştırıldığında favorileriniz kalıcı olarak kaydedilecektir.
            </div>
          </div>
        )}

        {/* Upstream market quote degradation warning */}
        {!quoteSourceOk && items.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-500/10 border border-amber-300/80 dark:border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
            <div className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                Canlı BIST fiyat sağlayıcısında geçici gecikme yaşanıyor. Mevcut önbellek değerleri gösterilmektedir.
              </span>
            </div>
            <button
              type="button"
              onClick={() => fetchIntelligence(true)}
              className="px-2.5 py-1 rounded-lg bg-amber-200/80 hover:bg-amber-300/80 text-amber-950 font-semibold shrink-0"
            >
              Tekrar Dene
            </button>
          </div>
        )}

        {/* 1. Üst Editoryal Başlık — FinAi Tipografi ve Sade Hiyerarşi */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/10">
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-normal font-clash text-[#0E1E38] dark:text-white tracking-tight">
              Favorilerim &amp; Takip Merkezi
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-sans">
              Hedef alım bölgeleri, KAP bildirimleri, haberler ve takvim tek ekranda.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 font-sans">
            {/* Quick BIST Add Search */}
            <div id="finai-watchlist-search" ref={quickSearchRef} className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onFocus={() => quickResults.length > 0 && setQuickOpen(true)}
                placeholder="BIST hissesi ekle (THYAO...)"
                className="w-full h-9 pl-9 pr-8 rounded-lg bg-white dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/15 text-xs font-medium text-[#0E1E38] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#004BFA] transition-colors"
              />
              {quickLoading ? (
                <Loader2 className="w-3.5 h-3.5 text-[#004BFA] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
              ) : quickQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuickQuery('');
                    setQuickOpen(false);
                  }}
                  aria-label="Temizle"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}

              {quickOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200 dark:border-white/15 shadow-xl max-h-72 overflow-y-auto p-1.5 space-y-1">
                  {quickResults.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-400">
                      Eşleşen BIST hissesi bulunamadı.
                    </div>
                  ) : (
                    quickResults.map((r) => {
                      const sym = normalizeBistSymbol(r.symbol);
                      const inPort = isInPortfolio(sym);
                      const inFav = isFavorited(sym);
                      return (
                        <button
                          key={sym}
                          type="button"
                          disabled={inFav && !activeGroup}
                          onClick={() => handleQuickAdd(r)}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors text-left disabled:opacity-70 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <StockLogo symbol={sym} className="w-6 h-6 shrink-0" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E1E38] dark:text-white">
                                <span>{sym}</span>
                                {inPort && (
                                  <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                                    · Portföyde
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                                {r.shortname}
                              </div>
                            </div>
                          </div>
                          {inFav && !activeGroup ? (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-white/[0.08] dark:text-slate-300 shrink-0">
                              Takipte
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-md bg-[#0E1E38] dark:bg-[#004BFA] text-white shrink-0">
                              <Plus className="w-3 h-3" />
                              Ekle
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <WatchlistTour />
              <button
                type="button"
                onClick={() => {
                  refreshWatchlist();
                  fetchIntelligence(true);
                }}
                disabled={intelLoading || isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-lg bg-[#0E1E38] dark:bg-[#004BFA] text-white hover:opacity-90 transition-opacity text-xs font-medium disabled:opacity-50 cursor-pointer flex-1 sm:flex-none"
              >
                <RefreshCw
                  className={cn('w-3.5 h-3.5', (intelLoading || isLoading) && 'animate-spin')}
                />
                <span>Yenile</span>
              </button>
            </div>
          </div>
        </header>

        {/* 2. LİSTE ŞERİDİ — Otomatik şablonlar olmadan yalnızca Tümü ve kullanıcının kendi özel listeleri */}
        <div
          id="finai-watchlist-groups"
          className="flex flex-wrap items-center gap-2 pb-0.5 font-sans"
        >
          <button
            type="button"
            onClick={() => setSelectedGroupId('ALL')}
            className={cn(
              'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors shrink-0 cursor-pointer',
              selectedGroupId === 'ALL'
                ? 'bg-[#0E1E38] text-white border-[#0E1E38] dark:bg-[#004BFA] dark:border-[#004BFA]'
                : 'bg-white text-slate-600 border-slate-200/80 hover:border-slate-300 dark:bg-white/[0.04] dark:text-slate-300 dark:border-white/10'
            )}
          >
            <span>Tümü</span>
            <span
              className={cn(
                'text-[11px] font-mono',
                selectedGroupId === 'ALL' ? 'text-blue-200' : 'text-slate-400'
              )}
            >
              {allTrackedItems.length}
            </span>
          </button>

          {portfolioSymbolSet.size > 0 && (
            <button
              type="button"
              onClick={() => setSelectedGroupId('PORTFOLIO')}
              className={cn(
                'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors shrink-0 cursor-pointer',
                selectedGroupId === 'PORTFOLIO'
                  ? 'bg-[#0E1E38] text-white border-[#0E1E38] dark:bg-[#004BFA] dark:border-[#004BFA]'
                  : 'bg-white text-slate-700 border-slate-200/80 hover:border-slate-300 dark:bg-white/[0.04] dark:text-slate-200 dark:border-white/10'
              )}
            >
              <Briefcase className="w-3.5 h-3.5 shrink-0 opacity-80" />
              <span>Portföyüm</span>
              <span
                className={cn(
                  'text-[11px] font-mono',
                  selectedGroupId === 'PORTFOLIO' ? 'text-blue-200' : 'text-slate-400'
                )}
              >
                {portfolioSymbolSet.size}
              </span>
            </button>
          )}

          {visibleGroups.map((grp) => {
            const count = items.filter((i) => i.groupId === grp.id).length;
            const active = selectedGroupId === grp.id;
            return (
              <div key={grp.id} className="inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedGroupId(grp.id)}
                  className={cn(
                    'inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer',
                    active
                      ? 'rounded-l-lg bg-[#0E1E38] text-white border-[#0E1E38] dark:bg-[#004BFA] dark:border-[#004BFA]'
                      : 'rounded-lg bg-white text-slate-700 border-slate-200/80 hover:border-slate-300 dark:bg-white/[0.04] dark:text-slate-200 dark:border-white/10'
                  )}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: grp.color }}
                  />
                  <span>{grp.name}</span>
                  <span
                    className={cn(
                      'text-[11px] font-mono',
                      active ? 'text-blue-200' : 'text-slate-400'
                    )}
                  >
                    {count}
                  </span>
                </button>
                {active && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingGroup(grp);
                      setIsGroupModalOpen(true);
                    }}
                    title="Listeyi düzenle"
                    aria-label={`${grp.name} listesini düzenle`}
                    className="px-2 py-2 rounded-r-lg bg-[#132B52] hover:bg-[#0E1E38] text-white border border-l-0 border-[#0E1E38] dark:bg-blue-600 dark:border-[#004BFA] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setEditingGroup(null);
              setIsGroupModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-dashed border-slate-300 dark:border-white/20 text-slate-600 dark:text-slate-300 hover:border-[#004BFA] hover:text-[#004BFA] dark:hover:text-blue-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Yeni Liste</span>
          </button>
        </div>

        {/* 3. ANA 4 SEKMELİ TAM GENİŞLİKLİ EDİTORYAL TAKİP ALANI (Kutusuz Full-Viewport) */}
        <div
          id="finai-watchlist-tabs"
          className="w-full font-sans"
        >
          {/* Sekme Şeridi: İzleme Listesi · KAP · Haberler · Takvim */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/80 dark:border-white/10">
            <div className="flex flex-wrap items-center gap-1">
              {(
                [
                  { id: 'overview', label: 'İzleme Listesi', isFlag: true, icon: FileText, count: filteredRows.length },
                  { id: 'kap', label: 'KAP', isFlag: false, icon: FileText, count: scopedKapItems.length },
                  { id: 'news', label: 'Haberler', isFlag: false, icon: Newspaper, count: scopedNewsItems.length },
                  {
                    id: 'calendar',
                    label: 'Takvim',
                    isFlag: false,
                    icon: Calendar,
                    count: calendarFavorites.length + scopedCalendarEvents.length,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'relative inline-flex items-center gap-2 px-4 py-3.5 text-xs font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer border-b-2 -mb-px',
                      active
                        ? 'border-[#004BFA] text-[#0E1E38] dark:text-white font-semibold'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-slate-200'
                    )}
                  >
                    {tab.isFlag ? (
                      <WatchlistFlagIcon
                        filled={active}
                        className={cn(
                          'w-3.5 h-3.5',
                          active ? 'text-[#040989] dark:text-[#5B80FF]' : 'text-slate-400'
                        )}
                      />
                    ) : (
                      <Icon
                        className={cn(
                          'w-3.5 h-3.5',
                          active ? 'text-[#004BFA] dark:text-blue-400' : 'text-slate-400'
                        )}
                      />
                    )}
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'text-[11px] font-mono',
                        active
                          ? 'text-[#004BFA] dark:text-blue-300'
                          : 'text-slate-400 dark:text-slate-500'
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedGroupId !== 'ALL' && (
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pb-2 sm:pb-0">
                Tüm sekmeler{' '}
                <strong className="text-[#0E1E38] dark:text-white">
                  {selectedGroupId === 'PORTFOLIO'
                    ? 'Portföyüm'
                    : groupById.get(selectedGroupId)?.name}
                </strong>{' '}
                kapsamına göre süzülüyor
              </span>
            )}
          </div>

          {/* EMPTY STATE IF NO TRACKED STOCKS & NO CALENDAR FAVORITES AT ALL */}
          {allTrackedItems.length === 0 && calendarFavorites.length === 0 && !isLoading ? (
            <div className="p-10 sm:p-14 text-center max-w-lg mx-auto space-y-4">
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#040989]/10 dark:bg-[#004BFA]/15 border border-[#040989]/15 dark:border-[#5B80FF]/25 flex items-center justify-center">
                <WatchlistFlagIcon filled className="w-5 h-5 text-[#040989] dark:text-[#5B80FF]" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-medium font-clash text-[#0E1E38] dark:text-white">
                  Henüz Takibe Aldığınız Hisse veya Takvim Verisi Yok
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Fırsat kolladığınız BIST hisselerini yukarıdaki arama kutusundan veya{' '}
                  <Link href="/varlik" className="text-[#004BFA] font-medium hover:underline">
                    Hisseler
                  </Link>{' '}
                  ve{' '}
                  <Link href="/takvim" className="text-[#004BFA] font-medium hover:underline">
                    Takvim
                  </Link>{' '}
                  sayfalarındaki favori bayrak simgesinden tek tıkla ekleyin.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <Link
                  href="/varlik"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0E1E38] hover:bg-[#132B52] dark:bg-[#004BFA] text-white text-xs font-medium transition-colors"
                >
                  <span>BIST Hisselerini Keşfet</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* =================================================================== */}
              {/* TAB 1: İZLEME LİSTESİ (OVERVIEW)                                    */}
              {/* =================================================================== */}
              {activeTab === 'overview' && (
                <div className="py-4 sm:py-5 space-y-4">
                  {/* Secondary Filter, In-List Search & Sort Bar */}
                  <div className="flex flex-col gap-2.5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                      {/* In-List Search + Priority + Buy Zone */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1">
                        <div className="relative w-full sm:w-56 shrink-0">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={listSearchQuery}
                            onChange={(e) => setListSearchQuery(e.target.value)}
                            placeholder="Listede ara (kod, not, sektör)..."
                            className="w-full h-9 pl-8 pr-7 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-xs font-medium text-[#040989] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#004BFA]/25"
                          />
                          {listSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setListSearchQuery('')}
                              aria-label="Filtreyi temizle"
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {activeGroup && (
                            <button
                              type="button"
                              onClick={() => setAddToGroupTarget(activeGroup)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1E38] hover:bg-[#040989] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white text-xs font-medium transition-colors min-h-[34px] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Listeye Ekle</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setOnlyBuyZone((prev) => !prev)}
                            className={cn(
                              'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium border transition-colors min-h-[34px] cursor-pointer',
                              onlyBuyZone
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white text-emerald-700 border-emerald-200/90 hover:bg-emerald-50/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
                            )}
                          >
                            <Target className="w-3 h-3" />
                            <span>Alım Bölgesi</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <select
                          value={sortMode}
                          onChange={(e) => setSortMode(e.target.value as SortMode)}
                          aria-label="Sıralama"
                          className="h-9 px-3 rounded-lg bg-white dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/15 text-xs font-medium text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA] w-full sm:w-auto cursor-pointer"
                        >
                          <option value="newest">Sırala: En Yeni Eklenen</option>
                          <option value="custom">Sırala: Özel Sıram (↑↓)</option>
                          <option value="target_distance">Sırala: Hedefe En Yakın</option>
                          <option value="daily_desc">Sırala: Günlük Değişim</option>
                          <option value="added_perf_desc">Sırala: Takip Performansı</option>
                        </select>
                      </div>
                    </div>

                    {/* Dynamic Thesis Tag Filter Strip */}
                    {availableThesisTags.length > 0 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                        <Tag className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {selectedTagFilter && (
                          <button
                            type="button"
                            onClick={() => setSelectedTagFilter(null)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 shrink-0"
                          >
                            <X className="w-2.5 h-2.5" />
                            Temizle
                          </button>
                        )}
                        {availableThesisTags.map(({ tag, count }) => {
                          const active = selectedTagFilter === tag;
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() =>
                                setSelectedTagFilter((prev) => (prev === tag ? null : tag))
                              }
                              className={cn(
                                'px-2.5 py-1 rounded-lg text-[10px] font-semibold border whitespace-nowrap transition-colors shrink-0',
                                active
                                  ? 'bg-[#004BFA] text-white border-[#004BFA]'
                                  : 'bg-[#D6E4FF]/35 text-[#040989] border-[#004BFA]/15 hover:border-[#004BFA]/45 dark:bg-[#004BFA]/15 dark:text-[#D6E4FF] dark:border-[#5B80FF]/25'
                              )}
                            >
                              {tag} ({count})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {showInitialSkeleton ? (
                    <div className="space-y-3 py-2">
                      {[0, 1, 2].map((idx) => (
                        <div
                          key={idx}
                          className="h-20 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : filteredRows.length === 0 ? (
                    <div className="py-12 text-center space-y-3">
                      {activeGroup && !listSearchQuery && !selectedTagFilter && !onlyBuyZone ? (
                        <>
                          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            <strong className="text-[#0E1E38] dark:text-white">{activeGroup.name}</strong> listesinde henüz hisse bulunmuyor.
                          </p>
                          <button
                            type="button"
                            onClick={() => setAddToGroupTarget(activeGroup)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0E1E38] hover:bg-[#040989] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white text-xs font-medium transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Listeye Hisse Ekle</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <p className="text-xs text-slate-500">
                            Seçili filtrelere uyan favori hisse bulunamadı.
                          </p>
                          {(listSearchQuery || selectedTagFilter || onlyBuyZone) && (
                            <button
                              type="button"
                              onClick={() => {
                                setListSearchQuery('');
                                setSelectedTagFilter(null);
                                setOnlyBuyZone(false);
                              }}
                              className="text-xs font-semibold text-[#004BFA] hover:underline cursor-pointer"
                            >
                              Filtreleri Sıfırla
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* DESKTOP TABLE (>=768px) — Full-Viewport, Kutusuz */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full border-collapse">
                          <thead>
                            <tr className="border-y border-slate-200/80 dark:border-white/10 text-[11px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              <th className="py-3 pr-4 text-left">Hisse</th>
                              <th className="py-3 px-4 text-right">Fiyat &amp; Değişim</th>
                              <th className="py-3 px-4 text-left">Hedef Alım Bölgesi</th>
                              <th className="py-3 px-4 text-left">Not</th>
                              <th className="py-3 pl-4 text-right">Aksiyonlar</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                            {filteredRows.map((row, rowIdx) => {
                              const {
                                item,
                                quote,
                                livePrice,
                                buyZone,
                                addedPerf,
                                nextEvent,
                                group,
                              } = row;
                              const isConfirmingDel = confirmDeleteSymbol === item.symbol;
                              const dailyPct = quote?.changePercent ?? null;

                              return (
                                <tr
                                  key={item.id}
                                  className={cn(
                                    'transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.025]',
                                    (buyZone.status === 'in_zone' ||
                                      buyZone.status === 'below_zone') &&
                                      'bg-emerald-50/30 dark:bg-emerald-500/[0.06]'
                                  )}
                                >
                                  {/* Symbol, Name, Custom List & Upcoming Event */}
                                  <td className="py-4 pr-4 align-middle">
                                    <div className="flex items-center gap-3">
                                      <StockLogo
                                        symbol={item.symbol}
                                        className="w-9 h-9 ring-1 ring-slate-200/80 dark:ring-white/10 shrink-0"
                                      />
                                      <div className="min-w-0 space-y-0.5">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <Link
                                            href={`/varlik/${item.symbol}`}
                                            className="text-sm font-bold text-[#0E1E38] dark:text-white hover:text-[#004BFA] transition-colors"
                                          >
                                            {item.symbol}
                                          </Link>
                                          {isInPortfolio(item.symbol) && (
                                            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                              · Portföyde
                                            </span>
                                          )}
                                          {group && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                              <span
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: group.color }}
                                              />
                                              {group.name}
                                            </span>
                                          )}
                                          {nextEvent && (
                                            <span
                                              title={`${nextEvent.title} (${nextEvent.dateStr})`}
                                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#004BFA] dark:text-blue-400"
                                            >
                                              ·{' '}
                                              {nextEvent.type === 'DIVIDEND' ? (
                                                <Coins className="w-3 h-3" />
                                              ) : (
                                                <Building2 className="w-3 h-3" />
                                              )}
                                              {nextEvent.typeLabel}:{' '}
                                              {nextEvent.isToday ? 'Bugün' : `${nextEvent.daysUntil}g`}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[320px]">
                                          {quote?.name || item.displayName || item.symbol}
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Live Price, Daily %, Added-Since % + Entry Price */}
                                  <td className="py-4 px-4 text-right align-middle whitespace-nowrap">
                                    <div className="text-sm font-bold text-[#0E1E38] dark:text-white tabular-nums">
                                      {formatTry(livePrice)}
                                    </div>
                                    {dailyPct !== null && (
                                      <div
                                        className={cn(
                                          'text-xs font-semibold tabular-nums',
                                          dailyPct >= 0
                                            ? 'text-emerald-600 dark:text-emerald-400'
                                            : 'text-rose-600 dark:text-rose-400'
                                        )}
                                      >
                                        {dailyPct >= 0 ? '+' : ''}
                                        {dailyPct.toFixed(2)}% bugün
                                      </div>
                                    )}
                                    {addedPerf !== null && (
                                      <div
                                        className={cn(
                                          'text-[11px] font-medium tabular-nums mt-0.5',
                                          addedPerf >= 0 ? 'text-emerald-600/80' : 'text-rose-500/80'
                                        )}
                                      >
                                        Takipten: {addedPerf >= 0 ? '+' : ''}
                                        {addedPerf.toFixed(1)}% ({formatTry(item.addedPrice)})
                                      </div>
                                    )}
                                  </td>

                                  {/* Target Buy Zone Radar */}
                                  <td className="py-4 px-4 align-middle min-w-[200px]">
                                    {item.targetBuyPrice ? (
                                      <div className="space-y-1.5 max-w-[240px]">
                                        <span
                                          className={cn(
                                            'inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md border',
                                            buyZone.badgeClass
                                          )}
                                        >
                                          {buyZone.label}
                                        </span>
                                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                          {item.targetBuyLow
                                            ? `${formatTry(item.targetBuyLow)} – ${formatTry(
                                                item.targetBuyPrice
                                              )}`
                                            : `≤ ${formatTry(item.targetBuyPrice)}`}
                                        </div>
                                        <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                          <div
                                            className={cn(
                                              'h-full rounded-full transition-all',
                                              buyZone.status === 'in_zone' ||
                                                buyZone.status === 'below_zone'
                                                ? 'bg-emerald-500'
                                                : buyZone.status === 'approaching'
                                                ? 'bg-amber-500'
                                                : 'bg-[#004BFA]'
                                            )}
                                            style={{ width: `${buyZone.progressPct}%` }}
                                          />
                                        </div>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setEditingItem(item)}
                                        className="text-xs font-medium text-[#004BFA] hover:underline cursor-pointer"
                                      >
                                        + Hedef fiyat belirle
                                      </button>
                                    )}
                                  </td>

                                  {/* Thesis Tags (clickable filter!) & Note */}
                                  <td className="py-4 px-4 align-middle max-w-[280px]">
                                    <div className="space-y-1">
                                      {item.thesisTags.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5">
                                          {item.thesisTags.slice(0, 3).map((tag) => (
                                            <button
                                              key={tag}
                                              type="button"
                                              onClick={() =>
                                                setSelectedTagFilter((prev) =>
                                                  prev === tag ? null : tag
                                                )
                                              }
                                              className="text-[11px] font-medium text-[#004BFA] dark:text-blue-400 hover:underline cursor-pointer"
                                            >
                                              #{tag}
                                            </button>
                                          ))}
                                          {item.thesisTags.length > 3 && (
                                            <span className="text-[11px] text-slate-400">
                                              +{item.thesisTags.length - 3}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                      {item.note ? (
                                        <p
                                          className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2"
                                          title={item.note}
                                        >
                                          {item.note}
                                        </p>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setEditingItem(item)}
                                          className="text-xs text-slate-400 hover:text-[#004BFA] cursor-pointer"
                                        >
                                          Not ekle...
                                        </button>
                                      )}
                                    </div>
                                  </td>

                                  {/* Actions (Custom Reorder when active + Buy + Edit + Safe Delete) */}
                                  <td className="py-4 pl-4 align-middle text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      {sortMode === 'custom' && (
                                        <div className="inline-flex items-center gap-0.5 mr-1">
                                          <button
                                            type="button"
                                            disabled={rowIdx === 0}
                                            onClick={() => handleMoveRow(rowIdx, 'up')}
                                            aria-label="Yukarı taşı"
                                            className="p-1 text-slate-400 hover:text-[#040989] disabled:opacity-25 cursor-pointer"
                                          >
                                            <ArrowUp className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={rowIdx === filteredRows.length - 1}
                                            onClick={() => handleMoveRow(rowIdx, 'down')}
                                            aria-label="Aşağı taşı"
                                            className="p-1 text-slate-400 hover:text-[#040989] disabled:opacity-25 cursor-pointer"
                                          >
                                            <ArrowDown className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setBuyingItem(item)}
                                        title="Portföye Al"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1E38] hover:bg-[#132B52] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white text-[11px] font-medium transition-colors cursor-pointer"
                                      >
                                        <Briefcase className="w-3 h-3" />
                                        <span>Al</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingItem(item)}
                                        title="Hedef, Liste ve Not Düzenle"
                                        aria-label={`${item.symbol} düzenle`}
                                        className="w-8 h-8 rounded-lg border border-slate-200/80 dark:border-white/10 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] inline-flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      {!item.id.startsWith('portfolio-') && (
                                        <button
                                          type="button"
                                          onClick={() => handleSafeRemove(item)}
                                          title={
                                            isConfirmingDel
                                              ? 'Silmek için tekrar tıkla'
                                              : 'Favorilerden çıkar'
                                          }
                                          aria-label={`${item.symbol} çıkar`}
                                          className={cn(
                                            'h-8 rounded-lg border inline-flex items-center justify-center transition-colors cursor-pointer',
                                            isConfirmingDel
                                              ? 'px-2 bg-rose-600 text-white border-rose-600 text-[10px] font-semibold'
                                              : 'w-8 border-slate-200/80 dark:border-white/10 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-500/15 text-slate-400'
                                          )}
                                        >
                                          {isConfirmingDel ? 'Sil?' : <Trash2 className="w-3.5 h-3.5" />}
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* MOBILE SINGLE-COLUMN LIST (0px – 700px, zero horizontal overflow) */}
                      <div className="md:hidden divide-y divide-slate-100 dark:divide-white/[0.06]">
                        {filteredRows.map((row, rowIdx) => {
                          const {
                            item,
                            quote,
                            livePrice,
                            buyZone,
                            addedPerf,
                            nextEvent,
                            group,
                          } = row;
                          const isConfirmingDel = confirmDeleteSymbol === item.symbol;
                          const dailyPct = quote?.changePercent ?? null;

                          return (
                            <div
                              key={item.id}
                              className={cn(
                                'py-4 space-y-3 transition-all',
                                (buyZone.status === 'in_zone' || buyZone.status === 'below_zone') &&
                                  'bg-emerald-50/30 dark:bg-emerald-500/[0.06] px-2 -mx-2 rounded-lg'
                              )}
                            >
                              {/* Top Row */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <StockLogo symbol={item.symbol} className="w-9 h-9 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <Link
                                        href={`/varlik/${item.symbol}`}
                                        className="text-base font-bold text-[#0E1E38] dark:text-white"
                                      >
                                        {item.symbol}
                                      </Link>
                                      {isInPortfolio(item.symbol) && (
                                        <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                          · Portföyde
                                        </span>
                                      )}
                                      {group && (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                          <span
                                            className="w-1.5 h-1.5 rounded-full"
                                            style={{ backgroundColor: group.color }}
                                          />
                                          {group.name}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 truncate max-w-[180px]">
                                      {quote?.name || item.displayName || item.symbol}
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="text-base font-bold text-[#0E1E38] dark:text-white tabular-nums">
                                    {formatTry(livePrice)}
                                  </div>
                                  {dailyPct !== null && (
                                    <div
                                      className={cn(
                                        'text-xs font-semibold tabular-nums',
                                        dailyPct >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                      )}
                                    >
                                      {dailyPct >= 0 ? '+' : ''}
                                      {dailyPct.toFixed(2)}%
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Entry Price + Added-Since % + Upcoming Event */}
                              {(item.addedPrice || addedPerf !== null || nextEvent) && (
                                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                  <span>
                                    {item.addedPrice ? `Takip Giriş: ${formatTry(item.addedPrice)}` : ''}
                                    {nextEvent
                                      ? `${item.addedPrice ? ' · ' : ''}${nextEvent.typeLabel}: ${
                                          nextEvent.isToday ? 'Bugün' : `${nextEvent.daysUntil}g`
                                        }`
                                      : ''}
                                  </span>
                                  {addedPerf !== null && (
                                    <span
                                      className={cn(
                                        'font-semibold tabular-nums shrink-0',
                                        addedPerf >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                      )}
                                    >
                                      {addedPerf >= 0 ? '+' : ''}
                                      {addedPerf.toFixed(1)}%
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Target Buy Zone */}
                              <div className="flex items-center justify-between gap-3 pt-0.5">
                                <span className="text-[11px] font-medium text-slate-500">
                                  Hedef Alım
                                </span>
                                {item.targetBuyPrice ? (
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={cn(
                                        'inline-block text-[10px] font-semibold px-2 py-0.5 rounded-md border',
                                        buyZone.badgeClass
                                      )}
                                    >
                                      {buyZone.label}
                                    </span>
                                    <span className="text-xs font-semibold tabular-nums">
                                      {item.targetBuyLow
                                        ? `${formatTry(item.targetBuyLow)}–${formatTry(
                                            item.targetBuyPrice
                                          )}`
                                        : formatTry(item.targetBuyPrice)}
                                    </span>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setEditingItem(item)}
                                    className="text-xs font-medium text-[#004BFA]"
                                  >
                                    + Hedef ekle
                                  </button>
                                )}
                              </div>

                              {item.note && (
                                <p className="text-xs text-slate-600 dark:text-slate-300">
                                  {item.note}
                                </p>
                              )}

                              {/* Custom reorder controls when custom sort is active on mobile */}
                              {sortMode === 'custom' && (
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={rowIdx === 0}
                                    onClick={() => handleMoveRow(rowIdx, 'up')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold disabled:opacity-35"
                                  >
                                    <ArrowUp className="w-3 h-3" /> Yukarı
                                  </button>
                                  <button
                                    type="button"
                                    disabled={rowIdx === filteredRows.length - 1}
                                    onClick={() => handleMoveRow(rowIdx, 'down')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold disabled:opacity-35"
                                  >
                                    <ArrowDown className="w-3 h-3" /> Aşağı
                                  </button>
                                </div>
                              )}

                              {/* Touch-Friendly Mobile Actions */}
                              <div
                                className={cn(
                                  'grid gap-2 pt-1',
                                  item.id.startsWith('portfolio-') ? 'grid-cols-2' : 'grid-cols-3'
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() => setEditingItem(item)}
                                  className="min-h-[40px] rounded-lg text-xs font-medium bg-white dark:bg-[#0B1228] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1.5"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Düzenle</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setBuyingItem(item)}
                                  className="min-h-[40px] rounded-lg text-xs font-medium bg-[#0E1E38] dark:bg-[#004BFA] text-white flex items-center justify-center gap-1.5"
                                >
                                  <Briefcase className="w-3.5 h-3.5" />
                                  <span>Al</span>
                                </button>
                                {!item.id.startsWith('portfolio-') && (
                                  <button
                                    type="button"
                                    onClick={() => handleSafeRemove(item)}
                                    aria-label={`${item.symbol} çıkar`}
                                    className={cn(
                                      'min-h-[40px] rounded-lg text-xs font-medium border flex items-center justify-center',
                                      isConfirmingDel
                                        ? 'bg-rose-600 text-white border-rose-600'
                                        : 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                                    )}
                                  >
                                    {isConfirmingDel ? 'Sil?' : <Trash2 className="w-4 h-4" />}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* =================================================================== */}
              {/* TAB 2: FAVORİ KAP AKIŞI (Kutusuz Editoryal Akış + Gerçek Filtreler)  */}
              {/* =================================================================== */}
              {activeTab === 'kap' && (
                <div className="py-4 sm:py-5 space-y-4">
                  {/* Editoryal Kutusuz Hisse Seçici (Yatay Scroll Olmadan Wrap) + Filtreler */}
                  <div className="space-y-3 border-b border-slate-200/70 dark:border-white/10 pb-3.5">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
                      <button
                        type="button"
                        onClick={() => setKapSymbolFilter('ALL')}
                        className={cn(
                          'relative pb-1.5 text-xs whitespace-nowrap transition-colors shrink-0 cursor-pointer border-b-2',
                          kapSymbolFilter === 'ALL'
                            ? 'border-[#004BFA] text-[#0E1E38] dark:text-white font-semibold'
                            : 'border-transparent text-slate-500 hover:text-[#0E1E38] dark:text-slate-400 dark:hover:text-white font-medium'
                        )}
                      >
                        Tümü{' '}
                        <span className="text-[11px] font-mono text-slate-400 ml-0.5">
                          {scopedKapItems.length}
                        </span>
                      </button>
                      {activeGroupItems.map((it) => {
                        const isSelected = kapSymbolFilter === it.symbol;
                        return (
                          <button
                            key={it.symbol}
                            type="button"
                            onClick={() => setKapSymbolFilter(it.symbol)}
                            className={cn(
                              'relative inline-flex items-center gap-1.5 pb-1.5 text-xs whitespace-nowrap transition-colors shrink-0 cursor-pointer border-b-2',
                              isSelected
                                ? 'border-[#004BFA] text-[#0E1E38] dark:text-white font-semibold'
                                : 'border-transparent text-slate-500 hover:text-[#0E1E38] dark:text-slate-400 dark:hover:text-white font-medium'
                            )}
                          >
                            <StockLogo symbol={it.symbol} className="w-4 h-4 shrink-0" />
                            <span>{it.symbol}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Filtre Çubuğu: Arama + Kategori + Kapsam */}
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative w-full sm:w-56">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={kapSearchQuery}
                          onChange={(e) => setKapSearchQuery(e.target.value)}
                          placeholder="Bildirimlerde ara..."
                          className="w-full h-8 pl-8 pr-6 rounded-lg bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/15 text-xs text-[#0E1E38] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#004BFA]"
                        />
                        {kapSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setKapSearchQuery('')}
                            aria-label="Aramayı temizle"
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <div className="inline-flex items-center gap-1.5">
                        <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                        <select
                          value={kapCategoryFilter}
                          onChange={(e) => setKapCategoryFilter(e.target.value)}
                          aria-label="KAP Kategorisi Filtrele"
                          className="h-8 px-2.5 rounded-lg bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/15 text-xs font-medium text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA] cursor-pointer"
                        >
                          <option value="ALL">Tüm Kategoriler</option>
                          {availableKapCategories.map((c) => (
                            <option key={c.category} value={c.category}>
                              {c.category} ({c.count})
                            </option>
                          ))}
                        </select>
                      </div>

                      <select
                        value={kapScopeFilter}
                        onChange={(e) => setKapScopeFilter(e.target.value as 'all' | 'material')}
                        aria-label="KAP Önem Filtresi"
                        className="h-8 px-2.5 rounded-lg bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/15 text-xs font-medium text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA] cursor-pointer"
                      >
                        <option value="all">Tüm Bildirimler</option>
                        <option value="material">Önemli Bildirimler</option>
                      </select>

                      {(kapSymbolFilter !== 'ALL' ||
                        kapCategoryFilter !== 'ALL' ||
                        kapScopeFilter !== 'all' ||
                        kapSearchQuery) && (
                        <button
                          type="button"
                          onClick={() => {
                            setKapSymbolFilter('ALL');
                            setKapCategoryFilter('ALL');
                            setKapScopeFilter('all');
                            setKapSearchQuery('');
                          }}
                          className="text-xs font-medium text-[#004BFA] hover:underline px-1 cursor-pointer"
                        >
                          Sıfırla
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredKapItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      Seçili filtrelere uyan güncel KAP bildirimi bulunamadı.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                      {filteredKapItems.map((kap) => {
                        const primarySym = kap.symbols[0] || '';
                        return (
                          <div
                            key={kap.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedKapItem(kap)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedKapItem(kap);
                              }
                            }}
                            className="group py-4 px-3 -mx-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg cursor-pointer transition-colors hover:bg-gradient-to-r hover:from-[#02041A] hover:via-[#040989] hover:to-[#02041A]"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              {primarySym && (
                                <StockLogo
                                  symbol={primarySym}
                                  className="w-8 h-8 ring-1 ring-slate-200/80 dark:ring-white/10 group-hover:ring-white/30 bg-white shrink-0 mt-0.5"
                                />
                              )}
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap text-xs">
                                  <span className="inline-flex items-center gap-1.5">
                                    {kap.symbols.slice(0, 3).map((sym, idx) => (
                                      <React.Fragment key={sym}>
                                        {idx > 0 && (
                                          <span className="text-slate-300 group-hover:text-blue-200/60">
                                            /
                                          </span>
                                        )}
                                        <Link
                                          href={`/varlik/${sym}`}
                                          onClick={(e) => e.stopPropagation()}
                                          className="font-bold text-[#0E1E38] dark:text-white group-hover:text-white hover:underline transition-colors"
                                        >
                                          {sym}
                                        </Link>
                                      </React.Fragment>
                                    ))}
                                  </span>
                                  <span className="text-slate-300 dark:text-slate-600 group-hover:text-blue-200/60">
                                    ·
                                  </span>
                                  <span className="font-medium text-slate-600 dark:text-slate-300 group-hover:text-sky-200 transition-colors">
                                    {kap.category}
                                  </span>
                                  <span className="text-slate-300 dark:text-slate-600 group-hover:text-blue-200/60">
                                    ·
                                  </span>
                                  <span className="text-slate-400 group-hover:text-blue-200/80 tabular-nums transition-colors">
                                    {kap.dateTr}
                                  </span>
                                </div>
                                <h4 className="text-sm font-semibold text-[#0E1E38] dark:text-white group-hover:text-white leading-snug transition-colors">
                                  {kap.header}
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 group-hover:text-blue-100/80 truncate transition-colors">
                                  {kap.companyTitle}
                                </p>
                              </div>
                            </div>

                            <span className="text-xs font-semibold text-[#004BFA] dark:text-blue-400 group-hover:text-white group-hover:underline underline-offset-4 shrink-0 self-start sm:self-center transition-colors pl-11 sm:pl-4">
                              Detay
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* =================================================================== */}
              {/* TAB 3: TAKVİM (Favorilenen Gelecek Veriler + Favori Hisse Takvimi)  */}
              {/* =================================================================== */}
              {activeTab === 'calendar' && (
                <div className="py-5 space-y-6">
                  {calendarFavorites.length === 0 && scopedCalendarEvents.length === 0 ? (
                    <div className="py-12 text-center space-y-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Henüz favorilediğiniz gelecek takvim verisi veya yaklaşan bilanço/temettü tarihi bulunmuyor.
                      </p>
                      <Link
                        href="/takvim"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E1E38] dark:bg-[#004BFA] text-white text-xs font-medium hover:opacity-90 transition-opacity"
                      >
                        <span>Takvimlerde Gelecek Verileri Keşfet</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ) : (
                    <>
                      {/* Kullanıcının Takvimlerden Bayrakladığı Gelecek Etkinlikler */}
                      {calendarFavorites.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Favorilediğim Gelecek Takvim Verileri ({calendarFavorites.length})
                            </h3>
                            <Link
                              href="/takvim"
                              className="text-xs font-medium text-[#004BFA] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                            >
                              <span>Tüm Takvimler</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {calendarFavorites.map((fav) => {
                              let countdownLabel: string | null = null;
                              let isToday = false;
                              let daysUntil = 999;
                              if (fav.isoDate) {
                                const todayIso = new Date().toLocaleDateString('sv-SE', {
                                  timeZone: 'Europe/Istanbul',
                                });
                                const diff = Math.round(
                                  (new Date(`${fav.isoDate}T00:00:00Z`).getTime() -
                                    new Date(`${todayIso}T00:00:00Z`).getTime()) /
                                    (1000 * 60 * 60 * 24)
                                );
                                if (Number.isFinite(diff)) {
                                  daysUntil = diff;
                                  isToday = diff === 0;
                                  countdownLabel =
                                    diff === 0
                                      ? 'Bugün'
                                      : diff > 0
                                      ? `${diff} gün`
                                      : 'Gerçekleşti';
                                }
                              }

                              const typeBadgeClass =
                                fav.type === 'ECONOMIC'
                                  ? 'bg-[#040989]/10 text-[#040989] dark:bg-[#004BFA]/20 dark:text-blue-300'
                                  : fav.type === 'DIVIDEND'
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                  : fav.type === 'EARNINGS'
                                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                                  : fav.type === 'CAPITAL'
                                  ? 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300'
                                  : 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300';

                              return (
                                <div
                                  key={fav.eventKey}
                                  className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 hover:border-[#004BFA]/45 bg-slate-50/50 dark:bg-white/[0.02] flex items-center justify-between gap-3 transition-colors"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    {fav.symbol ? (
                                      <StockLogo symbol={fav.symbol} className="w-9 h-9 shrink-0" />
                                    ) : (
                                      <div className="w-9 h-9 rounded-full bg-[#040989]/10 dark:bg-[#004BFA]/20 border border-[#040989]/20 dark:border-[#5B80FF]/30 flex items-center justify-center text-[11px] font-bold text-[#040989] dark:text-blue-300 shrink-0">
                                        {fav.countryCode || 'MK'}
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span
                                          className={cn(
                                            'text-[10px] font-semibold px-2 py-0.5 rounded',
                                            typeBadgeClass
                                          )}
                                        >
                                          {fav.typeLabel}
                                        </span>
                                        {fav.symbol && (
                                          <span className="text-xs font-bold text-[#0E1E38] dark:text-white">
                                            {fav.symbol}
                                          </span>
                                        )}
                                      </div>
                                      {fav.href ? (
                                        <Link
                                          href={fav.href}
                                          className="block text-xs font-semibold text-[#0E1E38] dark:text-white hover:text-[#004BFA] dark:hover:text-blue-300 truncate mt-1"
                                        >
                                          {fav.title}
                                        </Link>
                                      ) : (
                                        <div className="text-xs font-semibold text-[#0E1E38] dark:text-white truncate mt-1">
                                          {fav.title}
                                        </div>
                                      )}
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                        {fav.dateStr}
                                        {fav.timeStr ? ` · ${fav.timeStr}` : ''}
                                        {fav.subtitle ? ` · ${fav.subtitle}` : ''}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    {countdownLabel && (
                                      <span
                                        className={cn(
                                          'inline-block text-[11px] font-semibold px-2.5 py-1 rounded-lg tabular-nums',
                                          isToday
                                            ? 'bg-emerald-600 text-white'
                                            : daysUntil < 0
                                            ? 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400'
                                            : daysUntil <= 7
                                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                            : 'bg-[#040989]/10 text-[#040989] dark:bg-[#004BFA]/20 dark:text-blue-200'
                                        )}
                                      >
                                        {countdownLabel}
                                      </span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => removeCalendarFavorite(fav.eventKey)}
                                      title="Takvim favorilerinden çıkar"
                                      aria-label={`${fav.title} favorilerden çıkar`}
                                      className="w-7 h-7 rounded-md inline-flex items-center justify-center text-[#040989] dark:text-[#5B80FF] bg-[#040989]/10 dark:bg-[#004BFA]/20 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                                    >
                                      <WatchlistFlagIcon filled className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* İzleme Listesindeki Hisselerin Otomatik Yaklaşan Bilanço/Temettüleri */}
                      {scopedCalendarEvents.length > 0 && (
                        <div className="space-y-3">
                          {calendarFavorites.length > 0 && (
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Takip Ettiğim Hisselerin Yaklaşan Etkinlikleri ({scopedCalendarEvents.length})
                            </h3>
                          )}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {scopedCalendarEvents.map((ev) => (
                              <Link
                                key={ev.id}
                                href={
                                  ev.type === 'DIVIDEND'
                                    ? `/varlik/${ev.symbol}/temettu`
                                    : `/varlik/${ev.symbol}/bilanco`
                                }
                                className="p-4 rounded-xl border border-slate-200/80 dark:border-white/10 hover:border-[#004BFA]/45 bg-slate-50/50 dark:bg-white/[0.02] flex items-center justify-between gap-3 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <StockLogo symbol={ev.symbol} className="w-9 h-9 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-sm font-bold text-[#0E1E38] dark:text-white">
                                        {ev.symbol}
                                      </span>
                                      <span
                                        className={cn(
                                          'text-[10px] font-semibold px-2 py-0.5 rounded',
                                          ev.type === 'DIVIDEND'
                                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                            : 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300'
                                        )}
                                      >
                                        {ev.typeLabel}
                                      </span>
                                    </div>
                                    <div className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate mt-0.5">
                                      {ev.title}
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                      Tarih: {ev.dateStr}
                                      {ev.yieldPercent ? ` • Verim: %${ev.yieldPercent.toFixed(2)}` : ''}
                                    </div>
                                  </div>
                                </div>

                                <div className="text-right shrink-0">
                                  <span
                                    className={cn(
                                      'inline-block text-xs font-semibold px-2.5 py-1 rounded-lg tabular-nums',
                                      ev.isToday
                                        ? 'bg-emerald-600 text-white'
                                        : ev.daysUntil <= 7
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                        : 'bg-[#040989]/10 text-[#040989] dark:bg-[#004BFA]/20 dark:text-blue-200'
                                    )}
                                  >
                                    {ev.isToday ? 'Bugün' : `${ev.daysUntil} gün`}
                                  </span>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* =================================================================== */}
              {/* TAB 4: FAVORİ HABERLERİ (Group-scoped + Per-Stock Fallback!)        */}
              {/* =================================================================== */}
              {activeTab === 'news' && (
                <div className="py-5">
                  {scopedNewsItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      Seçili listedeki favori hisseleriniz için doğrulanmış güncel basın haberi bulunamadı.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {scopedNewsItems.map((n) => (
                        <div
                          key={n.id}
                          className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-[#02041A]/50 flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5">
                                {n.symbols.map((sym) => (
                                  <Link
                                    key={sym}
                                    href={`/varlik/${sym}`}
                                    className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#D6E4FF]/65 text-[#040989] dark:bg-[#004BFA]/25 dark:text-[#D6E4FF]"
                                  >
                                    {sym}
                                  </Link>
                                ))}
                                <span
                                  className={cn(
                                    'text-[10px] font-semibold px-2 py-0.5 rounded-md',
                                    n.sentiment === 'bullish'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : n.sentiment === 'bearish'
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-slate-100 text-slate-600'
                                  )}
                                >
                                  {n.sentiment === 'bullish'
                                    ? 'Pozitif'
                                    : n.sentiment === 'bearish'
                                    ? 'Negatif'
                                    : 'Nötr'}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400">{n.source}</span>
                            </div>
                            <h4 className="text-sm font-semibold text-[#040989] dark:text-white leading-snug">
                              {n.title}
                            </h4>
                            {n.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                                {n.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[10px] text-slate-400">{n.pubDate}</span>
                            {n.slug ? (
                              <Link
                                href={`/haberler/${n.slug}`}
                                className="text-xs font-semibold text-[#004BFA] hover:underline inline-flex items-center gap-1"
                              >
                                Haberi Oku <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                            ) : n.link ? (
                              <a
                                href={n.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-semibold text-[#004BFA] hover:underline inline-flex items-center gap-1"
                              >
                                Kaynağa Git <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <Link
                                href={`/varlik/${n.symbol}`}
                                className="text-xs font-semibold text-[#004BFA] hover:underline inline-flex items-center gap-1"
                              >
                                {n.symbol} Detay <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* MODALS */}
      <WatchlistEditModal
        isOpen={Boolean(editingItem)}
        item={editingItem}
        currentPrice={
          editingItem
            ? quotes[editingItem.symbol]?.price ?? prices[editingItem.symbol] ?? null
            : null
        }
        groups={visibleGroups}
        onClose={() => setEditingItem(null)}
        onSave={async (id, updates) => {
          if (id.startsWith('portfolio-') && editingItem) {
            const created = await addFavorite({
              symbol: editingItem.symbol,
              displayName: quotes[editingItem.symbol]?.name || editingItem.displayName || editingItem.symbol,
              groupId: updates.groupId,
              targetBuyPrice: updates.targetBuyPrice,
              targetBuyLow: updates.targetBuyLow,
              priority: updates.priority,
              thesisTags: updates.thesisTags,
              note: updates.note,
            });
            if (created) {
              addToast(`${created.symbol} takip ayarları kaydedildi.`, 'success');
            }
            return;
          }
          const res = await updateFavorite(id, updates);
          if (res) {
            addToast(`${res.symbol} takip ayarları kaydedildi.`, 'success');
          }
        }}
      />

      <WatchlistBuyBridgeModal
        isOpen={Boolean(buyingItem)}
        item={buyingItem}
        currentPrice={
          buyingItem
            ? quotes[buyingItem.symbol]?.price ?? prices[buyingItem.symbol] ?? null
            : null
        }
        onClose={() => setBuyingItem(null)}
      />

      <WatchlistGroupManagerModal
        isOpen={isGroupModalOpen}
        editingGroup={editingGroup}
        onClose={() => {
          setIsGroupModalOpen(false);
          setEditingGroup(null);
        }}
        onCreate={async (name, color) => {
          const created = await createGroup(name, color);
          if (created) {
            setSessionCreatedGroupIds((prev) =>
              prev.includes(created.id) ? prev : [...prev, created.id]
            );
            setSelectedGroupId(created.id);
            setActiveTab('overview');
            setAddToGroupTarget(created);
          }
        }}
        onUpdate={async (id, name, color) => {
          await updateGroup(id, { name, color });
        }}
        onDelete={async (id) => {
          const ok = await deleteGroup(id);
          if (ok && selectedGroupId === id) {
            setSelectedGroupId('ALL');
          }
        }}
      />

      <WatchlistAddToGroupModal
        isOpen={Boolean(addToGroupTarget)}
        group={addToGroupTarget}
        allItems={allTrackedItems}
        isInPortfolio={isInPortfolio}
        onAddNewToGroup={async (symbol, displayName, groupId) => {
          await addFavorite({ symbol, displayName, groupId });
        }}
        onAssignExistingToGroup={async (itemId, groupId) => {
          if (itemId.startsWith('portfolio-')) {
            const sym = itemId.replace(/^portfolio-/, '');
            if (groupId) {
              await addFavorite({
                symbol: sym,
                displayName: quotes[sym]?.name || sym,
                groupId,
              });
            }
            return;
          }
          await updateFavorite(itemId, { groupId });
        }}
        onClose={() => setAddToGroupTarget(null)}
      />

      <WatchlistKapDetailModal
        kapItem={selectedKapItem}
        onClose={() => setSelectedKapItem(null)}
      />
    </div>
  );
}
