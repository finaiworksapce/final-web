import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Building2,
  CalendarClock,
  ChevronRight,
  FileSpreadsheet,
  Layers,
  TrendingUp,
} from "lucide-react";
import PublicSeoNavbar from "@/components/PublicSeoNavbar";
import StockLogo from "@/components/StockLogo";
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

  const profitableCount = rows.filter((r) => r.netProfit !== null && r.netProfit > 0).length;
  const sectorCounts = new Map<string, number>();
  for (const r of rows) {
    if (r.sector) {
      sectorCounts.set(r.sector, (sectorCounts.get(r.sector) ?? 0) + 1);
    }
  }

  const getRankBadgeClass = (idx: number) => {
    if (idx === 0) {
      return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30";
    }
    if (idx === 1) {
      return "bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-slate-700/60 dark:text-slate-200 dark:border-slate-600";
    }
    if (idx === 2) {
      return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30";
    }
    return "bg-slate-100 text-slate-500 border-slate-200/70 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700/70";
  };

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
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#02041A] text-[#0E1E38] dark:text-[#F5F7FA]">
      <PublicSeoNavbar />

      <main className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />

        <div className="max-w-7xl mx-auto space-y-7 sm:space-y-8">
          {/* BREADCRUMB */}
          <nav aria-label="Sayfa yolu" className="text-xs text-slate-500 dark:text-slate-400">
            <ol className="flex items-center gap-1.5 flex-wrap">
              <li>
                <Link href="/" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                  Ana Sayfa
                </Link>
              </li>
              <li>
                <ChevronRight className="w-3.5 h-3.5" />
              </li>
              <li className="text-[#0E1E38] dark:text-white font-semibold">
                BIST Varlıklar ve Bilançolar
              </li>
            </ol>
          </nav>

          {/* HERO */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1730] via-[#0E1E38] to-[#132C56] text-white p-6 sm:p-8 lg:p-10 shadow-xl border border-blue-900/60">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl"
            />

            <div className="relative space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] sm:text-xs font-semibold text-blue-100">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>FinAI BIST Resmi Mali Tablo Merkezi</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs text-blue-200/90 tabular-nums">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 font-semibold">
                    Dönem: {latestPeriodShort}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                    Güncelleme: {updatedAt}
                  </span>
                </div>
              </div>

              <div className="space-y-3 max-w-3xl">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-white">
                  BIST Hisseleri ve {latestPeriodShort} Bilanço Verileri
                </h1>
                <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed">
                  Borsa İstanbul&apos;da işlem gören <strong>{rows.length} şirketin</strong>{" "}
                  {manifest?.periodRange || "2020/3 - 2026/9"} dönemleri arasındaki tüm resmi bilanço, gelir tablosu ve nakit akış verilerini tek ekranda inceleyin; en çok kâr açıklayan ve satışlarını en hızlı büyüten şirketleri karşılaştırın.
                </p>
              </div>

              {/* Özet İstatistik Çubuğu */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">Kapsanan Şirket</p>
                  <p className="text-lg sm:text-xl font-bold text-white tabular-nums mt-0.5">
                    {rows.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">Kâr Açıklayan</p>
                  <p className="text-lg sm:text-xl font-bold text-emerald-300 tabular-nums mt-0.5">
                    {profitableCount}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">Aktif Dönem</p>
                  <p className="text-lg sm:text-xl font-bold text-white tabular-nums mt-0.5">
                    {latestPeriodShort}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">Sektör Sayfası</p>
                  <p className="text-lg sm:text-xl font-bold text-blue-200 tabular-nums mt-0.5">
                    {SEO_SECTOR_DEFINITIONS.length}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 3 ÖNE ÇIKAN SIRALAMA KARTI (LİDERLER VİTRİNİ) */}
          <section aria-label="Bilanço Sıralamaları" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 1. En Çok Net Kâr */}
            <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5 mb-2">
                <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center shrink-0">
                  <Award className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white truncate">
                    En Çok Net Kâr Açıklayanlar
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Son dönem ({latestPeriodShort}) net kâr liderleri
                  </p>
                </div>
              </div>
              <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs flex-1">
                {topNetProfit.map((item, idx) => (
                  <li
                    key={item.symbol}
                    className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(
                          idx
                        )}`}
                      >
                        {idx + 1}
                      </span>
                      <StockLogo symbol={item.symbol} className="w-6 h-6 border border-slate-100 dark:border-slate-800" />
                      <div className="min-w-0">
                        <Link
                          href={`/varlik/${item.symbol}/bilanco`}
                          className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                        >
                          {item.symbol}
                        </Link>
                        <span className="text-[10px] text-slate-400 truncate block max-w-[125px]">
                          {item.sector}
                        </span>
                      </div>
                    </div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap tabular-nums">
                      {formatCompactTry(item.netProfit)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 2. Satış Gelirini En Çok Artıranlar */}
            <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5 mb-2">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-500/25 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4.5 h-4.5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white truncate">
                    Gelirini En Çok Büyütenler
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Yıllık satış/gelir artış liderleri (500M+ TL)
                  </p>
                </div>
              </div>
              <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs flex-1">
                {topRevenueGrowth.map((item, idx) => (
                  <li
                    key={item.symbol}
                    className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(
                          idx
                        )}`}
                      >
                        {idx + 1}
                      </span>
                      <StockLogo symbol={item.symbol} className="w-6 h-6 border border-slate-100 dark:border-slate-800" />
                      <div className="min-w-0">
                        <Link
                          href={`/varlik/${item.symbol}/bilanco`}
                          className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                        >
                          {item.symbol}
                        </Link>
                        <span className="text-[10px] text-slate-400 truncate block tabular-nums">
                          {formatCompactTry(item.revenue)}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold whitespace-nowrap tabular-nums text-[11px]">
                      {formatSignedPct(item.revenueYoyPct)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            {/* 3. En Yüksek Özkaynak */}
            <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5 mb-2">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/25 flex items-center justify-center shrink-0">
                  <Building2 className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white truncate">
                    En Yüksek Özkaynaklı Şirketler
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bilanço özkaynak büyüklüğüne göre ilk 10
                  </p>
                </div>
              </div>
              <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs flex-1">
                {topEquity.map((item, idx) => (
                  <li
                    key={item.symbol}
                    className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(
                          idx
                        )}`}
                      >
                        {idx + 1}
                      </span>
                      <StockLogo symbol={item.symbol} className="w-6 h-6 border border-slate-100 dark:border-slate-800" />
                      <div className="min-w-0">
                        <Link
                          href={`/varlik/${item.symbol}/bilanco`}
                          className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                        >
                          {item.symbol}
                        </Link>
                        <span className="text-[10px] text-slate-400 truncate block max-w-[125px]">
                          {item.sector}
                        </span>
                      </div>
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
            className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                    Sektörlere Göre Bilanço Karşılaştırmaları ({SEO_SECTOR_DEFINITIONS.length} Sektör)
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Sektör bazlı toplam net kâr, satış ve özkaynak karşılaştırma sayfalarına doğrudan geçin.
                  </p>
                </div>
              </div>
              <Link
                href="/haberler/bilanco"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-500/25 hover:bg-blue-100 dark:hover:bg-blue-500/25 transition-colors whitespace-nowrap"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>Yeni Açıklanan Bilançolar &amp; Takvim</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex flex-wrap gap-2">
              {SEO_SECTOR_DEFINITIONS.map((sec) => {
                const count = sectorCounts.get(sec.name);
                return (
                  <Link
                    key={sec.slug}
                    href={`/varlik/sektor/${sec.slug}`}
                    className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100/90 dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70 hover:bg-[#0E1E38] hover:text-white hover:border-[#0E1E38] dark:hover:bg-blue-600 dark:hover:border-blue-600 transition-colors"
                  >
                    <span>{sec.name}</span>
                    {count !== undefined && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 group-hover:bg-white/20 group-hover:text-white tabular-nums transition-colors">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>

          {/* TÜM ŞİRKETLER FİLTRELENEBİLİR TABLO */}
          <VarlikBilancoHubClient rows={rows} />
        </div>
      </main>
    </div>
  );
}
