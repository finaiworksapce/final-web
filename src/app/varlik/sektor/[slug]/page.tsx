import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  ChevronRight,
  Layers,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import PublicSeoNavbar from "@/components/PublicSeoNavbar";
import SectorBilancoTableClient from "@/components/SectorBilancoTableClient";
import StockLogo from "@/components/StockLogo";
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
  const topThree = rows.slice(0, 3);
  const profitableRatioPct =
    stats.companyCount > 0 ? Math.round((stats.profitableCount / stats.companyCount) * 100) : 0;
  const otherSectors = SEO_SECTOR_DEFINITIONS.filter((s) => s.slug !== sector.slug);

  const medalStyles = [
    {
      label: "1. Net Kâr Lideri",
      badge: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
    },
    {
      label: "2. Sıra",
      badge: "bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-slate-700/60 dark:text-slate-200 dark:border-slate-600",
    },
    {
      label: "3. Sıra",
      badge: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30",
    },
  ];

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
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#02041A] text-[#0E1E38] dark:text-[#F5F7FA]">
      <PublicSeoNavbar />

      <main className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />

        <div className="max-w-7xl mx-auto space-y-7 sm:space-y-8">
          {/* BREADCRUMB */}
          <nav
            aria-label="Sayfa yolu"
            className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400"
          >
            <ol className="flex items-center flex-wrap gap-1.5">
              <li>
                <Link href="/" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                  Ana Sayfa
                </Link>
              </li>
              <li>
                <ChevronRight className="w-3.5 h-3.5" />
              </li>
              <li>
                <Link href="/varlik" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                  BIST Varlıklar ve Bilançolar
                </Link>
              </li>
              <li>
                <ChevronRight className="w-3.5 h-3.5" />
              </li>
              <li className="font-semibold text-[#0E1E38] dark:text-white">{sector.name}</li>
            </ol>

            <Link
              href="/varlik"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200 dark:border-slate-800 text-[#0E1E38] dark:text-slate-100 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Tüm BIST Bilançoları</span>
            </Link>
          </nav>

          {/* HERO + 4 SEKTÖR TOPLAM KPI KARTI */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1730] via-[#0E1E38] to-[#132C56] text-white p-6 sm:p-8 lg:p-10 shadow-xl border border-blue-900/60">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl"
            />

            <div className="relative space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] sm:text-xs font-semibold text-blue-100">
                  <Building2 className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>Borsa İstanbul Sektör Analizi</span>
                </div>
                <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs text-blue-200/90 tabular-nums">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 font-semibold">
                    Dönem: {periodShort}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                    Güncelleme: {stats.updatedAt}
                  </span>
                </div>
              </div>

              <div className="space-y-3 max-w-4xl">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-white">
                  {sector.displayTitle} ({periodShort})
                </h1>
                <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed">
                  {sector.description}{" "}
                  {leader && (
                    <>
                      {periodShort} döneminde <strong>{sector.name}</strong> sektöründe yer alan{" "}
                      <strong>
                        {stats.companyCount} şirketten {stats.profitableCount} tanesi
                      </strong>{" "}
                      pozitif net kâr açıkladı; sektörün net kâr lideri{" "}
                      <strong>{formatCompactTry(leader.netProfit)}</strong> ile{" "}
                      <Link
                        href={`/varlik/${leader.symbol}/bilanco`}
                        className="underline text-blue-200 hover:text-white font-semibold"
                      >
                        {leader.symbol}
                      </Link>{" "}
                      oldu.
                    </>
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] text-blue-200/85 font-medium">Kapsanan Şirket</p>
                  <p className="text-lg sm:text-xl font-bold tabular-nums text-white">
                    {stats.companyCount} Şirket
                  </p>
                  <p className="text-[11px] text-emerald-300 tabular-nums">
                    {stats.profitableCount} kârlı (%{profitableRatioPct})
                  </p>
                </div>
                <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] text-blue-200/85 font-medium">Toplam Net Dönem Kârı</p>
                  <p
                    className={`text-lg sm:text-xl font-bold tabular-nums ${
                      stats.totalNetProfit < 0 ? "text-rose-300" : "text-emerald-300"
                    }`}
                  >
                    {formatCompactTry(stats.totalNetProfit)}
                  </p>
                  <p className="text-[11px] text-slate-300">{periodShort} sektör toplamı</p>
                </div>
                <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] text-blue-200/85 font-medium">Toplam Satış / Gelir</p>
                  <p className="text-lg sm:text-xl font-bold tabular-nums text-white">
                    {formatCompactTry(stats.totalRevenue)}
                  </p>
                  {stats.avgRevenueGrowthPct !== null ? (
                    <p className="text-[11px] text-blue-200 tabular-nums">
                      Ort. yıllık büyüme: {formatSignedPct(stats.avgRevenueGrowthPct)}
                    </p>
                  ) : (
                    <p className="text-[11px] text-slate-300">{periodShort} toplam hasılat</p>
                  )}
                </div>
                <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
                  <p className="text-[11px] text-blue-200/85 font-medium">Toplam Özkaynaklar</p>
                  <p className="text-lg sm:text-xl font-bold tabular-nums text-white">
                    {formatCompactTry(stats.totalEquity)}
                  </p>
                  <p className="text-[11px] text-slate-300">Sektör özsermaye büyüklüğü</p>
                </div>
              </div>
            </div>
          </section>

          {/* SEKTÖR LİDERLERİ 3'LÜ KART VİTRİNİ */}
          {topThree.length > 0 && (
            <section aria-label={`${sector.name} Sektör Liderleri`} className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-500" />
                  <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                    {sector.name} Sektörü Net Kâr Liderleri ({periodShort})
                  </h2>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  İlk {topThree.length} Şirket
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {topThree.map((item, idx) => {
                  const medal = medalStyles[idx] || medalStyles[2];
                  const isPos = item.netProfitYoyPct !== null && item.netProfitYoyPct > 0;
                  const isNeg = item.netProfitYoyPct !== null && item.netProfitYoyPct < 0;
                  return (
                    <div
                      key={item.symbol}
                      className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <StockLogo
                            symbol={item.symbol}
                            className="w-10 h-10 border border-slate-100 dark:border-slate-800"
                          />
                          <div className="min-w-0">
                            <Link
                              href={`/varlik/${item.symbol}/bilanco`}
                              className="text-base font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                            >
                              {item.symbol}
                            </Link>
                            <span
                              className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${medal.badge}`}
                            >
                              {medal.label}
                            </span>
                          </div>
                        </div>

                        {item.netProfitYoyPct !== null && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${
                              isPos
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                : isNeg
                                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            }`}
                          >
                            {isPos && <TrendingUp className="w-3 h-3" />}
                            {isNeg && <TrendingDown className="w-3 h-3" />}
                            {formatSignedPct(item.netProfitYoyPct)}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 px-2.5 py-2">
                          <span className="text-[10px] text-slate-400 block">Net Kâr</span>
                          <span
                            className={`font-bold tabular-nums ${
                              item.netProfit !== null && item.netProfit < 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-emerald-700 dark:text-emerald-400"
                            }`}
                          >
                            {formatCompactTry(item.netProfit)}
                          </span>
                        </div>
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 px-2.5 py-2">
                          <span className="text-[10px] text-slate-400 block">Satış / Gelir</span>
                          <span className="font-bold text-[#0E1E38] dark:text-white tabular-nums">
                            {formatCompactTry(item.revenue)}
                          </span>
                        </div>
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 px-2.5 py-2">
                          <span className="text-[10px] text-slate-400 block">Özkaynak</span>
                          <span className="font-bold text-[#0E1E38] dark:text-white tabular-nums">
                            {formatCompactTry(item.equity)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                        <Link
                          href={`/varlik/${item.symbol}`}
                          className="text-slate-600 dark:text-slate-300 hover:text-[#0E1E38] dark:hover:text-white font-medium hover:underline"
                        >
                          Canlı Grafik &amp; Özet
                        </Link>
                        <Link
                          href={`/varlik/${item.symbol}/bilanco`}
                          className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-semibold hover:underline"
                        >
                          <span>Tam Bilanço</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* SEKTÖR ŞİRKETLERİ SIRALANABİLİR KARŞILAŞTIRMALI BİLANÇO TABLOSU */}
          <SectorBilancoTableClient
            sectorName={sector.name}
            periodShort={periodShort}
            rows={rows}
          />

          {/* DİĞER 21 SEKTÖRE ÇAPRAZ LİNKLEME */}
          <section
            aria-label="Diğer BIST Sektör Bilançoları"
            className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                </div>
                <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                  Diğer BIST Sektör Bilançoları ({otherSectors.length} Sektör)
                </h2>
              </div>
              <Link
                href="/varlik"
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                Tüm BIST Bilançoları →
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {otherSectors.map((s) => (
                <Link
                  key={s.slug}
                  href={`/varlik/sektor/${s.slug}`}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100/90 dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70 hover:bg-[#0E1E38] hover:text-white hover:border-[#0E1E38] dark:hover:bg-blue-600 dark:hover:border-blue-600 transition-colors"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
