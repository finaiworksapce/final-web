import type { Metadata } from "next";
import { GET as getNews, type EnrichedNewsItem } from "@/app/api/news/route";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import NewsPageClient from "@/components/news/NewsPageClient";

export const revalidate = 1800;

const baseUrl = "https://finaiworkspace.com";

export const metadata: Metadata = {
  title: "Son Dakika Borsa İstanbul ve Ekonomi Haberleri 2027",
  description:
    "Borsa İstanbul, makro ekonomi, altın, emtia ve küresel piyasalardan en güncel şirket haberlerini FinAI Haberler sayfasında canlı takip edin.",
  alternates: { canonical: `${baseUrl}/haberler` },
  openGraph: {
    title: "Son Dakika Borsa İstanbul ve Ekonomi Haberleri 2027 | FinAI",
    description:
      "Borsa İstanbul, ekonomi, şirket haberleri, emtia ve küresel piyasalardan son dakika haber akışı.",
    url: `${baseUrl}/haberler`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
    images: [{ url: "/og/haberler.png", width: 1200, height: 630, alt: "FinAI Piyasa Haberleri" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Son Dakika Borsa İstanbul ve Ekonomi Haberleri 2027 | FinAI",
    description:
      "Borsa İstanbul, ekonomi, şirket haberleri, emtia ve küresel piyasalardan son dakika haber akışı.",
    images: ["/og/haberler.png"],
  },
};

async function fetchInitialPublicNews(): Promise<EnrichedNewsItem[]> {
  try {
    const res = await getNews(new Request(`${baseUrl}/api/news`));
    const json = await res.json();
    return Array.isArray(json?.data) ? (json.data as EnrichedNewsItem[]) : [];
  } catch {
    return [];
  }
}

export default async function HaberlerPage() {
  const initialNews = await fetchInitialPublicNews();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Finans dünyasından en güncel gelişmeler",
    description:
      "FinAI ekonomi, Borsa İstanbul, makro ekonomi, altın ve küresel piyasa haberleri akışı.",
    url: `${baseUrl}/haberler`,
    isPartOf: { "@type": "WebSite", name: "FinAI", url: baseUrl },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: initialNews.length,
      itemListElement: initialNews.slice(0, 12).map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.title,
        url: `${baseUrl}/haberler/${item.slug}`,
      })),
    },
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <NewsPageClient initialNews={initialNews} />
    </AdaptiveAppShell>
  );
}
