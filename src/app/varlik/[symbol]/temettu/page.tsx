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
  const pageUrl = `${BASE_URL}/varlik/${symbol}/temettu`;
  const title = `${symbol} 2027 Temettü Tarihi ve Bedelsiz Geçmişi`;
  const description = `${fullName} (${symbol}) 2027 temettü ödeme tarihleri, hisse başı net kâr payı, temettü verimi ve sermaye artırımı geçmişi FinAI'da.`.slice(0, 155);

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
      images: [{ url: "/og-finai.png", width: 1200, height: 630, alt: `${symbol} Temettü Geçmişi` }],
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

  const [bilancoDataset, calendarAlert, kurumsalData] = await Promise.all([
    loadStaticBilancoForSeo(symbol),
    getSymbolCalendarAlerts(symbol).catch(() => null),
    loadStaticKurumsalForSeo(symbol).catch(() => null),
  ]);

  const summary = bilancoDataset
    ? extractBilancoSeoSummary(bilancoDataset, fullName)
    : null;

  const dividendsList = Array.isArray(kurumsalData?.temettuDagitimlari)
    ? kurumsalData.temettuDagitimlari
    : [];
  const capitalList = Array.isArray(kurumsalData?.sermayeArtirimlari)
    ? kurumsalData.sermayeArtirimlari
    : [];
  const latestDiv = dividendsList[0] ?? null;
  const latestCap = capitalList[0] ?? null;

  const dividendAnswer = latestDiv
    ? `${fullName} (${symbol}) arşiv kayıtlarına göre toplam ${dividendsList.length} kez nakit temettü dağıtmıştır. En son ${latestDiv.tarih || "güncel"} tarihinde hisse başına ${
        typeof latestDiv.hisseBasiTL === "number"
          ? `${latestDiv.hisseBasiTL.toLocaleString("tr-TR", { maximumFractionDigits: 4 })} TL`
          : "nakit"
      } temettü ödemesi (${
        typeof latestDiv.verimPct === "number" ? `%${latestDiv.verimPct.toLocaleString("tr-TR")} verim` : "resmi kayıt"
      }) yapılmıştır.`
    : `${fullName} (${symbol}) şirketinin açıklanan tüm geçmiş ve güncel nakit temettü kararları, hisse başına brüt/net ödeme tutarları ve ödeme tarihleri bu sayfada resmi verilerle listelenmektedir.`;

  const capitalAnswer = latestCap
    ? `${symbol} hissesi için arşivde toplam ${capitalList.length} sermaye artırımı kaydı bulunmaktadır. En son ${latestCap.tarih || "güncel"} tarihinde "${latestCap.tip || "Sermaye Artırımı"}" işlemi gerçekleştirilmiştir.`
    : `${symbol} hissesinin geçmiş tüm bedelli ve bedelsiz sermaye artırımı oranları, bölünme tarihleri ve yeni sermaye tutarları Sermaye Artırımları tablosunda yer almaktadır.`;

  const faqItems = [
    {
      question: `${symbol} temettü veriyor mu ve temettü tarihleri nasıl takip edilir?`,
      answer: dividendAnswer,
    },
    {
      question: `${symbol} bedelsiz veya bedelli sermaye artırımı yaptı mı?`,
      answer: capitalAnswer,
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

      {/* Googlebot için sunucu tarafında render edilen resmi temettü ve sermaye artırımı özeti */}
      {(dividendsList.length > 0 || capitalList.length > 0) && (
        <section
          aria-label={`${symbol} Temettü ve Sermaye Artırımı Arşiv Tablosu`}
          className="sr-only"
        >
          <h2>{fullName} ({symbol}) Temettü Geçmişi</h2>
          {dividendsList.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>Hisse Başı (TL)</th>
                  <th>Temettü Verimi (%)</th>
                  <th>Kâr Dağıtma Oranı (%)</th>
                </tr>
              </thead>
              <tbody>
                {dividendsList.slice(0, 15).map((d, idx) => (
                  <tr key={idx}>
                    <td>{d.tarih || "-"}</td>
                    <td>{typeof d.hisseBasiTL === "number" ? `${d.hisseBasiTL} TL` : "-"}</td>
                    <td>{typeof d.verimPct === "number" ? `%${d.verimPct}` : "-"}</td>
                    <td>{typeof d.dagitmaOraniPct === "number" ? `%${d.dagitmaOraniPct}` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {capitalList.length > 0 && (
            <table>
              <thead>
                <tr>
                  <th>Tarih</th>
                  <th>İşlem Türü</th>
                  <th>Bedelsiz Oranı (%)</th>
                  <th>Bedelli Oranı (%)</th>
                </tr>
              </thead>
              <tbody>
                {capitalList.slice(0, 15).map((c, idx) => (
                  <tr key={idx}>
                    <td>{c.tarih || "-"}</td>
                    <td>{c.tip || "-"}</td>
                    <td>
                      {typeof c.bedelsizIcKaynakOranPct === "number"
                        ? `%${c.bedelsizIcKaynakOranPct}`
                        : "-"}
                    </td>
                    <td>
                      {typeof c.bedelliOranPct === "number" ? `%${c.bedelliOranPct}` : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </AdaptiveAppShell>
  );
}
