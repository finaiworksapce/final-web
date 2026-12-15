import type { Metadata } from "next";
import Link from "next/link";
import { NextRequest } from "next/server";
import { GET as getEconomicCalendar } from "@/app/api/calendar/route";
import { GET as getDividends } from "@/app/api/halkarz-dividends/route";
import { GET as getIpos } from "@/app/api/halkarz-ipo/route";
import PublicSeoNavbar from "@/components/PublicSeoNavbar";
import PublicCalendarViewClient, {
  type PublicCalendarType,
} from "@/components/calendar/PublicCalendarViewClient";
import {
  CalendarFaqSection,
  DividendHighlightsWidget,
  EconomicHighImpactStripWidget,
  IpoSummaryStripWidget,
  buildCategorySeoFaq,
} from "@/components/calendar/PublicCalendarSeoWidgets";
import Footer from "@/components/Footer";
import { SEO_SECTOR_DEFINITIONS } from "@/lib/seo-bilanco-shared";

const baseUrl = "https://www.finai.net.tr";

const pages = {
  ekonomi: {
    title: "Ekonomik Takvim 2026 | Türkiye, ABD ve Küresel Veri Takvimi",
    heading: "Ekonomik Takvim ve Makro Veri Gündemi",
    description:
      "Türkiye (TCMB faiz, enflasyon TÜFE), ABD (FED, tarım dışı istihdam) ve Avrupa ekonomik takvim verilerini beklenti ve açıklanan rakamlarla canlı takip edin.",
    calendarType: "economic" as PublicCalendarType,
    navKey: "ekonomi" as const,
  },
  temettu: {
    title: "Temettü Takvimi 2026 | BIST Temettü Tarihleri ve Verimleri",
    heading: "2026 BIST Temettü Takvimi ve Ödeme Tarihleri",
    description:
      "Borsa İstanbul şirketlerinin açıklanan 2026 temettü kararları, hisse başına net temettü tutarları, temettü verimi oranları ve kesin ödeme tarihleri FinAI'da.",
    calendarType: "dividends" as PublicCalendarType,
    navKey: "temettu" as const,
  },
  "halka-arz": {
    title: "Halka Arz Takvimi 2026 | Bu Hafta Halka Arz Olacak Şirketler",
    heading: "2026 Halka Arz Takvimi ve Talep Toplama Rehberi",
    description:
      "Bu hafta talep toplayan halka arzlar, SPK onaylı yaklaşan halka arz tarihleri, halka arz fiyatları ve dağıtım bilgileri güncel takvimde.",
    calendarType: "ipo" as PublicCalendarType,
    navKey: "halka-arz" as const,
  },
} as const;

type Category = keyof typeof pages;

function isCategory(value: string): value is Category {
  return Object.prototype.hasOwnProperty.call(pages, value);
}

export const revalidate = 1800;

export function generateStaticParams() {
  return Object.keys(pages).map((category) => ({ category }));
}

async function getCategoryItems(category: Category): Promise<any[]> {
  try {
    if (category === "ekonomi") {
      const response = await getEconomicCalendar(
        new NextRequest("https://www.finai.net.tr/api/calendar")
      );
      const result = await response.json();
      return Array.isArray(result?.data) ? result.data : [];
    }

    const response = category === "temettu" ? await getDividends() : await getIpos();
    const result = await response.json();
    return Array.isArray(result?.data) ? result.data : [];
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) {
    return {
      title: "Haber kategorisi bulunamadı",
      robots: { index: false, follow: false },
    };
  }
  const page = pages[category];
  const url = `${baseUrl}/haberler/${category}`;
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      title: `${page.title} | FinAI`,
      description: page.description,
      url,
      type: "website",
      siteName: "FinAI",
      locale: "tr_TR",
    },
    twitter: {
      card: "summary_large_image",
      title: `${page.title} | FinAI`,
      description: page.description,
    },
    robots: { index: true, follow: true },
  };
}

export default async function PublicNewsCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!isCategory(category)) {
    return (
      <div className="min-h-screen flex flex-col">
        <PublicSeoNavbar />
        <main className="mx-auto flex-1 max-w-4xl px-5 py-16">
          <h1 className="text-3xl font-bold text-[#0E1E38] dark:text-white">
            Kategori bulunamadı
          </h1>
          <Link className="mt-6 inline-block text-blue-700 underline" href="/haberler">
            Tüm haberler ve takvimlere dön →
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const page = pages[category];
  const items = await getCategoryItems(category);
  const url = `${baseUrl}/haberler/${category}`;
  const faqItems = buildCategorySeoFaq(category, items);
  const faqHeading =
    category === "temettu"
      ? "Temettü Takvimi Hakkında Sıkça Sorulan Sorular"
      : category === "halka-arz"
      ? "Halka Arz Takvimi Hakkında Sıkça Sorulan Sorular"
      : "Ekonomik Takvim Hakkında Sıkça Sorulan Sorular";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#webpage`,
        name: page.heading,
        description: page.description,
        url,
        inLanguage: "tr-TR",
        isPartOf: { "@type": "WebSite", name: "FinAI", url: baseUrl },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "Haberler", item: `${baseUrl}/haberler` },
          { "@type": "ListItem", position: 3, name: page.heading, item: url },
        ],
      },
      {
        "@type": "ItemList",
        numberOfItems: items.length,
        itemListElement: items.slice(0, 20).map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.event || (item.companyName ? `${item.companyName} (${item.symbol})` : item.symbol || `Kayıt ${index + 1}`),
          url: item.symbol ? `${baseUrl}/varlik/${String(item.symbol).toUpperCase().replace(".IS", "")}` : undefined,
        })),
      },
      ...(faqItems.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${url}#faq`,
              mainEntity: faqItems.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: f.answer },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#02041A]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <PublicSeoNavbar />

      <main className="flex-1">
        {/* Mevcut FinAI Takvim Görünümü — Sunucudan (SSR) hazır veriyle */}
        <PublicCalendarViewClient
          type={page.calendarType}
          initialItems={items}
          bannerTitle={page.heading}
        />

        {/* W1 / W3 / W5: Kategoriye Özel Canlı SEO Özet Widget'ları */}
        {category === "temettu" && <DividendHighlightsWidget items={items} />}
        {category === "halka-arz" && <IpoSummaryStripWidget items={items} />}
        {category === "ekonomi" && <EconomicHighImpactStripWidget items={items} />}

        {/* W2 / W4 / W6: Dinamik Görünür SSS (JSON-LD FAQPage ile %100 uyumlu) */}
        <CalendarFaqSection title={faqHeading} items={faqItems} />

        {/* Alt İç Linkleme Şeridi (Diğer Takvimler + 22 BIST Sektör Bilançosu) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-slate-200/80 dark:border-slate-800 space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Diğer Takvimler:</span>
            <Link href="/haberler/bilanco" className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-200 font-semibold hover:bg-[#0E1E38] hover:text-white transition-colors">
              Bilanço Takvimi
            </Link>
            <Link href="/haberler/halka-arz" className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-200 font-semibold hover:bg-[#0E1E38] hover:text-white transition-colors">
              Halka Arz Takvimi
            </Link>
            <Link href="/haberler/temettu" className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-200 font-semibold hover:bg-[#0E1E38] hover:text-white transition-colors">
              Temettü Takvimi
            </Link>
            <Link href="/haberler/ekonomi" className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-200 font-semibold hover:bg-[#0E1E38] hover:text-white transition-colors">
              Ekonomik Takvim
            </Link>
            <Link href="/varlik" className="px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold hover:bg-blue-600 hover:text-white transition-colors">
              Tüm BIST Bilançoları →
            </Link>
          </div>

          <div className="space-y-2.5">
            <h2 className="text-sm font-bold text-[#0E1E38] dark:text-white">
              Sektörlere Göre BIST Bilançoları
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {SEO_SECTOR_DEFINITIONS.map((sec) => (
                <Link
                  key={sec.slug}
                  href={`/varlik/sektor/${sec.slug}`}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-blue-400 hover:text-blue-700 transition-colors"
                >
                  {sec.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
