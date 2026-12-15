import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, ChevronRight, FileSpreadsheet, Layers, TrendingDown, TrendingUp } from "lucide-react";
import {
  SEO_SECTOR_DEFINITIONS,
  formatCompactTry,
  formatPeriodShort,
  formatSignedPct,
  getSectorDefinitionBySlug,
  loadSectorBilancoData,
} from "@/lib/seo-bilanco-helper";

export const revalidate = 3600;
export const dynamicParams = false;

const BASE_URL = "https://www.finai.net.tr";

export function generateStaticParams() {
  return SEO_SECTOR_DEFINITIONS.map((s) => ({ slug: s.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadSectorBilancoData(slug);
  if (!data) {
    return { title: "Sektör bulunamadı", robots: { index: false, follow: false } };
  }

  const { sector, stats } = data;
  const periodShort = formatPeriodShort(stats.latestPeriod);
  const url = `${BASE_URL}/varlik/sektor/${sector.slug}`;
  const title = `${sector.displayTitle} (${periodShort})`;
  const description = `${stats.companyCount} BIST ${sector.name} şirketinin ${periodShort} bilançoları: toplam ${formatCompactTry(stats.totalNetProfit)} net kâr, ${formatCompactTry(stats.totalEquity)} özkaynak. Karşılaştırmalı mali tablolar FinAI'da.`;

  return {
    title,
    description: description.slice(0, 160),
    alternates: { canonical: url },
    openGraph: {
      title: `${title} | FinAI`,
      description: description.slice(0, 160),
      url,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | FinAI`,
      description: description.slice(0, 160),
    },
  };
}

export default async function SectorBilancoPage({ params }: PageProps) {
  const { slug } = await params;
  const def = getSectorDefinitionBySlug(slug);
  if (!def) notFound();

  const data = await loadSectorBilancoData(slug);
  if (!data || data.rows.length === 0) notFound();

  const { sector, rows, stats } = data;
  const periodShort = formatPeriodShort(stats.latestPeriod);
  const pageUrl = `${BASE_URL}/varlik/sektor/${sector.slug}`;
  const leader = rows[0];
  const otherSectors = SEO_SECTOR_DEFINITIONS.filter((s) => s.slug !== sector.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${sector.displayTitle} (${periodShort})`,
        description: sector.description,
        inLanguage: "tr-TR",
        dateModified: stats.updatedAt,
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "BIST Varlıklar ve Bilançolar", item: `${BASE_URL}/varlik` },
          { "@type": "ListItem", position: 3, name: `${sector.name} Sektörü`, item: pageUrl },
        ],
      },
      {
        "@type": "ItemList",
        name: `${sector.name} Sektörü ${periodShort} Bilanço Sıralaması`,
        numberOfItems: rows.length,
        itemListElement: rows.slice(0, 20).map((r, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${r.symbol} (${formatCompactTry(r.netProfit)} net kâr)`,
          url: `${BASE_URL}/varlik/${r.symbol}/bilanco`,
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
        <nav aria-label="Sayfa yolu" className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <ol className="flex items-center flex-wrap gap-1.5">
            <li><Link href="/" className="hover:text-[#0E1E38] dark:hover:text-white">Ana Sayfa</Link></li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li><Link href="/varlik" className="hover:text-[#0E1E38] dark:hover:text-white">BIST Varlıklar ve Bilançolar</Link></li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li className="font-semibold text-[#0E1E38] dark:text-white">{sector.name}</li>
          </ol>

          <Link
            href="/varlik"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200 dark:border-slate-800 text-[#0E1E38] dark:text-slate-100 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Tüm BIST Bilançoları</span>
          </Link>
        </nav>

        {/* HERO + SEKTÖR ÖZET KARTLARI */}
        <header className="bg-[#0E1E38] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-900 space-y-5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-200">
            <Building2 className="w-4 h-4" />
            <span>Borsa İstanbul Sektör Analizi • Dönem: {periodShort} • Güncelleme: {stats.updatedAt}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
            {sector.displayTitle} ({periodShort})
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-4xl leading-relaxed">
            {sector.description}{" "}
            {leader && (
              <>
                {periodShort} döneminde <strong>{sector.name}</strong> sektöründe yer alan{" "}
                <strong>{stats.companyCount} şirketten {stats.profitableCount} tanesi</strong> pozitif net kâr açıkladı; sektörün net kâr lideri{" "}
                <strong>{formatCompactTry(leader.netProfit)}</strong> ile{" "}
                <Link href={`/varlik/${leader.symbol}/bilanco`} className="underline text-blue-200 hover:text-white">
                  {leader.symbol}
                </Link>{" "}
                oldu.
              </>
            )}
          </p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-blue-200">Kapsanan Şirket</p>
              <p className="text-lg font-bold tabular-nums">{stats.companyCount} Şirket</p>
              <p className="text-[11px] text-emerald-300">{stats.profitableCount} kârlı şirket</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-blue-200">Toplam Net Dönem Kârı</p>
              <p className="text-lg font-bold tabular-nums">{formatCompactTry(stats.totalNetProfit)}</p>
              <p className="text-[11px] text-slate-300">{periodShort} sektör toplamı</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-blue-200">Toplam Satış / Gelir</p>
              <p className="text-lg font-bold tabular-nums">{formatCompactTry(stats.totalRevenue)}</p>
              {stats.avgRevenueGrowthPct !== null && (
                <p className="text-[11px] text-blue-200">
                  Ort. yıllık büyüme: {formatSignedPct(stats.avgRevenueGrowthPct)}
                </p>
              )}
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1">
              <p className="text-[11px] text-blue-200">Toplam Özkaynaklar</p>
              <p className="text-lg font-bold tabular-nums">{formatCompactTry(stats.totalEquity)}</p>
              <p className="text-[11px] text-slate-300">Sektör özsermaye büyüklüğü</p>
            </div>
          </div>
        </header>

        {/* SEKTÖR ŞİRKETLERİ KARŞILAŞTIRMALI BİLANÇO TABLOSU */}
        <section
          aria-labelledby="sector-table-heading"
          className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h2 id="sector-table-heading" className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
                {sector.name} Sektörü Şirketleri {periodShort} Bilanço Karşılaştırması
              </h2>
            </div>
            <Link href="/haberler/bilanco" className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline">
              Bilanço Takvimi →
            </Link>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">#</th>
                  <th className="py-3 px-4">Hisse</th>
                  <th className="py-3 px-4 text-center">Dönem</th>
                  <th className="py-3 px-4 text-right">Satış / Gelir</th>
                  <th className="py-3 px-4 text-right">Net Dönem Kârı</th>
                  <th className="py-3 px-4 text-right">Yıllık Kâr Değişim</th>
                  <th className="py-3 px-4 text-right">Özkaynaklar</th>
                  <th className="py-3 px-4 text-right">Toplam Varlık</th>
                  <th className="py-3 px-4 text-right">Sayfalar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {rows.map((row, idx) => {
                  const isPos = row.netProfitYoyPct !== null && row.netProfitYoyPct > 0;
                  const isNeg = row.netProfitYoyPct !== null && row.netProfitYoyPct < 0;
                  return (
                    <tr key={row.symbol} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-2.5 px-4 font-bold whitespace-nowrap">
                        <Link href={`/varlik/${row.symbol}`} className="text-[#0E1E38] dark:text-white hover:text-blue-700 hover:underline">
                          {row.symbol}
                        </Link>
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                        {formatPeriodShort(row.latestPeriod)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                        {formatCompactTry(row.revenue)}
                      </td>
                      <td className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold ${row.netProfit !== null && row.netProfit < 0 ? "text-rose-600 dark:text-rose-400" : ""}`}>
                        {formatCompactTry(row.netProfit)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                        {row.netProfitYoyPct !== null ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${isPos ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300" : isNeg ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300" : "bg-slate-100 text-slate-600"}`}>
                            {isPos && <TrendingUp className="w-3 h-3" />}
                            {isNeg && <TrendingDown className="w-3 h-3" />}
                            {formatSignedPct(row.netProfitYoyPct)}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-slate-700 dark:text-slate-300">
                        {formatCompactTry(row.equity)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                        {formatCompactTry(row.totalAssets)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link href={`/varlik/${row.symbol}`} className="text-slate-600 dark:text-slate-300 hover:underline font-medium">
                            Özet
                          </Link>
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          <Link href={`/varlik/${row.symbol}/bilanco`} className="text-blue-700 dark:text-blue-400 font-semibold hover:underline">
                            Bilanço
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* DİĞER SEKTÖRLERE ÇAPRAZ LİNKLEME */}
        <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">Diğer BIST Sektör Bilançoları</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {otherSectors.map((s) => (
              <Link
                key={s.slug}
                href={`/varlik/sektor/${s.slug}`}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 hover:bg-[#0E1E38] hover:text-white transition-colors"
              >
                {s.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
