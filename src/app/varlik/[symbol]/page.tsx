import { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import StockDetailClient from './stock-detail-client';
import { AdaptiveAppShell } from '@/components/layout/AdaptiveAppShell';
import halkarzAboutDb from '@/data/halkarz_about_db.json';
import { sectorMapping } from '@/data/sectorMapping';
import { FinAiArchiveReader } from '@/lib/api/finai-archive-reader';
import { SEO_PUBLIC_STOCK_SYMBOL_SET } from '@/lib/seo-public-stock-symbols';
import {
  SEO_STOCK_NAMES,
  extractBilancoSeoSummary,
  getPriorityStaticStockSymbols,
  getSymbolCalendarAlerts,
  isNonCorporateInstrument,
  loadStaticBilancoForSeo,
} from '@/lib/seo-bilanco-helper';

// 1 saatte bir arka planda statik HTML'i güncelle (ISR)
export const revalidate = 3600;
export const fetchCache = "force-cache";
export const dynamicParams = true;

// Build anında en yüksek arama hacimli BIST 100 hisselerini önceden statik olarak üret
export async function generateStaticParams() {
  return getPriorityStaticStockSymbols(100).map((symbol) => ({
    symbol,
  }));
}

const STOCK_NAMES = SEO_STOCK_NAMES;

interface PageProps {
  params: Promise<{ symbol: string }>;
}

const getCompanyProfile = cache(async (symbol: string) => {
  try {
    return await FinAiArchiveReader.getProfile(symbol);
  } catch {
    return null;
  }
});

const getCachedBilanco = cache(async (symbol: string) => {
  if (isNonCorporateInstrument(symbol)) return null;
  return await loadStaticBilancoForSeo(symbol);
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const rawSymbol = resolvedParams.symbol || 'ASELS';
  const symbol = rawSymbol.toUpperCase().replace('.IS', '').trim();

  const [profile, bilancoDataset] = await Promise.all([
    getCompanyProfile(symbol),
    getCachedBilanco(symbol),
  ]);

  const nonCorporate = isNonCorporateInstrument(symbol);
  const fullName = profile?.companyName || STOCK_NAMES[symbol] || symbol;
  const isKnownStock =
    SEO_PUBLIC_STOCK_SYMBOL_SET.has(symbol) ||
    Boolean(bilancoDataset) ||
    Boolean(STOCK_NAMES[symbol]) ||
    Boolean(profile?.companyName && (profile.businessSummary || profile.sector));

  const bilancoSummary =
    !nonCorporate && bilancoDataset ? extractBilancoSeoSummary(bilancoDataset, fullName) : null;

  const cleanCompanyName =
    fullName !== symbol
      ? fullName.replace(/\s+(A\.Ş\.|A\.O\.|T\.A\.Ş\.|A\.S\.|Anonim Şirketi|Ortaklığı).*$/i, '').trim()
      : '';

  let title: string;
  let description: string;

  if (nonCorporate) {
    title = cleanCompanyName
      ? `${cleanCompanyName} (${symbol}) Canlı Fiyatı ve Grafik`
      : `${symbol} Canlı Fiyatı ve Piyasa Grafiği`;
    description = `${fullName} (${symbol}) canlı piyasa fiyatı, anlık değişim grafiği ve teknik piyasa verileri FinAi'da.`.slice(0, 155);
  } else {
    const shortName = cleanCompanyName.length > 22
      ? cleanCompanyName.split(' ').slice(0, 2).join(' ')
      : cleanCompanyName;
    title = shortName && shortName.toUpperCase() !== symbol
      ? `${symbol} Hisse Fiyatı ve Grafik (${shortName})`
      : `${symbol} Hisse Fiyatı, Canlı Grafik ve Analiz`;
    const subject = fullName === symbol ? `${symbol} hissesi` : `${fullName} (${symbol})`;
    description = bilancoSummary
      ? bilancoSummary.metaDescription.slice(0, 155)
      : `${subject} canlı hisse fiyatı, anlık grafik, değerleme çarpanları (F/K, PD/DD) ve yapay zekâ destekli şirket analizi FinAI'da.`.slice(0, 155);
  }

  const socialTitle = `${title} | FinAI`;
  const subject = fullName === symbol ? `${symbol} hissesi` : `${fullName} (${symbol})`;

  // layout.tsx içinde template: "%s | FinAI" bulunduğu için title'a tekrar "| FinAI" eklenmez
  return {
    title,
    description,
    openGraph: {
      title: socialTitle,
      description,
      url: `https://finaiworkspace.com/varlik/${symbol}`,
      siteName: 'FinAI',
      locale: 'tr_TR',
      type: 'website',
      images: [
        {
          url: '/icon-512.png',
          width: 512,
          height: 512,
          alt: `${subject} FinAI`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
    },
    alternates: {
      canonical: `https://finaiworkspace.com/varlik/${symbol}`,
    },
    ...(!isKnownStock ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  const rawSymbol = resolvedParams.symbol || 'ASELS';
  const symbol = rawSymbol.toUpperCase().replace('.IS', '').trim();
  if (rawSymbol !== symbol) permanentRedirect(`/varlik/${symbol}`);

  const [profile, bilancoDataset, calendarAlert] = await Promise.all([
    getCompanyProfile(symbol),
    getCachedBilanco(symbol),
    getSymbolCalendarAlerts(symbol),
  ]);

  const nonCorporate = isNonCorporateInstrument(symbol);
  const fullName = profile?.companyName || STOCK_NAMES[symbol] || symbol;
  const about = profile?.businessSummary || (halkarzAboutDb as Record<string, string>)[symbol] || null;
  const hasCompanyIdentity = !nonCorporate && Boolean(profile?.companyName || STOCK_NAMES[symbol] || about || bilancoDataset);
  const bilancoSummary =
    !nonCorporate && bilancoDataset ? extractBilancoSeoSummary(bilancoDataset, fullName) : null;

  const sector = bilancoSummary?.sektor || (sectorMapping as Record<string, string>)[symbol] || 'Borsa İstanbul';
  const pageUrl = `https://finaiworkspace.com/varlik/${symbol}`;

  // Google JSON-LD Yapılandırılmış Veri (Schema.org) — yalnızca görünür içerikle %100 uyumlu
  const graphNodes: Record<string, unknown>[] = [
    {
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      "url": pageUrl,
      "name": bilancoSummary
        ? `${fullName} (${symbol}) Hisse Fiyatı ve ${bilancoSummary.latestPeriodShort} Bilanço Analizi`
        : `${fullName} (${symbol}) Canlı Fiyat ve Analiz`,
      "inLanguage": "tr-TR",
      ...(bilancoSummary?.updatedAt ? { "dateModified": bilancoSummary.updatedAt } : {}),
      "breadcrumb": { "@id": `${pageUrl}#breadcrumb` },
      ...(hasCompanyIdentity ? { "mainEntity": { "@id": `${pageUrl}#corporation` } } : {}),
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Ana Sayfa",
          "item": "https://finaiworkspace.com",
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "BIST Varlıklar ve Bilançolar",
          "item": "https://finaiworkspace.com/varlik",
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": symbol,
          "item": pageUrl,
        },
      ],
    },
  ];

  if (hasCompanyIdentity) {
    graphNodes.push({
      "@type": "Corporation",
      "@id": `${pageUrl}#corporation`,
      "name": fullName,
      "tickerSymbol": `BIST:${symbol}`,
      ...(about ? { "description": about.slice(0, 300) } : {}),
      "url": pageUrl,
    });
  }

  if (bilancoSummary) {
    graphNodes.push({
      "@type": "Dataset",
      "@id": `${pageUrl}#bilanco-dataset`,
      "name": `${fullName} (${symbol}) Resmi BIST Mali Tabloları (${bilancoSummary.periodRange})`,
      "description": bilancoSummary.narrativeParagraphs.join(' ').slice(0, 400) || bilancoSummary.metaDescription,
      "url": `${pageUrl}/bilanco`,
      "license": "https://finaiworkspace.com/legal/terms",
      "isAccessibleForFree": true,
      "inLanguage": "tr-TR",
      "dateModified": bilancoSummary.updatedAt,
      "temporalCoverage": bilancoSummary.periodRange.replace(' - ', '/'),
      "creator": {
        "@type": "Organization",
        "name": "FinAI",
        "url": "https://finaiworkspace.com",
      },
      "variableMeasured": bilancoSummary.metrics.map((m) => m.label),
      "keywords": [
        `${symbol} bilanço`,
        `${symbol} gelir tablosu`,
        `${symbol} ${bilancoSummary.latestPeriodShort} bilanço`,
        `${sector} hisseleri`,
      ],
    });

    if (bilancoSummary.faqItems.length > 0) {
      graphNodes.push({
        "@type": "FAQPage",
        "@id": `${pageUrl}#faq`,
        "mainEntity": bilancoSummary.faqItems.map((item) => ({
          "@type": "Question",
          "name": item.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.answer,
          },
        })),
      });
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": graphNodes,
  };

  return (
    <AdaptiveAppShell hideTopBar>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <StockDetailClient
        symbol={symbol}
        initialBilancoDataset={bilancoDataset}
        bilancoSummary={bilancoSummary}
        calendarAlert={calendarAlert}
      />
    </AdaptiveAppShell>
  );
}
