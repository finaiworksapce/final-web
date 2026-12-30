'use client';

import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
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
  const { isFavorited, toggleFavorite } = useWatchlist();
  const { addToast } = useToast();
  const [busy, setBusy] = useState(false);

  const cleanSym = normalizeBistSymbol(symbol);
  if (!cleanSym) return null;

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

  // Favorited vs Not Favorited (FinAi Menü Rengi Yatay Bayrak Simgesi — portföy hisseleri dahil tüm BIST hisselerinde aktif)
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
          'inline-flex items-center gap-1 px-2.5 py-2 md:px-2 md:py-1 rounded-lg text-[11px] font-bold border transition-all active:scale-95 shrink-0 cursor-pointer',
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

  // Default: 'icon' (kutusuz, sade ikon)
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={favorited}
      title={favorited ? `${cleanSym} favorilerden çıkar` : `${cleanSym} favorilere ekle`}
      aria-label={favorited ? `${cleanSym} favorilerden çıkar` : `${cleanSym} favorilere ekle`}
      className={cn(
        'inline-flex items-center justify-center w-9 h-9 md:w-7 md:h-7 bg-transparent border-0 transition-transform active:scale-90 hover:scale-110 shrink-0 cursor-pointer',
        favorited
          ? 'text-[#040989] dark:text-[#5B80FF]'
          : 'text-slate-400 hover:text-[#040989] dark:text-slate-400 dark:hover:text-[#93C5FD]',
        className
      )}
    >
      {busy ? (
        <Loader2 className="w-4 h-4 animate-spin text-[#004BFA]" />
      ) : (
        <WatchlistFlagIcon
          filled={favorited}
          className={cn(
            'w-4 h-4 transition-transform',
            favorited ? 'text-[#040989] dark:text-[#5B80FF] scale-105' : ''
          )}
        />
      )}
    </button>
  );
}
