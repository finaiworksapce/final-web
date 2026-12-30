'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, Search, Loader2, Check } from 'lucide-react';
import StockLogo from '@/components/StockLogo';
import { cn } from '@/lib/utils';
import {
  normalizeBistSymbol,
  type WatchlistGroup,
  type WatchlistItem,
} from '@/types/watchlist';

interface SearchResultItem {
  symbol: string;
  shortname: string;
  exchange?: string;
  quoteType?: string;
}

interface WatchlistAddToGroupModalProps {
  isOpen: boolean;
  group: WatchlistGroup | null;
  allItems: WatchlistItem[];
  isInPortfolio: (symbol: string) => boolean;
  onAddNewToGroup: (symbol: string, displayName: string, groupId: string) => Promise<void>;
  onAssignExistingToGroup: (itemId: string, groupId: string | null) => Promise<void>;
  onClose: () => void;
}

export function WatchlistAddToGroupModal({
  isOpen,
  group,
  allItems,
  isInPortfolio,
  onAddNewToGroup,
  onAssignExistingToGroup,
  onClose,
}: WatchlistAddToGroupModalProps) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [busySymbol, setBusySymbol] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSearchResults([]);
      setBusySymbol(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          const bistOnly = (data.results || []).filter(
            (r: SearchResultItem) => r.exchange === 'BIST' || r.quoteType === 'EQUITY'
          );
          setSearchResults(bistOnly.slice(0, 12));
        } else {
          setSearchResults([]);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  const itemBySymbol = useMemo(() => {
    const map = new Map<string, WatchlistItem>();
    for (const it of allItems) {
      map.set(it.symbol, it);
    }
    return map;
  }, [allItems]);

  const inGroupCount = useMemo(() => {
    if (!group) return 0;
    return allItems.filter((it) => it.groupId === group.id).length;
  }, [allItems, group]);

  // Mevcut favorileri: bu listede olmayanlar üstte, listede olanlar altta sırala
  const sortedFavorites = useMemo(() => {
    if (!group) return [];
    return [...allItems].sort((a, b) => {
      const aIn = a.groupId === group.id ? 1 : 0;
      const bIn = b.groupId === group.id ? 1 : 0;
      if (aIn !== bIn) return aIn - bIn;
      return a.symbol.localeCompare(b.symbol, 'tr-TR');
    });
  }, [allItems, group]);

  if (!isOpen || !group) return null;

  const handleToggleStock = async (symbol: string, displayName: string) => {
    const cleanSym = normalizeBistSymbol(symbol);
    if (busySymbol) return;
    setBusySymbol(cleanSym);
    try {
      const existing = itemBySymbol.get(cleanSym);
      if (existing) {
        const nextGroupId = existing.groupId === group.id ? null : group.id;
        await onAssignExistingToGroup(existing.id, nextGroupId);
      } else {
        await onAddNewToGroup(cleanSym, displayName || cleanSym, group.id);
      }
    } finally {
      setBusySymbol(null);
    }
  };

  const hasQuery = query.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/60 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-xl bg-white dark:bg-[#070E24] border border-slate-200/90 dark:border-white/12 shadow-2xl overflow-hidden font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Editorial Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200/80 dark:border-white/10 shrink-0">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: group.color }}
              />
              <h2 className="text-lg font-medium font-clash tracking-tight text-[#0E1E38] dark:text-white truncate">
                {group.name} — Listeye Hisse Ekle
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              İstediğiniz BIST hissesini arayın veya mevcut favorilerinizden tek tıkla ekleyin.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] flex items-center justify-center text-slate-400 hover:text-[#0E1E38] dark:hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live BIST Search Input */}
        <div className="px-6 pt-4 pb-3 border-b border-slate-100 dark:border-white/[0.06] shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="BIST hisse kodu veya şirket adı ara..."
              className="w-full h-10 pl-9 pr-9 rounded-lg bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm text-[#0E1E38] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#004BFA]"
            />
            {searching ? (
              <Loader2 className="w-4 h-4 text-[#004BFA] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
            ) : query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Temizle"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Results / Favorites List */}
        <div className="flex-1 overflow-y-auto px-6 py-3 divide-y divide-slate-100 dark:divide-white/[0.06]">
          {hasQuery ? (
            searching && searchResults.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">Aranıyor...</div>
            ) : searchResults.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Eşleşen BIST hissesi bulunamadı.
              </div>
            ) : (
              searchResults.map((r) => {
                const sym = normalizeBistSymbol(r.symbol);
                const inPort = isInPortfolio(sym);
                const existing = itemBySymbol.get(sym);
                const inThisGroup = existing?.groupId === group.id;
                const isBusy = busySymbol === sym;

                return (
                  <div
                    key={sym}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StockLogo symbol={sym} className="w-8 h-8 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-bold text-[#0E1E38] dark:text-white">
                          <span>{sym}</span>
                          {inPort && (
                            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                              · Portföyde
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {r.shortname}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleStock(sym, r.shortname)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer disabled:opacity-50',
                        inThisGroup
                          ? 'text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 dark:bg-white/[0.06] dark:hover:bg-rose-500/15'
                          : 'bg-[#0E1E38] hover:bg-[#040989] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white'
                      )}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : inThisGroup ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Listede</span>
                        </>
                      ) : (
                        <span>Ekle</span>
                      )}
                    </button>
                  </div>
                );
              })
            )
          ) : sortedFavorites.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              Yukarıdaki arama alanına hisse kodu yazarak doğrudan bu listeye ekleyebilirsiniz.
            </div>
          ) : (
            <>
              <div className="pb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400 border-b-0">
                Favoriler &amp; Portföy ({sortedFavorites.length})
              </div>
              {sortedFavorites.map((it) => {
                const inThisGroup = it.groupId === group.id;
                const isBusy = busySymbol === it.symbol;
                const inPort = isInPortfolio(it.symbol);

                return (
                  <div
                    key={it.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StockLogo symbol={it.symbol} className="w-8 h-8 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-bold text-[#0E1E38] dark:text-white">
                          <span>{it.symbol}</span>
                          {inPort && (
                            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                              · Portföyde
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {it.displayName || it.symbol}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleStock(it.symbol, it.displayName || it.symbol)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 cursor-pointer disabled:opacity-50',
                        inThisGroup
                          ? 'text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 dark:bg-white/[0.06] dark:hover:bg-rose-500/15'
                          : 'bg-[#0E1E38] hover:bg-[#040989] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white'
                      )}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : inThisGroup ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Listede</span>
                        </>
                      ) : (
                        <span>Ekle</span>
                      )}
                    </button>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-slate-200/80 dark:border-white/10 shrink-0 bg-slate-50/50 dark:bg-white/[0.02]">
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Bu listede <strong className="text-[#0E1E38] dark:text-white">{inGroupCount}</strong> hisse var
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#0E1E38] hover:bg-[#040989] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Tamam
          </button>
        </div>
      </div>
    </div>
  );
}
