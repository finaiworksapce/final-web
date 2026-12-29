import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import AkademiPageClient from "@/components/academy/AkademiPageClient";
import {
  getActiveAcademyTopics,
  getAcademyTopicBySlug,
  getLessonContent,
} from "@/data/academy/unit-1";

export const revalidate = 3600;

const baseUrl = "https://finaiworkspace.com";

export function generateStaticParams() {
  return getActiveAcademyTopics().map((topic) => ({ slug: topic.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const topic = getAcademyTopicBySlug(slug);
  if (!topic || topic.status !== "active") {
    return { title: "FinAi Akademi | Finansal Okuryazarlık" };
  }

  const canonical = `${baseUrl}/akademi/${topic.slug}`;
  const title = topic.title;
  const description = `${topic.description} FinAi Akademi ${topic.weekNumber}. Hafta interaktif finansal okuryazarlık dersi.`.slice(0, 155);

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title: `${title} | FinAI`,
      description,
      url: canonical,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "article",
      images: [{ url: "/og/akademi.png", width: 1200, height: 630, alt: topic.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | FinAI`,
      description,
      images: ["/og/akademi.png"],
    },
  };
}

export default async function AkademiLessonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const topic = getAcademyTopicBySlug(slug);
  if (!topic || topic.status !== "active") {
    notFound();
  }

  const lesson = getLessonContent(topic.id, null);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: topic.title,
    description: topic.description,
    url: `${baseUrl}/akademi/${topic.slug}`,
    inLanguage: "tr-TR",
    author: { "@type": "Organization", name: "FinAI Workspace", url: baseUrl },
    publisher: { "@type": "Organization", name: "FinAI", url: baseUrl },
    articleBody: (lesson.paragraphs || []).join(" ").slice(0, 1200),
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "FinAi Akademi", item: `${baseUrl}/akademi` },
      { "@type": "ListItem", position: 3, name: topic.shortTitle, item: `${baseUrl}/akademi/${topic.slug}` },
    ],
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <AkademiPageClient initialTopicId={topic.id} />
    </AdaptiveAppShell>
  );
}
