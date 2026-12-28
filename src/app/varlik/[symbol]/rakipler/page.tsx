import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import StockDetailClient from "../stock-detail-client";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import {
  SEO_STOCK_NAMES,
  extractBilancoSeoSummary,
  formatCompactTry,
  getPriorityStaticStockSymbols,
  getSymbolCalendarAlerts,
  isNonCorporateInstrument,
  loadStaticBilancoForSeo,
} from "@/lib/seo-bilanco-helper";
import { getCanonicalSector } from "@/lib/canonical-sectors";
import hubSummaryData from "@/data/bilanco-hub-summary.json";

export const revalidate = 3600;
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
  const pageUrl = `${BASE_URL}/varlik/${symbol}/rakipler`;
  const title = `${symbol} F/K, PD/DD ve Sektör Rakipleri (2027)`;
  const description = `${fullName} (${symbol}) hissesinin sektör rakiplerine göre F/K, PD/DD, FD/FAVÖK çarpanları ve kârlılık karşılaştırması FinAI'da.`.slice(0, 155);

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
      images: [{ url: "/og-finai.png", width: 1200, height: 630, alt: `${symbol} Sektör Rakipleri` }],
    },
  };
}

export default async function StockRakiplerPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const { symbol: rawSymbol } = await params;
  const decoded = decodeURIComponent(rawSymbol).trim();
  const symbol = decoded.toUpperCase();

  if (decoded !== symbol) {
    permanentRedirect(`/varlik/${symbol}/rakipler`);
  }

  if (isNonCorporateInstrument(symbol)) {
    notFound();
  }

  const fullName = SEO_STOCK_NAMES[symbol] || `${symbol} A.Ş.`;
  const pageUrl = `${BASE_URL}/varlik/${symbol}/rakipler`;

  const [bilancoDataset, calendarAlert] = await Promise.all([
    loadStaticBilancoForSeo(symbol),
    getSymbolCalendarAlerts(symbol).catch(() => null),
  ]);

  const summary = bilancoDataset
    ? extractBilancoSeoSummary(bilancoDataset, fullName)
    : null;

  const canonicalSector = getCanonicalSector(symbol);
  const allHubRows = ((hubSummaryData as { rows?: Array<{ symbol: string; sector?: string; netProfit?: number | null; revenue?: number | null; equity?: number | null; latestPeriod?: string }> })?.rows || []);
  const sectorPeers = allHubRows
    .filter((r) => r.symbol && r.symbol !== symbol && getCanonicalSector(r.symbol).slug === canonicalSector.slug)
    .sort((a, b) => (b.netProfit || 0) - (a.netProfit || 0))
    .slice(0, 12);
  const topPeerSymbols = sectorPeers.slice(0, 5).map((p) => p.symbol).join(", ");

  const faqItems = [
    {
      question: `${symbol} hangi sektörde yer alıyor ve en yakın rakipleri hangileri?`,
      answer: topPeerSymbols
        ? `${fullName} (${symbol}), Borsa İstanbul ${canonicalSector.name} sektöründe yer almaktadır. Aynı sektördeki başlıca BIST rakipleri arasında ${topPeerSymbols} bulunmaktadır.`
        : `${fullName} (${symbol}) hissesi ile aynı BIST sektöründe işlem gören benzer şirketlerin piyasa değeri, değerleme çarpanları ve finansal performansları bu sayfada yan yana karşılaştırılmaktadır.`,
    },
    {
      question: `${symbol} sektör ortalamasına göre ucuz mu pahalı mı nasıl anlaşılır?`,
      answer: `Şirketin F/K, PD/DD ve FD/FAVÖK oranlarını yukarıdaki tabloda ${canonicalSector.name} sektör medyanı ve rakipleriyle kıyaslayarak görece iskontolu veya primli işlem görüp görmediğini analiz edebilirsiniz.`,
    },
    {
      question: `Sektör karşılaştırması yaparken tek başına F/K oranına bakmak yeterli mi?`,
      answer: `Hayır. F/K oranı tek seferlik kârlardan etkilenebilir; bu nedenle PD/DD, özsermaye kârlılığı (ROE), borçluluk ve satış büyümesi rakiplerle birlikte değerlendirilmelidir.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        name: `${fullName} (${symbol}) Sektör ve Rakip Karşılaştırması`,
        url: pageUrl,
        inLanguage: "tr-TR",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Varlıklar", item: `${BASE_URL}/varlik` },
          { "@type": "ListItem", position: 3, name: symbol, item: `${BASE_URL}/varlik/${symbol}` },
          { "@type": "ListItem", position: 4, name: "Sektör & Rakipler", item: pageUrl },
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
        initialTab="ratios"
        initialBilancoDataset={bilancoDataset}
        bilancoSummary={summary}
        calendarAlert={calendarAlert}
      />

      {sectorPeers.length > 0 && (
        <section
          aria-label={`${symbol} ${canonicalSector.name} Sektör Rakipleri Tablosu`}
          className="sr-only"
        >
          <h2>{fullName} ({symbol}) — {canonicalSector.name} Sektörü Rakipleri</h2>
          <table>
            <thead>
              <tr>
                <th>Rakip Hisse</th>
                <th>Son Dönem</th>
                <th>Net Kâr</th>
                <th>Özsermaye</th>
              </tr>
            </thead>
            <tbody>
              {sectorPeers.map((peer) => (
                <tr key={peer.symbol}>
                  <td>{peer.symbol}</td>
                  <td>{peer.latestPeriod || "-"}</td>
                  <td>{formatCompactTry(peer.netProfit)}</td>
                  <td>{formatCompactTry(peer.equity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </AdaptiveAppShell>
  );
}
