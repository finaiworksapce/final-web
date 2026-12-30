'use client';

import React, { useState } from 'react';
import { Briefcase, Loader2 } from 'lucide-react';
import { WatchlistFlagIcon } from '@/components/watchlist/WatchlistFlagIcon';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useUser } from '@/components/providers/UserProvider';
import { useWatchlist } from '@/components/providers/WatchlistProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { normalizeBistSymbol } from '@/types/watchlist';

interface FavoriteToggleButtonProps {
  symbol: string;
  displayName?: string | null;
  currentPrice?: number | null;
  variant?: 'icon' | 'pill' | 'compact';
  className?: string;
  showPortfolioBadge?: boolean;
}

export function FavoriteToggleButton({
  symbol,
  displayName,
  currentPrice,
  variant = 'icon',
  className,
  showPortfolioBadge = true,
}: FavoriteToggleButtonProps) {
  const router = useRouter();
  const { isAuthenticated } = useUser();
  const { isFavorited, isInPortfolio, toggleFavorite } = useWatchlist();
  const { addToast } = useToast();
  const [busy, setBusy] = useState(false);

  const cleanSym = normalizeBistSymbol(symbol);
  if (!cleanSym) return null;

  const inPortfolio = isInPortfolio(cleanSym);
  const favorited = isFavorited(cleanSym);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (busy) return;

    if (!isAuthenticated) {
      addToast('Hisse favorilemek için giriş yapmalısınız.', 'error');
      router.push('/login');
      return;
    }

    if (inPortfolio) {
      addToast(
        `${cleanSym} zaten portföyünüzde yer alıyor. Favoriler portföy dışı takip içindir.`,
        'error'
      );
      return;
    }

    setBusy(true);
    try {
      await toggleFavorite(cleanSym, {
        displayName: displayName || undefined,
        addedPrice: currentPrice && currentPrice > 0 ? currentPrice : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  // State 1: Strictly in portfolio -> show clean non-favoritable "Portföyde" indicator
  if (inPortfolio) {
    if (!showPortfolioBadge) return null;

    if (variant === 'pill') {
      return (
        <button
          type="button"
          onClick={handleClick}
          title={`${cleanSym} portföyünüzde bulunuyor`}
          aria-label={`${cleanSym} portföyünüzde`}
          className={cn(
            'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-default select-none',
            'bg-emerald-50/90 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
            className
          )}
        >
          <Briefcase className="w-3.5 h-3.5 shrink-0" />
          <span>Portföyde</span>
        </button>
      );
    }

    if (variant === 'compact') {
      return (
        <span
          onClick={handleClick}
          title={`${cleanSym} zaten portföyünüzde`}
          className={cn(
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border shrink-0',
            'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
            className
          )}
        >
          <Briefcase className="w-3 h-3" />
          Portföyde
        </span>
      );
    }

    return (
      <button
        type="button"
        onClick={handleClick}
        title={`${cleanSym} zaten portföyünüzde`}
        aria-label={`${cleanSym} portföyünüzde`}
        className={cn(
          'inline-flex items-center justify-center w-8 h-8 rounded-xl border transition-colors shrink-0',
          'bg-emerald-50/80 text-emerald-600 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
          className
        )}
      >
        <Briefcase className="w-3.5 h-3.5" />
      </button>
    );
  }

  // State 2 & 3: Favorited vs Not Favorited (FinAi Menü Rengi Yatay Bayrak Simgesi)
  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-pressed={favorited}
        aria-label={favorited ? `${cleanSym} favorilerden çıkar` : `${cleanSym} favorilere ekle`}
        className={cn(
          'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all active:scale-95 min-h-[38px] cursor-pointer',
          favorited
            ? 'bg-[#040989] text-white border-[#040989] hover:bg-[#02041A] dark:bg-[#004BFA] dark:border-[#5B80FF]/60 dark:hover:bg-blue-600'
            : 'bg-white text-[#040989] border-slate-200/90 hover:border-[#004BFA]/50 hover:bg-[#D6E4FF]/30 dark:bg-[#0B1228] dark:text-[#F5F7FA] dark:border-slate-700 dark:hover:border-[#5B80FF]/60',
          className
        )}
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <WatchlistFlagIcon
            filled={favorited}
            className={cn(
              'w-3.5 h-3.5',
              favorited ? 'text-white' : 'text-[#040989]/60 dark:text-[#93C5FD]'
            )}
          />
        )}
        <span>{favorited ? 'Takipte' : 'Favorile'}</span>
      </button>
    );
  }

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-pressed={favorited}
        title={favorited ? 'Favorilerden çıkar' : 'Favorilere ekle'}
        aria-label={favorited ? `${cleanSym} favorilerden çıkar` : `${cleanSym} favorilere ekle`}
        className={cn(
          'inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold border transition-all active:scale-95 shrink-0 cursor-pointer',
          favorited
            ? 'bg-[#040989] text-white border-[#040989] dark:bg-[#004BFA] dark:border-[#5B80FF]/60'
            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#004BFA]/45 hover:text-[#040989] dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
          className
        )}
      >
        {busy ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <WatchlistFlagIcon
            filled={favorited}
            className={cn(
              'w-3 h-3',
              favorited ? 'text-white' : 'text-[#040989]/55 dark:text-[#93C5FD]'
            )}
          />
        )}
        <span>{favorited ? 'Takipte' : 'Favorile'}</span>
      </button>
    );
  }

  // Default: 'icon'
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={favorited}
      title={favorited ? `${cleanSym} favorilerden çıkar` : `${cleanSym} favorilere ekle`}
      aria-label={favorited ? `${cleanSym} favorilerden çıkar` : `${cleanSym} favorilere ekle`}
      className={cn(
        'inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-all active:scale-90 shrink-0 cursor-pointer',
        favorited
          ? 'bg-[#040989]/10 text-[#040989] border-[#040989]/30 hover:bg-[#040989]/15 dark:bg-[#004BFA]/20 dark:text-[#93C5FD] dark:border-[#5B80FF]/45'
          : 'bg-white/80 text-slate-400 border-slate-200/80 hover:text-[#040989] hover:border-[#040989]/35 hover:bg-[#D6E4FF]/25 dark:bg-[#0B1228]/80 dark:text-slate-400 dark:border-slate-700/80 dark:hover:text-[#93C5FD]',
        className
      )}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#004BFA]" />
      ) : (
        <WatchlistFlagIcon
          filled={favorited}
          className={cn(
            'w-3.5 h-3.5',
            favorited ? 'text-[#040989] dark:text-[#5B80FF] scale-105' : ''
          )}
        />
      )}
    </button>
  );
}
