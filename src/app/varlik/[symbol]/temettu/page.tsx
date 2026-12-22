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
  const pageUrl = `${BASE_URL}/varlik/${symbol}/temettu`;
  const title = `${symbol} 2026 Temettü Tarihi, Ne Kadar Verecek ve Bedelsiz Geçmişi`;
  const description = `${fullName} (${symbol}) 2026 temettü ödeme tarihleri, hisse başı net kâr payı, temettü verimi ile bedelli ve bedelsiz sermaye artırımı geçmişi FinAI'da.`;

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

export default async function StockTemettuPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: rawSymbol } = await params;
  const decoded = decodeURIComponent(rawSymbol).trim();
  const symbol = decoded.toUpperCase();

  if (decoded !== symbol) {
    permanentRedirect(`/varlik/${symbol}/temettu`);
  }

  if (isNonCorporateInstrument(symbol)) {
    notFound();
  }

  const fullName = SEO_STOCK_NAMES[symbol] || `${symbol} A.Ş.`;
  const pageUrl = `${BASE_URL}/varlik/${symbol}/temettu`;

  const [bilancoDataset, calendarAlert] = await Promise.all([
    loadStaticBilancoForSeo(symbol),
    getSymbolCalendarAlerts(symbol).catch(() => null),
  ]);

  const summary = bilancoDataset
    ? extractBilancoSeoSummary(bilancoDataset, fullName)
    : null;

  const faqItems = [
    {
      question: `${symbol} temettü veriyor mu ve temettü tarihleri nasıl takip edilir?`,
      answer: `${fullName} (${symbol}) şirketinin açıklanan tüm geçmiş ve güncel nakit temettü kararları, hisse başına brüt/net ödeme tutarları ve ödeme tarihleri bu sayfada resmi verilerle listelenmektedir.`,
    },
    {
      question: `${symbol} bedelsiz veya bedelli sermaye artırımı yaptı mı?`,
      answer: `${symbol} hissesinin geçmiş tüm bedelli ve bedelsiz sermaye artırımı oranları, bölünme tarihleri ve yeni sermaye tutarları Sermaye Artırımları tablosunda yer almaktadır.`,
    },
    {
      question: `${symbol} temettü alabilmek için hisse ne zaman alınmalı?`,
      answer: `Borsa İstanbul kurallarına göre bir şirketin nakit temettüsünden yararlanabilmek için, hisse senedini temettü hak kullanım (dağıtım) tarihinden en az 1 iş günü önce portföyünüzde bulundurmanız gerekir.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        name: `${fullName} (${symbol}) Temettü ve Sermaye Artırımı Geçmişi`,
        url: pageUrl,
        inLanguage: "tr-TR",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Varlıklar", item: `${BASE_URL}/varlik` },
          { "@type": "ListItem", position: 3, name: symbol, item: `${BASE_URL}/varlik/${symbol}` },
          { "@type": "ListItem", position: 4, name: "Temettü & Sermaye Artırımı", item: pageUrl },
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
        initialTab="dividends"
        initialBilancoDataset={bilancoDataset}
        bilancoSummary={summary}
        calendarAlert={calendarAlert}
      />
    </AdaptiveAppShell>
  );
}
