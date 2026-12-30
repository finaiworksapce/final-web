'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/components/providers/UserProvider';
import { useToast } from '@/components/providers/ToastProvider';
import {
  normalizeBistSymbol,
  type FavoriteCalendarEvent,
  type WatchlistGroup,
  type WatchlistItem,
  type WatchlistPriority,
} from '@/types/watchlist';

interface AddFavoriteInput {
  symbol: string;
  displayName?: string | null;
  addedPrice?: number | null;
  groupId?: string | null;
  targetBuyPrice?: number | null;
  targetBuyLow?: number | null;
  priority?: WatchlistPriority;
  thesisTags?: string[];
  note?: string | null;
}

interface UpdateFavoriteInput {
  groupId?: string | null;
  targetBuyPrice?: number | null;
  targetBuyLow?: number | null;
  priority?: WatchlistPriority;
  thesisTags?: string[];
  note?: string | null;
  sortOrder?: number;
}

interface WatchlistContextType {
  items: WatchlistItem[];
  groups: WatchlistGroup[];
  isLoading: boolean;
  isLoaded: boolean;
  migrationRequired: boolean;
  watchlistSymbolSet: Set<string>;
  portfolioSymbolSet: Set<string>;
  isFavorited: (symbol: string) => boolean;
  isInPortfolio: (symbol: string) => boolean;
  getItem: (symbol: string) => WatchlistItem | undefined;
  addFavorite: (input: AddFavoriteInput) => Promise<WatchlistItem | null>;
  removeFavorite: (symbol: string) => Promise<boolean>;
  toggleFavorite: (symbol: string, opts?: Omit<AddFavoriteInput, 'symbol'>) => Promise<boolean>;
  updateFavorite: (symbolOrId: string, updates: UpdateFavoriteInput) => Promise<WatchlistItem | null>;
  createGroup: (name: string, color?: string) => Promise<WatchlistGroup | null>;
  createTemplateGroups: () => Promise<WatchlistGroup[]>;
  updateGroup: (id: string, updates: { name?: string; color?: string }) => Promise<WatchlistGroup | null>;
  deleteGroup: (id: string) => Promise<boolean>;
  calendarFavorites: FavoriteCalendarEvent[];
  isCalendarEventFavorited: (eventKey: string) => boolean;
  toggleCalendarFavorite: (event: Omit<FavoriteCalendarEvent, 'createdAt'>) => Promise<boolean>;
  removeCalendarFavorite: (eventKey: string) => Promise<boolean>;
  refreshWatchlist: (opts?: {
    silent?: boolean;
    accessTokenOverride?: string;
    userIdOverride?: string;
  }) => Promise<void>;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

async function getAuthHeaders(): Promise<Record<string, string> | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return null;
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, myAssets = [], prices = {} } = useUser();
  const { addToast } = useToast();

  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [groups, setGroups] = useState<WatchlistGroup[]>([]);
  const [calendarFavorites, setCalendarFavorites] = useState<FavoriteCalendarEvent[]>([]);
  const [serverPortfolioSymbols, setServerPortfolioSymbols] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [migrationRequired, setMigrationRequired] = useState(false);

  const lastLoadedUserIdRef = useRef<string | null>(null);
  const lastRefreshMsRef = useRef<number>(0);
  const inFlightRefreshRef = useRef<boolean>(false);
  const authRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reactive portfolio symbol set combining client myAssets + server response
  const portfolioSymbolSet = useMemo(() => {
    const set = new Set<string>();
    for (const sym of serverPortfolioSymbols) {
      const clean = normalizeBistSymbol(sym);
      if (clean) set.add(clean);
    }
    for (const asset of myAssets || []) {
      const qty = Number(asset.quantity) || 0;
      const clean = normalizeBistSymbol(asset.symbol || '');
      if (
        qty > 0 &&
        asset.type !== 'CASH' &&
        clean &&
        clean !== 'NAKİT' &&
        clean !== 'TRY_CASH'
      ) {
        set.add(clean);
      }
    }
    return set;
  }, [myAssets, serverPortfolioSymbols]);

  // Keep client watchlist immediately consistent whenever a stock enters the portfolio
  useEffect(() => {
    if (portfolioSymbolSet.size === 0) return;
    setItems((prev) => {
      const filtered = prev.filter((item) => !portfolioSymbolSet.has(item.symbol));
      return filtered.length === prev.length ? prev : filtered;
    });
  }, [portfolioSymbolSet]);

  const watchlistSymbolSet = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      set.add(item.symbol);
    }
    return set;
  }, [items]);

  const calendarFavoriteKeySet = useMemo(() => {
    const set = new Set<string>();
    for (const ev of calendarFavorites) set.add(ev.eventKey);
    return set;
  }, [calendarFavorites]);

  const persistCalendarCache = useCallback((uid: string, nextEvents: FavoriteCalendarEvent[]) => {
    if (typeof window === 'undefined') return;
    try {
      sessionStorage.setItem(
        `finai_calendar_favs_${uid}`,
        JSON.stringify({ events: nextEvents, ts: Date.now() })
      );
    } catch {
      // ignore storage quota
    }
  }, []);

  const persistSessionCache = useCallback(
    (uid: string, nextItems: WatchlistItem[], nextGroups: WatchlistGroup[]) => {
      if (typeof window === 'undefined') return;
      try {
        sessionStorage.setItem(
          `finai_watchlist_${uid}`,
          JSON.stringify({ items: nextItems, groups: nextGroups, ts: Date.now() })
        );
      } catch {
        // ignore storage quota
      }
    },
    []
  );

  const refreshWatchlist = useCallback(
    async (opts?: { silent?: boolean; accessTokenOverride?: string; userIdOverride?: string }) => {
      const targetUserId = opts?.userIdOverride || (isAuthenticated ? user?.id : null);
      if (!targetUserId) {
        setItems([]);
        setGroups([]);
        setCalendarFavorites([]);
        setServerPortfolioSymbols([]);
        setIsLoaded(true);
        return;
      }

      if (inFlightRefreshRef.current) return;

      const headers = opts?.accessTokenOverride
        ? {
            Authorization: `Bearer ${opts.accessTokenOverride}`,
            'Content-Type': 'application/json',
          }
        : await getAuthHeaders();

      if (!headers) {
        // Giriş anında token henüz oturmadıysa kilitleme; 450ms sonra bir kez daha dene
        if (!authRetryTimerRef.current) {
          authRetryTimerRef.current = setTimeout(() => {
            authRetryTimerRef.current = null;
            void refreshWatchlist({ silent: true, userIdOverride: targetUserId });
          }, 450);
        }
        setIsLoaded(true);
        return;
      }

      inFlightRefreshRef.current = true;
      if (!opts?.silent) {
        setIsLoading(true);
      }

      try {
        const [res, calRes] = await Promise.all([
          fetch('/api/watchlist', {
            method: 'GET',
            headers,
            cache: 'no-store',
          }),
          fetch('/api/watchlist/calendar', {
            method: 'GET',
            headers,
            cache: 'no-store',
          }).catch(() => null),
        ]);
        const json = await res.json();
        if (json?.success) {
          const nextItems: WatchlistItem[] = Array.isArray(json.items) ? json.items : [];
          const nextGroups: WatchlistGroup[] = Array.isArray(json.groups) ? json.groups : [];
          const nextPortfolioSyms: string[] = Array.isArray(json.portfolioSymbols)
            ? json.portfolioSymbols
            : [];

          lastLoadedUserIdRef.current = targetUserId;
          lastRefreshMsRef.current = Date.now();
          setItems(nextItems);
          setGroups(nextGroups);
          setServerPortfolioSymbols(nextPortfolioSyms);
          setMigrationRequired(Boolean(json.migrationRequired));
          persistSessionCache(targetUserId, nextItems, nextGroups);
        }
        if (calRes && calRes.ok) {
          const calJson = (await calRes.json().catch(() => null)) as any;
          if (calJson?.success && Array.isArray(calJson.events)) {
            setCalendarFavorites(calJson.events);
            persistCalendarCache(targetUserId, calJson.events);
          }
        }
      } catch (err) {
        console.error('[WatchlistProvider] Fetch error:', err);
      } finally {
        inFlightRefreshRef.current = false;
        if (!opts?.silent) {
          setIsLoading(false);
        }
        setIsLoaded(true);
      }
    },
    [isAuthenticated, user?.id, persistSessionCache, persistCalendarCache]
  );

  // Hydrate from sessionStorage + fetch fresh on user auth change
  useEffect(() => {
    if (authRetryTimerRef.current) {
      clearTimeout(authRetryTimerRef.current);
      authRetryTimerRef.current = null;
    }

    if (!isAuthenticated || !user?.id) {
      lastLoadedUserIdRef.current = null;
      lastRefreshMsRef.current = 0;
      setItems([]);
      setGroups([]);
      setCalendarFavorites([]);
      setServerPortfolioSymbols([]);
      setIsLoaded(true);
      return;
    }

    if (lastLoadedUserIdRef.current !== user.id) {
      let hydratedFromCache = false;
      if (typeof window !== 'undefined') {
        try {
          const cached = sessionStorage.getItem(`finai_watchlist_${user.id}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed?.items)) {
              setItems(parsed.items);
              hydratedFromCache = true;
            }
            if (Array.isArray(parsed?.groups)) setGroups(parsed.groups);
          }
          const calCached = sessionStorage.getItem(`finai_calendar_favs_${user.id}`);
          if (calCached) {
            const parsedCal = JSON.parse(calCached);
            if (Array.isArray(parsedCal?.events)) setCalendarFavorites(parsedCal.events);
          }
        } catch {
          // ignore
        }
      }
      void refreshWatchlist({ silent: hydratedFromCache });
    }
  }, [isAuthenticated, user?.id, refreshWatchlist]);

  // Auth event listener: yeni cihaz girişinde token hazır olur olmaz bulutla eşitle
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') &&
        session?.access_token &&
        session?.user?.id
      ) {
        if (lastLoadedUserIdRef.current !== session.user.id || Date.now() - lastRefreshMsRef.current >= 5000) {
          void refreshWatchlist({
            silent: lastLoadedUserIdRef.current === session.user.id,
            accessTokenOverride: session.access_token,
            userIdOverride: session.user.id,
          });
        }
      }
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [refreshWatchlist]);

  // Cihazlar arası (PC ↔ Tablet ↔ Mobil) otomatik arka plan senkronizasyonu:
  // Sekmeye geri dönüldüğünde, pencere odaklandığında veya ağ tekrar bağlandığında sessizce yenile
  useEffect(() => {
    if (!isAuthenticated || !user?.id || typeof window === 'undefined') return;

    const syncIfStale = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (Date.now() - lastRefreshMsRef.current < 5000) return;
      void refreshWatchlist({ silent: true });
    };

    window.addEventListener('focus', syncIfStale);
    window.addEventListener('online', syncIfStale);
    document.addEventListener('visibilitychange', syncIfStale);

    return () => {
      window.removeEventListener('focus', syncIfStale);
      window.removeEventListener('online', syncIfStale);
      document.removeEventListener('visibilitychange', syncIfStale);
    };
  }, [isAuthenticated, user?.id, refreshWatchlist]);

  const isFavorited = useCallback(
    (symbol: string) => watchlistSymbolSet.has(normalizeBistSymbol(symbol)),
    [watchlistSymbolSet]
  );

  const isInPortfolio = useCallback(
    (symbol: string) => portfolioSymbolSet.has(normalizeBistSymbol(symbol)),
    [portfolioSymbolSet]
  );

  const getItem = useCallback(
    (symbol: string) => {
      const clean = normalizeBistSymbol(symbol);
      return items.find((i) => i.symbol === clean);
    },
    [items]
  );

  const addFavorite = useCallback(
    async (input: AddFavoriteInput): Promise<WatchlistItem | null> => {
      const clean = normalizeBistSymbol(input.symbol);
      if (!clean) return null;

      if (!isAuthenticated || !user?.id) {
        addToast('Hisse favorilemek için giriş yapmalısınız.', 'error');
        return null;
      }

      if (portfolioSymbolSet.has(clean)) {
        addToast(
          `${clean} zaten portföyünüzde yer alıyor. Favoriler yalnızca portföy dışı takip içindir.`,
          'error'
        );
        return null;
      }

      const headers = await getAuthHeaders();
      if (!headers) {
        addToast('Oturum doğrulanamadı, lütfen tekrar giriş yapın.', 'error');
        return null;
      }

      const knownPrice =
        input.addedPrice ??
        prices[clean] ??
        prices[`${clean}.IS`] ??
        null;

      // Optimistic item
      const tempId = `temp-${clean}-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const optimisticItem: WatchlistItem = {
        id: tempId,
        userId: user.id,
        groupId: input.groupId ?? null,
        symbol: clean,
        displayName: input.displayName || clean,
        addedPrice: knownPrice && knownPrice > 0 ? knownPrice : null,
        targetBuyPrice: input.targetBuyPrice ?? null,
        targetBuyLow: input.targetBuyLow ?? null,
        priority: input.priority || 'medium',
        thesisTags: input.thesisTags || [],
        note: input.note ?? null,
        sortOrder: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const prevItems = items;
      setItems((curr) => [optimisticItem, ...curr.filter((i) => i.symbol !== clean)]);

      try {
        const res = await fetch('/api/watchlist', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            ...input,
            symbol: clean,
            addedPrice: knownPrice && knownPrice > 0 ? knownPrice : undefined,
          }),
        });
        const json = await res.json();

        if (!res.ok || !json?.success || !json?.item) {
          setItems(prevItems);
          addToast(json?.error || `${clean} favorilere eklenemedi.`, 'error');
          return null;
        }

        const saved: WatchlistItem = json.item;
        setItems((curr) => {
          const next = [saved, ...curr.filter((i) => i.symbol !== clean && i.id !== tempId)];
          persistSessionCache(user.id, next, groups);
          return next;
        });
        const onWatchlistPage =
          typeof window !== 'undefined' &&
          window.location.pathname.startsWith('/dashboard/favoriler');
        addToast(
          `${clean} takip listenize eklendi.`,
          'success',
          onWatchlistPage
            ? undefined
            : {
                actionLabel: 'Hedef / Liste Ekle →',
                actionHref: `/dashboard/favoriler?edit=${encodeURIComponent(clean)}`,
                durationMs: 5500,
              }
        );
        return saved;
      } catch (err) {
        console.error('[WatchlistProvider] addFavorite error:', err);
        setItems(prevItems);
        addToast(`${clean} eklenirken bir hata oluştu.`, 'error');
        return null;
      }
    },
    [isAuthenticated, user?.id, portfolioSymbolSet, prices, items, groups, addToast, persistSessionCache]
  );

  const removeFavorite = useCallback(
    async (symbol: string): Promise<boolean> => {
      const clean = normalizeBistSymbol(symbol);
      if (!clean || !user?.id) return false;

      const headers = await getAuthHeaders();
      if (!headers) return false;

      const prevItems = items;
      const deletedSnapshot = prevItems.find((i) => i.symbol === clean) || null;
      const nextItems = prevItems.filter((i) => i.symbol !== clean);
      setItems(nextItems);

      try {
        const res = await fetch('/api/watchlist', {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ symbol: clean }),
        });
        const json = await res.json();

        if (!res.ok || !json?.success) {
          setItems(prevItems);
          addToast(json?.error || `${clean} favorilerden çıkarılamadı.`, 'error');
          return false;
        }

        persistSessionCache(user.id, nextItems, groups);
        addToast(
          `${clean} takip listenizden çıkarıldı.`,
          'success',
          deletedSnapshot
            ? {
                actionLabel: 'Geri Al',
                durationMs: 6500,
                onAction: () => {
                  void addFavorite({
                    symbol: deletedSnapshot.symbol,
                    displayName: deletedSnapshot.displayName,
                    addedPrice: deletedSnapshot.addedPrice,
                    groupId: deletedSnapshot.groupId,
                    targetBuyPrice: deletedSnapshot.targetBuyPrice,
                    targetBuyLow: deletedSnapshot.targetBuyLow,
                    priority: deletedSnapshot.priority,
                    thesisTags: deletedSnapshot.thesisTags,
                    note: deletedSnapshot.note,
                  });
                },
              }
            : undefined
        );
        return true;
      } catch (err) {
        console.error('[WatchlistProvider] removeFavorite error:', err);
        setItems(prevItems);
        addToast('İşlem sırasında hata oluştu.', 'error');
        return false;
      }
    },
    [user?.id, items, groups, addToast, persistSessionCache, addFavorite]
  );

  const toggleFavorite = useCallback(
    async (symbol: string, opts?: Omit<AddFavoriteInput, 'symbol'>): Promise<boolean> => {
      const clean = normalizeBistSymbol(symbol);
      if (isFavorited(clean)) {
        return removeFavorite(clean);
      }
      const created = await addFavorite({ symbol: clean, ...(opts || {}) });
      return Boolean(created);
    },
    [isFavorited, removeFavorite, addFavorite]
  );

  const updateFavorite = useCallback(
    async (symbolOrId: string, updates: UpdateFavoriteInput): Promise<WatchlistItem | null> => {
      if (!user?.id) return null;
      const headers = await getAuthHeaders();
      if (!headers) return null;

      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(symbolOrId);
      const payload = isUuid
        ? { id: symbolOrId, ...updates }
        : { symbol: normalizeBistSymbol(symbolOrId), ...updates };

      const prevItems = items;
      setItems((curr) =>
        curr.map((item) => {
          const match = isUuid
            ? item.id === symbolOrId
            : item.symbol === normalizeBistSymbol(symbolOrId);
          if (!match) return item;
          return {
            ...item,
            groupId: updates.groupId !== undefined ? updates.groupId : item.groupId,
            targetBuyPrice:
              updates.targetBuyPrice !== undefined ? updates.targetBuyPrice : item.targetBuyPrice,
            targetBuyLow:
              updates.targetBuyLow !== undefined ? updates.targetBuyLow : item.targetBuyLow,
            priority: updates.priority !== undefined ? updates.priority : item.priority,
            thesisTags: updates.thesisTags !== undefined ? updates.thesisTags : item.thesisTags,
            note: updates.note !== undefined ? updates.note : item.note,
            sortOrder: updates.sortOrder !== undefined ? updates.sortOrder : item.sortOrder,
          };
        })
      );

      try {
        const res = await fetch('/api/watchlist', {
          method: 'PATCH',
          headers,
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json?.success || !json?.item) {
          setItems(prevItems);
          addToast(json?.error || 'Favori güncellenemedi.', 'error');
          return null;
        }

        const updated: WatchlistItem = json.item;
        setItems((curr) => {
          const next = curr.map((item) => (item.id === updated.id ? updated : item));
          persistSessionCache(user.id, next, groups);
          return next;
        });
        return updated;
      } catch (err) {
        console.error('[WatchlistProvider] updateFavorite error:', err);
        setItems(prevItems);
        addToast('Güncelleme sırasında hata oluştu.', 'error');
        return null;
      }
    },
    [user?.id, items, groups, addToast, persistSessionCache]
  );

  const createGroup = useCallback(
    async (name: string, color?: string): Promise<WatchlistGroup | null> => {
      if (!user?.id) return null;
      const headers = await getAuthHeaders();
      if (!headers) return null;

      try {
        const res = await fetch('/api/watchlist/groups', {
          method: 'POST',
          headers,
          body: JSON.stringify({ name, color }),
        });
        const json = await res.json();
        if (!res.ok || !json?.success || !json?.group) {
          addToast(json?.error || 'Liste oluşturulamadı.', 'error');
          return null;
        }

        const created: WatchlistGroup = json.group;
        setGroups((curr) => {
          const next = [...curr, created];
          persistSessionCache(user.id, items, next);
          return next;
        });
        addToast(`"${created.name}" listesi oluşturuldu.`, 'success');
        return created;
      } catch {
        addToast('Liste oluşturulurken hata oluştu.', 'error');
        return null;
      }
    },
    [user?.id, items, addToast, persistSessionCache]
  );

  const createTemplateGroups = useCallback(async (): Promise<WatchlistGroup[]> => {
    if (!user?.id) return [];
    const headers = await getAuthHeaders();
    if (!headers) return [];

    try {
      const res = await fetch('/api/watchlist/groups', {
        method: 'POST',
        headers,
        body: JSON.stringify({ useTemplates: true }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        addToast(json?.error || 'Hazır listeler kurulamadı.', 'error');
        return [];
      }
      const createdList: WatchlistGroup[] = Array.isArray(json.groups) ? json.groups : [];
      if (createdList.length > 0) {
        setGroups((curr) => {
          const next = [...curr, ...createdList];
          persistSessionCache(user.id, items, next);
          return next;
        });
        addToast(`${createdList.length} hazır takip listesi kuruldu.`, 'success');
      }
      return createdList;
    } catch {
      addToast('Hazır listeler kurulurken hata oluştu.', 'error');
      return [];
    }
  }, [user?.id, items, addToast, persistSessionCache]);

  const updateGroup = useCallback(
    async (
      id: string,
      updates: { name?: string; color?: string }
    ): Promise<WatchlistGroup | null> => {
      if (!user?.id) return null;
      const headers = await getAuthHeaders();
      if (!headers) return null;

      try {
        const res = await fetch('/api/watchlist/groups', {
          method: 'PATCH',
          headers,
          body: JSON.stringify({ id, ...updates }),
        });
        const json = await res.json();
        if (!res.ok || !json?.success || !json?.group) {
          addToast(json?.error || 'Liste güncellenemedi.', 'error');
          return null;
        }
        const updated: WatchlistGroup = json.group;
        setGroups((curr) => {
          const next = curr.map((g) => (g.id === updated.id ? updated : g));
          persistSessionCache(user.id, items, next);
          return next;
        });
        addToast('Liste güncellendi.', 'success');
        return updated;
      } catch {
        addToast('Liste güncellenirken hata oluştu.', 'error');
        return null;
      }
    },
    [user?.id, items, addToast, persistSessionCache]
  );

  const deleteGroup = useCallback(
    async (id: string): Promise<boolean> => {
      if (!user?.id) return false;
      const headers = await getAuthHeaders();
      if (!headers) return false;

      const prevGroups = groups;
      const prevItems = items;
      const nextGroups = prevGroups.filter((g) => g.id !== id);
      const nextItems = prevItems.map((item) =>
        item.groupId === id ? { ...item, groupId: null } : item
      );
      setGroups(nextGroups);
      setItems(nextItems);

      try {
        const res = await fetch('/api/watchlist/groups', {
          method: 'DELETE',
          headers,
          body: JSON.stringify({ id }),
        });
        const json = await res.json();
        if (!res.ok || !json?.success) {
          setGroups(prevGroups);
          setItems(prevItems);
          addToast(json?.error || 'Liste silinemedi.', 'error');
          return false;
        }
        persistSessionCache(user.id, nextItems, nextGroups);
        addToast('Liste silindi (hisseler Tümü altında korundu).', 'success');
        return true;
      } catch {
        setGroups(prevGroups);
        setItems(prevItems);
        addToast('Liste silinirken hata oluştu.', 'error');
        return false;
      }
    },
    [user?.id, groups, items, addToast, persistSessionCache]
  );

  const isCalendarEventFavorited = useCallback(
    (eventKey: string) => calendarFavoriteKeySet.has(eventKey),
    [calendarFavoriteKeySet]
  );

  const removeCalendarFavorite = useCallback(
    async (eventKey: string): Promise<boolean> => {
      if (!user?.id) return false;
      const headers = await getAuthHeaders();
      if (!headers) return false;

      const prev = calendarFavorites;
      const next = prev.filter((e) => e.eventKey !== eventKey);
      setCalendarFavorites(next);
      persistCalendarCache(user.id, next);

      try {
        const res = await fetch(`/api/watchlist/calendar?eventKey=${encodeURIComponent(eventKey)}`, {
          method: 'DELETE',
          headers,
        });
        const json = (await res.json().catch(() => null)) as any;
        if (!res.ok || !json?.success) {
          setCalendarFavorites(prev);
          persistCalendarCache(user.id, prev);
          addToast(json?.error || 'Takvim favorisi çıkarılamadı.', 'error');
          return false;
        }
        addToast('Takvim verisi favorilerden çıkarıldı.', 'success');
        return true;
      } catch {
        setCalendarFavorites(prev);
        persistCalendarCache(user.id, prev);
        addToast('Takvim favorisi çıkarılırken hata oluştu.', 'error');
        return false;
      }
    },
    [user?.id, calendarFavorites, addToast, persistCalendarCache]
  );

  const toggleCalendarFavorite = useCallback(
    async (event: Omit<FavoriteCalendarEvent, 'createdAt'>): Promise<boolean> => {
      if (!isAuthenticated || !user?.id) {
        addToast('Takvim verisi favorilemek için giriş yapmalısınız.', 'error');
        return false;
      }
      if (calendarFavoriteKeySet.has(event.eventKey)) {
        await removeCalendarFavorite(event.eventKey);
        return false;
      }

      const headers = await getAuthHeaders();
      if (!headers) return false;

      const optimistic: FavoriteCalendarEvent = {
        ...event,
        createdAt: new Date().toISOString(),
      };
      const prev = calendarFavorites;
      const next = [optimistic, ...prev.filter((e) => e.eventKey !== event.eventKey)];
      setCalendarFavorites(next);
      persistCalendarCache(user.id, next);

      try {
        const res = await fetch('/api/watchlist/calendar', {
          method: 'POST',
          headers,
          body: JSON.stringify(event),
        });
        const json = (await res.json().catch(() => null)) as any;
        if (!res.ok || !json?.success) {
          setCalendarFavorites(prev);
          persistCalendarCache(user.id, prev);
          addToast(json?.error || 'Takvim favorisi eklenemedi.', 'error');
          return false;
        }
        if (Array.isArray(json.events)) {
          setCalendarFavorites(json.events);
          persistCalendarCache(user.id, json.events);
        }
        addToast(`${event.title} favori takviminize eklendi.`, 'success', {
          actionLabel: 'Favorilerime Git',
          actionHref: '/dashboard/favoriler',
        });
        return true;
      } catch {
        setCalendarFavorites(prev);
        persistCalendarCache(user.id, prev);
        addToast('Takvim favorisi eklenirken hata oluştu.', 'error');
        return false;
      }
    },
    [
      isAuthenticated,
      user?.id,
      calendarFavoriteKeySet,
      calendarFavorites,
      removeCalendarFavorite,
      addToast,
      persistCalendarCache,
    ]
  );

  const value = useMemo<WatchlistContextType>(
    () => ({
      items,
      groups,
      isLoading,
      isLoaded,
      migrationRequired,
      watchlistSymbolSet,
      portfolioSymbolSet,
      isFavorited,
      isInPortfolio,
      getItem,
      addFavorite,
      removeFavorite,
      toggleFavorite,
      updateFavorite,
      createGroup,
      createTemplateGroups,
      updateGroup,
      deleteGroup,
      calendarFavorites,
      isCalendarEventFavorited,
      toggleCalendarFavorite,
      removeCalendarFavorite,
      refreshWatchlist,
    }),
    [
      items,
      groups,
      isLoading,
      isLoaded,
      migrationRequired,
      watchlistSymbolSet,
      portfolioSymbolSet,
      isFavorited,
      isInPortfolio,
      getItem,
      addFavorite,
      removeFavorite,
      toggleFavorite,
      updateFavorite,
      createGroup,
      createTemplateGroups,
      updateGroup,
      deleteGroup,
      calendarFavorites,
      isCalendarEventFavorited,
      toggleCalendarFavorite,
      removeCalendarFavorite,
      refreshWatchlist,
    ]
  );

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) {
    throw new Error('useWatchlist must be used within WatchlistProvider');
  }
  return ctx;
}
