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

export const revalidate = 3600;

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
  const pageUrl = `${BASE_URL}/varlik/${symbol}/ortaklik`;
  const title = `${symbol} Kimin? Ortaklık Yapısı, Ana Hissedarlar ve Halka Açıklık (2026)`;
  const description = `${fullName} (${symbol}) kimin? Güncel ortaklık yapısı, ana hissedar payları, fiili dolaşım (halka açıklık) ve yabancı takas oranını FinAI ile inceleyin.`;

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
    },
  };
}

export default async function StockOrtaklikPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: rawSymbol } = await params;
  const decoded = decodeURIComponent(rawSymbol).trim();
  const symbol = decoded.toUpperCase();

  if (decoded !== symbol) {
    permanentRedirect(`/varlik/${symbol}/ortaklik`);
  }

  if (isNonCorporateInstrument(symbol)) {
    notFound();
  }

  const fullName = SEO_STOCK_NAMES[symbol] || `${symbol} A.Ş.`;
  const pageUrl = `${BASE_URL}/varlik/${symbol}/ortaklik`;

  const [bilancoDataset, calendarAlert] = await Promise.all([
    loadStaticBilancoForSeo(symbol),
    getSymbolCalendarAlerts(symbol).catch(() => null),
  ]);

  const summary = bilancoDataset
    ? extractBilancoSeoSummary(bilancoDataset, fullName)
    : null;

  const faqItems = [
    {
      question: `${symbol} şirketi kimin ve en büyük ortakları kimlerdir?`,
      answer: `${fullName} (${symbol}) şirketinin sermayesinde %5 ve üzeri paya sahip resmi ortakları, pay tutarları ve sermaye oranları bu sayfada güncel KAP ve takas verileriyle listelenmektedir.`,
    },
    {
      question: `${symbol} halka açıklık (fiili dolaşım) ve yabancı oranı nedir?`,
      answer: `${symbol} hissesinin borsada işlem gören fiili dolaşım oranı ile yabancı yatırımcı takas oranı bu sayfadaki Ortaklık Yapısı & Yabancı Oranı kartında düzenli olarak güncellenir.`,
    },
    {
      question: `Ortaklık yapısı ve yabancı oranı hisse analizinde neden önemlidir?`,
      answer: `Güçlü ana ortak yapısı kurumsal yönetim istikrarını, fiili dolaşım oranı hissenin likidite ve oynaklık karakterini, yabancı oranındaki değişimler ise kurumsal fon ilgisini gösterir.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        name: `${fullName} (${symbol}) Ortaklık Yapısı ve Yabancı Oranı`,
        url: pageUrl,
        inLanguage: "tr-TR",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Varlıklar", item: `${BASE_URL}/varlik` },
          { "@type": "ListItem", position: 3, name: symbol, item: `${BASE_URL}/varlik/${symbol}` },
          { "@type": "ListItem", position: 4, name: "Ortaklık Yapısı", item: pageUrl },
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
        initialTab="ownership"
        initialBilancoDataset={bilancoDataset}
        bilancoSummary={summary}
        calendarAlert={calendarAlert}
      />
    </AdaptiveAppShell>
  );
}
