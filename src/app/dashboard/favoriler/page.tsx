import type { Metadata } from 'next';
import { WatchlistPageClient } from '@/components/watchlist/WatchlistPageClient';

export const metadata: Metadata = {
  title: 'Favorilerim & Takip Merkezi',
  description:
    'Portföyünüzde olmayan BIST hisselerini hedef alım bölgeleri, 52 haftalık konum, portföy sektör uyumu, KAP bildirimleri ve takvim akışıyla takip edin.',
};

export default function FavorilerPage() {
  return <WatchlistPageClient />;
}
