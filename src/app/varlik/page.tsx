import type { Metadata } from "next";
import Link from "next/link";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import VarlikDataPageClient from "@/components/varlik/VarlikDataPageClient";
import {
  SEO_SECTOR_DEFINITIONS,
  formatCompactTry,
  formatSignedPct,
} from "@/lib/seo-bilanco-helper";
import hubSummaryData from "@/data/bilanco-hub-summary.json";

export const revalidate = 1800;

const baseUrl = "https://www.finai.net.tr";

interface HubRow {
  symbol: string;
  sector: string;
  latestPeriod: string;
  updatedAt: string;
  revenue: number | null;
  revenueYoyPct: number | null;
  netProfit: number | null;
  netProfitYoyPct: number | null;
  equity: number | null;
}

const VARLIK_FAQ = [
  {
    question: "Borsa İstanbul (BIST) hisseleri en pratik nasıl taranır?",
    answer:
      "FinAI Varlıklar ekranında tüm BIST hisselerini canlı fiyat, günlük değişim yüzdesi, işlem hacmi ve sektör filtreleriyle anlık olarak tarayabilir; tek tıkla her şirketin resmi bilanço ve mali tablo sayfasına geçebilirsiniz.",
  },
  {
    question: "2026 3. çeyrekte en yüksek net kâr açıklayan BIST şirketleri hangileri?",
    answer:
      "Sayfa altındaki 2026/3Ç Bilanço Liderleri şeridinde resmi KAP mali tablolarına göre en yüksek net kâr açıklayan, satışlarını en çok artıran ve özsermayesi en güçlü BIST şirketlerini güncel olarak inceleyebilirsiniz.",
  },
  {
    question: "Bir hissenin bilançosuna ve geçmiş çeyrek verilerine nereden ulaşabilirim?",
    answer:
      "İlgilendiğiniz hissenin sembolüne tıklayıp 'Finansal Tablolar' sekmesine veya doğrudan /varlik/{SEMBOL}/bilanco adresine girerek 2020'den bugüne tüm çeyreklik bilanço, gelir tablosu ve nakit akış kalemlerini görebilirsiniz.",
  },
  {
    question: "Sektör bazlı hisse karşılaştırması yapılabiliyor mu?",
    answer:
      "Evet. Bankacılık, Holding, Elektrik, Teknoloji, Gıda ve GYO dahil 22 ana BIST sektörünün tamamı için özel sektör bilanço karşılaştırma sayfaları mevcuttur.",
  },
];

export const metadata: Metadata = {
  title: "BIST Hisseleri, Canlı Piyasa Tarayıcı ve 2026 Bilanço Liderleri | FinAI",
  description:
    "Borsa İstanbul (BIST) hisselerini canlı fiyat, günlük değişim, hacim ve sektör filtreleriyle tarayın; 2026/3Ç en çok kâr açıklayan şirketlere ve tüm bilançolara tek tıkla ulaşın.",
  alternates: { canonical: `${baseUrl}/varlik` },
  openGraph: {
    title: "FinAI Varlıklar | BIST Hisseleri, Tarayıcı & Bilanço Liderleri",
    description:
      "BIST hisse tarayıcı, 2026/3Ç en çok kâr açıklayan şirketler, 22 sektör ve güncel mali tablo analizleri.",
    url: `${baseUrl}/varlik`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

export default function VarlikPage() {
  const sectors = SEO_SECTOR_DEFINITIONS;
  const rows = ((hubSummaryData as { rows?: HubRow[] })?.rows || []).filter(
    (r) => r.latestPeriod === "2026/9"
  );

  // S1: 2026/3Ç Bilanço Liderleri (İlk 5 Net Kâr, İlk 5 Satış Büyümesi, İlk 5 Özsermaye)
  const topNetProfit = [...rows]
    .filter((r) => typeof r.netProfit === "number" && r.netProfit > 0)
    .sort((a, b) => (b.netProfit || 0) - (a.netProfit || 0))
    .slice(0, 5);

  const topRevenueGrowth = [...rows]
    .filter(
      (r) =>
        typeof r.revenueYoyPct === "number" &&
        r.revenueYoyPct > 0 &&
        r.revenueYoyPct < 2000 &&
        (r.revenue || 0) > 1_000_000_000
    )
    .sort((a, b) => (b.revenueYoyPct || 0) - (a.revenueYoyPct || 0))
    .slice(0, 5);

  const topEquity = [...rows]
    .filter((r) => typeof r.equity === "number" && r.equity > 0)
    .sort((a, b) => (b.equity || 0) - (a.equity || 0))
    .slice(0, 5);

  const jsonLdBlocks = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "BIST Hisseleri, Canlı Piyasa Tarayıcı ve Bilanço Liderleri",
      description:
        "Borsa İstanbul hisseleri, sektör tarayıcı ve 2026/3Ç şirket bilanço liderleri.",
      url: `${baseUrl}/varlik`,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: sectors.length,
        itemListElement: sectors.map((sec, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${sec.name} Sektörü Hisseleri`,
          url: `${baseUrl}/varlik/sektor/${sec.slug}`,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: VARLIK_FAQ.map((f) => ({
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
      <h1 className="sr-only">
        Borsa İstanbul (BIST) Hisseleri, Canlı Tarayıcı ve 2026/3Ç Bilanço Verileri
      </h1>

      <VarlikDataPageClient />

      {/* S1 + S2: 2026/3Ç Bilanço Liderleri, 22 Sektör Linkleri ve BIST SSS */}
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 pb-12 space-y-6">
        <section
          aria-label="2026/3Ç Bilanço Liderleri"
          className="bg-white dark:bg-[#081028] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                2026/3Ç BIST Bilanço Liderleri
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Resmi KAP mali tablolarına göre net kâr, satış büyümesi ve özsermaye öne çıkanları
              </p>
            </div>
            <Link
              href="/takvim/bilanco"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Bilanço Takvimini Gör →
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* En Yüksek Net Kâr */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                En Yüksek Net Kâr (İlk 5)
              </h3>
              <ul className="space-y-1.5">
                {topNetProfit.map((item) => (
                  <li key={item.symbol}>
                    <Link
                      href={`/varlik/${item.symbol}/bilanco`}
                      className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-white dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <span className="font-bold text-[#0E1E38] dark:text-white">
                        {item.symbol}{" "}
                        <span className="font-normal text-slate-400">
                          • {item.sector}
                        </span>
                      </span>
                      <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCompactTry(item.netProfit)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Satışını En Çok Artıranlar */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Satışlarını En Çok Artıranlar (YoY)
              </h3>
              <ul className="space-y-1.5">
                {topRevenueGrowth.map((item) => (
                  <li key={item.symbol}>
                    <Link
                      href={`/varlik/${item.symbol}/bilanco`}
                      className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-white dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <span className="font-bold text-[#0E1E38] dark:text-white">
                        {item.symbol}{" "}
                        <span className="font-normal text-slate-400">
                          • {item.sector}
                        </span>
                      </span>
                      <span className="font-bold tabular-nums text-blue-600 dark:text-blue-400">
                        {formatSignedPct(item.revenueYoyPct)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Özsermayesi En Güçlü Şirketler */}
            <div className="rounded-xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 p-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
                Özsermayesi En Güçlü 5 Şirket
              </h3>
              <ul className="space-y-1.5">
                {topEquity.map((item) => (
                  <li key={item.symbol}>
                    <Link
                      href={`/varlik/${item.symbol}/bilanco`}
                      className="flex items-center justify-between text-xs py-1 px-2 rounded-lg hover:bg-white dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <span className="font-bold text-[#0E1E38] dark:text-white">
                        {item.symbol}{" "}
                        <span className="font-normal text-slate-400">
                          • {item.sector}
                        </span>
                      </span>
                      <span className="font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                        {formatCompactTry(item.equity)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          aria-label="BIST Sektörleri"
          className="bg-white dark:bg-[#081028] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5"
        >
          <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white mb-3">
            Sektörlere Göre BIST Hisseleri ve Bilançoları
          </h2>
          <div className="flex flex-wrap gap-2">
            {sectors.map((sec) => (
              <Link
                key={sec.slug}
                href={`/varlik/sektor/${sec.slug}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-[#0E1E38] dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition-colors"
              >
                <span>{sec.name}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* S2: BIST Tarama SSS */}
        <section
          aria-label="BIST Hisseleri Hakkında Sıkça Sorulan Sorular"
          className="bg-white dark:bg-[#081028] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3"
        >
          <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
            BIST Hisse Tarama ve Bilanço Hakkında Sıkça Sorulan Sorular
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {VARLIK_FAQ.map((f, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 space-y-1"
              >
                <h3 className="text-xs sm:text-sm font-bold text-[#0E1E38] dark:text-white">
                  {f.question}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {f.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AdaptiveAppShell>
  );
}
