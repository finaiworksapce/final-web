import type { Metadata } from "next";
import Link from "next/link";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import AkademiPageClient from "@/components/academy/AkademiPageClient";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";
import {
  UNIT_1_CONFIG,
  getActiveAcademyTopics,
} from "@/data/academy/unit-1";

export const revalidate = 3600;

const baseUrl = "https://finaiworkspace.com";

export const metadata: Metadata = {
  title: "Ücretsiz Finansal Okuryazarlık ve Yatırım Eğitimi",
  description:
    "Gelir-gider yönetimi, tasarruf nedir, 50/30/20 bütçe kuralı ve borsa temelleri — FinAi Akademi ile ücretsiz finansal okuryazarlık dersleri.",
  alternates: { canonical: `${baseUrl}/akademi` },
  openGraph: {
    title: "FinAi Akademi | Finansal Okuryazarlık & Yatırım Eğitimi",
    description:
      "Tasarruf, bütçe kuralı (50/30/20), nakit akışı ve yatırım temelleri üzerine etkileşimli eğitim programı.",
    url: `${baseUrl}/akademi`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
    images: [{ url: "/og/akademi.png", width: 1200, height: 630, alt: "FinAi Akademi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "FinAi Akademi | Finansal Okuryazarlık & Yatırım Eğitimi",
    description:
      "Tasarruf, bütçe kuralı (50/30/20), nakit akışı ve yatırım temelleri üzerine etkileşimli eğitim programı.",
    images: ["/og/akademi.png"],
  },
};

const AKADEMI_FAQ = [
  {
    question: "Tasarruf nedir ve hayat kalitesini düşürmeden nasıl yapılır?",
    answer:
      "Tasarruf, kendini her şeyden mahrum bırakmak değil; bütçedeki değer üretmeyen küçük harcama sızıntılarını fark edip geleceğe ve yatırıma serbest nakit aktarma disiplinidir. Harcama öncesi 72 saat kuralı ve aylık nakit akışı analizi en etkili başlangıç yöntemleridir.",
  },
  {
    question: "50/30/20 bütçe kuralı nedir, nasıl uygulanır?",
    answer:
      "50/30/20 kuralı, aylık net gelirin %50'sini zorunlu ihtiyaçlara (kira, fatura, market), %30'unu kişisel isteklere ve %20'sini tasarruf ile yatırıma ayırmayı hedefleyen pratik bir bütçe dağılım modelidir. Kira oranı yüksekse 60/20/20 şeklinde esnetilebilir.",
  },
  {
    question: "Borsa (hisse senedi) ile yatırım fonu arasındaki fark nedir?",
    answer:
      "Hisse senedi aldığınızda tek bir şirkete doğrudan ortak olursunuz; şirket seçimini ve takibini kendiniz yaparsınız. Yatırım fonunda ise profesyonel portföy yöneticileri paranızı birden fazla hisse, tahvil veya emtia arasında sepet halinde dağıtır.",
  },
  {
    question: "FinAi Akademi dersleri ücretsiz mi ve kimler için uygun?",
    answer:
      "FinAi Akademi'deki finansal okuryazarlık dersleri sıfırdan bütçe kurmak, tasarruf alışkanlığı kazanmak ve Borsa İstanbul'da bilinçli yatırım temellerini öğrenmek isteyen herkes için ücretsiz erişime açıktır.",
  },
];

export default function AkademiPage() {
  const activeTopics = getActiveAcademyTopics();

  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: "FinAi Akademi — Finansal Okuryazarlık ve Yatırım Temelleri",
    description:
      "Nakit akışı yönetimi, tasarruf, 50/30/20 bütçe planlama, borsa ve yatırım temelleri üzerine etkileşimli eğitim programı.",
    url: `${baseUrl}/akademi`,
    provider: {
      "@type": "Organization",
      name: "FinAI",
      url: baseUrl,
    },
    inLanguage: "tr-TR",
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: AKADEMI_FAQ.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <AkademiPageClient />

      <FinAiFaqAccordion
        title="Finansal Okuryazarlık Hakkında Sıkça Sorulan Sorular"
        items={AKADEMI_FAQ}
      />
    </AdaptiveAppShell>
  );
}
