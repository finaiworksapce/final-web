'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Star,
  Search,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
  TrendingDown,
  Calendar,
  FileText,
  Newspaper,
  Scale,
  Edit3,
  Briefcase,
  Trash2,
  FolderPlus,
  Sparkles,
  ExternalLink,
  Check,
  AlertTriangle,
  SlidersHorizontal,
  ArrowUpRight,
  Coins,
  Building2,
  Loader2,
  X,
  ShieldCheck,
  Clock,
  ArrowUp,
  ArrowDown,
  Tag,
  WifiOff,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import StockLogo from '@/components/StockLogo';
import { useUser } from '@/components/providers/UserProvider';
import { useWatchlist } from '@/components/providers/WatchlistProvider';
import { useToast } from '@/components/providers/ToastProvider';
import type { MynetKapItem } from '@/lib/kap-mynet-storage';
import {
  WATCHLIST_PRIORITY_META,
  normalizeBistSymbol,
  type WatchlistCalendarEvent,
  type WatchlistGroup,
  type WatchlistItem,
  type WatchlistMarketQuote,
  type WatchlistNewsItem,
  type WatchlistPriority,
  type Xu100Benchmark,
} from '@/types/watchlist';
import {
  compute52WeekPosition,
  computeAddedSincePerformance,
  computeBuyZoneStatus,
  computePortfolioFit,
  formatDaysTracked,
  formatTry,
} from '@/lib/watchlist-helpers';
import {
  WatchlistCompareModal,
  type CompareCandidate,
} from '@/components/watchlist/WatchlistCompareModal';
import { WatchlistEditModal } from '@/components/watchlist/WatchlistEditModal';
import { WatchlistBuyBridgeModal } from '@/components/watchlist/WatchlistBuyBridgeModal';
import { WatchlistGroupManagerModal } from '@/components/watchlist/WatchlistGroupManagerModal';
import { WatchlistKapDetailModal } from '@/components/watchlist/WatchlistKapDetailModal';
import { WatchlistTour } from '@/components/watchlist/WatchlistTour';

type MainTab = 'overview' | 'kap' | 'calendar' | 'news';
type SortMode =
  | 'custom'
  | 'priority'
  | 'target_distance'
  | 'daily_desc'
  | 'added_perf_desc'
  | 'pe_asc'
  | 'newest';

interface QuickSearchResult {
  symbol: string;
  shortname: string;
  sector?: string;
  exchange?: string;
  quoteType?: string;
}

const AUTO_REFRESH_INTERVAL_MS = 45 * 1000;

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
    isLoading,
    migrationRequired,
    isFavorited,
    isInPortfolio,
    addFavorite,
    removeFavorite,
    updateFavorite,
    createGroup,
    createTemplateGroups,
    updateGroup,
    deleteGroup,
    refreshWatchlist,
  } = useWatchlist();
  const { addToast } = useToast();

  // Tabs, Group & Filters
  const [activeTab, setActiveTab] = useState<MainTab>('overview');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | WatchlistPriority>('ALL');
  const [onlyBuyZone, setOnlyBuyZone] = useState(false);
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [listSearchQuery, setListSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('priority');
  const [kapSymbolFilter, setKapSymbolFilter] = useState<string>('ALL');
  const [onlyMaterialKap, setOnlyMaterialKap] = useState(false);

  // Intelligence Data
  const [quotes, setQuotes] = useState<Record<string, WatchlistMarketQuote>>({});
  const [xu100, setXu100] = useState<Xu100Benchmark | null>(null);
  const [quoteSourceOk, setQuoteSourceOk] = useState<boolean>(true);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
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

  // VS Selection (2-3 stocks)
  const [compareSymbols, setCompareSymbols] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Modals & Inline UX State
  const [editingItem, setEditingItem] = useState<WatchlistItem | null>(null);
  const [buyingItem, setBuyingItem] = useState<WatchlistItem | null>(null);
  const [selectedKapItem, setSelectedKapItem] = useState<MynetKapItem | null>(null);
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<WatchlistGroup | null>(null);
  const [confirmDeleteSymbol, setConfirmDeleteSymbol] = useState<string | null>(null);
  const [expandedFitSymbol, setExpandedFitSymbol] = useState<string | null>(null);
  const handledEditParamRef = useRef<string | null>(null);

  const symbolsKey = useMemo(
    () =>
      items
        .map((i) => i.symbol)
        .sort()
        .join(','),
    [items]
  );

  // Auto-open Edit modal when arriving via ?edit=SYMBOL from quick toast action
  useEffect(() => {
    const editSym = searchParams?.get('edit');
    if (!editSym || items.length === 0) return;
    const clean = normalizeBistSymbol(editSym);
    if (handledEditParamRef.current === clean) return;
    const found = items.find((i) => i.symbol === clean);
    if (found) {
      handledEditParamRef.current = clean;
      setEditingItem(found);
    }
  }, [searchParams, items]);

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
        setXu100(null);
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
        if (intelRes?.xu100) setXu100(intelRes.xu100);
        setQuoteSourceOk(intelRes?.quoteSourceOk !== false);
        if (intelRes?.fetchedAt) {
          setLastFetchedAt(intelRes.fetchedAt);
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

        // Per-symbol /api/bist/news fallback for uncovered favorited stocks (up to 5) so niche stocks never show empty news!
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
              const title = String(a.title || '').trim();
              if (!title) continue;
              const key = title.toUpperCase().slice(0, 80);
              if (seenTitles.has(key)) continue;
              seenTitles.add(key);
              matchedNews.push({
                id: String(a.id || `${sym}-${Math.random()}`),
                symbol: sym,
                symbols: [sym],
                title,
                description: String(a.content || a.summary || ''),
                source: String(a.category || 'BIST Haber'),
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

  // Initial fetch + 45s auto-polling (pauses when tab is hidden, refreshes when returning if stale)
  useEffect(() => {
    fetchIntelligence(false);

    if (!symbolsKey) return;
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchIntelligence(false);
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    const onVisibility = () => {
      if (!document.hidden && Date.now() - lastFetchedMsRef.current >= AUTO_REFRESH_INTERVAL_MS) {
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

  // Keep compareSymbols & kapSymbolFilter valid if items/group change
  useEffect(() => {
    setCompareSymbols((prev) => prev.filter((sym) => items.some((i) => i.symbol === sym)));
  }, [items]);

  // Group lookup map
  const groupById = useMemo(() => {
    const map = new Map<string, WatchlistGroup>();
    groups.forEach((g) => map.set(g.id, g));
    return map;
  }, [groups]);

  // Active group scope — consistently applies to KPI + ALL 4 TABS!
  const activeGroupItems = useMemo(() => {
    if (selectedGroupId === 'ALL') return items;
    return items.filter((i) => i.groupId === selectedGroupId);
  }, [items, selectedGroupId]);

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
      const range52w = compute52WeekPosition(livePrice, quote?.low52w, quote?.high52w);
      const fit = computePortfolioFit(item.symbol, myAssets, prices);
      const nextEvent = nextEventBySymbol.get(item.symbol) || null;
      const group = item.groupId ? groupById.get(item.groupId) || null : null;
      const daysTrackedLabel = formatDaysTracked(item.createdAt);

      let sectorPeDiscountPct: number | null = null;
      if (quote?.pe && quote.pe > 0 && quote?.sectorAvgPe && quote.sectorAvgPe > 0) {
        sectorPeDiscountPct = ((quote.pe - quote.sectorAvgPe) / quote.sectorAvgPe) * 100;
      }

      return {
        item,
        quote,
        livePrice,
        buyZone,
        addedPerf,
        range52w,
        fit,
        nextEvent,
        group,
        daysTrackedLabel,
        sectorPeDiscountPct,
      };
    });
  }, [activeGroupItems, quotes, prices, myAssets, nextEventBySymbol, groupById]);

  // KPI Summary Calculations (Group-scoped + XU100 Benchmark Alpha!)
  const kpi = useMemo(() => {
    const totalCount = enrichedItems.length;
    const validChanges = enrichedItems
      .map((e) => e.quote?.changePercent)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const avgDailyPct =
      validChanges.length > 0
        ? validChanges.reduce((a, b) => a + b, 0) / validChanges.length
        : null;

    const xu100Pct =
      xu100?.changePercent !== null && xu100?.changePercent !== undefined
        ? xu100.changePercent
        : null;
    const vsXu100Alpha =
      avgDailyPct !== null && xu100Pct !== null ? avgDailyPct - xu100Pct : null;

    const inZoneCount = enrichedItems.filter(
      (e) => e.buyZone.status === 'in_zone' || e.buyZone.status === 'below_zone'
    ).length;
    const approachingCount = enrichedItems.filter(
      (e) => e.buyZone.status === 'approaching'
    ).length;

    const sortedByChange = [...enrichedItems]
      .filter((e) => typeof e.quote?.changePercent === 'number')
      .sort((a, b) => (b.quote!.changePercent ?? 0) - (a.quote!.changePercent ?? 0));

    const topGainer = sortedByChange[0] || null;
    const topLoser =
      sortedByChange.length > 1 ? sortedByChange[sortedByChange.length - 1] : null;

    const upcoming30d = scopedCalendarEvents.filter(
      (e) => e.daysUntil >= 0 && e.daysUntil <= 30
    ).length;

    return {
      totalCount,
      avgDailyPct,
      xu100Pct,
      vsXu100Alpha,
      inZoneCount,
      approachingCount,
      topGainer,
      topLoser,
      upcoming30d,
    };
  }, [enrichedItems, scopedCalendarEvents, xu100]);

  // Filtered & Sorted rows (includes in-list search & thesis tag filter & custom sortOrder!)
  const filteredRows = useMemo(() => {
    let list = enrichedItems;

    if (priorityFilter !== 'ALL') {
      list = list.filter((e) => e.item.priority === priorityFilter);
    }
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
        case 'priority': {
          const pa = WATCHLIST_PRIORITY_META[a.item.priority].order;
          const pb = WATCHLIST_PRIORITY_META[b.item.priority].order;
          if (pa !== pb) return pa - pb;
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
        case 'pe_asc': {
          const pea = a.quote?.pe && a.quote.pe > 0 ? a.quote.pe : 9999;
          const peb = b.quote?.pe && b.quote.pe > 0 ? b.quote.pe : 9999;
          return pea - peb;
        }
        case 'newest':
        default:
          return new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
      }
    });
  }, [
    enrichedItems,
    priorityFilter,
    onlyBuyZone,
    selectedTagFilter,
    listSearchQuery,
    sortMode,
  ]);

  const filteredKapItems = useMemo(() => {
    return scopedKapItems.filter((k) => {
      if (kapSymbolFilter !== 'ALL' && !k.symbols.includes(kapSymbolFilter)) return false;
      if (onlyMaterialKap && !k.isMaterial) return false;
      return true;
    });
  }, [scopedKapItems, kapSymbolFilter, onlyMaterialKap]);

  const toggleCompareSymbol = (symbol: string) => {
    setCompareSymbols((prev) => {
      if (prev.includes(symbol)) return prev.filter((s) => s !== symbol);
      if (prev.length >= 3) {
        addToast('Kafa kafaya karşılaştırma için en fazla 3 hisse seçebilirsiniz.', 'error');
        return prev;
      }
      return [...prev, symbol];
    });
  };

  const compareCandidates = useMemo<CompareCandidate[]>(() => {
    return compareSymbols
      .map((sym) => {
        const found = items.find((i) => i.symbol === sym);
        if (!found) return null;
        return {
          item: found,
          quote: quotes[found.symbol],
          fit: computePortfolioFit(found.symbol, myAssets, prices),
        };
      })
      .filter((c): c is CompareCandidate => Boolean(c));
  }, [compareSymbols, items, quotes, myAssets, prices]);

  const handleQuickAdd = async (res: QuickSearchResult) => {
    const cleanSym = normalizeBistSymbol(res.symbol);
    if (isInPortfolio(cleanSym)) {
      addToast(`${cleanSym} zaten portföyünüzde yer alıyor.`, 'error');
      return;
    }
    if (isFavorited(cleanSym)) {
      addToast(`${cleanSym} zaten takip listenizde.`, 'error');
      return;
    }
    await addFavorite({
      symbol: cleanSym,
      displayName: res.shortname,
      groupId: selectedGroupId !== 'ALL' ? selectedGroupId : null,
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
    if (sortMode !== 'custom') setSortMode('custom');

    const newCurrentOrder = targetIdx;
    const newSwapOrder = index;
    await Promise.all([
      updateFavorite(currentItem.id, { sortOrder: newCurrentOrder }),
      updateFavorite(swapItem.id, { sortOrder: newSwapOrder }),
    ]);
  };

  const formattedLastUpdated = useMemo(() => {
    if (!lastFetchedAt) return null;
    try {
      return new Date(lastFetchedAt).toLocaleTimeString('tr-TR', {
        timeZone: 'Europe/Istanbul',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return null;
    }
  }, [lastFetchedAt]);

  const showInitialSkeleton =
    isLoading || (items.length > 0 && intelLoading && Object.keys(quotes).length === 0);

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-gradient-to-b from-[#F5F7FA] via-[#F5F7FA] to-[#D6E4FF]/25 dark:from-[#02041A] dark:via-[#02041A] dark:to-[#040989]/25 text-[#040989] dark:text-[#F5F7FA] font-clash overflow-x-clip">
      <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 pb-24">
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

        {/* HEADER & QUICK BIST ADD */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#040989] to-[#004BFA] text-white flex items-center justify-center shadow-md shrink-0">
                <Star className="w-5 h-5 fill-amber-300 text-amber-300" />
              </div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-medium tracking-tight text-[#040989] dark:text-white">
                Favorilerim &amp; Takip Merkezi
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#D6E4FF]/65 text-[#040989] dark:bg-[#004BFA]/20 dark:text-[#D6E4FF]">
                <ShieldCheck className="w-3 h-3 text-[#004BFA]" />
                Sadece Portföy Dışı BIST
              </span>
            </div>
            <div className="flex items-center gap-3 flex-wrap text-xs sm:text-sm text-slate-500 dark:text-[#D6E4FF]/75">
              <span>
                Hedef alım bölgeleri, portföy sektör uyumu, 52H fırsat radarı, KAP ve takvim tek ekranda.
              </span>
              {formattedLastUpdated && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 dark:text-slate-400 tabular-nums">
                  <Clock className="w-3 h-3 text-emerald-500" />
                  Canlı (45sn) • Son: {formattedLastUpdated}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {/* Quick BIST Add Search */}
            <div id="finai-watchlist-search" ref={quickSearchRef} className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                onFocus={() => quickResults.length > 0 && setQuickOpen(true)}
                placeholder="Yeni BIST hissesi ekle (THYAO...)"
                className="w-full h-10 pl-10 pr-8 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/35 text-sm sm:text-xs font-medium text-[#040989] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30 shadow-2xs"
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
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}

              {quickOpen && (
                <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-2xl bg-white dark:bg-[#0B1228] border border-slate-200 dark:border-[#5B80FF]/35 shadow-2xl max-h-72 overflow-y-auto p-1.5 space-y-1">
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
                          disabled={inPort || inFav}
                          onClick={() => handleQuickAdd(r)}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#D6E4FF]/35 dark:hover:bg-[#040989]/60 transition-colors text-left disabled:opacity-70"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <StockLogo symbol={sym} className="w-7 h-7 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#040989] dark:text-white">
                                {sym}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate max-w-[160px]">
                                {r.shortname}
                              </div>
                            </div>
                          </div>
                          {inPort ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                              Portföyde
                            </span>
                          ) : inFav ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                              Takipte
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-1 rounded-lg bg-[#004BFA] text-white shrink-0">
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
              <button
                type="button"
                onClick={() => {
                  refreshWatchlist();
                  fetchIntelligence(true);
                }}
                disabled={intelLoading || isLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/35 text-xs font-semibold text-[#040989] dark:text-[#D6E4FF] hover:bg-slate-50 min-h-[38px] flex-1 sm:flex-none"
              >
                <RefreshCw
                  className={cn('w-3.5 h-3.5', (intelLoading || isLoading) && 'animate-spin')}
                />
                <span>Yenile</span>
              </button>
              <WatchlistTour />
            </div>
          </div>
        </div>

        {/* 4 KPI RADAR CARDS (With Shimmer Skeleton + BIST 100 Relative Benchmark) */}
        <div
          id="finai-watchlist-kpi"
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4"
        >
          {showInitialSkeleton ? (
            [0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl p-4 h-[116px] bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-slate-800 animate-pulse flex flex-col justify-between"
              >
                <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-7 w-36 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-44 rounded bg-slate-100 dark:bg-slate-900" />
              </div>
            ))
          ) : (
            <>
              {/* Card 1: Total + Daily Pulse vs BIST 100 */}
              <div className="rounded-2xl p-4 bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-[#5B80FF]/30 shadow-lg flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#D6E4FF]/80 uppercase tracking-wider truncate">
                    {selectedGroupId === 'ALL'
                      ? 'Takip Nabzı (Tüm Favoriler)'
                      : `Liste: ${groupById.get(selectedGroupId)?.name || 'Özel'}`}
                  </span>
                  <Star className="w-4 h-4 text-amber-300 fill-amber-300 shrink-0" />
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-2xl font-semibold tabular-nums">
                    {kpi.totalCount}{' '}
                    <span className="text-xs font-normal text-[#D6E4FF]/75">BIST Hisse</span>
                  </div>
                  {kpi.avgDailyPct !== null && (
                    <span
                      className={cn(
                        'text-xs font-bold px-2 py-0.5 rounded-lg tabular-nums',
                        kpi.avgDailyPct >= 0
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                      )}
                    >
                      {kpi.avgDailyPct >= 0 ? '+' : ''}
                      {kpi.avgDailyPct.toFixed(2)}%
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#D6E4FF]/80 flex items-center justify-between gap-2 tabular-nums">
                  <span>
                    BIST 100:{' '}
                    {kpi.xu100Pct !== null
                      ? `${kpi.xu100Pct >= 0 ? '+' : ''}${kpi.xu100Pct.toFixed(2)}%`
                      : '—'}
                  </span>
                  {kpi.vsXu100Alpha !== null && (
                    <span
                      className={cn(
                        'font-semibold',
                        kpi.vsXu100Alpha >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      )}
                    >
                      {kpi.vsXu100Alpha >= 0
                        ? `Endeks +${kpi.vsXu100Alpha.toFixed(2)}%`
                        : `Endeks ${kpi.vsXu100Alpha.toFixed(2)}%`}
                    </span>
                  )}
                </div>
              </div>

              {/* Card 2: Buy Zone Radar */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('overview');
                  setOnlyBuyZone((prev) => !prev);
                }}
                className={cn(
                  'text-left rounded-2xl p-4 bg-white dark:bg-[#0B1228] border transition-all shadow-sm flex flex-col justify-between gap-2',
                  onlyBuyZone
                    ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'border-slate-200/80 dark:border-slate-800 hover:border-[#004BFA]/40'
                )}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Alım Bölgesi Radarı
                  </span>
                  <Target className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {kpi.inZoneCount}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    hedefte •{' '}
                    <strong className="text-amber-600 dark:text-amber-400">
                      {kpi.approachingCount}
                    </strong>{' '}
                    yaklaşıyor
                  </span>
                </div>
                <div className="text-[11px] text-[#004BFA] dark:text-[#5B80FF] font-medium">
                  {onlyBuyZone
                    ? 'Filtre aktif (tümünü görmek için tıkla)'
                    : 'Fırsatları filtrelemek için tıkla →'}
                </div>
              </button>

              {/* Card 3: Top Gainer & Loser */}
              <div className="rounded-2xl p-4 bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Günün En Hareketlileri
                  </span>
                  <TrendingUp className="w-4 h-4 text-[#004BFA]" />
                </div>
                {kpi.topGainer ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <Link
                        href={`/varlik/${kpi.topGainer.item.symbol}`}
                        className="font-bold text-[#040989] dark:text-white hover:text-[#004BFA] flex items-center gap-1.5"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                        {kpi.topGainer.item.symbol}
                      </Link>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {(kpi.topGainer.quote?.changePercent ?? 0) >= 0 ? '+' : ''}
                        {(kpi.topGainer.quote?.changePercent ?? 0).toFixed(2)}%
                      </span>
                    </div>
                    {kpi.topLoser && (
                      <div className="flex items-center justify-between text-xs">
                        <Link
                          href={`/varlik/${kpi.topLoser.item.symbol}`}
                          className="font-bold text-[#040989] dark:text-white hover:text-[#004BFA] flex items-center gap-1.5"
                        >
                          <TrendingDown className="w-3.5 h-3.5 text-rose-500" />
                          {kpi.topLoser.item.symbol}
                        </Link>
                        <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {(kpi.topLoser.quote?.changePercent ?? 0) >= 0 ? '+' : ''}
                          {(kpi.topLoser.quote?.changePercent ?? 0).toFixed(2)}%
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">Canlı veri için favori ekleyin</div>
                )}
              </div>

              {/* Card 4: Upcoming Calendar & KAP */}
              <button
                type="button"
                onClick={() => setActiveTab('calendar')}
                className="text-left rounded-2xl p-4 bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-slate-800 hover:border-[#004BFA]/40 transition-all shadow-sm flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Yaklaşan Takvim &amp; KAP
                  </span>
                  <Calendar className="w-4 h-4 text-purple-500" />
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-[#040989] dark:text-white tabular-nums">
                    {kpi.upcoming30d}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    olay (30g) • <strong>{scopedKapItems.length}</strong> KAP
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {scopedCalendarEvents[0]
                    ? `En yakın: ${scopedCalendarEvents[0].symbol} ${scopedCalendarEvents[0].typeLabel} (${
                        scopedCalendarEvents[0].isToday
                          ? 'Bugün'
                          : `${scopedCalendarEvents[0].daysUntil}g`
                      })`
                    : 'Yaklaşan bilanço/temettü takibi'}
                </div>
              </button>
            </>
          )}
        </div>

        {/* CUSTOM GROUPS (LISTS) BAR — Controls ALL 4 tabs consistently */}
        <div
          id="finai-watchlist-groups"
          className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          <button
            type="button"
            onClick={() => setSelectedGroupId('ALL')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition-all shrink-0 min-h-[38px]',
              selectedGroupId === 'ALL'
                ? 'bg-[#040989] text-white border-[#040989] shadow-xs dark:bg-[#004BFA] dark:border-[#5B80FF]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-[#0B1228] dark:text-slate-300 dark:border-slate-800'
            )}
          >
            <span>Tümü</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/15">
              {items.length}
            </span>
          </button>

          {groups.map((grp) => {
            const count = items.filter((i) => i.groupId === grp.id).length;
            const active = selectedGroupId === grp.id;
            return (
              <div key={grp.id} className="inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedGroupId(grp.id)}
                  className={cn(
                    'inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border whitespace-nowrap transition-all min-h-[38px]',
                    active
                      ? 'rounded-l-xl bg-[#040989] text-white border-[#040989] dark:bg-[#004BFA] dark:border-[#5B80FF]'
                      : 'rounded-xl bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-[#0B1228] dark:text-slate-200 dark:border-slate-800'
                  )}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: grp.color }}
                  />
                  <span>{grp.name}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/10 dark:bg-white/15">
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
                    className="px-2 py-2 rounded-r-xl bg-[#040989]/90 hover:bg-[#040989] text-white border border-l-0 border-[#040989] dark:bg-[#004BFA]/90 dark:border-[#5B80FF] min-h-[38px]"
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
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-dashed border-[#004BFA]/50 text-[#004BFA] dark:text-[#5B80FF] hover:bg-[#D6E4FF]/30 whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Yeni Liste</span>
          </button>

          {groups.length === 0 && (
            <button
              type="button"
              onClick={() => createTemplateGroups()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35 whitespace-nowrap shrink-0 min-h-[38px]"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Hazır Listeleri Kur</span>
            </button>
          )}
        </div>

        {/* MAIN 4-TAB INTELLIGENCE CONTAINER */}
        <div
          id="finai-watchlist-tabs"
          className="rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden"
        >
          {/* Tab Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'overview', label: 'İzleme Listesi', icon: Star, count: filteredRows.length },
                  { id: 'kap', label: 'Favori KAP', icon: FileText, count: scopedKapItems.length },
                  {
                    id: 'calendar',
                    label: 'Favori Takvimi',
                    icon: Calendar,
                    count: scopedCalendarEvents.length,
                  },
                  {
                    id: 'news',
                    label: 'Favori Haberleri',
                    icon: Newspaper,
                    count: scopedNewsItems.length,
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
                      'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all min-h-[40px] shrink-0',
                      active
                        ? 'bg-[#040989] text-white shadow-xs dark:bg-[#004BFA]'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'text-[10px] px-1.5 py-0.2 rounded-full',
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedGroupId !== 'ALL' && (
              <span className="text-[11px] font-medium text-slate-400">
                Tüm sekmeler <strong>{groupById.get(selectedGroupId)?.name}</strong> listesine göre süzülüyor
              </span>
            )}
          </div>

          {/* EMPTY STATE IF NO WATCHLIST ITEMS AT ALL */}
          {items.length === 0 && !isLoading ? (
            <div className="p-8 sm:p-12 text-center max-w-lg mx-auto space-y-4">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-[#D6E4FF]/50 dark:bg-[#004BFA]/15 border border-[#004BFA]/20 flex items-center justify-center">
                <Star className="w-8 h-8 text-[#004BFA]" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-[#040989] dark:text-white">
                  Henüz Takibe Aldığınız Hisse Yok
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Portföyünüzde olmayan ancak fırsat kolladığınız BIST hisselerini yukarıdaki arama kutusundan veya{' '}
                  <Link href="/varlik" className="text-[#004BFA] font-semibold hover:underline">
                    Hisseler
                  </Link>{' '}
                  sayfasındaki yıldız ikonundan tek tıkla ekleyin.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {groups.length === 0 && (
                  <button
                    type="button"
                    onClick={() => createTemplateGroups()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-semibold min-h-[42px]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Hazır Listeleri Kur
                  </button>
                )}
                <Link
                  href="/varlik"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#040989] text-white text-xs font-semibold shadow-sm min-h-[42px]"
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
                <div className="p-3 sm:p-5 space-y-4">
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

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {(['ALL', 'high', 'medium', 'low'] as const).map((p) => {
                            const active = priorityFilter === p;
                            const label =
                              p === 'ALL' ? 'Tüm Öncelikler' : WATCHLIST_PRIORITY_META[p].label;
                            return (
                              <button
                                key={p}
                                type="button"
                                onClick={() => setPriorityFilter(p)}
                                className={cn(
                                  'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors min-h-[34px]',
                                  active
                                    ? 'bg-[#040989] text-white border-[#040989] dark:bg-[#004BFA]'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-900/70 dark:text-slate-300 dark:border-slate-700'
                                )}
                              >
                                {label}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => setOnlyBuyZone((prev) => !prev)}
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors min-h-[34px]',
                              onlyBuyZone
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-emerald-50/70 text-emerald-700 border-emerald-200 hover:bg-emerald-100/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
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
                          className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-[#040989] dark:text-white focus:outline-none w-full sm:w-auto"
                        >
                          <option value="priority">Sırala: Öncelik</option>
                          <option value="custom">Sırala: Özel Sıram (↑↓)</option>
                          <option value="target_distance">Sırala: Hedefe En Yakın</option>
                          <option value="daily_desc">Sırala: Günlük Değişim</option>
                          <option value="added_perf_desc">Sırala: Takip Performansı</option>
                          <option value="pe_asc">Sırala: En Düşük F/K</option>
                          <option value="newest">Sırala: En Yeni Eklenen</option>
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
                    <div className="py-10 text-center space-y-2">
                      <p className="text-xs text-slate-500">
                        Seçili filtrelere uyan favori hisse bulunamadı.
                      </p>
                      {(listSearchQuery || selectedTagFilter || onlyBuyZone || priorityFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setListSearchQuery('');
                            setSelectedTagFilter(null);
                            setOnlyBuyZone(false);
                            setPriorityFilter('ALL');
                          }}
                          className="text-xs font-semibold text-[#004BFA] hover:underline"
                        >
                          Filtreleri Sıfırla
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* DESKTOP TABLE (>700px) */}
                      <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full border-collapse min-w-[980px]">
                          <thead>
                            <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              <th className="py-3 px-2.5 text-left w-16" title="VS Seçimi / Sıra">
                                VS
                              </th>
                              <th className="py-3 px-3 text-left">Hisse &amp; Portföy Uyumu</th>
                              <th className="py-3 px-3 text-right">Canlı &amp; Takip %</th>
                              <th className="py-3 px-3 text-left">Hedef Alım Bölgesi</th>
                              <th className="py-3 px-3 text-left">52H Konum &amp; F/K</th>
                              <th className="py-3 px-3 text-left">Tez &amp; Not</th>
                              <th className="py-3 px-3 text-right">Aksiyonlar</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                            {filteredRows.map((row, rowIdx) => {
                              const {
                                item,
                                quote,
                                livePrice,
                                buyZone,
                                addedPerf,
                                range52w,
                                fit,
                                nextEvent,
                                group,
                                daysTrackedLabel,
                                sectorPeDiscountPct,
                              } = row;
                              const isChecked = compareSymbols.includes(item.symbol);
                              const isConfirmingDel = confirmDeleteSymbol === item.symbol;
                              const prioMeta = WATCHLIST_PRIORITY_META[item.priority];
                              const dailyPct = quote?.changePercent ?? null;

                              return (
                                <tr
                                  key={item.id}
                                  className={cn(
                                    'transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/35',
                                    (buyZone.status === 'in_zone' ||
                                      buyZone.status === 'below_zone') &&
                                      'bg-emerald-50/35 dark:bg-emerald-500/[0.06]'
                                  )}
                                >
                                  {/* VS Checkbox + Custom Reorder arrows */}
                                  <td className="py-3.5 px-2.5 align-top">
                                    <div className="flex items-center gap-1 mt-1">
                                      <button
                                        type="button"
                                        onClick={() => toggleCompareSymbol(item.symbol)}
                                        aria-pressed={isChecked}
                                        title="Kafa kafaya (VS) karşılaştırma için seç"
                                        className={cn(
                                          'w-6 h-6 rounded-lg border flex items-center justify-center transition-all shrink-0',
                                          isChecked
                                            ? 'bg-[#004BFA] border-[#004BFA] text-white'
                                            : 'border-slate-300 dark:border-slate-700 hover:border-[#004BFA]'
                                        )}
                                      >
                                        {isChecked && <Check className="w-3.5 h-3.5" />}
                                      </button>
                                      {sortMode === 'custom' && (
                                        <div className="flex flex-col">
                                          <button
                                            type="button"
                                            disabled={rowIdx === 0}
                                            onClick={() => handleMoveRow(rowIdx, 'up')}
                                            aria-label="Yukarı taşı"
                                            className="p-0.5 text-slate-400 hover:text-[#040989] disabled:opacity-25"
                                          >
                                            <ArrowUp className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={rowIdx === filteredRows.length - 1}
                                            onClick={() => handleMoveRow(rowIdx, 'down')}
                                            aria-label="Aşağı taşı"
                                            className="p-0.5 text-slate-400 hover:text-[#040989] disabled:opacity-25"
                                          >
                                            <ArrowDown className="w-3 h-3" />
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </td>

                                  {/* Symbol, Name, Group, Priority, Portfolio Fit, Calendar Countdown */}
                                  <td className="py-3.5 px-3 align-top">
                                    <div className="flex items-start gap-2.5">
                                      <StockLogo
                                        symbol={item.symbol}
                                        className="w-9 h-9 ring-1 ring-slate-200 dark:ring-slate-700 shrink-0 mt-0.5"
                                      />
                                      <div className="min-w-0 space-y-1">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <Link
                                            href={`/varlik/${item.symbol}`}
                                            className="text-sm font-bold text-[#040989] dark:text-white hover:text-[#004BFA] transition-colors"
                                          >
                                            {item.symbol}
                                          </Link>
                                          <span
                                            className={cn(
                                              'text-[10px] font-semibold px-1.5 py-0.5 rounded-md border',
                                              prioMeta.badgeClass
                                            )}
                                          >
                                            {prioMeta.shortLabel}
                                          </span>
                                          {group && (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                                              <span
                                                className="w-1.5 h-1.5 rounded-full"
                                                style={{ backgroundColor: group.color }}
                                              />
                                              {group.name}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[220px]">
                                          {quote?.name || item.displayName || item.symbol}
                                        </div>
                                        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                          <span
                                            title={fit.detail}
                                            className={cn(
                                              'text-[10px] font-semibold px-1.5 py-0.5 rounded-md border cursor-help',
                                              fit.status === 'diversifies'
                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                                                : fit.status === 'concentrated'
                                                ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                                                : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700'
                                            )}
                                          >
                                            {fit.label}
                                          </span>
                                          {nextEvent && (
                                            <span
                                              title={`${nextEvent.title} (${nextEvent.dateStr})`}
                                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30"
                                            >
                                              {nextEvent.type === 'DIVIDEND' ? (
                                                <Coins className="w-2.5 h-2.5" />
                                              ) : (
                                                <Building2 className="w-2.5 h-2.5" />
                                              )}
                                              {nextEvent.typeLabel}:{' '}
                                              {nextEvent.isToday ? 'Bugün' : `${nextEvent.daysUntil}g`}
                                            </span>
                                          )}
                                          <span className="text-[10px] text-slate-400">
                                            {daysTrackedLabel}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Live Price, Daily %, Added-Since % + Entry Price */}
                                  <td className="py-3.5 px-3 text-right align-top whitespace-nowrap">
                                    <div className="text-sm font-bold text-[#040989] dark:text-white tabular-nums">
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
                                          'text-[10px] font-medium tabular-nums mt-0.5',
                                          addedPerf >= 0 ? 'text-emerald-600/80' : 'text-rose-500/80'
                                        )}
                                      >
                                        Takipten: {addedPerf >= 0 ? '+' : ''}
                                        {addedPerf.toFixed(1)}% ({formatTry(item.addedPrice)})
                                      </div>
                                    )}
                                  </td>

                                  {/* Target Buy Zone Radar */}
                                  <td className="py-3.5 px-3 align-top min-w-[165px]">
                                    {item.targetBuyPrice ? (
                                      <div className="space-y-1.5">
                                        <span
                                          className={cn(
                                            'inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border',
                                            buyZone.badgeClass
                                          )}
                                        >
                                          {buyZone.label}
                                        </span>
                                        <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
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
                                        className="text-[11px] font-semibold text-[#004BFA] hover:underline"
                                      >
                                        + Hedef fiyat belirle
                                      </button>
                                    )}
                                  </td>

                                  {/* 52W Position Bar + P/E & Sector Discount */}
                                  <td className="py-3.5 px-3 align-top min-w-[160px]">
                                    <div className="space-y-2">
                                      {range52w ? (
                                        <div className="space-y-1">
                                          <div className="flex justify-between text-[10px] text-slate-500 tabular-nums">
                                            <span>{formatTry(quote?.low52w, 0)}</span>
                                            <span className="font-semibold text-[#040989] dark:text-[#D6E4FF]">
                                              %{range52w.positionPct.toFixed(0)}
                                            </span>
                                            <span>{formatTry(quote?.high52w, 0)}</span>
                                          </div>
                                          <div className="relative h-1.5 rounded-full bg-slate-200 dark:bg-slate-800">
                                            <div
                                              className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#004BFA] ring-2 ring-white dark:ring-[#0B1228]"
                                              style={{ left: `calc(${range52w.positionPct}% - 5px)` }}
                                            />
                                          </div>
                                        </div>
                                      ) : (
                                        <span className="text-[11px] text-slate-400">52H veri yok</span>
                                      )}

                                      <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                                        <span className="font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                                          F/K: {quote?.pe && quote.pe > 0 ? `${quote.pe.toFixed(1)}x` : '—'}
                                        </span>
                                        {sectorPeDiscountPct !== null && (
                                          <span
                                            title={`Sektör ortalama F/K: ${quote?.sectorAvgPe?.toFixed(1)}x`}
                                            className={cn(
                                              'text-[10px] font-semibold px-1.5 py-0.2 rounded-md',
                                              sectorPeDiscountPct <= -8
                                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                                                : sectorPeDiscountPct >= 15
                                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                                                : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                            )}
                                          >
                                            {sectorPeDiscountPct <= 0
                                              ? `%${Math.abs(sectorPeDiscountPct).toFixed(0)} isk.`
                                              : `+%${sectorPeDiscountPct.toFixed(0)} prim`}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </td>

                                  {/* Thesis Tags (clickable filter!) & Note */}
                                  <td className="py-3.5 px-3 align-top max-w-[200px]">
                                    <div className="space-y-1">
                                      {item.thesisTags.length > 0 && (
                                        <div className="flex flex-wrap gap-1">
                                          {item.thesisTags.slice(0, 2).map((tag) => (
                                            <button
                                              key={tag}
                                              type="button"
                                              onClick={() =>
                                                setSelectedTagFilter((prev) =>
                                                  prev === tag ? null : tag
                                                )
                                              }
                                              className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-[#D6E4FF]/50 hover:bg-[#004BFA] text-[#040989] hover:text-white dark:bg-[#004BFA]/20 dark:text-[#D6E4FF] transition-colors"
                                            >
                                              {tag}
                                            </button>
                                          ))}
                                          {item.thesisTags.length > 2 && (
                                            <span className="text-[10px] text-slate-400">
                                              +{item.thesisTags.length - 2}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                      {item.note ? (
                                        <p
                                          className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2"
                                          title={item.note}
                                        >
                                          {item.note}
                                        </p>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setEditingItem(item)}
                                          className="text-[11px] text-slate-400 hover:text-[#004BFA]"
                                        >
                                          Not ekle...
                                        </button>
                                      )}
                                    </div>
                                  </td>

                                  {/* Actions (Safe 2-step delete for items with strategy/note) */}
                                  <td className="py-3.5 px-3 align-top text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setBuyingItem(item)}
                                        title="Portföye Al"
                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors"
                                      >
                                        <Briefcase className="w-3 h-3" />
                                        <span>Al</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setEditingItem(item)}
                                        title="Hedef, Liste ve Not Düzenle"
                                        aria-label={`${item.symbol} düzenle`}
                                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center text-slate-600 dark:text-slate-300"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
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
                                          'h-8 rounded-lg border inline-flex items-center justify-center transition-all',
                                          isConfirmingDel
                                            ? 'px-2 bg-rose-600 text-white border-rose-600 text-[10px] font-bold'
                                            : 'w-8 border-slate-200 dark:border-slate-700 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-500/15 text-slate-400'
                                        )}
                                      >
                                        {isConfirmingDel ? 'Sil?' : <Trash2 className="w-3.5 h-3.5" />}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* MOBILE SINGLE-COLUMN CARDS (0px – 700px, zero horizontal overflow) */}
                      <div className="sm:hidden space-y-3">
                        {filteredRows.map((row, rowIdx) => {
                          const {
                            item,
                            quote,
                            livePrice,
                            buyZone,
                            addedPerf,
                            range52w,
                            fit,
                            nextEvent,
                            group,
                            daysTrackedLabel,
                          } = row;
                          const isChecked = compareSymbols.includes(item.symbol);
                          const isConfirmingDel = confirmDeleteSymbol === item.symbol;
                          const isFitExpanded = expandedFitSymbol === item.symbol;
                          const prioMeta = WATCHLIST_PRIORITY_META[item.priority];
                          const dailyPct = quote?.changePercent ?? null;

                          return (
                            <div
                              key={item.id}
                              className={cn(
                                'rounded-2xl p-3.5 border space-y-3 transition-all',
                                buyZone.status === 'in_zone' || buyZone.status === 'below_zone'
                                  ? 'bg-emerald-50/40 dark:bg-emerald-500/[0.07] border-emerald-300/80 dark:border-emerald-500/35'
                                  : 'bg-slate-50/60 dark:bg-[#02041A]/60 border-slate-200/80 dark:border-slate-800'
                              )}
                            >
                              {/* Top Row */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <StockLogo symbol={item.symbol} className="w-10 h-10 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <Link
                                        href={`/varlik/${item.symbol}`}
                                        className="text-base font-bold text-[#040989] dark:text-white"
                                      >
                                        {item.symbol}
                                      </Link>
                                      <span
                                        className={cn(
                                          'text-[10px] font-semibold px-1.5 py-0.5 rounded-md border',
                                          prioMeta.badgeClass
                                        )}
                                      >
                                        {prioMeta.shortLabel}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 truncate max-w-[165px]">
                                      {quote?.name || item.displayName || item.symbol}
                                    </p>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="text-base font-bold text-[#040989] dark:text-white tabular-nums">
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

                              {/* Tracked duration + Entry Price + Added-Since % (Always visible on touch devices!) */}
                              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 bg-white/75 dark:bg-slate-900/60 px-2.5 py-1.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
                                <span>
                                  {daysTrackedLabel}
                                  {item.addedPrice ? ` • Giriş: ${formatTry(item.addedPrice)}` : ''}
                                </span>
                                {addedPerf !== null && (
                                  <span
                                    className={cn(
                                      'font-bold tabular-nums shrink-0',
                                      addedPerf >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                    )}
                                  >
                                    {addedPerf >= 0 ? '+' : ''}
                                    {addedPerf.toFixed(1)}%
                                  </span>
                                )}
                              </div>

                              {/* Insight Pills (Tappable Portfolio Fit reveals full explanation on mobile!) */}
                              <div className="flex flex-wrap gap-1.5">
                                {group && (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{ backgroundColor: group.color }}
                                    />
                                    {group.name}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedFitSymbol((prev) =>
                                      prev === item.symbol ? null : item.symbol
                                    )
                                  }
                                  className={cn(
                                    'text-[10px] font-semibold px-2 py-0.5 rounded-md border',
                                    fit.status === 'diversifies'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300'
                                      : fit.status === 'concentrated'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300'
                                      : 'bg-white text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
                                  )}
                                >
                                  {fit.label} ⓘ
                                </button>
                                {nextEvent && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/15 dark:text-purple-300">
                                    {nextEvent.typeLabel}:{' '}
                                    {nextEvent.isToday ? 'Bugün' : `${nextEvent.daysUntil}g`}
                                  </span>
                                )}
                              </div>

                              {isFitExpanded && (
                                <div className="text-[11px] text-[#040989] dark:text-[#D6E4FF] bg-[#D6E4FF]/35 dark:bg-[#004BFA]/15 px-3 py-2 rounded-xl border border-[#004BFA]/20">
                                  {fit.detail}
                                </div>
                              )}

                              {/* Target Buy Zone + 52W Bar with exact Dip/Zirve TL values */}
                              <div className="grid grid-cols-2 gap-3 pt-0.5">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-semibold text-slate-500">
                                    Hedef Alım
                                  </div>
                                  {item.targetBuyPrice ? (
                                    <>
                                      <span
                                        className={cn(
                                          'inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border',
                                          buyZone.badgeClass
                                        )}
                                      >
                                        {buyZone.label}
                                      </span>
                                      <div className="text-[11px] font-semibold tabular-nums">
                                        {item.targetBuyLow
                                          ? `${formatTry(item.targetBuyLow)}–${formatTry(
                                              item.targetBuyPrice
                                            )}`
                                          : formatTry(item.targetBuyPrice)}
                                      </div>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setEditingItem(item)}
                                      className="text-[11px] font-semibold text-[#004BFA]"
                                    >
                                      + Hedef ekle
                                    </button>
                                  )}
                                </div>

                                <div className="space-y-1">
                                  <div className="flex justify-between text-[10px] text-slate-500">
                                    <span>52H Konum</span>
                                    <span className="font-semibold">
                                      F/K:{' '}
                                      {quote?.pe && quote.pe > 0 ? `${quote.pe.toFixed(1)}x` : '—'}
                                    </span>
                                  </div>
                                  {range52w ? (
                                    <div className="pt-1">
                                      <div className="relative h-1.5 rounded-full bg-slate-200 dark:bg-slate-800">
                                        <div
                                          className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#004BFA]"
                                          style={{ left: `calc(${range52w.positionPct}% - 5px)` }}
                                        />
                                      </div>
                                      <div className="flex justify-between text-[9px] text-slate-500 mt-1 tabular-nums">
                                        <span>{formatTry(quote?.low52w, 0)}</span>
                                        <span className="font-semibold">
                                          %{range52w.positionPct.toFixed(0)}
                                        </span>
                                        <span>{formatTry(quote?.high52w, 0)}</span>
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-[11px] text-slate-400">—</span>
                                  )}
                                </div>
                              </div>

                              {item.note && (
                                <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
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

                              {/* Touch-Friendly Mobile Actions (>=44px) */}
                              <div className="grid grid-cols-4 gap-1.5 pt-1">
                                <button
                                  type="button"
                                  onClick={() => toggleCompareSymbol(item.symbol)}
                                  className={cn(
                                    'min-h-[44px] rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1',
                                    isChecked
                                      ? 'bg-[#004BFA] text-white border-[#004BFA]'
                                      : 'bg-white dark:bg-[#0B1228] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                                  )}
                                >
                                  <Scale className="w-3.5 h-3.5" />
                                  <span>VS</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingItem(item)}
                                  className="min-h-[44px] rounded-xl text-[11px] font-semibold bg-white dark:bg-[#0B1228] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Düzenle</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setBuyingItem(item)}
                                  className="min-h-[44px] rounded-xl text-[11px] font-semibold bg-emerald-600 text-white flex items-center justify-center gap-1"
                                >
                                  <Briefcase className="w-3.5 h-3.5" />
                                  <span>Al</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSafeRemove(item)}
                                  aria-label={`${item.symbol} çıkar`}
                                  className={cn(
                                    'min-h-[44px] rounded-xl text-[11px] font-semibold border flex items-center justify-center',
                                    isConfirmingDel
                                      ? 'bg-rose-600 text-white border-rose-600'
                                      : 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                                  )}
                                >
                                  {isConfirmingDel ? 'Sil?' : <Trash2 className="w-4 h-4" />}
                                </button>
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
              {/* TAB 2: FAVORİ KAP AKIŞI (Group-scoped + Inline Detail Modal!)       */}
              {/* =================================================================== */}
              {activeTab === 'kap' && (
                <div className="p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      <button
                        type="button"
                        onClick={() => setKapSymbolFilter('ALL')}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap',
                          kapSymbolFilter === 'ALL'
                            ? 'bg-[#040989] text-white border-[#040989]'
                            : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                        )}
                      >
                        Tümü ({scopedKapItems.length})
                      </button>
                      {activeGroupItems.map((it) => (
                        <button
                          key={it.symbol}
                          type="button"
                          onClick={() => setKapSymbolFilter(it.symbol)}
                          className={cn(
                            'px-2.5 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap',
                            kapSymbolFilter === it.symbol
                              ? 'bg-[#004BFA] text-white border-[#004BFA]'
                              : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                          )}
                        >
                          {it.symbol}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setOnlyMaterialKap((prev) => !prev)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-semibold border',
                        onlyMaterialKap
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
                      )}
                    >
                      Sadece Önemli Bildirimler
                    </button>
                  </div>

                  {filteredKapItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      Seçili listedeki favori hisseleriniz için eşleşen güncel KAP bildirimi bulunamadı.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredKapItems.map((kap) => (
                        <div
                          key={kap.id}
                          className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              {kap.symbols.slice(0, 3).map((sym) => (
                                <Link
                                  key={sym}
                                  href={`/varlik/${sym}`}
                                  className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#D6E4FF]/65 text-[#040989] dark:bg-[#004BFA]/25 dark:text-[#D6E4FF]"
                                >
                                  {sym}
                                </Link>
                              ))}
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {kap.category}
                              </span>
                              {kap.isMaterial && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                                  Önemli
                                </span>
                              )}
                              <span className="text-[11px] text-slate-400">{kap.dateTr}</span>
                            </div>
                            <h4 className="text-sm font-semibold text-[#040989] dark:text-white leading-snug">
                              {kap.header}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {kap.companyTitle}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedKapItem(kap)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-[#040989] text-[#040989] hover:text-white dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-[#004BFA] text-xs font-semibold shrink-0 self-start sm:self-center transition-colors min-h-[38px]"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Hızlı Oku</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* =================================================================== */}
              {/* TAB 3: FAVORİ TAKVİMİ (Group-scoped)                                */}
              {/* =================================================================== */}
              {activeTab === 'calendar' && (
                <div className="p-4 sm:p-6">
                  {scopedCalendarEvents.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      Seçili listedeki favori hisseleriniz için açıklanmış yaklaşan bilanço veya temettü tarihi bulunmuyor.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {scopedCalendarEvents.map((ev) => (
                        <Link
                          key={ev.id}
                          href={
                            ev.type === 'DIVIDEND'
                              ? `/varlik/${ev.symbol}/temettu`
                              : `/varlik/${ev.symbol}/bilanco`
                          }
                          className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-[#004BFA]/45 bg-slate-50/50 dark:bg-[#02041A]/50 flex items-center justify-between gap-3 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <StockLogo symbol={ev.symbol} className="w-10 h-10 shrink-0" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-sm font-bold text-[#040989] dark:text-white">
                                  {ev.symbol}
                                </span>
                                <span
                                  className={cn(
                                    'text-[10px] font-semibold px-2 py-0.5 rounded-full',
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
                                'inline-block text-xs font-bold px-2.5 py-1 rounded-xl',
                                ev.isToday
                                  ? 'bg-emerald-600 text-white'
                                  : ev.daysUntil <= 7
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                                  : 'bg-[#D6E4FF]/60 text-[#040989] dark:bg-[#004BFA]/20 dark:text-[#D6E4FF]'
                              )}
                            >
                              {ev.isToday ? 'Bugün' : `${ev.daysUntil} gün`}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* =================================================================== */}
              {/* TAB 4: FAVORİ HABERLERİ (Group-scoped + Per-Stock Fallback!)        */}
              {/* =================================================================== */}
              {activeTab === 'news' && (
                <div className="p-4 sm:p-6">
                  {scopedNewsItems.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-500">
                      Seçili listedeki favori hisselerinize ait güncel haber bulunamadı.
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

      {/* STICKY BOTTOM FLOATING VS DOCK (Always reachable on mobile & desktop!) */}
      {compareSymbols.length > 0 && (
        <div className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-6 sm:w-auto z-[60]">
          <div className="flex items-center justify-between sm:justify-start gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#02041A] via-[#040989] to-[#02041A] text-white border border-[#5B80FF]/50 shadow-2xl">
            <div className="flex items-center gap-2 min-w-0">
              <Scale className="w-4 h-4 text-[#D6E4FF] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">
                  {compareSymbols.join(' vs ')}
                </div>
                <div className="text-[10px] text-[#D6E4FF]/80">
                  {compareSymbols.length < 2
                    ? 'Karşılaştırmak için en az 1 hisse daha seç'
                    : `${compareSymbols.length}/3 hisse hazır`}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={compareSymbols.length < 2}
                onClick={() => setIsCompareOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white text-[#040989] hover:bg-[#D6E4FF] text-xs font-bold transition-colors disabled:opacity-40 min-h-[38px]"
              >
                Karşılaştır
              </button>
              <button
                type="button"
                onClick={() => setCompareSymbols([])}
                aria-label="Seçimi temizle"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <WatchlistCompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        candidates={compareCandidates}
        onBuyClick={(cand) => setBuyingItem(cand.item)}
      />

      <WatchlistEditModal
        isOpen={Boolean(editingItem)}
        item={editingItem}
        currentPrice={
          editingItem
            ? quotes[editingItem.symbol]?.price ?? prices[editingItem.symbol] ?? null
            : null
        }
        groups={groups}
        onClose={() => setEditingItem(null)}
        onSave={async (id, updates) => {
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
          await createGroup(name, color);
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

      <WatchlistKapDetailModal
        kapItem={selectedKapItem}
        onClose={() => setSelectedKapItem(null)}
      />
    </div>
  );
}
