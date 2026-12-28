import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, TrendingUp, TrendingDown, BarChart3, Layers } from "lucide-react";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";
import {
  SEO_BIST_LISTS,
  getBistListDefinition,
  getBistListPageData,
  type BistListSlug,
} from "@/lib/seo-bist-lists";
import { formatCompactTry } from "@/lib/seo-bilanco-helper";

export const revalidate = 1800;

const baseUrl = "https://finaiworkspace.com";

export function generateStaticParams() {
  return SEO_BIST_LISTS.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const def = getBistListDefinition(slug);
  if (!def) {
    return {
      title: "BIST Hisse Listesi Bulunamadı",
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${baseUrl}/varlik/liste/${def.slug}`;
  return {
    title: def.seoTitle,
    description: def.seoDescription,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${def.seoTitle} | FinAI`,
      description: def.seoDescription,
      url: canonicalUrl,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website",
      images: [{ url: `/og/${def.slug}.png`, width: 1200, height: 630, alt: def.seoTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${def.seoTitle} | FinAI`,
      description: def.seoDescription,
      images: [`/og/${def.slug}.png`],
    },
  };
}

function fmtPrice(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `${v.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;
}

function fmtPct(v: number | null, withPlus = true): string {
  if (v === null || !Number.isFinite(v)) return "—";
  const sign = withPlus && v > 0 ? "+" : "";
  return `${sign}%${v.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function fmtMultiple(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `${v.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}x`;
}

function fmtBedelsiz(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return `%${Math.round(v).toLocaleString("tr-TR")}`;
}

export default async function BistListHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const def = getBistListDefinition(slug);
  if (!def) {
    notFound();
  }

  const pageData = await getBistListPageData(def.slug as BistListSlug);
  if (!pageData) {
    notFound();
  }

  const { definition, stocks, totalMarketCap, avgPE, avgPB, avgDividendYield, advancingCount, decliningCount } =
    pageData;
  const pageUrl = `${baseUrl}/varlik/liste/${definition.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: definition.seoTitle,
        description: definition.seoDescription,
        inLanguage: "tr-TR",
        isPartOf: { "@id": `${baseUrl}#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: stocks.length,
          itemListElement: stocks.slice(0, 30).map((stock, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: `${stock.symbol} - ${stock.name}`,
            url: `${baseUrl}/varlik/${stock.symbol}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "BIST Hisseleri", item: `${baseUrl}/varlik` },
          { "@type": "ListItem", position: 3, name: definition.shortLabel, item: pageUrl },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: definition.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="w-full px-3 sm:px-5 md:px-6 py-6 sm:py-8 space-y-6">
        {/* Lacivert Gradyan Hero */}
        <section className="w-full bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] border border-blue-900/60 rounded-3xl p-5 sm:p-8 shadow-xl text-white space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-blue-200/90">
              <Link href="/varlik" className="hover:text-white hover:underline">
                BIST Hisseleri
              </Link>
              <span>/</span>
              <span className="font-semibold text-white">{definition.shortLabel}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-blue-100">
              <Layers className="w-3.5 h-3.5 text-sky-300" />
              {definition.badge}
            </span>
          </div>

          <div className="space-y-2 max-w-4xl">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
              {definition.h1}
            </h1>
            <p className="text-sm sm:text-base text-blue-100/85 leading-relaxed">
              {definition.subtitle}
            </p>
          </div>

          {/* Özet KPI Kartları */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-1">
            <div className="rounded-2xl bg-white/8 border border-white/10 p-3.5 sm:p-4">
              <div className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider">
                Listelenen Şirket
              </div>
              <div className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-white">
                {stocks.length} Hisse
              </div>
              <div className="mt-1 text-xs text-blue-200/80 flex items-center gap-2">
                <span className="text-emerald-300 font-semibold">{advancingCount} Yükselen</span>
                <span>•</span>
                <span className="text-rose-300 font-semibold">{decliningCount} Düşen</span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/8 border border-white/10 p-3.5 sm:p-4">
              <div className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider">
                Toplam Piyasa Değeri
              </div>
              <div className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-white">
                {totalMarketCap > 0 ? formatCompactTry(totalMarketCap) : "—"}
              </div>
              <div className="mt-1 text-xs text-blue-200/80">Canlı BIST verisi</div>
            </div>

            <div className="rounded-2xl bg-white/8 border border-white/10 p-3.5 sm:p-4">
              <div className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider">
                Ortalama F/K & PD/DD
              </div>
              <div className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-white">
                {fmtMultiple(avgPE)}{" "}
                <span className="text-sm font-normal text-blue-200/80">/ {fmtMultiple(avgPB)}</span>
              </div>
              <div className="mt-1 text-xs text-blue-200/80">Liste çarpan ortalaması</div>
            </div>

            <div className="rounded-2xl bg-white/8 border border-white/10 p-3.5 sm:p-4">
              <div className="text-[11px] font-medium text-blue-200/80 uppercase tracking-wider">
                Ort. Temettü Verimi
              </div>
              <div className="mt-1 text-xl sm:text-2xl font-bold tabular-nums text-emerald-300">
                {avgDividendYield !== null ? fmtPct(avgDividendYield, false) : "—"}
              </div>
              <div className="mt-1 text-xs text-blue-200/80">Temettü ödeyenler ort.</div>
            </div>
          </div>

          {/* 5 Özel Liste Arası Hızlı Geçiş Sekmeleri */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/15">
            {SEO_BIST_LISTS.map((item) => {
              const active = item.slug === definition.slug;
              return (
                <Link
                  key={item.slug}
                  href={`/varlik/liste/${item.slug}`}
                  prefetch={false}
                  className={
                    active
                      ? "rounded-full bg-white text-[#040989] px-3.5 py-1.5 text-xs font-bold shadow-sm"
                      : "rounded-full bg-white/10 hover:bg-white/20 text-white/90 px-3.5 py-1.5 text-xs font-semibold transition-colors"
                  }
                >
                  {item.shortLabel}
                </Link>
              );
            })}
            <Link
              href="/sektorler"
              prefetch={false}
              className="ml-auto inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 text-blue-100 px-3.5 py-1.5 text-xs font-semibold transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Tüm Sektörler</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Ana Hisse Tablosu */}
        <section
          aria-label={`${definition.shortLabel} Hisse Tablosu`}
          className="w-full bg-white dark:bg-[#0B132B] border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
                {definition.shortLabel} Güncel Hisse Tablosu
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Her hissenin adına tıklayarak canlı grafik, bilanço, temettü ve ortaklık detaylarına geçebilirsiniz.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Link
                href="/takvim/temettu"
                prefetch={false}
                className="text-[#004BFA] dark:text-blue-400 font-semibold hover:underline"
              >
                Temettü Takvimi →
              </Link>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <Link
                href="/takvim/sermaye-artirimi"
                prefetch={false}
                className="text-[#004BFA] dark:text-blue-400 font-semibold hover:underline"
              >
                Sermaye Artırımı →
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-2 w-10">#</th>
                  <th className="py-3 px-3">Hisse / Sektör</th>
                  <th className="py-3 px-3 text-right">Fiyat</th>
                  <th className="py-3 px-3 text-right">Günlük</th>
                  <th className="py-3 px-3 text-right hidden md:table-cell">1 Yıllık</th>
                  <th className="py-3 px-3 text-right">F/K</th>
                  <th className="py-3 px-3 text-right hidden sm:table-cell">PD/DD</th>
                  <th className="py-3 px-3 text-right">
                    {definition.slug === "temettu-25"
                      ? "Temettü Verimi"
                      : definition.slug === "bedelsiz-potansiyeli"
                        ? "Bedelsiz Pot."
                        : "Piyasa Değeri"}
                  </th>
                  <th className="py-3 pl-3 pr-5 text-right hidden lg:table-cell">Hızlı Erişim</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {stocks.map((stock, idx) => {
                  const isUp = (stock.change1D || 0) > 0;
                  const isDown = (stock.change1D || 0) < 0;
                  return (
                    <tr
                      key={stock.symbol}
                      className="hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-2 text-xs font-semibold text-slate-400 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-3">
                        <Link
                          href={`/varlik/${stock.symbol}`}
                          prefetch={false}
                          className="group inline-flex flex-col"
                        >
                          <span className="font-bold text-[#0E1E38] dark:text-white group-hover:text-[#004BFA] dark:group-hover:text-blue-400 transition-colors">
                            {stock.symbol}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 max-w-[220px] sm:max-w-[280px]">
                            {stock.name} • {stock.sectorName}
                          </span>
                        </Link>
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold tabular-nums text-[#0E1E38] dark:text-slate-100 whitespace-nowrap">
                        {fmtPrice(stock.price)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            isUp
                              ? "inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400"
                              : isDown
                                ? "inline-flex items-center gap-0.5 text-rose-600 dark:text-rose-400"
                                : "text-slate-500 dark:text-slate-400"
                          }
                        >
                          {isUp && <TrendingUp className="w-3.5 h-3.5" />}
                          {isDown && <TrendingDown className="w-3.5 h-3.5" />}
                          {fmtPct(stock.change1D)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums hidden md:table-cell whitespace-nowrap">
                        <span
                          className={
                            (stock.perf1Y || 0) > 0
                              ? "text-emerald-600 dark:text-emerald-400 font-medium"
                              : (stock.perf1Y || 0) < 0
                                ? "text-rose-600 dark:text-rose-400 font-medium"
                                : "text-slate-500"
                          }
                        >
                          {fmtPct(stock.perf1Y)}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-slate-700 dark:text-slate-200 font-medium whitespace-nowrap">
                        {fmtMultiple(stock.pe)}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-slate-700 dark:text-slate-200 hidden sm:table-cell whitespace-nowrap">
                        {fmtMultiple(stock.pb)}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums font-bold whitespace-nowrap">
                        {definition.slug === "temettu-25" ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {fmtPct(stock.dividendYield, false)}
                          </span>
                        ) : definition.slug === "bedelsiz-potansiyeli" ? (
                          <span className="text-[#004BFA] dark:text-sky-400">
                            {fmtBedelsiz(stock.bedelsizPotentialPct)}
                          </span>
                        ) : (
                          <span className="text-[#0E1E38] dark:text-white">
                            {stock.marketCap ? formatCompactTry(stock.marketCap) : "—"}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right hidden lg:table-cell whitespace-nowrap">
                        <div className="inline-flex items-center gap-2 text-xs font-semibold">
                          <Link
                            href={`/varlik/${stock.symbol}/bilanco`}
                            prefetch={false}
                            className="text-[#004BFA] dark:text-blue-400 hover:underline"
                          >
                            Bilanço
                          </Link>
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          <Link
                            href={`/varlik/${stock.symbol}/temettu`}
                            prefetch={false}
                            className="text-emerald-600 dark:text-emerald-400 hover:underline"
                          >
                            Temettü
                          </Link>
                          <span className="text-slate-300 dark:text-slate-700">•</span>
                          <Link
                            href={`/varlik/${stock.symbol}/rakipler`}
                            prefetch={false}
                            className="text-slate-600 dark:text-slate-300 hover:underline"
                          >
                            Rakipler
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-900/40 border-t border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            <strong>Metodoloji ve Bilgilendirme:</strong> {definition.methodologyNote}
          </div>
        </section>
      </div>

      {/* Ortak FinAI SSS Akordeonu */}
      <FinAiFaqAccordion
        title={`${definition.shortLabel} Hakkında Sıkça Sorulan Sorular`}
        items={definition.faqs}
      />
    </AdaptiveAppShell>
  );
}
