import type { Metadata } from "next";
import Link from "next/link";
import { NextRequest } from "next/server";
import { GET as getDividends } from "@/app/api/halkarz-dividends/route";
import { GET as getIpos } from "@/app/api/halkarz-ipo/route";
import { GET as getEconomicCalendar } from "@/app/api/calendar/route";
import { GET as getCapitalIncreases } from "@/app/api/halkarz-capital/route";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import CalendarPageClient from "@/components/calendar/CalendarPageClient";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";
import {
  getCapitalPhase,
  getEconomicImpactLevel,
  getIpoPhase,
  isDividendDateMatch,
  isEarningsDateMatch,
  isEconomicDateMatch,
} from "@/components/calendar/views/calendar-utils";

function countInNext7Days(items: any[], matcher: (item: any, d: Date) => boolean): number {
  const days: Date[] = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    days.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
  }
  return items.filter((item) => {
    try {
      return days.some((d) => matcher(item, d));
    } catch {
      return false;
    }
  }).length;
}

export const revalidate = 1800;
export const fetchCache = "force-cache";

const baseUrl = "https://finaiworkspace.com";

export const metadata: Metadata = {
  title: "2027 BIST Piyasa Takvimi: Bilanço, Temettü ve Arz",
  description:
    "Borsa İstanbul 2027 bilanço, temettü, halka arz, sermaye artırımı ve ekonomik veri tarihlerini FinAI Piyasa Takvimi ile tek ekranda takip edin.",
  alternates: { canonical: `${baseUrl}/takvim` },
  openGraph: {
    title: "2027 BIST Piyasa Takvimi: Bilanço, Temettü ve Arz | FinAI",
    description:
      "BIST bilanço, temettü, halka arz ve makroekonomik veri takvimi tek ekranda.",
    url: `${baseUrl}/takvim`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
    images: [{ url: "/og-finai.png", width: 1200, height: 630, alt: "FinAI BIST Piyasa Takvimi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "2027 BIST Piyasa Takvimi: Bilanço, Temettü ve Arz | FinAI",
    description:
      "BIST bilanço, temettü, halka arz, sermaye artırımı ve ekonomik veri takvimi tek ekranda.",
    images: ["/og-finai.png"],
  },
};

const GENEL_TAKVIM_FAQ = [
  {
    question: "2027 Borsa İstanbul Piyasa Takvimi hangi verileri kapsar?",
    answer:
      "FinAI Genel Piyasa Takvimi; BIST şirketlerinin beklenen bilanço tarihleri, kesinleşen nakit temettü ödemeleri, SPK onaylı halka arzlar, bedelsiz/bedelli sermaye artırımları ile TCMB, TÜİK ve Fed ekonomik veri açıklamalarını tek ekranda birleştirir.",
  },
  {
    question: "Sadece temettü veya sadece bedelsiz sermaye artırımı takvimini nasıl görürüm?",
    answer:
      "Üstteki sekmelerden veya sayfadaki özet kartlardan doğrudan Temettü Takvimi, Sermaye Artırımı Takvimi, Bilanço Takvimi, Halka Arz Takvimi veya Ekonomik Takvim sayfalarına tek tıkla geçebilirsiniz.",
  },
  {
    question: "Takvimdeki tarihler ne sıklıkla güncellenir?",
    answer:
      "KAP bildirimleri, SPK haftalık bültenleri ve küresel ekonomik veri akışı doğrultusunda takvim kayıtları gün içinde düzenli olarak yenilenir.",
  },
];

export default async function TakvimPage() {
  const [earnings, dividends, ipos, economicEvents, capitalIncreases] = await Promise.all([
    getScheduledEarningsFeed(false).catch(() => []),
    getDividends()
      .then((r) => r.json() as Promise<{ data?: any[] }>)
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getIpos()
      .then((r) => r.json() as Promise<{ data?: any[] }>)
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getEconomicCalendar(new NextRequest(`${baseUrl}/api/calendar`))
      .then((r) => r.json() as Promise<{ data?: any[] }>)
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
    getCapitalIncreases()
      .then((r) => r.json() as Promise<{ data?: any[] }>)
      .then((j) => (Array.isArray(j?.data) ? j.data : []))
      .catch(() => []),
  ]);

  const weekEarnings = countInNext7Days(earnings, isEarningsDateMatch);
  const weekDividends = countInNext7Days(dividends, isDividendDateMatch);
  const activeIpos = ipos.filter((i: any) => {
    try {
      const p = getIpoPhase(i);
      return p === "active" || p === "upcoming";
    } catch {
      return false;
    }
  }).length;
  const activeOrApprovedCapital = capitalIncreases.filter((c: any) => {
    try {
      const p = getCapitalPhase(c);
      return p === "active" || p === "upcoming" || p === "spk-approved";
    } catch {
      return false;
    }
  }).length;
  const weekCritical = countInNext7Days(
    economicEvents.filter((e: any) => {
      try {
        return getEconomicImpactLevel(e?.impact ?? e?.importance) === 3;
      } catch {
        return false;
      }
    }),
    isEconomicDateMatch
  );

  const weeklyCards = [
    { href: "/takvim/bilanco", label: "Bu Hafta Bilanço", value: weekEarnings, hint: "Şirket bilanço açıklayacak", color: "text-blue-600 dark:text-blue-400" },
    { href: "/takvim/halka-arz", label: "Aktif / Yaklaşan Halka Arz", value: activeIpos, hint: "Talep toplama süreci", color: "text-violet-600 dark:text-violet-400" },
    { href: "/takvim/temettu", label: "Bu Hafta Temettü", value: weekDividends, hint: "Kesinleşmiş ödeme", color: "text-emerald-600 dark:text-emerald-400" },
    { href: "/takvim/sermaye-artirimi", label: "SPK Onaylı Sermaye", value: activeOrApprovedCapital > 0 ? activeOrApprovedCapital : capitalIncreases.length, hint: "Bedelli / Bedelsiz süreç", color: "text-cyan-400" },
    { href: "/takvim/ekonomi", label: "Kritik Makro Veri", value: weekCritical, hint: "Yüksek önemli (3/3) açıklama", color: "text-rose-600 dark:text-rose-400" },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "FinAI Borsa İstanbul Piyasa Takvimi",
    url: `${baseUrl}/takvim`,
    description:
      "Bilanço, temettü, halka arz ve makroekonomik veri takvimi tek ekranda.",
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="sr-only">
        2027 Borsa İstanbul (BIST) Piyasa Takvimi: Bilanço, Temettü, Sermaye Artırımı, Halka Arz ve Ekonomik Takvim
      </h1>
      <CalendarPageClient
        initialTab="all"
        initialEarnings={earnings}
        initialDividends={dividends}
        initialIpos={ipos}
        initialEconomicEvents={economicEvents}
        initialCapitalIncreases={capitalIncreases}
      />

      {/* S5: Bu Hafta Piyasalarda Öne Çıkanlar — Tam Genişlik Lacivert Gradyan */}
      <section
        aria-label="Bu Hafta Piyasalarda Öne Çıkanlar"
        className="w-full px-4 sm:px-6 md:px-8 pt-2 pb-10"
      >
        <div className="w-full bg-gradient-to-r from-[#02041A] via-[#040989] to-[#0E1E38] border border-blue-900/50 rounded-3xl p-5 sm:p-7 shadow-xl space-y-4 text-white">
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
              Bu Hafta Borsa İstanbul ve Piyasalarda Öne Çıkanlar
            </h2>
            <p className="text-xs text-blue-100/80">
              Bilanço açıklamaları, kesinleşen nakit temettü ödemeleri, SPK onaylı sermaye artırımları, halka arzlar ve yüksek önemli makroekonomik veriler tek özette.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {weeklyCards.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="block p-4 rounded-2xl bg-white/10 hover:bg-white/15 backdrop-blur-sm border border-white/15 hover:border-white/30 transition-all"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/90">
                  {c.label}
                </div>
                <div className="text-2xl sm:text-3xl font-bold tabular-nums mt-1 text-white">
                  {c.value}
                </div>
                <div className="text-[11px] text-blue-100/80 mt-0.5">{c.hint} →</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <FinAiFaqAccordion
        title="BIST Piyasa Takvimi Hakkında Sıkça Sorulan Sorular"
        items={GENEL_TAKVIM_FAQ}
      />
    </AdaptiveAppShell>
  );
}
