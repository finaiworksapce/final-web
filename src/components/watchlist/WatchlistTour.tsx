'use client';

import React, { useMemo } from 'react';
import { PageTour, type PageTourStep } from '@/components/tour/PageTour';

interface WatchlistTourProps {
  className?: string;
}

export function WatchlistTour({ className = '' }: WatchlistTourProps) {
  const steps: PageTourStep[] = useMemo(
    () => [
      {
        element: '#finai-watchlist-search',
        title: 'Hızlı BIST Hisse Takibi',
        description:
          'İstediğin tüm BIST hisselerini buradan saniyeler içinde favorilere veya özel listelerine ekleyebilirsin. Portföyündeki BIST hisseleri de otomatik olarak Tümü ve Portföyüm kapsamına dahil edilir.',
        placement: 'bottom',
      },
      {
        element: '#finai-watchlist-groups',
        title: 'Özel İzleme Listeleri',
        description:
          'Varsayılan olarak tüm favorilerini tek ekranda görürsün; dilersen "Yeni Liste" ile kendi özel takip listelerini oluşturup hisselerini gruplayabilirsin.',
        placement: 'bottom',
      },
      {
        element: '#finai-watchlist-tabs',
        title: 'İzleme Listesi, KAP, Haberler ve Takvim',
        description:
          'İzleme Listesi sekmesinde hedef alım bandını, takibe aldığından beri getiriyi ve kişisel notlarını tek ekranda yönet. Diğer sekmelerden favorilerine ait KAP bildirimlerini, haberleri ve takvim verilerini takip et.',
        placement: 'top',
      },
    ],
    []
  );

  return (
    <PageTour
      pageKey="favoriler"
      steps={steps}
      triggerId="finai-watchlist-tour-trigger"
      className={className}
    />
  );
}
