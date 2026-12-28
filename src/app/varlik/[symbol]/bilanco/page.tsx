import { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { cache } from "react";
import StockDetailClient from "../stock-detail-client";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import { FinAiArchiveReader } from "@/lib/api/finai-archive-reader";
import {
  SEO_STOCK_NAMES as STOCK_NAMES,
  extractBilancoSeoSummary,
  getPriorityStaticStockSymbols,
  getSymbolCalendarAlerts,
  isNonCorporateInstrument,
  loadStaticBilancoForSeo,
} from "@/lib/seo-bilanco-helper";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return getPriorityStaticStockSymbols(100)
    .filter((s) => !isNonCorporateInstrument(s))
    .map((symbol) => ({ symbol }));
}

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
  const rawSymbol = resolvedParams.symbol || "ASELS";
  const symbol = rawSymbol.toUpperCase().replace(".IS", "").trim();

  const [profile, bilancoDataset] = await Promise.all([
    getCompanyProfile(symbol),
    getCachedBilanco(symbol),
  ]);

  const fullName = profile?.companyName || STOCK_NAMES[symbol] || symbol;
  const summary = bilancoDataset ? extractBilancoSeoSummary(bilancoDataset, fullName) : null;

  if (!summary) {
    return {
      title: `${symbol} Mali Tablolar`,
      alternates: { canonical: `https://finaiworkspace.com/varlik/${symbol}` },
      robots: { index: false, follow: true },
    };
  }

  const cleanName =
    fullName !== symbol
      ? fullName.replace(/\s+(A\.Ş\.|A\.O\.|T\.A\.Ş\.|A\.S\.|Anonim Şirketi|Ortaklığı).*$/i, "").trim()
      : symbol;
  const shortName = cleanName.length > 20 ? cleanName.split(" ").slice(0, 2).join(" ") : cleanName;

  const title = `${symbol} ${summary.latestPeriodShort} Bilanço ve Mali Tablolar`;
  const companyLead = cleanName.toUpperCase() === symbol ? symbol : `${cleanName} (${symbol})`;
  const description = `${companyLead} ${summary.periodRange} resmi BIST bilançosu (${summary.totalQuarters} çeyrek, ${summary.totalRows} kalem), gelir tablosu ve nakit akışı FinAI'da.`;
  const pageUrl = `https://finaiworkspace.com/varlik/${symbol}/bilanco`;

  return {
    title,
    description: description.slice(0, 155),
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: `${title} | FinAI`,
      description: description.slice(0, 155),
      url: pageUrl,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website",
      images: [
        {
          url: "/icon-512.png",
          width: 512,
          height: 512,
          alt: `${symbol} ${summary.latestPeriodShort} Bilanço Tablosu`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | FinAI`,
      description: description.slice(0, 160),
    },
  };
}

export default async function StockBilancoPage({ params }: PageProps) {
  const resolvedParams = await params;
  const rawSymbol = resolvedParams.symbol || "ASELS";
  const symbol = rawSymbol.toUpperCase().replace(".IS", "").trim();

  if (rawSymbol !== symbol) {
    permanentRedirect(`/varlik/${symbol}/bilanco`);
  }

  if (isNonCorporateInstrument(symbol)) {
    permanentRedirect(`/varlik/${symbol}`);
  }

  const [profile, bilancoDataset, calendarAlert] = await Promise.all([
    getCompanyProfile(symbol),
    getCachedBilanco(symbol),
    getSymbolCalendarAlerts(symbol),
  ]);

  const fullName = profile?.companyName || STOCK_NAMES[symbol] || symbol;
  const summary = bilancoDataset ? extractBilancoSeoSummary(bilancoDataset, fullName) : null;

  if (!bilancoDataset || !summary) {
    // Geçici veri okuma hatasında Google'a 308 kalıcı yönlendirme gönderme;
    // sayfayı 200 OK ile Financials sekmesinde aç (istemci tarafı bilançoyu doğrudan yükler).
    const fallbackUrl = `https://finaiworkspace.com/varlik/${symbol}/bilanco`;
    const parentFallbackUrl = `https://finaiworkspace.com/varlik/${symbol}`;
    const fallbackJsonLd = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      url: fallbackUrl,
      name: `${fullName} (${symbol}) Bilanço, Gelir Tablosu ve Nakit Akışı`,
      inLanguage: "tr-TR",
      isPartOf: { "@id": `${parentFallbackUrl}#webpage` },
    };
    return (
      <AdaptiveAppShell hideTopBar>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(fallbackJsonLd).replace(/</g, "\\u003c") }}
        />
        <StockDetailClient
          symbol={symbol}
          initialTab="financials"
          calendarAlert={calendarAlert}
        />
      </AdaptiveAppShell>
    );
  }

  const pageUrl = `https://finaiworkspace.com/varlik/${symbol}/bilanco`;
  const parentUrl = `https://finaiworkspace.com/varlik/${symbol}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${fullName} (${symbol}) ${summary.latestPeriodLong} Bilanço, Gelir Tablosu ve Nakit Akışı`,
        inLanguage: "tr-TR",
        dateModified: summary.updatedAt,
        isPartOf: { "@id": `${parentUrl}#webpage` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#dataset` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: "https://finaiworkspace.com" },
          { "@type": "ListItem", position: 2, name: "BIST Varlıklar ve Bilançolar", item: "https://finaiworkspace.com/varlik" },
          { "@type": "ListItem", position: 3, name: symbol, item: parentUrl },
          { "@type": "ListItem", position: 4, name: "Bilanço ve Mali Tablolar", item: pageUrl },
        ],
      },
      {
        "@type": "Dataset",
        "@id": `${pageUrl}#dataset`,
        name: `${fullName} (${symbol}) Resmi BIST Mali Tabloları (${summary.periodRange})`,
        description: summary.narrativeParagraphs.join(" ") || summary.metaDescription,
        url: pageUrl,
        license: "https://finaiworkspace.com/legal/terms",
        isAccessibleForFree: true,
        inLanguage: "tr-TR",
        dateModified: summary.updatedAt,
        temporalCoverage: summary.periodRange.replace(" - ", "/"),
        creator: {
          "@type": "Organization",
          name: "FinAI",
          url: "https://finaiworkspace.com",
        },
        variableMeasured: summary.metrics.map((m) => m.label),
      },
      ...(summary.faqItems.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}#faq`,
              mainEntity: summary.faqItems.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: item.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <AdaptiveAppShell hideTopBar>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <StockDetailClient
        symbol={symbol}
        initialTab="financials"
        initialBilancoDataset={bilancoDataset}
        bilancoSummary={summary}
        calendarAlert={calendarAlert}
      />
    </AdaptiveAppShell>
  );
}
