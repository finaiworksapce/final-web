import type { Metadata } from 'next';
import { AdaptiveAppShell } from '@/components/layout/AdaptiveAppShell';
import KapFeedPageClient from '@/components/kap/KapFeedPageClient';

export const revalidate = 120;

const baseUrl = 'https://finaiworkspace.com';

export const metadata: Metadata = {
  title: 'Canlı KAP Haber Akışı | Borsa İstanbul Resmi Şirket Bildirimleri',
  description:
    'Borsa İstanbul şirketlerinin Kamuyu Aydınlatma Platformu (KAP) bildirimlerini tek tek inceleyin. Özel durum açıklamaları, sermaye artırımı, temettü, yeni iş ilişkileri ve SPK kararları FinAi KAP Akışı ekranında.',
  alternates: { canonical: `${baseUrl}/kap-haberleri` },
  openGraph: {
    title: 'FinAi KAP Haber Akışı | Resmi Borsa İstanbul Bildirimleri',
    description:
      'Borsa İstanbul şirketlerine ait resmi KAP bildirimlerini hisse ve kategori bazında tek tek okuyun.',
    url: `${baseUrl}/kap-haberleri`,
    siteName: 'FinAI',
    locale: 'tr_TR',
    type: 'website',
  },
};

export default function KapHaberleriPage() {
  return (
    <AdaptiveAppShell>
      <KapFeedPageClient />
    </AdaptiveAppShell>
  );
}
