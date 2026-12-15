import type { Metadata } from "next";
import Link from "next/link";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import AkademiPageClient from "@/components/academy/AkademiPageClient";
import {
  UNIT_1_CONFIG,
  getActiveAcademyTopics,
} from "@/data/academy/unit-1";

export const revalidate = 3600;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "FinAi Akademi | Finansal Okuryazarlık, Tasarruf, Bütçe ve Yatırım Eğitimi",
  description:
    "Gelir-gider yönetimi, tasarruf nedir ve nasıl yapılır, 50/30/20 bütçe kuralı, borsa ve yatırım fonu temelleri — FinAi Akademi ile ücretsiz finansal okuryazarlık dersleri.",
  alternates: { canonical: `${baseUrl}/akademi` },
  openGraph: {
    title: "FinAi Akademi | Finansal Okuryazarlık & Yatırım Eğitimi",
    description:
      "Tasarruf, bütçe kuralı (50/30/20), nakit akışı ve yatırım temelleri üzerine etkileşimli eğitim programı.",
    url: `${baseUrl}/akademi`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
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
      <h1 className="sr-only">
        FinAi Akademi — Finansal Okuryazarlık, Tasarruf, Bütçe ve Yatırım Eğitimi
      </h1>
      <AkademiPageClient />

      {/* S8: SSR Ders Müfredatı Linkleri + Finansal Okuryazarlık SSS */}
      <section
        aria-label="FinAi Akademi Ders Rehberi ve Sıkça Sorulan Sorular"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8"
      >
        <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
              {UNIT_1_CONFIG.title} — Açık Dersler
            </h2>
            <span className="text-xs font-semibold text-blue-600">
              {activeTopics.length} / {UNIT_1_CONFIG.topics.length} Ders Yayında
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {activeTopics.map((topic) => (
              <Link
                key={topic.id}
                href={`/akademi/${topic.slug}`}
                className="group block p-4 rounded-2xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/80 dark:border-slate-800 hover:border-blue-500 transition-colors"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">
                  Hafta {topic.weekNumber} • {topic.readTime}
                </span>
                <h3 className="text-sm font-bold text-[#0E1E38] dark:text-white mt-1 group-hover:text-blue-600 transition-colors">
                  {topic.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {topic.description}
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-2xs space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
            Finansal Okuryazarlık Hakkında Sıkça Sorulan Sorular
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AKADEMI_FAQ.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 space-y-1.5"
              >
                <h3 className="text-xs sm:text-sm font-bold text-[#0E1E38] dark:text-white">
                  {item.question}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </AdaptiveAppShell>
  );
}
