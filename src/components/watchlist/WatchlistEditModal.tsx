'use client';

import React, { useEffect, useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import StockLogo from '@/components/StockLogo';
import { cn } from '@/lib/utils';
import {
  type WatchlistGroup,
  type WatchlistItem,
  type WatchlistPriority,
} from '@/types/watchlist';
import { computeBuyZoneStatus, formatTry } from '@/lib/watchlist-helpers';

interface WatchlistEditModalProps {
  isOpen: boolean;
  item: WatchlistItem | null;
  currentPrice?: number | null;
  groups: WatchlistGroup[];
  onClose: () => void;
  onSave: (
    itemId: string,
    updates: {
      groupId: string | null;
      targetBuyPrice: number | null;
      targetBuyLow: number | null;
      priority: WatchlistPriority;
      thesisTags: string[];
      note: string | null;
    }
  ) => Promise<void>;
}

export function WatchlistEditModal({
  isOpen,
  item,
  currentPrice,
  groups,
  onClose,
  onSave,
}: WatchlistEditModalProps) {
  const [groupId, setGroupId] = useState<string>('');
  const [targetBuyPrice, setTargetBuyPrice] = useState<string>('');
  const [targetBuyLow, setTargetBuyLow] = useState<string>('');
  const [priority, setPriority] = useState<WatchlistPriority>('medium');
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setGroupId(item.groupId || '');
    setTargetBuyPrice(item.targetBuyPrice !== null ? String(item.targetBuyPrice) : '');
    setTargetBuyLow(item.targetBuyLow !== null ? String(item.targetBuyLow) : '');
    setPriority(item.priority || 'medium');
    setNote(item.note || '');
  }, [item]);

  if (!isOpen || !item) return null;

  const parsedTarget = targetBuyPrice.trim() ? Number(targetBuyPrice.replace(',', '.')) : null;
  const parsedLow = targetBuyLow.trim() ? Number(targetBuyLow.replace(',', '.')) : null;
  const previewZone = computeBuyZoneStatus(
    currentPrice,
    parsedTarget && parsedTarget > 0 ? parsedTarget : null,
    parsedLow && parsedLow > 0 ? parsedLow : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanTarget =
        parsedTarget && Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : null;
      const cleanLow =
        parsedLow &&
        Number.isFinite(parsedLow) &&
        parsedLow > 0 &&
        (!cleanTarget || parsedLow <= cleanTarget)
          ? parsedLow
          : null;

      await onSave(item.id, {
        groupId: groupId || null,
        targetBuyPrice: cleanTarget,
        targetBuyLow: cleanLow,
        priority,
        thesisTags: item.thesisTags || [],
        note: note.trim() ? note.trim() : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/60 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-xl bg-white dark:bg-[#070E24] border border-slate-200/90 dark:border-white/12 shadow-2xl font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Editorial Header — Kutusuz Fiyat, Sade Hiyerarşi */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200/80 dark:border-white/10">
          <div className="flex items-center gap-3.5 min-w-0">
            <StockLogo
              symbol={item.symbol}
              className="w-10 h-10 ring-1 ring-slate-200/90 dark:ring-white/15 shrink-0"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h2 className="text-xl font-medium font-clash tracking-tight text-[#0E1E38] dark:text-white leading-none">
                  {item.symbol}
                </h2>
                {currentPrice ? (
                  <>
                    <span className="text-slate-300 dark:text-slate-600 text-xs">·</span>
                    <span className="text-sm font-semibold text-[#0E1E38] dark:text-slate-100 tabular-nums">
                      {formatTry(currentPrice)}
                    </span>
                  </>
                ) : null}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Target Buy Zone */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#0E1E38] dark:text-[#D6E4FF]">
                Hedef Alım Bölgesi (₺)
              </label>
              {previewZone.status !== 'none' && (
                <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-md border', previewZone.badgeClass)}>
                  {previewZone.label}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">
                  Hedef Alım Fiyatı (Üst Sınır)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={targetBuyPrice}
                  onChange={(e) => setTargetBuyPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA]"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">
                  Alt Bant (Opsiyonel)
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={targetBuyLow}
                  onChange={(e) => setTargetBuyLow(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA]"
                />
              </div>
            </div>
          </div>

          {/* Custom List Selector (Yalnızca kullanıcının kendi oluşturduğu listeler) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0E1E38] dark:text-[#D6E4FF]">
              Özel Liste
            </label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA]"
            >
              <option value="">Grupsuz (Tümü içinde)</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Personal Note */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#0E1E38] dark:text-[#D6E4FF]">
                Kişisel Takip Notu
              </label>
              <span className="text-[10px] text-slate-400 tabular-nums">{note.length}/500</span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full p-3 rounded-lg bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA] resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[38px] cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#0E1E38] hover:bg-[#040989] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white text-xs font-semibold transition-colors min-h-[38px] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Değişiklikleri Kaydet</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
