import type { Metadata } from "next";
import Link from "next/link";
import { NextRequest } from "next/server";
import { Calendar, Coins, FileSpreadsheet, Flame, Sparkles } from "lucide-react";
import { GET as getNews, type EnrichedNewsItem } from "@/app/api/news/route";
import { GET as getDividends } from "@/app/api/halkarz-dividends/route";
import { GET as getIpos } from "@/app/api/halkarz-ipo/route";
import { GET as getEconomicCalendar } from "@/app/api/calendar/route";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import {
  formatEconomicCountryCode,
  getEconomicImpactLevel,
  getIpoPhase,
  getItemTimestamp,
  isDividendDateAnnounced,
  isEconomicEventReleased,
  normalizeSymbol,
} from "@/components/calendar/views/calendar-utils";
import PublicSeoNavbar from "@/components/PublicSeoNavbar";
import PublicNewsHubClient from "@/components/news/PublicNewsHubClient";
import Footer from "@/components/Footer";

export const revalidate = 1800;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "Ekonomi, Borsa İstanbul, Bilanço, Temettü ve Halka Arz Haberleri",
  description:
    "FinAI ile ekonomi ve Borsa İstanbul son dakika haberlerini; canlı bilanço, halka arz, temettü ve ekonomik takvim verilerini tek ekranda takip edin.",
  alternates: { canonical: `${baseUrl}/haberler` },
  openGraph: {
    title: "FinAI Haberler | Ekonomi ve Borsa İstanbul Gündemi",
    description:
      "Güncel ekonomi haberleri, şirket bilançoları, temettü kararları ve halka arz takvimi.",
    url: `${baseUrl}/haberler`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

async function fetchInitialPublicNews(): Promise<EnrichedNewsItem[]> {
  try {
    const res = await getNews(new Request("https://www.finai.net.tr/api/news"));
    const json = await res.json();
    return Array.isArray(json?.data) ? (json.data as EnrichedNewsItem[]) : [];
  } catch {
    return [];
  }
}

export default async function PublicNewsIndexPage() {
  const [initialNews, earningsFeed, ipos, dividends, ecoEvents] = await Promise.all([
    fetchInitialPublicNews(),
    getScheduledEarningsFeed(false).catch(() => []),
    getIpos()
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getDividends()
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getEconomicCalendar(new NextRequest("https://www.finai.net.tr/api/calendar"))
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
  ]);

  // W8: "Piyasada Bu Hafta Öne Çıkanlar" 4'lü Mini Takvim Özeti
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  const highlightEarning =
    earningsFeed.find((e) => e.daysSinceRelease <= 0) || earningsFeed[0] || null;

  const highlightIpo =
    ipos.find((i: any) => getIpoPhase(i) === "active") ||
    ipos.find((i: any) => getIpoPhase(i) === "upcoming") ||
    ipos[0] ||
    null;

  const highlightDividend =
    [...dividends]
      .filter((d: any) => isDividendDateAnnounced(d) && getItemTimestamp(d, "dividends") >= todayStart)
      .sort((a: any, b: any) => getItemTimestamp(a, "dividends") - getItemTimestamp(b, "dividends"))[0] ||
    dividends[0] ||
    null;

  const highlightEco =
    ecoEvents.find((e: any) => getEconomicImpactLevel(e.impact) >= 3 && !isEconomicEventReleased(e)) ||
    ecoEvents.find((e: any) => getEconomicImpactLevel(e.impact) >= 3) ||
    null;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${baseUrl}/haberler#webpage`,
        name: "FinAI Ekonomi ve Borsa İstanbul Haberleri",
        description:
          "Ekonomi haberleri, Borsa İstanbul gelişmeleri, bilanço, temettü ve halka arz takvimleri.",
        url: `${baseUrl}/haberler`,
        inLanguage: "tr-TR",
        hasPart: [
          { "@type": "WebPage", name: "Bilanço Takvimi ve Yeni Bilançolar", url: `${baseUrl}/haberler/bilanco` },
          { "@type": "WebPage", name: "Halka Arz Takvimi", url: `${baseUrl}/haberler/halka-arz` },
          { "@type": "WebPage", name: "Temettü Takvimi", url: `${baseUrl}/haberler/temettu` },
          { "@type": "WebPage", name: "Ekonomik Takvim", url: `${baseUrl}/haberler/ekonomi` },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Haberler", item: `${baseUrl}/haberler` },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#02041A]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <PublicSeoNavbar />

      <main className="flex-1">
        {/* W8: Piyasada Bu Hafta Öne Çıkanlar — 4'lü Canlı Mini Takvim Özeti */}
        <section
          aria-label="Piyasada Bu Hafta Öne Çıkan Takvim Olayları"
          className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 pt-6"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Piyasada Öne Çıkan Takvimler</span>
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Link
              href="/haberler/bilanco"
              className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 hover:border-blue-400 rounded-2xl p-3.5 shadow-2xs transition-colors space-y-1"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                <span className="inline-flex items-center gap-1"><FileSpreadsheet className="w-3.5 h-3.5" /> Bilanço Takvimi</span>
                <span>→</span>
              </div>
              <p className="text-xs font-bold text-[#0E1E38] dark:text-white truncate">
                {highlightEarning ? `${highlightEarning.symbol} • ${highlightEarning.earningsDate}` : "2026/3Ç Bilançoları"}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {highlightEarning ? highlightEarning.companyName : "626+ BIST şirketi canlı arşiv"}
              </p>
            </Link>

            <Link
              href="/haberler/halka-arz"
              className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 hover:border-purple-400 rounded-2xl p-3.5 shadow-2xs transition-colors space-y-1"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-purple-700 dark:text-purple-400">
                <span className="inline-flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> Halka Arz</span>
                <span>→</span>
              </div>
              <p className="text-xs font-bold text-[#0E1E38] dark:text-white truncate">
                {highlightIpo ? (highlightIpo.companyName || normalizeSymbol(highlightIpo.symbol)) : "Güncel Halka Arzlar"}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {highlightIpo?.dateRange || highlightIpo?.status || "Talep toplama & SPK onaylılar"}
              </p>
            </Link>

            <Link
              href="/haberler/temettu"
              className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 hover:border-emerald-400 rounded-2xl p-3.5 shadow-2xs transition-colors space-y-1"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="inline-flex items-center gap-1"><Coins className="w-3.5 h-3.5" /> Temettü</span>
                <span>→</span>
              </div>
              <p className="text-xs font-bold text-[#0E1E38] dark:text-white truncate">
                {highlightDividend ? `${normalizeSymbol(highlightDividend.symbol)} • ${highlightDividend.paymentDate || ""}` : "2026 Temettü Takvimi"}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {highlightDividend?.netAmountFormatted ? `Net: ${highlightDividend.netAmountFormatted}` : "Temettü verimleri & ödeme tarihleri"}
              </p>
            </Link>

            <Link
              href="/haberler/ekonomi"
              className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 hover:border-rose-400 rounded-2xl p-3.5 shadow-2xs transition-colors space-y-1"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-rose-700 dark:text-rose-400">
                <span className="inline-flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> Kritik Veri (3/3)</span>
                <span>→</span>
              </div>
              <p className="text-xs font-bold text-[#0E1E38] dark:text-white truncate">
                {highlightEco ? `${formatEconomicCountryCode(highlightEco.country, highlightEco.currency)} • ${highlightEco.event}` : "Ekonomik Takvim"}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {highlightEco ? `${highlightEco.dateFormatted || ""} ${highlightEco.time || ""}` : "TCMB, TÜFE & FED makro gündem"}
              </p>
            </Link>
          </div>
        </section>

        <PublicNewsHubClient initialNews={initialNews} />
      </main>
      <Footer />
    </div>
  );
}
