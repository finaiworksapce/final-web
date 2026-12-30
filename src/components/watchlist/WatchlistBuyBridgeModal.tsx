'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, Briefcase, ArrowRight, Loader2, PieChart } from 'lucide-react';
import StockLogo from '@/components/StockLogo';
import { cn } from '@/lib/utils';
import { PortfolioService } from '@/lib/portfolio-service';
import { useUser } from '@/components/providers/UserProvider';
import { useWatchlist } from '@/components/providers/WatchlistProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { computeSimulatedSectorWeight, formatTry } from '@/lib/watchlist-helpers';
import type { WatchlistItem } from '@/types/watchlist';

interface WatchlistBuyBridgeModalProps {
  isOpen: boolean;
  item: WatchlistItem | null;
  currentPrice?: number | null;
  onClose: () => void;
}

export function WatchlistBuyBridgeModal({
  isOpen,
  item,
  currentPrice,
  onClose,
}: WatchlistBuyBridgeModalProps) {
  const { myAssets = [], prices = {}, refreshDashboardData } = useUser();
  const { refreshWatchlist, addFavorite } = useWatchlist();
  const { addToast } = useToast();

  const [mode, setMode] = useState<'OPENING_BALANCE' | 'BUY'>('OPENING_BALANCE');
  const [quantity, setQuantity] = useState<string>('');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!item) return;
    setQuantity('');
    setUnitPrice(
      currentPrice && currentPrice > 0
        ? currentPrice.toFixed(2)
        : item.targetBuyPrice
        ? item.targetBuyPrice.toFixed(2)
        : ''
    );
    setMode('OPENING_BALANCE');
  }, [item, currentPrice]);

  const qtyNum = Number(quantity.replace(',', '.')) || 0;
  const priceNum = Number(unitPrice.replace(',', '.')) || 0;
  const totalCost = qtyNum * priceNum;

  // Live read-only "What if I buy this?" sector weight simulation
  const simulation = useMemo(() => {
    if (!item) return null;
    return computeSimulatedSectorWeight(item.symbol, totalCost, myAssets, prices);
  }, [item, totalCost, myAssets, prices]);

  if (!isOpen || !item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qtyNum <= 0 || priceNum <= 0) {
      addToast('Lütfen geçerli adet ve birim fiyat girin.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        symbol: item.symbol,
        type: 'STOCK' as const,
        quantity: qtyNum,
        avgCost: priceNum,
        dateAdded: new Date().toISOString(),
      };

      if (mode === 'BUY') {
        await PortfolioService.buyAsset(payload, 0);
      } else {
        await PortfolioService.addAsset(payload);
      }

      // Eski DB tetikleyicisi henüz kaldırılmadıysa, favori kaydını (liste/not/hedef) koru
      if (!item.id.startsWith('portfolio-')) {
        await addFavorite({
          symbol: item.symbol,
          displayName: item.displayName || item.symbol,
          addedPrice: item.addedPrice ?? undefined,
          groupId: item.groupId,
          targetBuyPrice: item.targetBuyPrice,
          targetBuyLow: item.targetBuyLow,
          priority: item.priority,
          thesisTags: item.thesisTags,
          note: item.note,
        }).catch(() => null);
      }

      await Promise.all([refreshDashboardData(), refreshWatchlist({ silent: true })]);
      addToast(`${item.symbol} portföyünüze eklendi.`, 'success');
      onClose();
    } catch (err: any) {
      addToast(err?.message || 'Portföye ekleme sırasında hata oluştu.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/60 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-xl bg-white dark:bg-[#070E24] border border-slate-200/90 dark:border-white/12 shadow-2xl font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Editorial Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-3.5 min-w-0">
            <StockLogo
              symbol={item.symbol}
              className="w-10 h-10 ring-1 ring-slate-200/90 dark:ring-white/15 shrink-0"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-baseline gap-2 flex-wrap">
                <h2 className="text-xl font-medium font-clash tracking-tight text-[#0E1E38] dark:text-white leading-none">
                  {item.symbol}
                </h2>
                <span className="text-slate-300 dark:text-slate-600 text-xs">·</span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Portföye Ekle
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {item.displayName || item.symbol}
              </p>
            </div>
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">

          {/* Transaction mode */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode('OPENING_BALANCE')}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all min-h-[42px] ${
                mode === 'OPENING_BALANCE'
                  ? 'bg-[#040989] text-white border-[#040989] dark:bg-[#004BFA]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              Mevcut Varlık Ekle
            </button>
            <button
              type="button"
              onClick={() => setMode('BUY')}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-all min-h-[42px] ${
                mode === 'BUY'
                  ? 'bg-[#040989] text-white border-[#040989] dark:bg-[#004BFA]'
                  : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              Nakitten Alım Yap
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#040989] dark:text-[#D6E4FF] mb-1">
                Adet (Lot)
              </label>
              <input
                type="number"
                step="any"
                min="0.0001"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Örn: 50"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#040989] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#040989] dark:text-[#D6E4FF] mb-1">
                Birim Fiyat (₺)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                placeholder="0.00"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#040989] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-50 dark:bg-[#02041A]/80 border border-slate-200/80 dark:border-slate-800">
            <span className="text-xs text-slate-500">Tahmini Toplam Tutar</span>
            <span className="text-sm font-bold text-[#040989] dark:text-white tabular-nums">
              {totalCost > 0 ? formatTry(totalCost) : '0,00 ₺'}
            </span>
          </div>

          {/* LIVE SECTOR WEIGHT SIMULATOR ("Alırsam Ne Olur?") */}
          {simulation && (
            <div
              className={cn(
                'p-3.5 rounded-2xl border space-y-2 transition-colors',
                simulation.statusAfter === 'concentrated'
                  ? 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-300/80 dark:border-amber-500/35'
                  : simulation.statusAfter === 'diversifies'
                  ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-300/80 dark:border-emerald-500/35'
                  : 'bg-slate-50/90 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800'
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#040989] dark:text-white">
                  <PieChart className="w-3.5 h-3.5 text-[#004BFA]" />
                  <span>Alırsam Ne Olur? ({simulation.sectorName})</span>
                </span>
                <span className="font-bold tabular-nums text-[#040989] dark:text-[#D6E4FF]">
                  %{simulation.beforeWeightPct.toFixed(1)} → %{simulation.afterWeightPct.toFixed(1)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200/90 dark:bg-slate-800 overflow-hidden relative">
                <div
                  className="h-full rounded-full bg-slate-400/70 absolute left-0 top-0"
                  style={{ width: `${Math.min(100, simulation.beforeWeightPct)}%` }}
                />
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-300',
                    simulation.statusAfter === 'concentrated'
                      ? 'bg-amber-500'
                      : simulation.statusAfter === 'diversifies'
                      ? 'bg-emerald-500'
                      : 'bg-[#004BFA]'
                  )}
                  style={{ width: `${Math.min(100, simulation.afterWeightPct)}%` }}
                />
              </div>
              <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                {simulation.summary}
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[42px]"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={submitting || qtyNum <= 0 || priceNum <= 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors min-h-[42px] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" />
              )}
              <span>Portföye Aktar</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
