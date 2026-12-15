import { Metadata } from "next";
import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import { cache } from "react";
import { ArrowLeft, Calendar, ChevronRight, FileSpreadsheet, HelpCircle, TrendingDown, TrendingUp } from "lucide-react";
import DetailedFinancialStatementsTable from "@/components/DetailedFinancialStatementsTable";
import StockLogo from "@/components/StockLogo";
import { sectorMapping } from "@/data/sectorMapping";
import { FinAiArchiveReader } from "@/lib/api/finai-archive-reader";
import {
  SEO_STOCK_NAMES as STOCK_NAMES,
  extractBilancoSeoSummary,
  formatCompactTry,
  formatSignedPct,
  getPriorityStaticStockSymbols,
  getSectorDefinitionByName,
  isNonCorporateInstrument,
  loadStaticBilancoForSeo,
} from "@/lib/seo-bilanco-helper";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return getPriorityStaticStockSymbols(100)
    .filter((s) => !isNonCorporateInstrument(s))
    .map((symbol) => ({ symbol }));
}

interface PageProps {
  params: Promise<{ symbol: string }>;
}

const getCompanyProfile = cache(async (symbol: string) => {
  try {
    return await FinAiArchiveReader.getProfile(symbol);
  } catch {
    return null;
  }
});

const getCachedBilanco = cache(async (symbol: string) => {
  if (isNonCorporateInstrument(symbol)) return null;
  return await loadStaticBilancoForSeo(symbol);
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const rawSymbol = resolvedParams.symbol || "ASELS";
  const symbol = rawSymbol.toUpperCase().replace(".IS", "").trim();

  const [profile, bilancoDataset] = await Promise.all([
    getCompanyProfile(symbol),
    getCachedBilanco(symbol),
  ]);

  const fullName = profile?.companyName || STOCK_NAMES[symbol] || symbol;
  const summary = bilancoDataset ? extractBilancoSeoSummary(bilancoDataset, fullName) : null;

  if (!summary) {
    return {
      title: `${symbol} Mali Tablolar`,
      alternates: { canonical: `https://www.finai.net.tr/varlik/${symbol}` },
      robots: { index: false, follow: true },
    };
  }

  const cleanName =
    fullName !== symbol
      ? fullName.replace(/\s+(A\.Ş\.|A\.O\.|T\.A\.Ş\.|A\.S\.|Anonim Şirketi|Ortaklığı).*$/i, "").trim()
      : symbol;
  const shortName = cleanName.length > 20 ? cleanName.split(" ").slice(0, 2).join(" ") : cleanName;

  // Ana varlık sayfasından ("Hisse Fiyatı & ...") ayrıştırılmış, doğrudan bilanço/mali tablo niyetli başlık
  const title = `${symbol} ${summary.latestPeriodShort} Bilanço, Gelir Tablosu ve Nakit Akışı${shortName && shortName !== symbol ? ` | ${shortName}` : ""}`;
  const description = `${cleanName} (${symbol}) ${summary.periodRange} resmi BIST bilançosu (${summary.totalQuarters} çeyrek, ${summary.totalRows} kalem). ${summary.metaDescription}`;
  const pageUrl = `https://www.finai.net.tr/varlik/${symbol}/bilanco`;

  return {
    title,
    description: description.slice(0, 160),
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: `${title} | FinAI`,
      description: description.slice(0, 160),
      url: pageUrl,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website",
      images: [
        {
          url: "/icon-512.png",
          width: 512,
          height: 512,
          alt: `${symbol} ${summary.latestPeriodShort} Bilanço Tablosu`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | FinAI`,
      description: description.slice(0, 160),
    },
  };
}

export default async function StockBilancoPage({ params }: PageProps) {
  const resolvedParams = await params;
  const rawSymbol = resolvedParams.symbol || "ASELS";
  const symbol = rawSymbol.toUpperCase().replace(".IS", "").trim();

  if (rawSymbol !== symbol) {
    permanentRedirect(`/varlik/${symbol}/bilanco`);
  }

  const [profile, bilancoDataset] = await Promise.all([
    getCompanyProfile(symbol),
    getCachedBilanco(symbol),
  ]);

  if (!bilancoDataset) {
    permanentRedirect(`/varlik/${symbol}`);
  }

  const fullName = profile?.companyName || STOCK_NAMES[symbol] || symbol;
  const summary = extractBilancoSeoSummary(bilancoDataset, fullName);

  if (!summary) {
    permanentRedirect(`/varlik/${symbol}`);
  }

  const sector = summary.sektor || (sectorMapping as Record<string, string>)[symbol] || "Borsa İstanbul";
  const peerSymbols = Object.keys(sectorMapping)
    .filter((s) => s !== symbol && sectorMapping[s] === sector && !isNonCorporateInstrument(s))
    .slice(0, 8);

  const pageUrl = `https://www.finai.net.tr/varlik/${symbol}/bilanco`;
  const parentUrl = `https://www.finai.net.tr/varlik/${symbol}`;

  const headlineKeys = new Set(["revenue", "netProfit", "totalAssets", "equity"]);
  const kpiCards = summary.metrics.filter((m) => headlineKeys.has(m.key));

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${fullName} (${symbol}) ${summary.latestPeriodLong} Bilanço, Gelir Tablosu ve Nakit Akışı`,
        inLanguage: "tr-TR",
        dateModified: summary.updatedAt,
        isPartOf: { "@id": `${parentUrl}#webpage` },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        mainEntity: { "@id": `${pageUrl}#dataset` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: "https://www.finai.net.tr" },
          { "@type": "ListItem", position: 2, name: "BIST Varlıklar ve Bilançolar", item: "https://www.finai.net.tr/varlik" },
          { "@type": "ListItem", position: 3, name: symbol, item: parentUrl },
          { "@type": "ListItem", position: 4, name: "Bilanço ve Mali Tablolar", item: pageUrl },
        ],
      },
      {
        "@type": "Dataset",
        "@id": `${pageUrl}#dataset`,
        name: `${fullName} (${symbol}) Resmi BIST Mali Tabloları (${summary.periodRange})`,
        description: summary.narrativeParagraphs.join(" ") || summary.metaDescription,
        url: pageUrl,
        inLanguage: "tr-TR",
        dateModified: summary.updatedAt,
        temporalCoverage: summary.periodRange.replace(" - ", "/"),
        creator: {
          "@type": "Organization",
          name: "FinAI",
          url: "https://www.finai.net.tr",
        },
        variableMeasured: summary.metrics.map((m) => m.label),
      },
      ...(summary.faqItems.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}#faq`,
              mainEntity: summary.faqItems.map((item) => ({
                "@type": "Question",
                name: item.question,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: item.answer,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] dark:bg-[#02041A] text-[#0E1E38] dark:text-[#F5F7FA] py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* BREADCRUMB & ÜST GEZİNTİ */}
        <nav aria-label="Sayfa yolu" className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <ol className="flex items-center flex-wrap gap-1.5">
            <li>
              <Link href="/" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                Ana Sayfa
              </Link>
            </li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li>
              <Link href="/varlik" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                BIST Varlıklar ve Bilançolar
              </Link>
            </li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li>
              <Link href={`/varlik/${symbol}`} className="hover:text-[#0E1E38] dark:hover:text-white transition-colors font-medium">
                {symbol}
              </Link>
            </li>
            <li><ChevronRight className="w-3.5 h-3.5" /></li>
            <li className="text-[#0E1E38] dark:text-white font-semibold">Bilanço</li>
          </ol>

          <Link
            href={`/varlik/${symbol}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200 dark:border-slate-800 text-[#0E1E38] dark:text-slate-100 font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{symbol} Canlı Grafik ve Özet Sayfasına Dön</span>
          </Link>
        </nav>

        {/* HERO BAŞLIK KARTI */}
        <header className="bg-[#0E1E38] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-900 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/15 pb-5">
            <div className="flex items-center gap-4 min-w-0">
              <StockLogo symbol={symbol} className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/25 shrink-0" />
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-200">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{sector} • Mali Tablo Grubu: {summary.grup}</span>
                </div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white">
                  {fullName} ({symbol}) {summary.latestPeriodLong} Bilanço ve Mali Tablolar
                </h1>
                <p className="text-xs text-blue-200/85 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    Dönem Aralığı: {summary.periodRange} ({summary.totalQuarters} Çeyrek • {summary.totalRows} Kalem)
                  </span>
                  <span>Güncelleme: {summary.updatedAt}</span>
                </p>
              </div>
            </div>
          </div>

          {/* 4 ANA KPI ÖZETİ */}
          {kpiCards.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {kpiCards.map((m) => {
                const isPos = m.yoyChangePct !== null && m.yoyChangePct > 0;
                const isNeg = m.yoyChangePct !== null && m.yoyChangePct < 0;
                return (
                  <div
                    key={m.key}
                    className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-1"
                  >
                    <p className="text-[11px] text-blue-200/90 font-medium">{m.label} ({summary.latestPeriodShort})</p>
                    <p className="text-base sm:text-lg font-bold text-white tabular-nums">
                      {formatCompactTry(m.latest, summary.paraBirimi)}
                    </p>
                    {m.yoyChangePct !== null && (
                      <p
                        className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                          isPos ? "text-emerald-300" : isNeg ? "text-rose-300" : "text-slate-300"
                        }`}
                      >
                        {isPos && <TrendingUp className="w-3 h-3" />}
                        {isNeg && <TrendingDown className="w-3 h-3" />}
                        <span>Yıllık {formatSignedPct(m.yoyChangePct)}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* VERİYE DAYALI ÖZET ANALİZ */}
          {summary.narrativeParagraphs.length > 0 && (
            <div className="space-y-2 text-xs sm:text-[13px] leading-relaxed text-slate-200 pt-1">
              {summary.narrativeParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          )}
        </header>

        {/* TAM SSR + İNTERAKTİF RESMİ MALİ TABLOLAR (TÜM 147+ KALEM) */}
        <section aria-label={`${symbol} Resmi Bilanço, Gelir Tablosu ve Nakit Akışı`}>
          <DetailedFinancialStatementsTable
            symbol={symbol}
            companyName={fullName}
            initialDataset={bilancoDataset}
          />
        </section>

        {/* GÖRÜNÜR FİNANSAL SSS */}
        {summary.faqItems.length > 0 && (
          <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>{symbol} Bilanço Sıkça Sorulan Sorular</span>
            </h2>
            <dl className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {summary.faqItems.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 p-4 space-y-1.5"
                >
                  <dt className="text-xs sm:text-sm font-semibold text-[#0E1E38] dark:text-white">
                    {item.question}
                  </dt>
                  <dd className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* SEKTÖRDEKİ DİĞER ŞİRKETLERİN BİLANÇOLARI (İÇ LİNKLEME) */}
        {peerSymbols.length > 0 && (
          <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0E1E38] dark:text-white">
                  {sector} Sektöründeki Diğer Şirketlerin Bilançoları
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Aynı sektördeki benzer şirketlerin mali tablolarını karşılaştırın
                </p>
              </div>
              <div className="flex items-center gap-3">
                {getSectorDefinitionByName(sector) && (
                  <Link
                    href={`/varlik/sektor/${getSectorDefinitionByName(sector)!.slug}`}
                    className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    Tüm {sector} Bilançoları →
                  </Link>
                )}
                <Link
                  href="/varlik"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                >
                  Tüm BIST Bilançoları →
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {peerSymbols.map((peer) => (
                <Link
                  key={peer}
                  href={`/varlik/${peer}/bilanco`}
                  className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-blue-400 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 transition-all text-center"
                >
                  <span className="text-xs font-bold text-[#0E1E38] dark:text-white">{peer}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Bilanço</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
