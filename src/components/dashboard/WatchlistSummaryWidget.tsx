'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Target, Plus, TrendingUp, TrendingDown } from 'lucide-react';
import { WatchlistFlagIcon } from '@/components/watchlist/WatchlistFlagIcon';
import StockLogo from '@/components/StockLogo';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { useUser } from '@/components/providers/UserProvider';
import { useWatchlist } from '@/components/providers/WatchlistProvider';
import {
  computeAddedSincePerformance,
  computeBuyZoneStatus,
  formatTry,
} from '@/lib/watchlist-helpers';
import type { WatchlistMarketQuote } from '@/types/watchlist';

export function WatchlistSummaryWidget() {
  const { prices = {} } = useUser();
  const { items, isLoading } = useWatchlist();
  const [quotes, setQuotes] = useState<Record<string, WatchlistMarketQuote>>({});
  const [quotesLoading, setQuotesLoading] = useState(false);

  const symbolsKey = useMemo(
    () =>
      items
        .slice(0, 15)
        .map((i) => i.symbol)
        .sort()
        .join(','),
    [items]
  );

  const fetchQuotes = useCallback(async () => {
    if (!symbolsKey) {
      setQuotes({});
      return;
    }
    setQuotesLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const headers: Record<string, string> = session?.access_token
        ? { Authorization: `Bearer ${session.access_token}` }
        : {};
      const res = await fetch(
        `/api/watchlist/intelligence?symbols=${encodeURIComponent(symbolsKey)}&includeKap=0`,
        { headers, cache: 'no-store' }
      );
      const json = await res.json();
      if (json?.quotes) {
        setQuotes(json.quotes);
      }
    } catch {
      // ignore widget polling errors
    } finally {
      setQuotesLoading(false);
    }
  }, [symbolsKey]);

  useEffect(() => {
    fetchQuotes();
    if (!symbolsKey) return;
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        fetchQuotes();
      }
    }, 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchQuotes, symbolsKey]);

  const highlightedItems = useMemo(() => {
    return items
      .map((item) => {
        const quote = quotes[item.symbol];
        const livePrice = quote?.price ?? prices[item.symbol] ?? null;
        const buyZone = computeBuyZoneStatus(livePrice, item.targetBuyPrice, item.targetBuyLow);
        const addedPerf = computeAddedSincePerformance(livePrice, item.addedPrice);
        const rankScore =
          buyZone.status === 'in_zone' || buyZone.status === 'below_zone'
            ? 0
            : buyZone.status === 'approaching'
            ? 1
            : item.priority === 'high'
            ? 2
            : 3;

        return { item, quote, livePrice, buyZone, addedPerf, rankScore };
      })
      .sort((a, b) => a.rankScore - b.rankScore)
      .slice(0, 5);
  }, [items, quotes, prices]);

  const inZoneCount = useMemo(
    () =>
      highlightedItems.filter(
        (x) => x.buyZone.status === 'in_zone' || x.buyZone.status === 'below_zone'
      ).length,
    [highlightedItems]
  );

  const showSkeleton =
    isLoading || (items.length > 0 && quotesLoading && Object.keys(quotes).length === 0);

  return (
    <section className="rounded-3xl bg-white dark:bg-[#0B1228] border border-[#D6E4FF]/80 dark:border-[#5B80FF]/25 shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4 w-full">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#004BFA] text-white flex items-center justify-center shrink-0 shadow-xs">
            <WatchlistFlagIcon filled className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-semibold text-[#040989] dark:text-white tracking-tight truncate">
                Favori Takip Radarı
              </h2>
              {items.length > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#D6E4FF]/70 text-[#040989] dark:bg-[#004BFA]/20 dark:text-[#D6E4FF]">
                  {items.length} Hisse
                </span>
              )}
              {inZoneCount > 0 && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500 text-white">
                  <Target className="w-2.5 h-2.5" />
                  {inZoneCount} Alım Bölgesinde
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Portföyünüzde olmayan aday BIST hisselerinin anlık durumu
            </p>
          </div>
        </div>

        <Link
          href="/dashboard/favoriler"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#004BFA] dark:text-[#5B80FF] hover:underline shrink-0"
        >
          <span>Takip Merkezi</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Content */}
      {showSkeleton ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-[104px] rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-[#F5F7FA] dark:bg-[#02041A]/70 border border-dashed border-[#D6E4FF] dark:border-slate-800 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-[#040989] dark:text-white">
              Takip listeniz henüz boş
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              İzlemek istediğiniz BIST hisselerini yıldızlayın; hedef alım fiyatı, KAP ve bilanço tarihlerini buradan takip edin.
            </p>
          </div>
          <Link
            href="/dashboard/favoriler"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#004BFA] hover:bg-[#040989] text-white text-xs font-semibold shrink-0 transition-colors min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Hisse Ekle</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {highlightedItems.map(({ item, quote, livePrice, buyZone, addedPerf }) => {
            const dailyPct = quote?.changePercent ?? null;
            const isPos = (dailyPct ?? 0) >= 0;
            return (
              <Link
                key={item.id}
                href={`/varlik/${item.symbol}`}
                className={cn(
                  'p-3 rounded-2xl border transition-all flex flex-col justify-between gap-2 group',
                  buyZone.status === 'in_zone' || buyZone.status === 'below_zone'
                    ? 'bg-emerald-50/50 dark:bg-emerald-500/10 border-emerald-300/80 dark:border-emerald-500/35 hover:border-emerald-500'
                    : 'bg-[#F5F7FA]/80 dark:bg-[#02041A]/60 border-slate-200/70 dark:border-slate-800 hover:border-[#004BFA]/45 hover:bg-white dark:hover:bg-[#040989]/30'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <StockLogo symbol={item.symbol} className="w-7 h-7 shrink-0" />
                    <span className="text-xs font-bold text-[#040989] dark:text-white group-hover:text-[#004BFA] truncate">
                      {item.symbol}
                    </span>
                  </div>
                  {dailyPct !== null && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-0.5 text-[11px] font-bold tabular-nums shrink-0',
                        isPos ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      )}
                    >
                      {isPos ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <TrendingDown className="w-3 h-3" />
                      )}
                      {isPos ? '+' : ''}
                      {dailyPct.toFixed(2)}%
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-sm font-bold text-[#040989] dark:text-white tabular-nums">
                    {formatTry(livePrice)}
                  </span>
                  {addedPerf !== null && (
                    <span
                      className={cn(
                        'text-[10px] font-semibold tabular-nums',
                        addedPerf >= 0 ? 'text-emerald-600/80' : 'text-rose-500/80'
                      )}
                    >
                      Takipten {addedPerf >= 0 ? '+' : ''}
                      {addedPerf.toFixed(1)}%
                    </span>
                  )}
                </div>

                {buyZone.status !== 'none' ? (
                  <span
                    className={cn(
                      'text-[10px] font-semibold px-2 py-0.5 rounded-full border self-start truncate max-w-full',
                      buyZone.badgeClass
                    )}
                  >
                    {buyZone.label}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400 truncate">
                    {quote?.sector || 'BIST Hisse'}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
