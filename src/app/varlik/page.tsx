import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import VarlikDataPageClient from "@/components/varlik/VarlikDataPageClient";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";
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
      "Sayfadaki 2026/3Ç Bilanço Liderleri şeridinde resmi KAP mali tablolarına göre en yüksek net kâr açıklayan, satışlarını en çok artıran ve özsermayesi en güçlü BIST şirketlerini güncel olarak inceleyebilirsiniz.",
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

  // S1: Sektörler & Günün Enleri altına yerleşecek Lacivert Gradyan Bilanço Liderleri
  const bilancoLeadersSection = (
    <section
      aria-label="2026/3Ç Bilanço Liderleri"
      className="w-full bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] border border-blue-900/60 rounded-3xl p-5 sm:p-6 shadow-xl text-white space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
            2026 Son Çeyreklik BIST Bilanço Liderleri
          </h2>
          <p className="text-xs text-blue-200/80">
            Resmi KAP mali tablolarına göre net kâr, satış büyümesi ve özsermaye öne çıkanları
          </p>
        </div>
        <Link
          href="/takvim/bilanco"
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-200 hover:text-white hover:underline"
        >
          <span>Bilanço Takvimini Gör</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* En Yüksek Net Kâr */}
        <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            En Yüksek Net Kâr (İlk 5)
          </h3>
          <ul className="space-y-1.5">
            {topNetProfit.map((item) => (
              <li key={item.symbol}>
                <Link
                  href={`/varlik/${item.symbol}/bilanco`}
                  className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <span className="font-bold text-white truncate pr-2">
                    {item.symbol}{" "}
                    <span className="font-normal text-blue-200/75">
                      • {item.sector}
                    </span>
                  </span>
                  <span className="font-bold tabular-nums text-emerald-300 shrink-0">
                    {formatCompactTry(item.netProfit)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Satışını En Çok Artıranlar */}
        <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
            Satışlarını En Çok Artıranlar (YoY)
          </h3>
          <ul className="space-y-1.5">
            {topRevenueGrowth.map((item) => (
              <li key={item.symbol}>
                <Link
                  href={`/varlik/${item.symbol}/bilanco`}
                  className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <span className="font-bold text-white truncate pr-2">
                    {item.symbol}{" "}
                    <span className="font-normal text-blue-200/75">
                      • {item.sector}
                    </span>
                  </span>
                  <span className="font-bold tabular-nums text-sky-300 shrink-0">
                    {formatSignedPct(item.revenueYoyPct)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Özsermayesi En Güçlü Şirketler */}
        <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 space-y-2.5">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
            Özsermayesi En Güçlü 5 Şirket
          </h3>
          <ul className="space-y-1.5">
            {topEquity.map((item) => (
              <li key={item.symbol}>
                <Link
                  href={`/varlik/${item.symbol}/bilanco`}
                  className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <span className="font-bold text-white truncate pr-2">
                    {item.symbol}{" "}
                    <span className="font-normal text-blue-200/75">
                      • {item.sector}
                    </span>
                  </span>
                  <span className="font-bold tabular-nums text-indigo-200 shrink-0">
                    {formatCompactTry(item.equity)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );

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

      <VarlikDataPageClient middleSlot={bilancoLeadersSection} />

      {/* Elegant 22 BIST Sektörü Kart Izgarası */}
      <section
        aria-label="BIST Sektörleri"
        className="w-full px-4 sm:px-6 md:px-8 pb-10"
      >
        <div className="w-full bg-white dark:bg-[#081028] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#004BFA]" />
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  Sektörel Bilanço Rehberi
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-normal text-[#0E1E38] dark:text-white tracking-tight">
                Sektörlere Göre BIST Hisseleri ve Bilançoları
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              {sectors.length} Ana Sektör
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
            {sectors.map((sec) => (
              <Link
                key={sec.slug}
                href={`/varlik/sektor/${sec.slug}`}
                className="group flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl bg-slate-50/70 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800/90 hover:bg-gradient-to-br hover:from-[#02041A] hover:via-[#040989] hover:to-[#0E1E38] hover:border-blue-900/60 hover:shadow-md transition-all"
              >
                <span className="text-xs font-medium text-[#0E1E38] dark:text-slate-200 group-hover:text-white truncate transition-colors">
                  {sec.name}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-blue-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* S2: Ortak FinAI SSS Akordeonu */}
      <FinAiFaqAccordion
        title="BIST Hisse Tarama ve Bilanço Hakkında Sıkça Sorulan Sorular"
        items={VARLIK_FAQ}
      />
    </AdaptiveAppShell>
  );
}
