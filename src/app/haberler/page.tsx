import type { Metadata } from "next";
import Link from "next/link";
import { NextRequest } from "next/server";
import { GET as getNews, type EnrichedNewsItem } from "@/app/api/news/route";
import { GET as getDividends } from "@/app/api/halkarz-dividends/route";
import { GET as getIpos } from "@/app/api/halkarz-ipo/route";
import { GET as getEconomicCalendar } from "@/app/api/calendar/route";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import NewsPageClient from "@/components/news/NewsPageClient";
import {
  getEconomicImpactLevel,
  getIpoPhase,
  isDividendDateMatch,
  isEarningsDateMatch,
  isEconomicDateMatch,
  normalizeSymbol,
} from "@/components/calendar/views/calendar-utils";

export const revalidate = 1800;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "Finans ve Borsa İstanbul Haberleri | FinAI",
  description:
    "Borsa İstanbul, makro ekonomi, altın & emtia, küresel piyasalar ve kripto para dünyasından en güncel gelişmeleri FinAI Haberler sayfasında canlı takip edin.",
  alternates: { canonical: `${baseUrl}/haberler` },
  openGraph: {
    title: "FinAI Haberler | Finans Dünyasından En Güncel Gelişmeler",
    description:
      "Borsa İstanbul, ekonomi, şirket haberleri, emtia ve küresel piyasalardan son dakika haber akışı.",
    url: `${baseUrl}/haberler`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

async function fetchInitialPublicNews(): Promise<EnrichedNewsItem[]> {
  try {
    const res = await getNews(new Request(`${baseUrl}/api/news`));
    const json = await res.json();
    return Array.isArray(json?.data) ? (json.data as EnrichedNewsItem[]) : [];
  } catch {
    return [];
  }
}

function countInNext7Days(items: any[], matcher: (item: any, d: Date) => boolean): number {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
  );
  return items.filter((item) => {
    try {
      return days.some((d) => matcher(item, d));
    } catch {
      return false;
    }
  }).length;
}

const SYMBOL_RE = /^[A-Z0-9]{3,6}$/;

export default async function HaberlerPage() {
  const [initialNews, earnings, ipos, dividends, ecoEvents] = await Promise.all([
    fetchInitialPublicNews(),
    getScheduledEarningsFeed(false).catch(() => [] as any[]),
    getIpos()
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getDividends()
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getEconomicCalendar(new NextRequest(`${baseUrl}/api/calendar`))
      .then((r) => r.json())
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
  ]);

  // S6: Gündemdeki Hisseler (haberlerde en çok geçen BIST sembolleri)
  const tickerCounts = new Map<string, number>();
  for (const item of initialNews) {
    const syms = new Set<string>(
      [...(item.tickers || []), ...(item.affectedAssets || [])]
        .map((s) => normalizeSymbol(s))
        .filter((s) => SYMBOL_RE.test(s))
    );
    syms.forEach((s) => tickerCounts.set(s, (tickerCounts.get(s) || 0) + 1));
  }
  const trendingTickers = [...tickerCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // S7: Piyasa Takvimi Özeti
  const miniCards = [
    {
      href: "/takvim/bilanco",
      label: "Bilanço Takvimi",
      value: countInNext7Days(earnings as any[], isEarningsDateMatch),
      hint: "bu hafta açıklanacak",
    },
    {
      href: "/takvim/halka-arz",
      label: "Halka Arz Takvimi",
      value: ipos.filter((i: any) => {
        try {
          const p = getIpoPhase(i);
          return p === "active" || p === "upcoming";
        } catch {
          return false;
        }
      }).length,
      hint: "aktif / yaklaşan",
    },
    {
      href: "/takvim/temettu",
      label: "Temettü Takvimi",
      value: countInNext7Days(dividends, isDividendDateMatch),
      hint: "bu hafta ödeme",
    },
    {
      href: "/takvim/ekonomi",
      label: "Ekonomik Takvim",
      value: countInNext7Days(
        ecoEvents.filter((e: any) => {
          try {
            return getEconomicImpactLevel(e?.impact ?? e?.importance) === 3;
          } catch {
            return false;
          }
        }),
        isEconomicDateMatch
      ),
      hint: "kritik (3/3) veri",
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Finans dünyasından en güncel gelişmeler",
    description:
      "FinAI ekonomi, Borsa İstanbul, makro ekonomi, altın ve küresel piyasa haberleri akışı.",
    url: `${baseUrl}/haberler`,
    isPartOf: { "@type": "WebSite", name: "FinAI", url: baseUrl },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: initialNews.length,
      itemListElement: initialNews.slice(0, 12).map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.title,
        url: `${baseUrl}/haberler/${item.slug}`,
      })),
    },
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <NewsPageClient initialNews={initialNews} />

      <div className="relative z-10 max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 pb-12 space-y-5">
        {/* S6: Gündemdeki Hisseler */}
        {trendingTickers.length > 0 && (
          <section
            aria-label="Haberlerde Gündemdeki Hisseler"
            className="bg-white/90 dark:bg-[#0B1228] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">
              Bugün Haberlerde Gündemdeki BIST Hisseleri
            </h2>
            <div className="flex flex-wrap gap-2">
              {trendingTickers.map(([sym, count]) => (
                <Link
                  key={sym}
                  href={`/varlik/${sym}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80 text-[#0E1E38] dark:text-slate-200 hover:border-blue-500 hover:text-blue-600 transition-colors"
                >
                  <span>{sym}</span>
                  <span className="text-[10px] font-semibold text-slate-400">{count} haber</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* S7: Piyasa Takvimi Özeti */}
        <section
          aria-label="Piyasa Takvimi Özeti"
          className="bg-white/90 dark:bg-[#0B1228] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">
              Piyasa Takvimi Özeti
            </h2>
            <Link href="/takvim" className="text-xs font-semibold text-blue-600 hover:underline">
              Genel Takvim →
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {miniCards.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="block p-3.5 rounded-xl bg-slate-50/80 dark:bg-[#050B1E] border border-slate-200/70 dark:border-slate-800 hover:border-blue-500 transition-colors"
              >
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{c.label}</div>
                <div className="text-xl font-bold tabular-nums text-[#0E1E38] dark:text-white mt-0.5">{c.value}</div>
                <div className="text-[11px] text-slate-400">{c.hint}</div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AdaptiveAppShell>
  );
}
