import type { Metadata } from "next";
import Link from "next/link";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import VarlikDataPageClient from "@/components/varlik/VarlikDataPageClient";
import { SEO_SECTOR_DEFINITIONS } from "@/lib/seo-bilanco-helper";

export const revalidate = 1800;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "BIST Hisseleri, Canlı Piyasa Tarayıcı ve Bilanço Verileri | FinAI",
  description:
    "Borsa İstanbul (BIST) hisselerini canlı fiyat, günlük değişim, hacim ve sektör filtreleriyle tarayın; her hissenin bilanço ve mali tablo analizine tek tıkla ulaşın.",
  alternates: { canonical: `${baseUrl}/varlik` },
  openGraph: {
    title: "FinAI Varlıklar | BIST Hisseleri & Piyasa Tarayıcı",
    description:
      "BIST hisse tarayıcı, sektörlere göre hisseler ve güncel mali tablo analizleri.",
    url: `${baseUrl}/varlik`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

export default function VarlikPage() {
  const sectors = SEO_SECTOR_DEFINITIONS;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "BIST Hisseleri ve Piyasa Tarayıcı",
    description:
      "Borsa İstanbul hisseleri, sektör tarayıcı ve şirket bilanço verileri.",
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
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="sr-only">
        Borsa İstanbul (BIST) Hisseleri, Canlı Tarayıcı ve Bilanço Verileri
      </h1>
      <VarlikDataPageClient />
      <section
        aria-label="BIST Sektörleri"
        className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 pb-10"
      >
        <div className="bg-white dark:bg-[#081028] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5">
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
        </div>
      </section>
    </AdaptiveAppShell>
  );
}
