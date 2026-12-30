'use client';

import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useUser } from '@/components/providers/UserProvider';
import { useWatchlist } from '@/components/providers/WatchlistProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { WatchlistFlagIcon } from '@/components/watchlist/WatchlistFlagIcon';
import type { FavoriteCalendarEvent } from '@/types/watchlist';

interface CalendarFavoriteButtonProps {
  event: Omit<FavoriteCalendarEvent, 'createdAt'>;
  className?: string;
}

/**
 * Takvimlerdeki gelecek (henüz gerçekleşmemiş) etkinlikler için FinAi menü renginde yatay bayrak favori butonu.
 */
export function CalendarFavoriteButton({ event, className }: CalendarFavoriteButtonProps) {
  const router = useRouter();
  const { isAuthenticated } = useUser();
  const { isCalendarEventFavorited, toggleCalendarFavorite } = useWatchlist();
  const { addToast } = useToast();
  const [busy, setBusy] = useState(false);

  const favorited = isCalendarEventFavorited(event.eventKey);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;

    if (!isAuthenticated) {
      addToast('Takvim verisini favorilemek için giriş yapmalısınız.', 'error');
      router.push('/login');
      return;
    }

    setBusy(true);
    try {
      await toggleCalendarFavorite(event);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={favorited}
      title={favorited ? 'Takvim favorilerinden çıkar' : 'Gelecek takvim verisini favorile'}
      aria-label={favorited ? `${event.title} favorilerden çıkar` : `${event.title} favorilere ekle`}
      className={cn(
        'inline-flex items-center justify-center w-7 h-7 rounded-md transition-colors cursor-pointer shrink-0',
        favorited
          ? 'text-[#040989] dark:text-[#5B80FF] bg-[#040989]/10 dark:bg-[#004BFA]/20 hover:bg-[#040989]/15'
          : 'text-slate-300 dark:text-slate-600 hover:text-[#040989] dark:hover:text-[#93C5FD] hover:bg-slate-100 dark:hover:bg-white/[0.06]',
        className
      )}
    >
      {busy ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#004BFA]" />
      ) : (
        <WatchlistFlagIcon filled={favorited} className="w-3.5 h-3.5" />
      )}
    </button>
  );
}
