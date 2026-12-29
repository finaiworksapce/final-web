'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { X, Briefcase, ArrowRight, Loader2, Info, PieChart } from 'lucide-react';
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
  const { refreshWatchlist } = useWatchlist();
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

      await Promise.all([refreshDashboardData(), refreshWatchlist()]);
      addToast(
        `${item.symbol} portföyünüze eklendi ve favorilerden otomatik çıkarıldı.`,
        'success'
      );
      onClose();
    } catch (err: any) {
      addToast(err?.message || 'Portföye ekleme sırasında hata oluştu.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/75 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/30 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-[#02041A] via-[#040989] to-[#02041A] text-white">
          <div className="flex items-center gap-3 min-w-0">
            <StockLogo symbol={item.symbol} className="w-10 h-10 ring-2 ring-white/25 bg-white" />
            <div className="min-w-0">
              <div className="text-base font-semibold tracking-tight flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-emerald-300" />
                <span>{item.symbol} — Portföye Al</span>
              </div>
              <p className="text-[11px] text-[#D6E4FF]/80 truncate">
                Takip listesinden portföye hızlı geçiş &amp; canlı sektör simülasyonu
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#D6E4FF]/35 dark:bg-[#004BFA]/15 border border-[#004BFA]/20 text-xs text-[#040989] dark:text-[#D6E4FF]">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#004BFA]" />
            <p className="leading-relaxed">
              Onayladığınızda <strong>{item.symbol}</strong> portföyünüze işlenecek ve katı ayrım kuralı gereği takip listenizden otomatik olarak çıkarılacaktır.
            </p>
          </div>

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
