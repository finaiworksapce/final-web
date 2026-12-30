'use client';

import React, { useEffect, useState } from 'react';
import { X, Trash2, Loader2 } from 'lucide-react';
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
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#02041A]/60 backdrop-blur-sm p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-xl bg-white dark:bg-[#070E24] border border-slate-200/90 dark:border-white/12 shadow-2xl overflow-hidden font-sans"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/80 dark:border-white/10">
          <h3 className="text-base font-medium font-clash tracking-tight text-[#0E1E38] dark:text-white">
            {editingGroup ? 'Özel Listeyi Düzenle' : 'Yeni Takip Listesi'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.08] flex items-center justify-center text-slate-400 hover:text-[#0E1E38] dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#0E1E38] dark:text-[#D6E4FF]">
              Liste Adı
            </label>
            <input
              type="text"
              maxLength={40}
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-slate-50 dark:bg-[#02041A] border border-slate-200 dark:border-slate-700 text-sm font-medium text-[#0E1E38] dark:text-white focus:outline-none focus:border-[#004BFA]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#0E1E38] dark:text-[#D6E4FF]">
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
                    'w-7 h-7 rounded-full transition-transform cursor-pointer',
                    color === hex
                      ? 'scale-110 ring-2 ring-offset-2 ring-[#004BFA] dark:ring-offset-[#070E24]'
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
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors min-h-[38px] cursor-pointer"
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
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[38px] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={busy || !name.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0E1E38] hover:bg-[#040989] dark:bg-[#004BFA] dark:hover:bg-blue-600 text-white text-xs font-semibold min-h-[38px] disabled:opacity-50 cursor-pointer"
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
