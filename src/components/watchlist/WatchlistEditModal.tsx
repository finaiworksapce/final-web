'use client';

import React, { useEffect, useState } from 'react';
import { X, Target, Tag, StickyNote, Folder, Flame, Loader2 } from 'lucide-react';
import StockLogo from '@/components/StockLogo';
import { cn } from '@/lib/utils';
import {
  WATCHLIST_PRIORITY_META,
  WATCHLIST_THESIS_TAGS,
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
  const [thesisTags, setThesisTags] = useState<string[]>([]);
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setGroupId(item.groupId || '');
    setTargetBuyPrice(item.targetBuyPrice !== null ? String(item.targetBuyPrice) : '');
    setTargetBuyLow(item.targetBuyLow !== null ? String(item.targetBuyLow) : '');
    setPriority(item.priority || 'medium');
    setThesisTags(item.thesisTags || []);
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

  const toggleTag = (tag: string) => {
    setThesisTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 8 ? [...prev, tag] : prev
    );
  };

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
        thesisTags,
        note: note.trim() ? note.trim() : null,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/75 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/30 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-gradient-to-r from-[#02041A] via-[#040989] to-[#02041A] text-white">
          <div className="flex items-center gap-3 min-w-0">
            <StockLogo symbol={item.symbol} className="w-10 h-10 ring-2 ring-white/25 bg-white" />
            <div className="min-w-0">
              <div className="text-base font-semibold tracking-tight flex items-center gap-2">
                <span>{item.symbol}</span>
                {currentPrice ? (
                  <span className="text-xs font-normal px-2 py-0.5 rounded-lg bg-white/15 border border-white/20 tabular-nums">
                    Canlı: {formatTry(currentPrice)}
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] text-[#D6E4FF]/80 truncate">
                {item.displayName || item.symbol} — Takip Stratejisi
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

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Priority */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#040989] dark:text-[#D6E4FF]">
              <Flame className="w-3.5 h-3.5 text-[#004BFA]" />
              Takip Önceliği
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['high', 'medium', 'low'] as WatchlistPriority[]).map((p) => {
                const meta = WATCHLIST_PRIORITY_META[p];
                const active = priority === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={cn(
                      'py-2.5 px-2 rounded-xl text-xs font-semibold border transition-all min-h-[42px] flex items-center justify-center gap-1.5',
                      active
                        ? 'bg-[#040989] text-white border-[#040989] shadow-sm dark:bg-[#004BFA] dark:border-[#5B80FF]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-900/60 dark:text-slate-300 dark:border-slate-700'
                    )}
                  >
                    <span className={cn('w-2 h-2 rounded-full', active ? 'bg-white' : meta.dotClass)} />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Target Buy Zone */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#040989] dark:text-[#D6E4FF]">
                <Target className="w-3.5 h-3.5 text-emerald-600" />
                Hedef Alım Bölgesi (₺)
              </label>
              {previewZone.status !== 'none' && (
                <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full border', previewZone.badgeClass)}>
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
                  placeholder={currentPrice ? `Örn: ${(currentPrice * 0.92).toFixed(2)}` : 'Örn: 285.00'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#040989] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30"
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
                  placeholder={currentPrice ? `Örn: ${(currentPrice * 0.85).toFixed(2)}` : 'Örn: 265.00'}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#040989] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30"
                />
              </div>
            </div>
            {currentPrice && currentPrice > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[5, 10, 15].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setTargetBuyPrice((currentPrice * (1 - pct / 100)).toFixed(2))}
                    className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#D6E4FF]/70 text-slate-600 hover:text-[#040989] dark:bg-slate-800 dark:text-slate-300 transition-colors"
                  >
                    -%{pct} ({(currentPrice * (1 - pct / 100)).toFixed(2)} ₺)
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Custom List Selector */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#040989] dark:text-[#D6E4FF]">
              <Folder className="w-3.5 h-3.5 text-[#004BFA]" />
              Özel Liste
            </label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#040989] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30"
            >
              <option value="">Grupsuz (Tümü içinde)</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Thesis Tags */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#040989] dark:text-[#D6E4FF]">
              <Tag className="w-3.5 h-3.5 text-[#004BFA]" />
              Yatırım Tezi Etiketleri
            </label>
            <div className="flex flex-wrap gap-1.5">
              {WATCHLIST_THESIS_TAGS.map((tag) => {
                const selected = thesisTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={cn(
                      'px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all',
                      selected
                        ? 'bg-[#004BFA] text-white border-[#004BFA] shadow-2xs'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#004BFA]/40 dark:bg-slate-900/60 dark:text-slate-300 dark:border-slate-700'
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal Note */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#040989] dark:text-[#D6E4FF]">
                <StickyNote className="w-3.5 h-3.5 text-[#004BFA]" />
                Kişisel Takip Notu
              </label>
              <span className="text-[10px] text-slate-400">{note.length}/500</span>
            </div>
            <textarea
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn: 3Ç bilançosunda FAVÖK marjı %20 üstü gelirse 280 ₺ altında kademeli alım planlıyorum..."
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm text-[#040989] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-h-[42px]"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#040989] text-white text-xs font-semibold transition-colors shadow-sm min-h-[42px] disabled:opacity-60"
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
