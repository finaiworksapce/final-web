import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SectorDetailClient from "@/components/SectorDetailClient";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";
import {
  SEO_SECTOR_DEFINITIONS,
  formatCompactTry,
  formatPeriodShort,
  getSectorDefinitionBySlug,
  loadSectorBilancoData
} from "@/lib/seo-bilanco-helper";
import { getSectorDetailIntelligence } from "@/lib/services/all-sectors.service";

export const revalidate = 180;
export const dynamicParams = true;

const BASE_URL = "https://finaiworkspace.com";

export function generateStaticParams() {
  return SEO_SECTOR_DEFINITIONS.map((s) => ({ slug: s.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const def = getSectorDefinitionBySlug(slug);
  if (!def) {
    return { title: "Sektör bulunamadı", robots: { index: false, follow: false } };
  }

  const bilancoData = await loadSectorBilancoData(def.slug);
  const periodShort = formatPeriodShort(bilancoData?.stats.latestPeriod || "2026/9");
  const url = `${BASE_URL}/varlik/sektor/${def.slug}`;
  const title = `${def.name} Hisseleri (2027): Canlı Fiyat ve F/K`;
  const description = bilancoData
    ? `${bilancoData.stats.companyCount} BIST ${def.name} şirketinin canlı fiyatları, F/K ve PD/DD çarpanları, ${periodShort} bilançoları (${formatCompactTry(bilancoData.stats.totalNetProfit)} net kâr) FinAI'da.`
    : `${def.name} sektörü BIST hisseleri, canlı fiyatlar, çarpanlar ve bilanço analizleri FinAI'da.`;

  return {
    title,
    description: description.slice(0, 155),
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | FinAI`,
      description: description.slice(0, 155),
      url,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website",
      images: [{ url: "/og/sektorler.png", width: 1200, height: 630, alt: `${def.name} Hisseleri` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | FinAI`,
      description: description.slice(0, 155),
      images: ["/og/sektorler.png"],
    }
  };
}

export default async function SectorBilancoPage({ params }: PageProps) {
  const { slug } = await params;
  const def = getSectorDefinitionBySlug(slug);
  if (!def) notFound();

  const detailData = await getSectorDetailIntelligence(def.slug);
  if (!detailData || detailData.stocks.length === 0) notFound();

  const periodShort = formatPeriodShort(detailData.latestBilancoPeriod);
  const pageUrl = `${BASE_URL}/varlik/sektor/${def.slug}`;

  const topStocksText = detailData.stocks
    .slice(0, 5)
    .map((s) => s.symbol)
    .join(", ");
  const avgPeText =
    detailData.sector.avgPE !== null && Number.isFinite(detailData.sector.avgPE)
      ? `${detailData.sector.avgPE.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}x`
      : null;
  const avgPbText =
    detailData.sector.avgPB !== null && Number.isFinite(detailData.sector.avgPB)
      ? `${detailData.sector.avgPB.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}x`
      : null;

  const faqItems = [
    {
      question: `${def.name} sektöründe kaç BIST hissesi işlem görüyor?`,
      answer: `Borsa İstanbul ${def.name} sektöründe toplam ${detailData.stocks.length} şirket işlem görmektedir. Sektörün toplam piyasa değeri ${formatCompactTry(detailData.sector.totalMarketCap)} seviyesinde olup, BIST toplam piyasa değerinin %${detailData.sector.marketCapSharePct.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}'ini oluşturmaktadır.`
    },
    {
      question: `${def.name} sektörünün en büyük şirketleri hangileri?`,
      answer: topStocksText
        ? `Piyasa değerine göre ${def.name} sektöründe öne çıkan başlıca BIST şirketleri ${topStocksText} olarak sıralanmaktadır. Yukarıdaki ısı haritası ve tablodan tüm şirketlerin canlı fiyatlarını ve ${periodShort} bilançolarını karşılaştırabilirsiniz.`
        : `${def.name} sektöründeki tüm şirketleri piyasa değeri, günlük getiri ve bilanço kalemlerine göre yukarıdaki tablodan sıralayabilirsiniz.`
    },
    {
      question: `${def.name} sektörü ortalama F/K ve PD/DD çarpanları kaç?`,
      answer:
        avgPeText || avgPbText
          ? `Güncel canlı piyasa verilerine göre ${def.name} sektörünün ortalama çarpanları ${avgPeText ? `F/K ${avgPeText}` : ""}${avgPeText && avgPbText ? " ve " : ""}${avgPbText ? `PD/DD ${avgPbText}` : ""} düzeyindedir. Şirket bazlı değerleme karşılaştırması için tablodaki Değerleme sekmesini kullanabilirsiniz.`
          : `${def.name} sektöründeki şirketlerin F/K, PD/DD, FD/FAVÖK ve özsermaye kârlılığı oranlarını sayfadaki Değerleme sekmesinden anlık olarak karşılaştırabilirsiniz.`
    }
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${def.displayTitle} (${periodShort})`,
        description: def.description,
        inLanguage: "tr-TR",
        dateModified: detailData.fetchedAt,
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` }
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "BIST Sektörler", item: `${BASE_URL}/sektorler` },
          { "@type": "ListItem", position: 3, name: def.name, item: pageUrl }
        ]
      },
      {
        "@type": "ItemList",
        name: `${def.name} Sektörü Hisseleri`,
        numberOfItems: detailData.stocks.length,
        itemListElement: detailData.stocks.slice(0, 20).map((s, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${s.symbol} - ${s.name}`,
          url: `${BASE_URL}/varlik/${s.symbol}`
        }))
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer
          }
        }))
      }
    ]
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SectorDetailClient data={detailData} periodShort={periodShort} />
      <FinAiFaqAccordion
        title={`${def.name} Sektörü Hakkında Sıkça Sorulan Sorular`}
        items={faqItems}
      />
    </AdaptiveAppShell>
  );
}
