import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { WatchlistPageClient } from '@/components/watchlist/WatchlistPageClient';

export const metadata: Metadata = {
  title: 'Favorilerim & Takip Merkezi',
  description:
    'Portföyünüzde olmayan BIST hisselerini hedef alım bölgeleri, 52 haftalık konum, portföy sektör uyumu, KAP bildirimleri ve takvim akışıyla takip edin.',
};

export default function FavorilerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-[#004BFA]" />
        </div>
      }
    >
      <WatchlistPageClient />
    </Suspense>
  );
}
