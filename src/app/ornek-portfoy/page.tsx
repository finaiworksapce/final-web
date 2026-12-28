import type { Metadata } from "next";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SamplePortfolioPageClient from "@/components/portfolio/SamplePortfolioPageClient";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";

export const revalidate = 3600;

const baseUrl = "https://finaiworkspace.com";

export const metadata: Metadata = {
  title: "2027 Örnek Yatırım, Temettü ve Fon Portföyü Dağılımı",
  description:
    "Risk profilinize göre örnek yatırım portföyü, örnek temettü portföyü ve fon dağılımını 10 soruda ücretsiz simüle edin.",
  alternates: { canonical: `${baseUrl}/ornek-portfoy` },
  openGraph: {
    title: "2027 Örnek Yatırım, Temettü ve Fon Portföyü Dağılımı | FinAI",
    description:
      "BIST hisse, temettü ve yatırım fonu örnek portföy dağılımı simülasyonu.",
    url: `${baseUrl}/ornek-portfoy`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
    images: [{ url: "/og/ornek-portfoy.png", width: 1200, height: 630, alt: "FinAI Örnek Portföy" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "2027 Örnek Yatırım, Temettü ve Fon Portföyü Dağılımı | FinAI",
    description:
      "BIST hisse, temettü ve yatırım fonu örnek portföy dağılımı simülasyonu.",
    images: ["/og/ornek-portfoy.png"],
  },
};

const PORTFOY_FAQ = [
  {
    question: "Örnek hisse portföyü nasıl oluşturulur?",
    answer:
      "Önce risk profilinizi ve yatırım vadenizi belirleyin; ardından birikiminizi hisse, fon, altın ve para piyasası gibi birbirinden farklı davranan varlık sınıflarına dağıtın. FinAI Örnek Portföy sihirbazı bu dağılımı cevaplarınıza göre otomatik hesaplar.",
  },
  {
    question: "Temettü portföyü örneği nasıl olmalı?",
    answer:
      "Temettü portföyünde düzenli kâr payı dağıtan, borçluluğu düşük ve nakit akışı güçlü BIST şirketleri ağırlıklı tutulur. Güncel temettü verimi en yüksek şirketleri Temettü Takvimi sayfasından inceleyebilirsiniz.",
  },
  {
    question: "Yeni başlayan biri portföyünün ne kadarını hisseye ayırmalı?",
    answer:
      "Kesin bir oran yoktur; ancak önce acil durum fonu oluşturmak, ardından risk toleransına göre birikimin %20–40 aralığıyla hisse senedine kademeli başlamak yaygın ve dengeli bir yaklaşımdır. Bu sayfadaki içerikler yatırım tavsiyesi değildir.",
  },
  {
    question: "Portföy dağılımı ne sıklıkla güncellenmeli (rebalancing)?",
    answer:
      "Genellikle 6 ayda veya yılda bir, ya da bir varlık sınıfının hedef oranından %5'ten fazla saptığı durumlarda portföyü yeniden dengelemek önerilir.",
  },
];

export default function OrnekPortfoyPage() {
  const jsonLdBlocks = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: "FinAI Örnek Portföy ve Yatırım Stratejileri",
      description:
        "Risk profili ve hedefe göre BIST hisse ve varlık dağılımı örnek portföy simülasyonu.",
      url: `${baseUrl}/ornek-portfoy`,
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: PORTFOY_FAQ.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    },
  ];

  return (
    <AdaptiveAppShell>
      {jsonLdBlocks.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <SamplePortfolioPageClient />

      <FinAiFaqAccordion
        title="Örnek Portföy Hakkında Sıkça Sorulan Sorular"
        items={PORTFOY_FAQ}
      />
    </AdaptiveAppShell>
  );
}
