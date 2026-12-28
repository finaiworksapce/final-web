import type { Metadata } from "next";
import HomeClient from './page-client';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: {
    absolute: "FinAI | Borsa İstanbul (BIST) Portföy Takibi & Analiz",
  },
  description:
    "Borsa İstanbul hisselerinizi canlı seans verileri, kâr/zarar ve maliyet analiziyle tek ekranda takip edin. FinAI ile KAP bildirimlerini yapay zekâ destekli analizlerle inceleyin.",
  alternates: {
    canonical: "https://finaiworkspace.com/",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://finaiworkspace.com/#organization",
      name: "FinAI",
      alternateName: "FinAi",
      url: "https://finaiworkspace.com/",
      logo: "https://finaiworkspace.com/logo.png",
      description:
        "Borsa İstanbul hisselerini takip etmek ve portföy analizlerini incelemek için rasyonel finansal bilgi platformu.",
      founder: {
        "@type": "Person",
        name: "Salih Kavakcı",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://finaiworkspace.com/#website",
      name: "FinAI",
      alternateName: "FinAi",
      url: "https://finaiworkspace.com/",
      publisher: { "@id": "https://finaiworkspace.com/#organization" },
      inLanguage: "tr-TR",
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClient />
    </>
  );
}
