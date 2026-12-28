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
  loadStaticKurumsalForSeo,
} from "@/lib/seo-bilanco-helper";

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
  const pageUrl = `${BASE_URL}/varlik/${symbol}/ortaklik`;
  const title = `${symbol} Kimin? Ortaklık Yapısı ve Yabancı Oranı`;
  const description = `${fullName} (${symbol}) kimin? Güncel ortaklık yapısı, ana hissedarlar, halka açıklık ve yabancı takas oranını FinAI ile inceleyin.`.slice(0, 155);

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
      images: [{ url: "/og-finai.png", width: 1200, height: 630, alt: `${symbol} Ortaklık Yapısı` }],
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

  const [bilancoDataset, calendarAlert, kurumsalData] = await Promise.all([
    loadStaticBilancoForSeo(symbol),
    getSymbolCalendarAlerts(symbol).catch(() => null),
    loadStaticKurumsalForSeo(symbol).catch(() => null),
  ]);

  const summary = bilancoDataset
    ? extractBilancoSeoSummary(bilancoDataset, fullName)
    : null;

  const shareholders = Array.isArray(kurumsalData?.ortaklikYapisi)
    ? kurumsalData.ortaklikYapisi
    : [];
  const mainHoldersText = shareholders
    .filter((s) => s?.ortak && s.ortak !== "Diğer" && typeof s.payOraniPct === "number")
    .slice(0, 3)
    .map((s) => `${s.ortak} (%${s.payOraniPct})`)
    .join(", ");

  const ownerAnswer = mainHoldersText
    ? `${fullName} (${symbol}) şirketinin resmi kayıtlardaki başlıca ortakları: ${mainHoldersText}. Güncel halka açıklık oranı ${
        typeof kurumsalData?.halkaAciklikPct === "number" ? `%${kurumsalData.halkaAciklikPct}` : "resmi takas verisiyle"
      } takip edilmektedir.`
    : `${fullName} (${symbol}) şirketinin sermayesinde %5 ve üzeri paya sahip resmi ortakları, pay tutarları ve sermaye oranları bu sayfada güncel KAP ve takas verileriyle listelenmektedir.`;

  const floatAnswer =
    typeof kurumsalData?.halkaAciklikPct === "number" || typeof kurumsalData?.yabanciOraniPct === "number"
      ? `${symbol} hissesinde güncel fiili dolaşım (halka açıklık) oranı ${
          typeof kurumsalData?.halkaAciklikPct === "number" ? `%${kurumsalData.halkaAciklikPct}` : "—"
        }, yabancı yatırımcı takas oranı ise ${
          typeof kurumsalData?.yabanciOraniPct === "number" ? `%${kurumsalData.yabanciOraniPct}` : "—"
        } düzeyindedir.`
      : `${symbol} hissesinin borsada işlem gören fiili dolaşım oranı ile yabancı yatırımcı takas oranı bu sayfadaki Ortaklık Yapısı & Yabancı Oranı kartında düzenli olarak güncellenir.`;

  const faqItems = [
    {
      question: `${symbol} şirketi kimin ve en büyük ortakları kimlerdir?`,
      answer: ownerAnswer,
    },
    {
      question: `${symbol} halka açıklık (fiili dolaşım) ve yabancı oranı nedir?`,
      answer: floatAnswer,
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

      {shareholders.length > 0 && (
        <section
          aria-label={`${symbol} Resmi Ortaklık Yapısı Tablosu`}
          className="sr-only"
        >
          <h2>{fullName} ({symbol}) Ana Hissedarları ve Pay Oranları</h2>
          <table>
            <thead>
              <tr>
                <th>Ortak</th>
                <th>Pay Oranı (%)</th>
              </tr>
            </thead>
            <tbody>
              {shareholders.map((s, idx) => (
                <tr key={idx}>
                  <td>{s.ortak || "-"}</td>
                  <td>{typeof s.payOraniPct === "number" ? `%${s.payOraniPct}` : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </AdaptiveAppShell>
  );
}
