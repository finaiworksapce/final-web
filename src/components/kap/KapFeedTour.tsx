'use client';

import React, { useMemo } from 'react';
import { PageTour, type PageTourStep } from '@/components/tour/PageTour';

export function KapFeedTour({ className = '' }: { className?: string }) {
  const steps: PageTourStep[] = useMemo(
    () => [
      {
        element: '#finai-kap-filters',
        title: 'Önemli Bildirimler, Tarih & Kategori Filtresi',
        description:
          'Varsayılan "Önemli Bildirimler" görünümü; rutin bildirimleri gizleyerek yalnızca fiyatı etkileyebilecek açıklamaları öne çıkarır. Tarih aralığı, kategori veya hisse koduyla aradığın bildirime saniyeler içinde ulaşabilirsin.',
        placement: 'bottom',
      },
      {
        element: '#finai-kap-list-sample',
        title: 'Kronolojik Bildirim Akışı',
        description:
          'En güncel KAP bildirimleri tarih sırasıyla burada listelenir. Herhangi bir satıra tıklayarak resmi bildirim içeriğini ve tablolarını inceleyebilir, hisse koduna tıklayarak doğrudan ilgili hissenin KAP sekmesine geçebilirsin.',
        placement: 'right',
      },
      {
        element: '#finai-kap-reader',
        title: 'Resmi Metin, Hızlı Özet ve Tablolar',
        description:
          'Seçtiğin bildirimin kısa özeti, temizlenmiş Türkçe metni, işlem tabloları ve resmi KAP bağlantıları bu alanda açılır.',
        placement: 'left',
      },
    ],
    []
  );

  return (
    <PageTour
      pageKey="kap"
      steps={steps}
      triggerId="finai-kap-tour-trigger"
      className={className}
    />
  );
}
