import type { Metadata } from "next";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SamplePortfolioPageClient from "@/components/portfolio/SamplePortfolioPageClient";

export const revalidate = 3600;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "Örnek Portföy ve Yatırım Stratejisi Oluşturucu | FinAI",
  description:
    "Risk profilinize ve yatırım hedeflerinize göre Borsa İstanbul (BIST), fon ve emtia dağılımlı örnek portföy stratejilerini inceleyin ve bileşik getiri simülasyonu yapın.",
  alternates: { canonical: `${baseUrl}/ornek-portfoy` },
  openGraph: {
    title: "FinAI Örnek Portföy | Risk Profiline Göre Yatırım Stratejileri",
    description:
      "BIST hisse, fon ve varlık dağılımı örnek portföy simülasyonu.",
    url: `${baseUrl}/ornek-portfoy`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

export default function OrnekPortfoyPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "FinAI Örnek Portföy ve Yatırım Stratejileri",
    description:
      "Risk profili ve hedefe göre BIST hisse ve varlık dağılımı örnek portföy simülasyonu.",
    url: `${baseUrl}/ornek-portfoy`,
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SamplePortfolioPageClient />
    </AdaptiveAppShell>
  );
}
