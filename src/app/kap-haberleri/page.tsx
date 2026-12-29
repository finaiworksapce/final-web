import type { Metadata } from 'next';
import { AdaptiveAppShell } from '@/components/layout/AdaptiveAppShell';
import KapFeedPageClient from '@/components/kap/KapFeedPageClient';
import { FinAiFaqAccordion } from '@/components/seo/FinAiFaqAccordion';

export const revalidate = 120;

const baseUrl = 'https://finaiworkspace.com';
const pageUrl = `${baseUrl}/kap-haberleri`;

export const metadata: Metadata = {
  title: 'Son Dakika KAP Haberleri ve BIST Bildirimleri',
  description:
    'Borsa İstanbul son dakika KAP haberleri ve resmi şirket bildirimleri. Özel durum açıklamaları, yeni iş ilişkileri, temettü ve sermaye artırımları.',
  alternates: { canonical: pageUrl },
  openGraph: {
    title: 'Son Dakika KAP Haberleri ve BIST Bildirimleri | FinAI',
    description:
      'Borsa İstanbul şirketlerinin resmi KAP bildirimlerini hisse, tarih ve kategori filtreleriyle tek ekranda takip edin.',
    url: pageUrl,
    siteName: 'FinAI',
    locale: 'tr_TR',
    type: 'website',
    images: [
      {
        url: '/og/kap-haberleri.png',
        width: 1200,
        height: 630,
        alt: 'FinAI Son Dakika KAP Haberleri ve BIST Bildirimleri',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Son Dakika KAP Haberleri ve BIST Bildirimleri | FinAI',
    description:
      'Borsa İstanbul şirketlerinin resmi KAP bildirimlerini hisse, tarih ve kategori filtreleriyle tek ekranda takip edin.',
    images: ['/og/kap-haberleri.png'],
  },
};

const KAP_FAQ = [
  {
    question: 'KAP haberleri nedir ve yatırımcılar için neden önemlidir?',
    answer:
      'KAP (Kamuyu Aydınlatma Platformu) haberleri, Borsa İstanbul şirketlerinin sermaye piyasası mevzuatı gereği kamuya açıklamak zorunda olduğu resmi bildirimlerdir. Yeni iş ilişkileri, bedelsiz/bedelli sermaye artırımları, temettü kararları, bilanço tarihleri ve pay geri alımları doğrudan şirket fiyatlamasını etkiler.',
  },
  {
    question: 'Borsa İstanbul KAP haberleri nereden ve nasıl takip edilir?',
    answer:
      'FinAI KAP Akışı sayfasında tüm BIST şirketlerinin resmi KAP bildirimlerini hisse kodu, tarih aralığı ve bildirim kategorisine (Özel Durum, Temettü, Sermaye Artırımı, Yeni İş İlişkisi) göre anlık olarak filtreleyip okuyabilirsiniz.',
  },
  {
    question: 'Özel durum açıklamaları hisse fiyatını nasıl etkiler?',
    answer:
      'Özel durum açıklamaları; yeni ihale kazanımları, yatırım teşvikleri, ortaklık görüşmeleri, fabrika yatırımları veya borç yapılandırmaları gibi şirketin gelir ve kârlılığını doğrudan etkileyebilecek gelişmeleri içerdiği için piyasada en yakından takip edilen bildirim türüdür.',
  },
  {
    question: 'Sadece belirli bir hissenin geçmiş KAP bildirimlerini görebilir miyim?',
    answer:
      'Evet. Üstteki arama kutusuna ilgilendiğiniz hissenin kodunu (örneğin THYAO, ASELS, SASA, EREGL) yazarak yalnızca o şirkete ait tüm güncel ve arşivlenmiş KAP bildirimlerini tarih sırasıyla inceleyebilirsiniz.',
  },
];

export default function KapHaberleriPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Son Dakika KAP Haberleri ve Borsa İstanbul Resmi Bildirimleri',
        description:
          'Borsa İstanbul şirketlerinin resmi KAP bildirimleri, özel durum açıklamaları, sermaye artırımı ve temettü kararları.',
        inLanguage: 'tr-TR',
        isPartOf: { '@id': `${baseUrl}#website` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: baseUrl },
          { '@type': 'ListItem', position: 2, name: 'KAP Haberleri', item: pageUrl },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: KAP_FAQ.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      },
    ],
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <KapFeedPageClient />

      <FinAiFaqAccordion
        title="KAP Haberleri ve Şirket Bildirimleri Hakkında Sıkça Sorulan Sorular"
        items={KAP_FAQ}
      />
    </AdaptiveAppShell>
  );
}
