import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import AkademiPageClient from "@/components/academy/AkademiPageClient";
import {
  getActiveAcademyTopics,
  getAcademyTopicBySlug,
  getLessonContent,
} from "@/data/academy/unit-1";

export const revalidate = 3600;

const baseUrl = "https://www.finai.net.tr";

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
  const title = `${topic.title} | FinAi Akademi`;
  const description = `${topic.description} FinAi Akademi ${topic.weekNumber}. Hafta interaktif finansal okuryazarlık dersi ve uygulama masası.`;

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
  const activeTopics = getActiveAcademyTopics();
  const otherTopics = activeTopics.filter((t) => t.id !== topic.id);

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

      {/* Googlebot için anında okunabilir tam SSR ders metni ve tek H1 */}
      <article className="sr-only">
        <h1>{topic.title}</h1>
        <p>{topic.description}</p>
        {(lesson.paragraphs || []).map((p, idx) => (
          <p key={idx}>{p}</p>
        ))}
        {lesson.bulletQuestions && (
          <ul>
            {lesson.bulletQuestions.map((q, idx) => (
              <li key={idx}>{q}</li>
            ))}
          </ul>
        )}
        {lesson.highlightBullets && (
          <ul>
            {lesson.highlightBullets.map((b, idx) => (
              <li key={idx}>
                <strong>{b.prefix}</strong> {b.text}
              </li>
            ))}
          </ul>
        )}
      </article>

      <AkademiPageClient initialTopicId={topic.id} />

      {/* Diğer Aktif Akademi Derslerine SEO İç Link Şeridi */}
      {otherTopics.length > 0 && (
        <section
          aria-label="Diğer FinAi Akademi Dersleri"
          className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-12"
        >
          <div className="bg-slate-50 dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white mb-3">
              FinAi Akademi — Diğer Aktif Dersler
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {otherTopics.map((other) => (
                <Link
                  key={other.id}
                  href={`/akademi/${other.slug}`}
                  className="block p-3.5 rounded-xl bg-white dark:bg-[#050B1E] border border-slate-200/80 dark:border-slate-800 hover:border-blue-500 transition-colors"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                    Hafta {other.weekNumber}
                  </span>
                  <div className="text-sm font-semibold text-[#0E1E38] dark:text-white mt-0.5">
                    {other.title}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {other.description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </AdaptiveAppShell>
  );
}
