import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SectorDetailClient from "@/components/SectorDetailClient";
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

const BASE_URL = "https://www.finai.net.tr";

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
  const title = `${def.displayTitle} (${periodShort})`;
  const description = bilancoData
    ? `${bilancoData.stats.companyCount} BIST ${def.name} şirketinin canlı fiyatları, F/K ve PD/DD çarpanları, ${periodShort} bilançoları (${formatCompactTry(bilancoData.stats.totalNetProfit)} net kâr) FinAI'da.`
    : `${def.name} sektörü BIST hisseleri, canlı fiyatlar, çarpanlar ve bilanço analizleri FinAI'da.`;

  return {
    title,
    description: description.slice(0, 160),
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | FinAI`,
      description: description.slice(0, 160),
      url,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website"
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | FinAI`,
      description: description.slice(0, 160)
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
    </AdaptiveAppShell>
  );
}
