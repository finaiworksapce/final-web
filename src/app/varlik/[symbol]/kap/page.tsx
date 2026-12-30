import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import StockDetailClient from "../stock-detail-client";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import {
  SEO_STOCK_NAMES,
  extractBilancoSeoSummary,
  getPriorityStaticStockSymbols,
  getSymbolCalendarAlerts,
  isNonCorporateInstrument,
  loadStaticBilancoForSeo,
} from "@/lib/seo-bilanco-helper";

export const revalidate = 1800;
export const fetchCache = "force-cache";

const BASE_URL = "https://finaiworkspace.com";

export function generateStaticParams() {
  return getPriorityStaticStockSymbols(100)
    .filter((s) => !isNonCorporateInstrument(s))
    .map((symbol) => ({ symbol }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ symbol: string }>;
}): Promise<Metadata> {
  const { symbol: rawSymbol } = await params;
  const symbol = decodeURIComponent(rawSymbol).toUpperCase().trim();

  if (isNonCorporateInstrument(symbol)) {
    return {
      title: `${symbol} | FinAI`,
      robots: { index: false, follow: true },
    };
  }

  const fullName = SEO_STOCK_NAMES[symbol] || `${symbol} A.Ş.`;
  const pageUrl = `${BASE_URL}/varlik/${symbol}/kap`;
  const title = `${symbol} KAP Haberleri ve Son Dakika Bildirimleri`;
  const description = `${fullName} (${symbol}) son dakika KAP haberleri, resmi özel durum açıklamaları, yeni iş ilişkileri, temettü ve bilanço bildirimleri FinAI'da.`.slice(
    0,
    155
  );

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title: `${title} | FinAI`,
      description,
      url: pageUrl,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website",
      images: [
        {
          url: "/og/kap-haberleri.png",
          width: 1200,
          height: 630,
          alt: `${symbol} KAP Haberleri ve Resmi Bildirimler`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | FinAI`,
      description,
      images: ["/og/kap-haberleri.png"],
    },
  };
}

export default async function StockKapPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: rawSymbol } = await params;
  const decoded = decodeURIComponent(rawSymbol).trim();
  const symbol = decoded.toUpperCase();

  if (decoded !== symbol) {
    permanentRedirect(`/varlik/${symbol}/kap`);
  }

  if (isNonCorporateInstrument(symbol)) {
    notFound();
  }

  const fullName = SEO_STOCK_NAMES[symbol] || `${symbol} A.Ş.`;
  const pageUrl = `${BASE_URL}/varlik/${symbol}/kap`;

  const [bilancoDataset, calendarAlert] = await Promise.all([
    loadStaticBilancoForSeo(symbol),
    getSymbolCalendarAlerts(symbol).catch(() => null),
  ]);

  const summary = bilancoDataset
    ? extractBilancoSeoSummary(bilancoDataset, fullName)
    : null;

  const faqItems = [
    {
      question: `${symbol} son dakika KAP haberleri nereden takip edilir?`,
      answer: `${fullName} (${symbol}) şirketinin Kamuyu Aydınlatma Platformu (KAP) üzerinden yayımladığı tüm resmi özel durum açıklamaları, yeni iş ilişkileri, bilanço ve temettü bildirimleri bu sayfada tarih sırasıyla takip edilebilir.`,
    },
    {
      question: `${symbol} KAP bildirimleri hisse fiyatını nasıl etkiler?`,
      answer: `${symbol} tarafından açıklanan yeni ihale veya sözleşme anlaşmaları, sermaye artırımı kararları, temettü duyuruları, pay geri alımları ve finansal raporlar yatırımcı beklentilerini doğrudan şekillendirdiği için hisse fiyatında yüksek etki yaratabilir.`,
    },
    {
      question: `${symbol} geçmiş KAP duyuruları ve mali tablolarına ulaşabilir miyim?`,
      answer: `Evet. Bu sayfada ${symbol} hissesine ait güncel ve arşivlenmiş KAP duyurularını kategoriye göre filtreleyebilir; sol menüden şirketin resmi bilanço, temettü, ortaklık yapısı ve sektör rakipleri sayfalarına tek tıkla geçebilirsiniz.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        name: `${fullName} (${symbol}) KAP Haberleri ve Resmi Bildirimleri`,
        description: `${fullName} (${symbol}) resmi KAP açıklamaları, özel durum duyuruları ve şirket haberleri.`,
        url: pageUrl,
        inLanguage: "tr-TR",
        isPartOf: { "@id": `${BASE_URL}#website` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Varlıklar", item: `${BASE_URL}/varlik` },
          { "@type": "ListItem", position: 3, name: symbol, item: `${BASE_URL}/varlik/${symbol}` },
          { "@type": "ListItem", position: 4, name: "KAP & Haberler", item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: { "@type": "Answer", text: f.answer },
        })),
      },
    ],
  };

  return (
    <AdaptiveAppShell hideTopBar>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <StockDetailClient
        symbol={symbol}
        initialTab="news"
        initialBilancoDataset={bilancoDataset}
        bilancoSummary={summary}
        calendarAlert={calendarAlert}
      />
    </AdaptiveAppShell>
  );
}
