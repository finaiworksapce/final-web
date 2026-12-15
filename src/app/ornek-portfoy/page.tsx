import type { Metadata } from "next";
import Link from "next/link";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SamplePortfolioPageClient from "@/components/portfolio/SamplePortfolioPageClient";

export const revalidate = 3600;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "Örnek Portföy: Risk Profiline Göre BIST Hisse ve Fon Dağılımı | FinAI",
  description:
    "Muhafazakâr, dengeli ve büyüme odaklı örnek yatırım portföylerini inceleyin; risk profilinize göre BIST hisse, fon, altın ve para piyasası dağılımını ücretsiz simüle edin.",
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

const PROFILES = [
  {
    name: "Muhafazakâr",
    risk: "Düşük",
    horizon: "0 – 2 yıl",
    mix: [
      ["Para Piyasası / TLREF", "%45"],
      ["Altın / Kıymetli Maden", "%20"],
      ["Temettü Hisseleri & Fonları", "%20"],
      ["Döviz / Yabancı Varlık", "%15"],
    ],
    note: "Sermayeyi korumak ve enflasyona karşı istikrarlı getiri arayanlar için.",
  },
  {
    name: "Dengeli",
    risk: "Orta",
    horizon: "2 – 5 yıl",
    mix: [
      ["BIST 30 / Temettü Hisseleri", "%40"],
      ["Para Piyasası / TLREF", "%25"],
      ["Altın", "%20"],
      ["Döviz / Yabancı Varlık", "%15"],
    ],
    note: "Büyüme ile güvenliği dengelemek isteyen orta vadeli yatırımcılar için.",
  },
  {
    name: "Büyüme Odaklı",
    risk: "Yüksek",
    horizon: "5+ yıl",
    mix: [
      ["BIST Hisseleri (Sanayi, Banka, Teknoloji)", "%60"],
      ["Altın / Emtia", "%15"],
      ["Yabancı Hisse / Döviz", "%15"],
      ["Para Piyasası (Likidite)", "%10"],
    ],
    note: "Uzun vadede bileşik getiriyi maksimize etmek isteyen, dalgalanmaya toleranslı yatırımcılar için.",
  },
];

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

      {/* S9: Hazır Risk Profilleri SSR Karşılaştırma + SSS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-6">
        <section
          aria-label="Risk Profiline Göre Örnek Portföy Dağılımları"
          className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4"
        >
          <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
            Risk Profiline Göre Örnek Portföy Dağılımları
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PROFILES.map((p) => (
              <div
                key={p.name}
                className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0E1E38] dark:text-white">{p.name}</h3>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                    Risk: {p.risk} • {p.horizon}
                  </span>
                </div>
                <table className="w-full text-xs">
                  <tbody>
                    {p.mix.map(([asset, pct]) => (
                      <tr key={asset} className="border-b border-slate-200/60 dark:border-slate-800 last:border-0">
                        <td className="py-1.5 text-slate-600 dark:text-slate-300">{asset}</td>
                        <td className="py-1.5 text-right font-bold tabular-nums text-[#0E1E38] dark:text-white">{pct}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{p.note}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400">
            Dağılımlar eğitim amaçlı örneklerdir, yatırım tavsiyesi değildir. Temettü odaklı şirketler için{" "}
            <Link href="/takvim/temettu" className="text-blue-600 hover:underline">Temettü Takvimi</Link>, şirket analizleri için{" "}
            <Link href="/varlik" className="text-blue-600 hover:underline">BIST Hisseleri</Link> sayfasını inceleyebilirsiniz.
          </p>
        </section>

        <section
          aria-label="Örnek Portföy Hakkında Sıkça Sorulan Sorular"
          className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-3"
        >
          <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
            Örnek Portföy Hakkında Sıkça Sorulan Sorular
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PORTFOY_FAQ.map((f, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 space-y-1"
              >
                <h3 className="text-xs sm:text-sm font-bold text-[#0E1E38] dark:text-white">{f.question}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdaptiveAppShell>
  );
}
