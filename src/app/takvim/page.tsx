import type { Metadata } from "next";
import { NextRequest } from "next/server";
import { GET as getDividends } from "@/app/api/halkarz-dividends/route";
import { GET as getIpos } from "@/app/api/halkarz-ipo/route";
import { GET as getEconomicCalendar } from "@/app/api/calendar/route";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import CalendarPageClient from "@/components/calendar/CalendarPageClient";

export const revalidate = 1800;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "Borsa İstanbul Piyasa Takvimi: Bilanço, Temettü, Halka Arz ve Ekonomi | FinAI",
  description:
    "Borsa İstanbul bilanço tarihleri, 2026 temettü ödemeleri, aktif halka arzlar ve kritik ekonomik veri gündemini FinAI Genel Piyasa Takvimi ile tek ekranda takip edin.",
  alternates: { canonical: `${baseUrl}/takvim` },
  openGraph: {
    title: "FinAI Piyasa Takvimi | Bilanço, Temettü, Halka Arz & Ekonomi",
    description:
      "BIST bilanço, temettü, halka arz ve makroekonomik veri takvimi tek ekranda.",
    url: `${baseUrl}/takvim`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
};

export default async function TakvimPage() {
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
      <CalendarPageClient
        initialTab="all"
        initialEarnings={earnings}
        initialDividends={dividends}
        initialIpos={ipos}
        initialEconomicEvents={economicEvents}
      />
    </AdaptiveAppShell>
  );
}
