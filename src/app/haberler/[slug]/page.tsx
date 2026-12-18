import type { Metadata } from "next";
import { GET as getNews, type EnrichedNewsItem } from "@/app/api/news/route";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import NewsDetailPageClient from "@/components/news/NewsDetailPageClient";

export const revalidate = 1800;

const baseUrl = "https://finaiworkspace.com";

async function findNewsBySlug(slug: string): Promise<EnrichedNewsItem | null> {
  try {
    const res = await getNews(new Request(`${baseUrl}/api/news`));
    const json = await res.json();
    if (!Array.isArray(json?.data)) return null;
    return (
      (json.data as EnrichedNewsItem[]).find(
        (item) => item.slug === slug || item.id === slug
      ) || null
    );
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await findNewsBySlug(slug);
  const title = item?.title
    ? `${item.title} | FinAI Haberler`
    : "Ekonomi ve Piyasa Haberi | FinAI";
  const description =
    item?.description ||
    "Borsa İstanbul, ekonomi ve küresel piyasalardan güncel haber analizi — FinAI.";
  const canonical = `${baseUrl}/haberler/${slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "article",
    },
  };
}

export default async function HaberDetayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await findNewsBySlug(slug);

  const jsonLd = item
    ? {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: item.title,
        description: item.description || item.title,
        datePublished: item.pubDate || new Date().toISOString(),
        url: `${baseUrl}/haberler/${slug}`,
        publisher: {
          "@type": "Organization",
          name: "FinAI",
          url: baseUrl,
        },
      }
    : null;

  return (
    <AdaptiveAppShell>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <NewsDetailPageClient slug={slug} />
    </AdaptiveAppShell>
  );
}
