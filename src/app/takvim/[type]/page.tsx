import type { Metadata } from "next";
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
  EconomicHighImpactStripWidget,
  buildCategorySeoFaq,
  CalendarFaqSection,
  type CalendarFaqItem,
} from "@/components/calendar/PublicCalendarSeoWidgets";
import type { CalendarTab } from "@/components/calendar/views/calendar-utils";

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
    title: "2026 Temettü Takvimi: BIST Temettü Tarihleri ve Verimleri | FinAI",
    description:
      "Borsa İstanbul şirketlerinin 2026 temettü dağıtım tarihleri, hisse başı brüt/net nakit tutarları ve temettü verimi oranları tek tabloda.",
    widgetCategory: "temettu",
  },
  bilanco: {
    slug: "bilanco",
    tab: "earnings",
    title: "2026 Bilanço Takvimi: BIST Şirket Bilanço Açıklama Tarihleri | FinAI",
    description:
      "Borsa İstanbul şirketlerinin çeyreklik bilanço açıklama tarihleri, son açıklanan mali tablolar ve bilanço detay analizleri.",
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

  const faqItems: CalendarFaqItem[] = cfg.widgetCategory
    ? buildCategorySeoFaq(cfg.widgetCategory, categoryItems)
    : [];

  const faqTitle =
    cfg.widgetCategory === "temettu"
      ? "Temettü Takvimi Hakkında Sıkça Sorulan Sorular"
      : cfg.widgetCategory === "halka-arz"
      ? "Halka Arz Takvimi Hakkında Sıkça Sorulan Sorular"
      : "Ekonomik Takvim Hakkında Sıkça Sorulan Sorular";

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

      <CalendarPageClient
        initialTab={cfg.tab}
        initialEarnings={earnings}
        initialDividends={dividends}
        initialIpos={ipos}
        initialEconomicEvents={economicEvents}
      />

      {cfg.widgetCategory === "temettu" && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
          <DividendHighlightsWidget items={dividends} />
        </div>
      )}
      {cfg.widgetCategory === "halka-arz" && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
          <IpoSummaryStripWidget items={ipos} />
        </div>
      )}
      {cfg.widgetCategory === "ekonomi" && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
          <EconomicHighImpactStripWidget items={economicEvents} />
        </div>
      )}

      {faqItems.length > 0 && (
        <CalendarFaqSection title={faqTitle} items={faqItems} />
      )}
    </AdaptiveAppShell>
  );
}
