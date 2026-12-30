'use client';

import React from 'react';
import { X, Trophy, Scale, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import StockLogo from '@/components/StockLogo';
import { cn } from '@/lib/utils';
import type {
  PortfolioFitInsight,
  WatchlistItem,
  WatchlistMarketQuote,
} from '@/types/watchlist';
import {
  compute52WeekPosition,
  computeAddedSincePerformance,
  computeBuyZoneStatus,
  formatCompactNumber,
  formatTry,
} from '@/lib/watchlist-helpers';

export interface CompareCandidate {
  item: WatchlistItem;
  quote?: WatchlistMarketQuote;
  fit: PortfolioFitInsight;
}

interface WatchlistCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidates: CompareCandidate[];
  onBuyClick: (candidate: CompareCandidate) => void;
}

interface MetricRowConfig {
  label: string;
  helper?: string;
  getRawValue: (c: CompareCandidate) => number | null;
  format: (c: CompareCandidate) => React.ReactNode;
  bestDirection?: 'higher' | 'lower' | 'none';
  positiveOnlyForBest?: boolean;
}

export function WatchlistCompareModal({
  isOpen,
  onClose,
  candidates,
  onBuyClick,
}: WatchlistCompareModalProps) {
  if (!isOpen || candidates.length < 2) return null;

  const rows: MetricRowConfig[] = [
    {
      label: 'Canlı Fiyat',
      getRawValue: (c) => c.quote?.price ?? null,
      format: (c) => (
        <span className="font-semibold tabular-nums">{formatTry(c.quote?.price)}</span>
      ),
      bestDirection: 'none',
    },
    {
      label: 'Günlük Değişim',
      getRawValue: (c) => c.quote?.changePercent ?? null,
      format: (c) => {
        const v = c.quote?.changePercent;
        if (v === null || v === undefined) return '—';
        return (
          <span
            className={cn(
              'font-semibold tabular-nums',
              v > 0 ? 'text-emerald-600 dark:text-emerald-400' : v < 0 ? 'text-rose-600 dark:text-rose-400' : ''
            )}
          >
            {v > 0 ? '+' : ''}
            {v.toFixed(2)}%
          </span>
        );
      },
      bestDirection: 'higher',
    },
    {
      label: 'Takip Performansı',
      helper: 'Favoriye eklediğinden beri',
      getRawValue: (c) => computeAddedSincePerformance(c.quote?.price, c.item.addedPrice),
      format: (c) => {
        const v = computeAddedSincePerformance(c.quote?.price, c.item.addedPrice);
        if (v === null) return <span className="text-slate-400">—</span>;
        return (
          <span
            className={cn(
              'font-semibold tabular-nums',
              v > 0 ? 'text-emerald-600 dark:text-emerald-400' : v < 0 ? 'text-rose-600 dark:text-rose-400' : ''
            )}
          >
            {v > 0 ? '+' : ''}
            {v.toFixed(2)}%
          </span>
        );
      },
      bestDirection: 'higher',
    },
    {
      label: 'Hedef Alım Durumu',
      getRawValue: (c) => {
        const bz = computeBuyZoneStatus(
          c.quote?.price,
          c.item.targetBuyPrice,
          c.item.targetBuyLow
        );
        return bz.distancePct;
      },
      format: (c) => {
        const bz = computeBuyZoneStatus(
          c.quote?.price,
          c.item.targetBuyPrice,
          c.item.targetBuyLow
        );
        return (
          <div className="flex flex-col items-end gap-1">
            <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full border', bz.badgeClass)}>
              {bz.label}
            </span>
            {c.item.targetBuyPrice && (
              <span className="text-[10px] text-slate-400 tabular-nums">
                Hedef: {formatTry(c.item.targetBuyPrice)}
              </span>
            )}
          </div>
        );
      },
      bestDirection: 'lower',
    },
    {
      label: '52 Haftalık Konum',
      helper: 'Düşük = Dibe yakın',
      getRawValue: (c) =>
        compute52WeekPosition(c.quote?.price, c.quote?.low52w, c.quote?.high52w)?.positionPct ??
        null,
      format: (c) => {
        const r = compute52WeekPosition(c.quote?.price, c.quote?.low52w, c.quote?.high52w);
        if (!r) return '—';
        return (
          <div className="w-full max-w-[130px] ml-auto space-y-1">
            <div className="flex justify-between text-[10px] tabular-nums text-slate-500">
              <span>%{r.positionPct.toFixed(0)}</span>
              <span>Zirve {r.distanceFromHighPct.toFixed(1)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#004BFA]"
                style={{ width: `${Math.max(6, r.positionPct)}%` }}
              />
            </div>
          </div>
        );
      },
      bestDirection: 'lower',
    },
    {
      label: 'F/K Oranı',
      helper: 'Pozitif düşük daha iskontolu',
      getRawValue: (c) => (c.quote?.pe && c.quote.pe > 0 ? c.quote.pe : null),
      format: (c) => {
        const pe = c.quote?.pe;
        const avg = c.quote?.sectorAvgPe;
        if (pe === null || pe === undefined) return '—';
        return (
          <div className="text-right">
            <div className="font-semibold tabular-nums">{pe.toFixed(2)}x</div>
            {avg && pe > 0 && (
              <div className="text-[10px] text-slate-400">Sektör: {avg.toFixed(1)}x</div>
            )}
          </div>
        );
      },
      bestDirection: 'lower',
      positiveOnlyForBest: true,
    },
    {
      label: 'PD/DD Oranı',
      getRawValue: (c) => (c.quote?.pb && c.quote.pb > 0 ? c.quote.pb : null),
      format: (c) => (
        <span className="font-semibold tabular-nums">
          {c.quote?.pb !== null && c.quote?.pb !== undefined ? `${c.quote.pb.toFixed(2)}x` : '—'}
        </span>
      ),
      bestDirection: 'lower',
      positiveOnlyForBest: true,
    },
    {
      label: 'FD/FAVÖK',
      getRawValue: (c) => (c.quote?.evToEbitda && c.quote.evToEbitda > 0 ? c.quote.evToEbitda : null),
      format: (c) => (
        <span className="font-semibold tabular-nums">
          {c.quote?.evToEbitda !== null && c.quote?.evToEbitda !== undefined
            ? `${c.quote.evToEbitda.toFixed(2)}x`
            : '—'}
        </span>
      ),
      bestDirection: 'lower',
      positiveOnlyForBest: true,
    },
    {
      label: 'Özsermaye Kârlılığı (ROE)',
      getRawValue: (c) => c.quote?.roe ?? null,
      format: (c) => (
        <span className="font-semibold tabular-nums">
          {c.quote?.roe !== null && c.quote?.roe !== undefined ? `%${c.quote.roe.toFixed(1)}` : '—'}
        </span>
      ),
      bestDirection: 'higher',
    },
    {
      label: 'Net Kâr Marjı',
      getRawValue: (c) => c.quote?.netMargin ?? null,
      format: (c) => (
        <span className="font-semibold tabular-nums">
          {c.quote?.netMargin !== null && c.quote?.netMargin !== undefined
            ? `%${c.quote.netMargin.toFixed(1)}`
            : '—'}
        </span>
      ),
      bestDirection: 'higher',
    },
    {
      label: 'Temettü Verimi',
      getRawValue: (c) => c.quote?.dividendYield ?? null,
      format: (c) => (
        <span className="font-semibold tabular-nums">
          {c.quote?.dividendYield !== null && c.quote?.dividendYield !== undefined && c.quote.dividendYield > 0
            ? `%${c.quote.dividendYield.toFixed(2)}`
            : '—'}
        </span>
      ),
      bestDirection: 'higher',
    },
    {
      label: '1 Aylık / 1 Yıllık',
      getRawValue: (c) => c.quote?.perf1Y ?? null,
      format: (c) => (
        <div className="text-right tabular-nums text-xs">
          <div>
            1A:{' '}
            <span
              className={cn(
                'font-semibold',
                (c.quote?.perf1M ?? 0) >= 0 ? 'text-emerald-600' : 'text-rose-600'
              )}
            >
              {c.quote?.perf1M !== null && c.quote?.perf1M !== undefined
                ? `${c.quote.perf1M > 0 ? '+' : ''}${c.quote.perf1M.toFixed(1)}%`
                : '—'}
            </span>
          </div>
          <div className="text-[11px] text-slate-500">
            1Y:{' '}
            {c.quote?.perf1Y !== null && c.quote?.perf1Y !== undefined
              ? `${c.quote.perf1Y > 0 ? '+' : ''}${c.quote.perf1Y.toFixed(1)}%`
              : '—'}
          </div>
        </div>
      ),
      bestDirection: 'higher',
    },
    {
      label: 'Piyasa Değeri',
      getRawValue: (c) => c.quote?.marketCap ?? null,
      format: (c) => (
        <span className="tabular-nums text-xs font-medium">
          {formatCompactNumber(c.quote?.marketCap)}
        </span>
      ),
      bestDirection: 'none',
    },
    {
      label: 'Portföy Uyumu',
      getRawValue: () => null,
      format: (c) => (
        <span
          className={cn(
            'inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full border',
            c.fit.status === 'diversifies'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
              : c.fit.status === 'concentrated'
              ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
              : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
          )}
        >
          {c.fit.label}
        </span>
      ),
      bestDirection: 'none',
    },
  ];

  const getWinnerIdx = (row: MetricRowConfig): number | null => {
    if (!row.bestDirection || row.bestDirection === 'none') return null;
    let bestIdx: number | null = null;
    let bestVal: number | null = null;

    candidates.forEach((c, idx) => {
      const val = row.getRawValue(c);
      if (val === null || !Number.isFinite(val)) return;
      if (row.positiveOnlyForBest && val <= 0) return;

      if (bestVal === null) {
        bestVal = val;
        bestIdx = idx;
      } else if (row.bestDirection === 'higher' && val > bestVal) {
        bestVal = val;
        bestIdx = idx;
      } else if (row.bestDirection === 'lower' && val < bestVal) {
        bestVal = val;
        bestIdx = idx;
      }
    });

    return bestIdx;
  };

  // Tally wins per candidate
  const winCounts = candidates.map(() => 0);
  rows.forEach((r) => {
    const w = getWinnerIdx(r);
    if (w !== null) winCounts[w] += 1;
  });

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/75 backdrop-blur-md p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/30 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-gradient-to-r from-[#02041A] via-[#040989] to-[#02041A] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4 text-[#D6E4FF]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-medium tracking-tight truncate">
                Kafa Kafaya Favori Karşılaştırma (VS)
              </h2>
              <p className="text-[11px] text-[#D6E4FF]/80 truncate">
                Her satırda önde olan hisse yeşil kazanan rozetiyle vurgulanır
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-3 sm:p-5">
          {/* Mobil Karşılaştırma Kartları (Yatay Taşma Yok) */}
          <div className="md:hidden space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {candidates.map((c, idx) => (
                <div
                  key={`m-head-${c.item.symbol}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <StockLogo symbol={c.item.symbol} className="w-7 h-7 ring-1 ring-slate-200 shrink-0" />
                    <div className="min-w-0">
                      <Link
                        href={`/varlik/${c.item.symbol}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#040989] dark:text-white hover:text-[#004BFA]"
                      >
                        {c.item.symbol}
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </Link>
                      <div className="text-[11px] text-slate-400 truncate">
                        {c.quote?.sector || 'BIST'}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#D6E4FF]/60 text-[#040989] dark:bg-[#004BFA]/20 dark:text-[#D6E4FF]">
                    <Trophy className="w-3 h-3 text-amber-500" />
                    {winCounts[idx]} Metrikte Önde
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              {rows.map((row) => {
                const winnerIdx = getWinnerIdx(row);
                return (
                  <div
                    key={`m-row-${row.label}`}
                    className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1228] p-3 space-y-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#040989] dark:text-slate-200">
                        {row.label}
                      </div>
                      {row.helper && (
                        <div className="text-[11px] text-slate-400">{row.helper}</div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {candidates.map((c, idx) => {
                        const isWinner = winnerIdx === idx;
                        return (
                          <div
                            key={`m-cell-${row.label}-${c.item.symbol}`}
                            className={cn(
                              'rounded-lg px-2.5 py-2 border text-xs',
                              isWinner
                                ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/30'
                                : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-100 dark:border-slate-800'
                            )}
                          >
                            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                              <span className="font-semibold">{c.item.symbol}</span>
                              {isWinner && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />}
                            </div>
                            <div className="font-medium text-slate-800 dark:text-slate-100">
                              {row.format(c)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              {candidates.map((c) => (
                <button
                  key={`m-buy-${c.item.symbol}`}
                  type="button"
                  onClick={() => {
                    onClose();
                    onBuyClick(c);
                  }}
                  className="inline-flex items-center justify-center px-3 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#040989] text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  {c.item.symbol} Portföye Al
                </button>
              ))}
            </div>
          </div>

          {/* Masaüstü Tablo Görünümü */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="py-3 px-3 text-left text-xs font-semibold text-slate-500 dark:text-slate-400 w-[145px] sm:w-[180px] sticky left-0 z-10 bg-white dark:bg-[#0B1228] border-r border-slate-200/70 dark:border-slate-800">
                    Kriter
                  </th>
                  {candidates.map((c, idx) => (
                    <th key={c.item.symbol} className="py-3 px-3 text-right align-top">
                      <div className="flex flex-col items-end gap-1.5">
                        <div className="flex items-center gap-2">
                          <StockLogo symbol={c.item.symbol} className="w-8 h-8 ring-1 ring-slate-200" />
                          <div className="text-right">
                            <Link
                              href={`/varlik/${c.item.symbol}`}
                              className="inline-flex items-center gap-1 text-sm font-bold text-[#040989] dark:text-white hover:text-[#004BFA]"
                            >
                              {c.item.symbol}
                              <ExternalLink className="w-3 h-3 opacity-60" />
                            </Link>
                            <div className="text-[10px] text-slate-400 truncate max-w-[130px]">
                              {c.quote?.sector || 'BIST'}
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#D6E4FF]/60 text-[#040989] dark:bg-[#004BFA]/20 dark:text-[#D6E4FF]">
                          <Trophy className="w-3 h-3 text-amber-500" />
                          {winCounts[idx]} Metrikte Önde
                        </span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {rows.map((row) => {
                  const winnerIdx = getWinnerIdx(row);
                  return (
                    <tr
                      key={row.label}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3 px-3 text-left sticky left-0 z-10 bg-white dark:bg-[#0B1228] border-r border-slate-200/70 dark:border-slate-800">
                        <div className="text-xs font-semibold text-[#040989] dark:text-slate-200">
                          {row.label}
                        </div>
                        {row.helper && (
                          <div className="text-[10px] text-slate-400">{row.helper}</div>
                        )}
                      </td>
                      {candidates.map((c, idx) => {
                        const isWinner = winnerIdx === idx;
                        return (
                          <td
                            key={c.item.symbol}
                            className={cn(
                              'py-3 px-3 text-right text-xs text-slate-700 dark:text-slate-200',
                              isWinner &&
                                'bg-emerald-50/70 dark:bg-emerald-500/10 ring-1 ring-inset ring-emerald-200/80 dark:ring-emerald-500/25 rounded-lg'
                            )}
                          >
                            <div className="flex items-center justify-end gap-1.5">
                              {isWinner && (
                                <span
                                  title="Bu kriterde en güçlü aday"
                                  className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                                />
                              )}
                              {row.format(c)}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 dark:border-slate-800">
                  <td className="py-4 px-3 text-xs font-semibold text-slate-500 sticky left-0 z-10 bg-white dark:bg-[#0B1228] border-r border-slate-200/70 dark:border-slate-800">
                    Karar Aksiyonu
                  </td>
                  {candidates.map((c) => (
                    <td key={c.item.symbol} className="py-4 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onBuyClick(c);
                        }}
                        className="inline-flex items-center justify-center px-3 py-2 rounded-xl bg-[#004BFA] hover:bg-[#040989] text-white text-xs font-semibold transition-colors shadow-xs"
                      >
                        {c.item.symbol} Portföye Al
                      </button>
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
