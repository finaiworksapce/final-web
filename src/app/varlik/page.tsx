import type { Metadata } from "next";
import Link from "next/link";
import { Award, Building2, ChevronRight, FileSpreadsheet, TrendingUp } from "lucide-react";
import VarlikBilancoHubClient from "@/components/VarlikBilancoHubClient";
import {
  SEO_SECTOR_DEFINITIONS,
  formatCompactTry,
  formatPeriodShort,
  formatSignedPct,
  loadAllBilancoHubRows,
  loadBilancoManifest,
} from "@/lib/seo-bilanco-helper";

export const revalidate = 3600;

const BASE_URL = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "BIST Hisseleri ve 2026 Son Çeyrek Bilanço Listesi",
  description:
    "Borsa İstanbul'da işlem gören 626+ şirketin 2020-2026 dönemlik bilançoları, en çok kâr açıklayan BIST hisseleri, satış büyümesi ve özkaynak liderleri FinAI'da.",
  alternates: {
    canonical: `${BASE_URL}/varlik`,
  },
  openGraph: {
    title: "BIST Hisseleri ve 2026 Son Çeyrek Bilanço Listesi | FinAI",
    description:
      "626+ BIST şirketinin resmi bilanço, gelir tablosu ve nakit akış verileri. En yüksek net kâr, satış büyümesi ve özkaynak sıralamaları.",
    url: `${BASE_URL}/varlik`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

export default async function VarlikHubPage() {
  const [manifest, rows] = await Promise.all([
    loadBilancoManifest(),
    loadAllBilancoHubRows(),
  ]);

  const latestPeriod = rows[0]?.latestPeriod || "2026/9";
  const latestPeriodShort = formatPeriodShort(latestPeriod);
  const updatedAt = manifest?.generatedAt?.slice(0, 10) || rows[0]?.updatedAt || "2026-12-03";

  // Öne çıkan 3 otomatik sıralama (Programmatic SEO & iç linkleme)
  const topNetProfit = [...rows]
    .filter((r) => r.netProfit !== null && r.netProfit > 0)
    .sort((a, b) => (b.netProfit ?? 0) - (a.netProfit ?? 0))
    .slice(0, 10);

  const topRevenueGrowth = [...rows]
    .filter((r) => r.revenueYoyPct !== null && r.revenue !== null && r.revenue > 500_000_000)
    .sort((a, b) => (b.revenueYoyPct ?? 0) - (a.revenueYoyPct ?? 0))
    .slice(0, 10);

  const topEquity = [...rows]
    .filter((r) => r.equity !== null && r.equity > 0)
    .sort((a, b) => (b.equity ?? 0) - (a.equity ?? 0))
    .slice(0, 10);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${BASE_URL}/varlik#collection`,
        url: `${BASE_URL}/varlik`,
        name: `Borsa İstanbul (BIST) Hisseleri ve ${latestPeriodShort} Bilançoları`,
        description: `Borsa İstanbul'da işlem gören ${rows.length} şirketin güncel bilanço, gelir tablosu ve nakit akış verileri.`,
        inLanguage: "tr-TR",
        dateModified: updatedAt,
        breadcrumb: { "@id": `${BASE_URL}/varlik#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${BASE_URL}/varlik#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "BIST Varlıklar ve Bilançolar", item: `${BASE_URL}/varlik` },
        ],
      },
      {
        "@type": "ItemList",
        name: `${latestPeriodShort} En Çok Net Kâr Açıklayan BIST Şirketleri`,
        itemListElement: topNetProfit.map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${item.symbol} (${formatCompactTry(item.netProfit)})`,
          url: `${BASE_URL}/varlik/${item.symbol}/bilanco`,
        })),
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] dark:bg-[#02041A] text-[#0E1E38] dark:text-[#F5F7FA] py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="max-w-7xl mx-auto space-y-8">
        {/* BREADCRUMB */}
        <nav aria-label="Sayfa yolu" className="text-xs text-slate-500 dark:text-slate-400">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                Ana Sayfa
              </Link>
            </li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li className="text-[#0E1E38] dark:text-white font-semibold">BIST Varlıklar ve Bilançolar</li>
          </ol>
        </nav>

        {/* HERO */}
        <header className="bg-[#0E1E38] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-900 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-200">
            <FileSpreadsheet className="w-4 h-4" />
            <span>FinAI Borsa İstanbul Resmi Mali Tablo Merkezi • Güncelleme: {updatedAt}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
            BIST Hisseleri ve {latestPeriodShort} Bilanço Verileri
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-3xl leading-relaxed">
            Borsa İstanbul&apos;da işlem gören <strong>{rows.length} şirketin</strong>{" "}
            {manifest?.periodRange || "2020/3 - 2026/9"} dönemleri arasındaki tüm resmi bilanço, gelir tablosu ve nakit akış verilerini tek ekranda inceleyin; en çok kâr açıklayan ve satışlarını en hızlı büyüten şirketleri karşılaştırın.
          </p>
        </header>

        {/* 3 ÖNE ÇIKAN SIRALAMA KARTI */}
        <section aria-label="Bilanço Sıralamaları" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. En Çok Net Kâr */}
          <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">
                  En Çok Net Kâr Açıklayanlar
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Son dönem ({latestPeriodShort}) net kâr liderleri
                </p>
              </div>
            </div>
            <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {topNetProfit.map((item, idx) => (
                <li key={item.symbol} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold text-slate-400 w-5">{idx + 1}.</span>
                    <Link
                      href={`/varlik/${item.symbol}/bilanco`}
                      className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                    >
                      {item.symbol}
                    </Link>
                    <span className="text-[11px] text-slate-400 truncate">{item.sector}</span>
                  </div>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap tabular-nums">
                    {formatCompactTry(item.netProfit)}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {/* 2. Satış Gelirini En Çok Artıranlar */}
          <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">
                  Gelirini En Çok Büyütenler
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Yıllık satış/gelir artış liderleri (500M+ TL)
                </p>
              </div>
            </div>
            <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {topRevenueGrowth.map((item, idx) => (
                <li key={item.symbol} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold text-slate-400 w-5">{idx + 1}.</span>
                    <Link
                      href={`/varlik/${item.symbol}/bilanco`}
                      className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                    >
                      {item.symbol}
                    </Link>
                    <span className="text-[11px] text-slate-400 truncate">{formatCompactTry(item.revenue)}</span>
                  </div>
                  <span className="font-semibold text-blue-700 dark:text-blue-300 whitespace-nowrap tabular-nums">
                    {formatSignedPct(item.revenueYoyPct)}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {/* 3. En Yüksek Özkaynak */}
          <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div>
                <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">
                  En Yüksek Özkaynaklı Şirketler
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Bilanço özkaynak büyüklüğüne göre ilk 10
                </p>
              </div>
            </div>
            <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {topEquity.map((item, idx) => (
                <li key={item.symbol} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold text-slate-400 w-5">{idx + 1}.</span>
                    <Link
                      href={`/varlik/${item.symbol}/bilanco`}
                      className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                    >
                      {item.symbol}
                    </Link>
                    <span className="text-[11px] text-slate-400 truncate">{item.sector}</span>
                  </div>
                  <span className="font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap tabular-nums">
                    {formatCompactTry(item.equity)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* SEKTÖRLERE GÖRE BİLANÇO SAYFALARI (HUB-AND-SPOKE İÇ LİNKLEME) */}
        <section
          aria-label="Sektörlere Göre BIST Bilançoları"
          className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">
              Sektörlere Göre Bilanço Karşılaştırmaları ({SEO_SECTOR_DEFINITIONS.length} Sektör)
            </h2>
            <Link
              href="/haberler/bilanco"
              className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              Yeni Açıklanan Bilançolar & Takvim →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {SEO_SECTOR_DEFINITIONS.map((sec) => (
              <Link
                key={sec.slug}
                href={`/varlik/sektor/${sec.slug}`}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 hover:bg-[#0E1E38] hover:text-white transition-colors"
              >
                {sec.name}
              </Link>
            ))}
          </div>
        </section>

        {/* TÜM ŞİRKETLER FİLTRELENEBİLİR TABLO */}
        <VarlikBilancoHubClient rows={rows} />
      </div>
    </main>
  );
}
