import type { Metadata } from "next";
import Link from "next/link";
import {
  Award,
  Calendar,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Layers,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import {
  SEO_SECTOR_DEFINITIONS,
  formatCompactTry,
  formatPeriodShort,
  formatSignedPct,
  loadAllBilancoHubRows,
  loadBilancoManifest,
} from "@/lib/seo-bilanco-helper";

export const revalidate = 1800; // 30 dakikada bir ISR + cron ile anlık revalidatePath

const BASE_URL = "https://www.finai.net.tr";
const PAGE_URL = `${BASE_URL}/haberler/bilanco`;

export const metadata: Metadata = {
  title: "Yeni Açıklanan Bilançolar & 2026 Bilanço Açıklama Tarihleri (BIST Takvimi)",
  description:
    "Bugün ve bu hafta yeni açıklanan BIST bilançoları, yaklaşan bilanço açıklama tarihleri, bilançosu en iyi gelen hisseler (net kâr ve satış artışı) FinAI canlı bilanço merkezinde.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Yeni Açıklanan Bilançolar & BIST Bilanço Takvimi | FinAI",
    description:
      "Son açıklanan BIST şirket bilançoları, yaklaşan bilanço tarihleri, kâr ve ciro büyümesi liderleri tek ekranda.",
    url: PAGE_URL,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Yeni Açıklanan Bilançolar & BIST Bilanço Takvimi | FinAI",
    description:
      "Bugün/bu hafta açıklanan BIST bilançoları, bilanço takvimi ve en çok kâr artıran şirketler.",
  },
};

export default async function BilancoLiveHubPage() {
  const [feed, hubRows, manifest] = await Promise.all([
    getScheduledEarningsFeed(false).catch(() => []),
    loadAllBilancoHubRows(),
    loadBilancoManifest(),
  ]);

  const hubMap = new Map(hubRows.map((r) => [r.symbol, r]));
  const latestPeriod = hubRows[0]?.latestPeriod || "2026/9";
  const latestPeriodShort = formatPeriodShort(latestPeriod);
  const updatedAt = manifest?.generatedAt?.slice(0, 10) || "2026-12-03";

  // 1) Son 14 gün içinde açıklanmış / bugün açıklanan bilançolar (en yeni üstte)
  const recentlyReleased = feed
    .filter((item) => item.daysSinceRelease >= 0 && item.daysSinceRelease <= 14)
    .sort((a, b) => a.daysSinceRelease - b.daysSinceRelease)
    .slice(0, 30);

  // 2) Yaklaşan bilanço açıklama tarihleri (en yakın tarih üstte)
  const upcomingReleases = feed
    .filter((item) => item.daysSinceRelease < 0)
    .sort((a, b) => b.daysSinceRelease - a.daysSinceRelease)
    .slice(0, 40);

  // 3) Bilançosu En İyi Gelen Hisseler (Net Kâr pozitif + Yıllık Kâr Artışı en yüksek, minimum 250M TL net kâr)
  const topGrowthEarnings = [...hubRows]
    .filter(
      (r) =>
        r.netProfit !== null &&
        r.netProfit >= 250_000_000 &&
        r.netProfitYoyPct !== null &&
        r.netProfitYoyPct > 0 &&
        r.netProfitYoyPct < 5000
    )
    .sort((a, b) => (b.netProfitYoyPct ?? 0) - (a.netProfitYoyPct ?? 0))
    .slice(0, 15);

  // 4) En Yüksek Net Kâr Açıklayanlar (Son Dönem)
  const topProfitGiants = [...hubRows]
    .filter((r) => r.netProfit !== null && r.netProfit > 0)
    .sort((a, b) => (b.netProfit ?? 0) - (a.netProfit ?? 0))
    .slice(0, 12);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${PAGE_URL}#webpage`,
        url: PAGE_URL,
        name: `Yeni Açıklanan Bilançolar ve ${latestPeriodShort} BIST Bilanço Takvimi`,
        description:
          "Borsa İstanbul şirketlerinin son açıklanan bilançoları, yaklaşan bilanço açıklama tarihleri ve kârlılık liderleri.",
        inLanguage: "tr-TR",
        dateModified: updatedAt,
        breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${PAGE_URL}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Haberler", item: `${BASE_URL}/haberler` },
          { "@type": "ListItem", position: 3, name: "Bilanço Takvimi ve Yeni Bilançolar", item: PAGE_URL },
        ],
      },
      {
        "@type": "ItemList",
        name: `${latestPeriodShort} Bilançosu En İyi Gelen BIST Hisseleri`,
        itemListElement: topGrowthEarnings.slice(0, 10).map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${item.symbol} (${formatCompactTry(item.netProfit)} net kâr, ${formatSignedPct(item.netProfitYoyPct)})`,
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
          <ol className="flex items-center flex-wrap gap-1.5">
            <li><Link href="/" className="hover:text-[#0E1E38] dark:hover:text-white">Ana Sayfa</Link></li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li><Link href="/haberler" className="hover:text-[#0E1E38] dark:hover:text-white">Haberler</Link></li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li className="font-semibold text-[#0E1E38] dark:text-white">Yeni Açıklanan Bilançolar & Takvim</li>
          </ol>
        </nav>

        {/* HERO */}
        <header className="bg-[#0E1E38] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-900 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-200">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Canlı BIST Bilanço Merkezi • Son Arşiv Dönemi: {latestPeriodShort} • Güncelleme: {updatedAt}</span>
            </div>
            <Link
              href="/varlik"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white border border-white/15 transition-colors"
            >
              <span>Tüm {hubRows.length} Şirket Bilançosu</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
            Yeni Açıklanan Bilançolar ve {latestPeriodShort} BIST Bilanço Takvimi
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-4xl leading-relaxed">
            Borsa İstanbul şirketlerinin <strong>bugün ve bu hafta açıklanan bilançolarını</strong>, yaklaşan{" "}
            <strong>bilanço açıklama tarihlerini</strong> ve son dönemde <strong>kârını en çok artıran hisseleri</strong> canlı tablolarla takip edin. Her hissenin 2020–2026 arası tüm mali tablolarına tek tıkla ulaşabilirsiniz.
          </p>
        </header>

        {/* BÖLÜM 1: SON 14 GÜNDE AÇIKLANAN / BUGÜN GELEN BİLANÇOLAR */}
        {recentlyReleased.length > 0 && (
          <section
            aria-labelledby="recent-earnings-heading"
            className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <h2 id="recent-earnings-heading" className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
                    Son Açıklanan Bilançolar (Son 14 Gün)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Takvime göre yakın dönemde finansal sonuç bildiren BIST şirketleri ve en güncel arşiv rakamları
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                {recentlyReleased.length} Şirket
              </span>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Hisse</th>
                    <th className="py-3 px-4">Açıklama Tarihi</th>
                    <th className="py-3 px-4">Dönem</th>
                    <th className="py-3 px-4 text-right">Satış / Gelir</th>
                    <th className="py-3 px-4 text-right">Net Dönem Kârı</th>
                    <th className="py-3 px-4 text-right">Yıllık Kâr Değişim</th>
                    <th className="py-3 px-4 text-right">Detay</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {recentlyReleased.map((entry) => {
                    const row = hubMap.get(entry.symbol);
                    const isPos = row?.netProfitYoyPct != null && row.netProfitYoyPct > 0;
                    const isNeg = row?.netProfitYoyPct != null && row.netProfitYoyPct < 0;
                    return (
                      <tr key={`${entry.symbol}-${entry.isoDate}`} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4 font-bold whitespace-nowrap">
                          <Link href={`/varlik/${entry.symbol}/bilanco`} className="text-[#0E1E38] dark:text-white hover:text-blue-700 hover:underline">
                            {entry.symbol}
                          </Link>
                          <span className="block text-[11px] font-normal text-slate-400 truncate max-w-[180px]">
                            {entry.companyName}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                          {entry.earningsDate}
                          {entry.daysSinceRelease === 0 && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-semibold">
                              Bugün
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {entry.period || (row ? formatPeriodShort(row.latestPeriod) : "—")}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                          {row ? formatCompactTry(row.revenue) : "—"}
                        </td>
                        <td className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold ${row?.netProfit != null && row.netProfit < 0 ? "text-rose-600 dark:text-rose-400" : ""}`}>
                          {row ? formatCompactTry(row.netProfit) : "—"}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                          {row?.netProfitYoyPct != null ? (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${isPos ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : isNeg ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300" : "bg-slate-100 text-slate-600"}`}>
                              {isPos && <TrendingUp className="w-3 h-3" />}
                              {isNeg && <TrendingDown className="w-3 h-3" />}
                              {formatSignedPct(row.netProfitYoyPct)}
                            </span>
                          ) : "—"}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <Link href={`/varlik/${entry.symbol}/bilanco`} className="text-blue-700 dark:text-blue-400 font-semibold hover:underline">
                            Bilanço →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* BÖLÜM 2: BİLANÇOSU EN İYİ GELEN HİSSELER (KÂR ARTIŞI LİDERLERİ) */}
        <section
          aria-labelledby="best-earnings-heading"
          className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <div>
                <h2 id="best-earnings-heading" className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
                  {latestPeriodShort} Bilançosu En İyi Gelen Hisseler (Net Kâr Büyümesi Liderleri)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Minimum 250 Milyon TL net kâr elde edip kârını yıllık bazda en hızlı büyüten BIST şirketleri
                </p>
              </div>
            </div>
            <Link href="/varlik" className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              Tüm 626 Şirketi Sırala →
            </Link>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Hisse</th>
                  <th className="py-3 px-4">Sektör</th>
                  <th className="py-3 px-4 text-right">Satış / Gelir</th>
                  <th className="py-3 px-4 text-right">Net Dönem Kârı</th>
                  <th className="py-3 px-4 text-right">Yıllık Kâr Artışı</th>
                  <th className="py-3 px-4 text-right">Özkaynaklar</th>
                  <th className="py-3 px-4 text-right">Tablo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {topGrowthEarnings.map((row, idx) => (
                  <tr key={row.symbol} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-2.5 px-4 font-bold whitespace-nowrap">
                      <Link href={`/varlik/${row.symbol}`} className="text-[#0E1E38] dark:text-white hover:text-blue-700 hover:underline">
                        {row.symbol}
                      </Link>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 truncate max-w-[160px]">{row.sector}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">{formatCompactTry(row.revenue)}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold">{formatCompactTry(row.netProfit)}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <TrendingUp className="w-3 h-3" />
                        {formatSignedPct(row.netProfitYoyPct)}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                      {formatCompactTry(row.equity)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <Link href={`/varlik/${row.symbol}/bilanco`} className="text-blue-700 dark:text-blue-400 font-semibold hover:underline">
                        Bilanço →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* BÖLÜM 3: YAKLAŞAN BİLANÇO AÇIKLAMA TARİHLERİ + EN YÜKSEK NET KÂR DEVLERİ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section
            aria-labelledby="upcoming-earnings-heading"
            className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Calendar className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <div>
                <h2 id="upcoming-earnings-heading" className="text-base font-bold text-[#0E1E38] dark:text-white">
                  Yaklaşan Bilanço Açıklama Tarihleri
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Önümüzdeki dönemde finansal sonuç açıklayacak BIST şirketleri
                </p>
              </div>
            </div>

            {upcomingReleases.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed py-2">
                Yeni bilanço dönemi takvimi açıklandığında yaklaşan şirket tarihleri burada otomatik listelenir. Bu arada son dönem ({latestPeriodShort}) tüm şirket bilançolarını{" "}
                <Link href="/varlik" className="text-blue-700 dark:text-blue-400 font-semibold hover:underline">
                  BIST Bilanço Merkezi
                </Link>{" "}
                üzerinden inceleyebilirsiniz.
              </p>
            ) : (
              <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs max-h-[420px] overflow-y-auto pr-1">
                {upcomingReleases.map((item) => (
                  <li key={`${item.symbol}-${item.isoDate}`} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/varlik/${item.symbol}/bilanco`} className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 hover:underline">
                        {item.symbol}
                      </Link>
                      <span className="ml-2 text-slate-500 dark:text-slate-400 truncate">{item.companyName}</span>
                    </div>
                    <span className="whitespace-nowrap tabular-nums font-semibold text-indigo-700 dark:text-indigo-300">
                      {item.earningsDate}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section
            aria-labelledby="profit-giants-heading"
            className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h2 id="profit-giants-heading" className="text-base font-bold text-[#0E1E38] dark:text-white">
                  {latestPeriodShort} En Yüksek Net Kâr Açıklayan BIST Şirketleri
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Toplam kâr büyüklüğüne göre Borsa İstanbul liderleri
                </p>
              </div>
            </div>
            <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {topProfitGiants.map((item, idx) => (
                <li key={item.symbol} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-bold text-slate-400 w-5">{idx + 1}.</span>
                    <Link href={`/varlik/${item.symbol}/bilanco`} className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 hover:underline">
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
          </section>
        </div>

        {/* BÖLÜM 4: SEKTÖR BAZLI BİLANÇO SAYFALARINA İÇ LİNKLEME */}
        <section
          aria-labelledby="sector-links-heading"
          className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 id="sector-links-heading" className="text-base font-bold text-[#0E1E38] dark:text-white">
              Sektörlere Göre BIST Bilanço Karşılaştırmaları
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {SEO_SECTOR_DEFINITIONS.map((sec) => (
              <Link
                key={sec.slug}
                href={`/varlik/sektor/${sec.slug}`}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 hover:bg-[#0E1E38] hover:text-white transition-colors"
              >
                {sec.name} Bilançoları
              </Link>
            ))}
          </div>
        </section>

        <aside className="border-t border-slate-200 dark:border-slate-800 pt-5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
          <span>Diğer kategoriler:</span>
          <Link className="text-blue-700 dark:text-blue-400 hover:underline" href="/haberler/ekonomi">Ekonomi</Link>
          <span>·</span>
          <Link className="text-blue-700 dark:text-blue-400 hover:underline" href="/haberler/temettu">Temettü</Link>
          <span>·</span>
          <Link className="text-blue-700 dark:text-blue-400 hover:underline" href="/haberler/halka-arz">Halka Arz</Link>
          <span>·</span>
          <Link className="text-blue-700 dark:text-blue-400 hover:underline" href="/varlik">Tüm BIST Bilançoları</Link>
        </aside>
      </div>
    </main>
  );
}
