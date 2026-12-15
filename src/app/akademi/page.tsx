import type { Metadata } from "next";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import AkademiPageClient from "@/components/academy/AkademiPageClient";

export const revalidate = 3600;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "FinAi Akademi | Finansal Okuryazarlık, Bütçe ve Yatırım Eğitimi",
  description:
    "Nakit akışı yönetimi, bütçe kuralları, borsa ve yatırım fonu temelleri ile etkileşimli simülatörler — FinAi Akademi ile finansal okuryazarlığınızı adım adım geliştirin.",
  alternates: { canonical: `${baseUrl}/akademi` },
  openGraph: {
    title: "FinAi Akademi | Finansal Okuryazarlık & Yatırım Eğitimi",
    description:
      "Etkileşimli bütçe ve yatırım dersleriyle finansal okuryazarlık rehberi.",
    url: `${baseUrl}/akademi`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

export default function AkademiPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: "FinAi Akademi — Finansal Okuryazarlık ve Yatırım Temelleri",
    description:
      "Nakit akışı yönetimi, bütçe planlama, borsa ve yatırım temelleri üzerine etkileşimli eğitim programı.",
    url: `${baseUrl}/akademi`,
    provider: {
      "@type": "Organization",
      name: "FinAI",
      url: baseUrl,
    },
    inLanguage: "tr-TR",
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="sr-only">
        FinAi Akademi — Finansal Okuryazarlık ve Yatırım Eğitimi
      </h1>
      <AkademiPageClient />
    </AdaptiveAppShell>
  );
}
