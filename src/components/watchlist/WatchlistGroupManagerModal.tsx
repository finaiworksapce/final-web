'use client';

import React, { useEffect, useState } from 'react';
import { X, FolderPlus, Trash2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { WATCHLIST_COLOR_PALETTE, type WatchlistGroup } from '@/types/watchlist';

interface WatchlistGroupManagerModalProps {
  isOpen: boolean;
  editingGroup: WatchlistGroup | null;
  onClose: () => void;
  onCreate: (name: string, color: string) => Promise<void>;
  onUpdate: (id: string, name: string, color: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function WatchlistGroupManagerModal({
  isOpen,
  editingGroup,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: WatchlistGroupManagerModalProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(WATCHLIST_COLOR_PALETTE[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editingGroup) {
      setName(editingGroup.name);
      setColor(editingGroup.color || WATCHLIST_COLOR_PALETTE[0]);
    } else {
      setName('');
      setColor(WATCHLIST_COLOR_PALETTE[0]);
    }
  }, [editingGroup, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      if (editingGroup) {
        await onUpdate(editingGroup.id, trimmed, color);
      } else {
        await onCreate(trimmed, color);
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!editingGroup || !onDelete) return;
    setBusy(true);
    try {
      await onDelete(editingGroup.id);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/75 backdrop-blur-md p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/30 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-[#02041A] via-[#040989] to-[#02041A] text-white">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[#D6E4FF]" />
            <h3 className="text-sm font-semibold">
              {editingGroup ? 'Özel Listeyi Düzenle' : 'Yeni Takip Listesi'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#040989] dark:text-[#D6E4FF]">
              Liste Adı
            </label>
            <input
              type="text"
              maxLength={40}
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Temettü Adayları, Alım Fırsatı..."
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#040989] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#004BFA]/30"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#040989] dark:text-[#D6E4FF]">
              Liste Rengi
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {WATCHLIST_COLOR_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Renk ${hex}`}
                  className={cn(
                    'w-8 h-8 rounded-full transition-transform',
                    color === hex
                      ? 'scale-110 ring-2 ring-offset-2 ring-[#004BFA] dark:ring-offset-[#0B1228]'
                      : 'opacity-80 hover:opacity-100'
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            {editingGroup && onDelete ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors min-h-[40px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Listeyi Sil</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={busy || !name.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#004BFA] hover:bg-[#040989] text-white text-xs font-semibold min-h-[40px] disabled:opacity-50"
              >
                {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingGroup ? 'Güncelle' : 'Oluştur'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
