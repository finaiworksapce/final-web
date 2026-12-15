import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NextRequest } from "next/server";
import { GET as getDividends } from "@/app/api/halkarz-dividends/route";
import { GET as getIpos } from "@/app/api/halkarz-ipo/route";
import { GET as getEconomicCalendar } from "@/app/api/calendar/route";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import CalendarPageClient from "@/components/calendar/CalendarPageClient";
import {
  DividendHighlightsWidget,
  IpoSummaryStripWidget,
  buildCategorySeoFaq,
  CalendarFaqSection,
  type CalendarFaqItem,
} from "@/components/calendar/PublicCalendarSeoWidgets";
import type { CalendarTab } from "@/components/calendar/views/calendar-utils";
import {
  SEO_SECTOR_DEFINITIONS,
  formatCompactTry,
  formatSignedPct,
} from "@/lib/seo-bilanco-helper";
import hubSummaryData from "@/data/bilanco-hub-summary.json";

export const revalidate = 1800;

const baseUrl = "https://www.finai.net.tr";

type TakvimSlug = "ekonomi" | "temettu" | "bilanco" | "halka-arz";

interface TakvimMetaConfig {
  slug: TakvimSlug;
  tab: CalendarTab;
  title: string;
  description: string;
  widgetCategory?: "ekonomi" | "temettu" | "halka-arz";
}

interface HubRow {
  symbol: string;
  sector: string;
  latestPeriod: string;
  updatedAt: string;
  revenue: number | null;
  revenueYoyPct: number | null;
  netProfit: number | null;
  netProfitYoyPct: number | null;
}

const BILANCO_FAQ: CalendarFaqItem[] = [
  {
    question: "2026 BIST bilanço açıklama tarihleri nasıl takip edilir?",
    answer:
      "FinAI Bilanço Takvimi sayfasında Borsa İstanbul şirketlerinin beklenen bilanço tarihlerini tarih, dönem ve şirket sembolüne göre filtreleyebilir; açıklanan bilançoların detayına tek tıkla geçebilirsiniz.",
  },
  {
    question: "Bilanço açıklandıktan sonra mali tablolara nereden ulaşabilirim?",
    answer:
      "Açıklanan herhangi bir şirketin kartına tıklayarak /varlik/{SEMBOL}/bilanco sayfasında 2020'den bugüne tüm çeyreklik bilanço, gelir tablosu ve nakit akış verilerini TL/USD olarak inceleyebilirsiniz.",
  },
  {
    question: "Konsolide ve konsolide olmayan bilançoların son gönderim tarihleri farklı mıdır?",
    answer:
      "Evet. KAP mevzuatına göre konsolide olmayan mali tablolar çeyrek bitiminden sonra genellikle daha erken tarihte, konsolide mali tablolar ise yaklaşık 10 gün daha geç son gönderim tarihine sahiptir.",
  },
  {
    question: "Bilançoda net kâr mı yoksa satış ve esas faaliyet kârı mı daha önemlidir?",
    answer:
      "Tek başına net kâr, tek seferlik gelir veya vergi etkileriyle dalgalanabilir. Bu nedenle satış gelirlerindeki yıllık büyüme (YoY), esas faaliyet kârı ve özsermaye artışı birlikte değerlendirilmelidir.",
  },
];

const TAKVIM_CONFIG: Record<TakvimSlug, TakvimMetaConfig> = {
  ekonomi: {
    slug: "ekonomi",
    tab: "economic",
    title: "Ekonomik Takvim 2026: TCMB, Fed, Enflasyon ve Makro Veriler | FinAI",
    description:
      "TCMB faiz kararları, TÜİK enflasyon verileri, ABD Fed ve küresel makroekonomik açıklamaları canlı beklenti ve önem derecesiyle takip edin.",
    widgetCategory: "ekonomi",
  },
  temettu: {
    slug: "temettu",
    tab: "dividends",
    title: "2026 Temettü Takvimi: En Yüksek Temettü Veren BIST Hisseleri | FinAI",
    description:
      "Borsa İstanbul şirketlerinin 2026 temettü dağıtım tarihleri, en yüksek temettü verimi oranları ve hisse başı brüt/net nakit tutarları tek tabloda.",
    widgetCategory: "temettu",
  },
  bilanco: {
    slug: "bilanco",
    tab: "earnings",
    title: "2026 Bilanço Takvimi ve Son Açıklanan BIST Bilançoları | FinAI",
    description:
      "Borsa İstanbul şirketlerinin 2026 çeyreklik bilanço açıklama tarihleri, son açıklanan bilançolar, net kâr/satış artışları ve resmi mali tablo analizleri.",
  },
  "halka-arz": {
    slug: "halka-arz",
    tab: "ipo",
    title: "2026 Halka Arz Takvimi: Talep Toplama Tarihleri ve Fiyatlar | FinAI",
    description:
      "SPK onaylı güncel halka arzlar, talep toplama tarihleri, halka arz fiyatları, lot dağılımı ve borsada işlem başlangıç takvimi.",
    widgetCategory: "halka-arz",
  },
};

export function generateStaticParams() {
  return (Object.keys(TAKVIM_CONFIG) as TakvimSlug[]).map((type) => ({ type }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ type: string }>;
}): Promise<Metadata> {
  const { type } = await params;
  const cfg = TAKVIM_CONFIG[type as TakvimSlug];
  if (!cfg) return { title: "Takvim | FinAI" };

  const canonical = `${baseUrl}/takvim/${cfg.slug}`;
  return {
    title: cfg.title,
    description: cfg.description,
    alternates: { canonical },
    openGraph: {
      title: cfg.title,
      description: cfg.description,
      url: canonical,
      siteName: "FinAI",
      locale: "tr_TR",
      type: "website",
    },
  };
}

export default async function TakvimTypePage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;
  const cfg = TAKVIM_CONFIG[type as TakvimSlug];
  if (!cfg) notFound();

  const [earnings, dividends, ipos, economicEvents] = await Promise.all([
    getScheduledEarningsFeed(false).catch(() => []),
    getDividends()
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getIpos()
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getEconomicCalendar(new NextRequest(`${baseUrl}/api/calendar`))
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
  ]);

  const categoryItems =
    cfg.widgetCategory === "temettu"
      ? dividends
      : cfg.widgetCategory === "halka-arz"
      ? ipos
      : cfg.widgetCategory === "ekonomi"
      ? economicEvents
      : [];

  const faqItems: CalendarFaqItem[] =
    cfg.slug === "bilanco"
      ? BILANCO_FAQ
      : cfg.widgetCategory
      ? buildCategorySeoFaq(cfg.widgetCategory, categoryItems)
      : [];

  const faqTitle =
    cfg.slug === "bilanco"
      ? "Bilanço Takvimi Hakkında Sıkça Sorulan Sorular"
      : cfg.widgetCategory === "temettu"
      ? "Temettü Takvimi Hakkında Sıkça Sorulan Sorular"
      : cfg.widgetCategory === "halka-arz"
      ? "Halka Arz Takvimi Hakkında Sıkça Sorulan Sorular"
      : "Ekonomik Takvim Hakkında Sıkça Sorulan Sorular";

  const bilanco2026Rows =
    cfg.slug === "bilanco"
      ? ((hubSummaryData as { rows?: HubRow[] })?.rows || []).filter(
          (r) =>
            r.latestPeriod === "2026/9" &&
            typeof r.netProfit === "number" &&
            r.netProfit > 0
        )
      : [];

  const latestBilancoCards = [...bilanco2026Rows]
    .sort((a, b) => {
      const d = (b.updatedAt || "").localeCompare(a.updatedAt || "");
      if (d !== 0) return d;
      return (b.netProfit || 0) - (a.netProfit || 0);
    })
    .slice(0, 8);

  const bestNetProfitGrowth = [...bilanco2026Rows]
    .filter(
      (r) =>
        typeof r.netProfitYoyPct === "number" &&
        r.netProfitYoyPct > 0 &&
        r.netProfitYoyPct < 5000 &&
        (r.netProfit || 0) >= 100_000_000
    )
    .sort((a, b) => (b.netProfitYoyPct || 0) - (a.netProfitYoyPct || 0))
    .slice(0, 8);

  const profitGiants = [...bilanco2026Rows]
    .sort((a, b) => (b.netProfit || 0) - (a.netProfit || 0))
    .slice(0, 8);

  const sectorScorecard = (() => {
    if (cfg.slug !== "bilanco") return [];
    const byName = new Map<string, { name: string; totalNetProfit: number; count: number }>();
    for (const r of bilanco2026Rows) {
      const key = r.sector || "Diğer";
      const cur = byName.get(key) || { name: key, totalNetProfit: 0, count: 0 };
      cur.totalNetProfit += r.netProfit || 0;
      cur.count += 1;
      byName.set(key, cur);
    }
    return [...byName.values()]
      .sort((a, b) => b.totalNetProfit - a.totalNetProfit)
      .slice(0, 8)
      .map((s) => {
        const matched = SEO_SECTOR_DEFINITIONS.find(
          (def) =>
            def.name.toLowerCase() === s.name.toLowerCase() ||
            def.displayTitle.toLowerCase().includes(s.name.toLowerCase())
        );
        return { ...s, slug: matched?.slug || null };
      });
  })();

  const maxSectorProfit = Math.max(
    1,
    ...sectorScorecard.map((s) => s.totalNetProfit)
  );

  const jsonLdBlocks: any[] = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: cfg.title,
      description: cfg.description,
      url: `${baseUrl}/takvim/${cfg.slug}`,
    },
  ];

  if (faqItems.length > 0) {
    jsonLdBlocks.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqItems.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.answer,
        },
      })),
    });
  }

  return (
    <AdaptiveAppShell>
      {jsonLdBlocks.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      {/* ÜST WIDGET'LAR (%100 Tam Genişlik) */}
      {cfg.slug === "bilanco" &&
        (bestNetProfitGrowth.length > 0 || profitGiants.length > 0) && (
          <section
            aria-label="2026/3Ç Bilanço Liderleri"
            className="w-full px-4 sm:px-6 md:px-8 pt-6 pb-2"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Bilançosu En İyi Gelen Hisseler */}
              <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-3">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                    2026/3Ç Bilançosu En İyi Gelen Hisseler (Net Kâr Büyümesi Liderleri)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Yıllık net kârını (YoY %) en çok artıran BIST şirketleri
                  </p>
                </div>
                <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {bestNetProfitGrowth.map((item, idx) => (
                    <li
                      key={item.symbol}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <Link
                        href={`/varlik/${item.symbol}/bilanco`}
                        className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-600 hover:underline truncate"
                      >
                        {idx + 1}. {item.symbol}{" "}
                        <span className="font-normal text-slate-400">
                          • {item.sector}
                        </span>
                      </Link>
                      <div className="flex items-center gap-3 shrink-0 tabular-nums">
                        <span className="text-slate-500 hidden sm:inline">
                          {formatCompactTry(item.netProfit)}
                        </span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          {formatSignedPct(item.netProfitYoyPct)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* En Yüksek Net Kâr Açıklayanlar */}
              <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-3">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                    2026/3Ç En Yüksek Net Kâr Açıklayan BIST Şirketleri
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Borsa İstanbul&apos;un 9 aylık dönemde en yüksek net kâr üreten şirketleri
                  </p>
                </div>
                <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {profitGiants.map((item, idx) => (
                    <li
                      key={item.symbol}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <Link
                        href={`/varlik/${item.symbol}/bilanco`}
                        className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-600 hover:underline truncate"
                      >
                        {idx + 1}. {item.symbol}{" "}
                        <span className="font-normal text-slate-400">
                          • {item.sector}
                        </span>
                      </Link>
                      <span className="font-bold tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                        {formatCompactTry(item.netProfit)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>
        )}

      {cfg.widgetCategory === "temettu" && (
        <DividendHighlightsWidget items={dividends} />
      )}
      {cfg.widgetCategory === "halka-arz" && (
        <IpoSummaryStripWidget items={ipos} />
      )}

      {/* ANA TAKVİM GÖRÜNÜMÜ */}
      <CalendarPageClient
        initialTab={cfg.tab}
        initialEarnings={earnings}
        initialDividends={dividends}
        initialIpos={ipos}
        initialEconomicEvents={economicEvents}
      />

      {/* BİLANÇO ALT 50/50 BÖLÜM: Sol = Sektör Karnesi Sütun Grafiği, Sağ = Son Açıklanan Bilançolar (Lacivert Gradyan) */}
      {cfg.slug === "bilanco" &&
        (sectorScorecard.length > 0 || latestBilancoCards.length > 0) && (
          <section
            aria-label="Sektör Bilanço Karnesi ve Son Açıklanan Bilançolar"
            className="w-full px-4 sm:px-6 md:px-8 pt-2 pb-8"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {/* SOL %50: Sektör Bilanço Karnesi — Sütun Grafiği */}
              <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col justify-between space-y-5">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                    2026/3Ç Sektör Bilanço Karnesi (Toplam Net Kâr)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Sektör bazlı toplam net kâr dağılımı — sütun grafiği
                  </p>
                </div>

                <div className="flex items-end justify-between gap-2 sm:gap-3 h-64 pt-6 pb-2 px-1 border-b border-slate-200/80 dark:border-slate-800">
                  {sectorScorecard.map((sec) => {
                    const heightPct = Math.max(
                      12,
                      Math.round((sec.totalNetProfit / maxSectorProfit) * 100)
                    );
                    const compactLabel = formatCompactTry(sec.totalNetProfit)
                      .replace(" Milyar TL", " Mr")
                      .replace(" Milyon TL", " Mn");

                    const barContent = (
                      <div className="group flex-1 flex flex-col items-center justify-end h-full min-w-0">
                        <span className="text-[10px] font-bold tabular-nums text-[#040989] dark:text-blue-300 mb-1.5 whitespace-nowrap">
                          {compactLabel}
                        </span>
                        <div className="w-full max-w-[44px] flex-1 flex items-end">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className="w-full rounded-t-xl bg-gradient-to-t from-[#040989] via-[#004BFA] to-[#38BDF8] group-hover:from-[#02041A] group-hover:to-[#60A5FA] transition-all shadow-sm"
                          />
                        </div>
                        <span className="mt-2 text-[10px] sm:text-[11px] font-semibold text-[#0E1E38] dark:text-slate-200 text-center truncate w-full">
                          {sec.name}
                        </span>
                        <span className="text-[9px] text-slate-400 whitespace-nowrap">
                          {sec.count} şirk.
                        </span>
                      </div>
                    );

                    return sec.slug ? (
                      <Link
                        key={sec.name}
                        href={`/varlik/sektor/${sec.slug}`}
                        className="flex-1 h-full min-w-0"
                        title={`${sec.name}: ${formatCompactTry(sec.totalNetProfit)}`}
                      >
                        {barContent}
                      </Link>
                    ) : (
                      <div
                        key={sec.name}
                        className="flex-1 h-full min-w-0"
                        title={`${sec.name}: ${formatCompactTry(sec.totalNetProfit)}`}
                      >
                        {barContent}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SAĞ %50: Son Açıklanan 2026/3Ç Bilançolar — Lacivert Gradyan */}
              <div className="bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] border border-blue-900/60 rounded-3xl p-5 sm:p-6 shadow-xl text-white flex flex-col justify-between space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                      Son Açıklanan 2026/3Ç Bilançolar — Öne Çıkan Şirketler
                    </h2>
                    <p className="text-xs text-blue-200/80 mt-0.5">
                      En güncel açıklanan BIST bilançolarının net kâr ve yıllık satış değişimi
                    </p>
                  </div>
                  <Link
                    href="/varlik"
                    className="text-xs font-semibold text-blue-200 hover:text-white hover:underline shrink-0"
                  >
                    Tüm Hisseler →
                  </Link>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {latestBilancoCards.map((item) => (
                    <Link
                      key={item.symbol}
                      href={`/varlik/${item.symbol}/bilanco`}
                      className="block p-3 rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-sm border border-white/15 hover:border-white/30 transition-all"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs sm:text-sm font-bold text-white">
                          {item.symbol}
                        </span>
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-white/15 text-blue-100">
                          3Ç
                        </span>
                      </div>
                      <div className="text-[10px] text-blue-200/75 truncate mt-0.5">
                        {item.sector}
                      </div>
                      <div className="mt-2 pt-1.5 border-t border-white/10 text-[11px] font-bold tabular-nums text-emerald-300">
                        {formatCompactTry(item.netProfit)}
                      </div>
                      {typeof item.revenueYoyPct === "number" && (
                        <div className="text-[10px] tabular-nums text-blue-100/80 mt-0.5">
                          Satış:{" "}
                          <span
                            className={
                              item.revenueYoyPct >= 0
                                ? "text-emerald-300 font-semibold"
                                : "text-rose-300 font-semibold"
                            }
                          >
                            {formatSignedPct(item.revenueYoyPct)}
                          </span>
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

      {/* ORTAK FİNAİ SSS AKORDEONU */}
      {faqItems.length > 0 && (
        <CalendarFaqSection title={faqTitle} items={faqItems} />
      )}
    </AdaptiveAppShell>
  );
}
