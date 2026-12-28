import type { Metadata } from "next";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SektorlerDashboardClient from "@/components/SektorlerDashboardClient";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";
import { getAllSectorsIntelligence } from "@/lib/services/all-sectors.service";

export const revalidate = 180;

const baseUrl = "https://finaiworkspace.com";

export const metadata: Metadata = {
  title: "2027 BIST Sektör Hisseleri ve Canlı Getiriler",
  description:
    "47 BIST sektörünün canlı yıllık getirileri, günün en çok yükselen sektörleri, F/K ve PD/DD çarpanları, piyasa değeri dağılımı ve sektör rotasyonu.",
  alternates: { canonical: `${baseUrl}/sektorler` },
  openGraph: {
    title: "2027 BIST Sektör Hisseleri ve Canlı Getiriler | FinAI",
    description:
      "47 BIST sektörünün canlı yıllık getirileri, günün enleri, F/K ve PD/DD çarpanları, bilanço büyümesi ve sektör rotasyon radarı.",
    url: `${baseUrl}/sektorler`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
    images: [{ url: "/og/sektorler.png", width: 1200, height: 630, alt: "FinAI BIST Sektör Analizi" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "2027 BIST Sektör Hisseleri ve Canlı Getiriler | FinAI",
    description:
      "47 BIST sektörünün canlı yıllık getirileri, günün enleri, F/K ve PD/DD çarpanları ve sektör rotasyonu.",
    images: ["/og/sektorler.png"],
  }
};

export default async function SektorlerPage() {
  const initialData = await getAllSectorsIntelligence();

  const topByMarketCap = [...initialData.sectors]
    .sort((a, b) => b.totalMarketCap - a.totalMarketCap)
    .slice(0, 3)
    .map((s) => `${s.name} (%${s.marketCapSharePct.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })})`)
    .join(", ");

  const topBy1Y = [...initialData.sectors]
    .filter((s) => s.perf1Y !== null)
    .sort((a, b) => (b.perf1Y ?? -Infinity) - (a.perf1Y ?? -Infinity))
    .slice(0, 3)
    .map((s) => `${s.name} (%${(s.perf1Y ?? 0).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })})`)
    .join(", ");

  const faqItems = [
    {
      question: "Borsa İstanbul'da en yüksek piyasa değerine sahip sektörler hangileri?",
      answer: topByMarketCap
        ? `Güncel canlı piyasa verilerine göre Borsa İstanbul'da toplam piyasa değeri ağırlığı en yüksek ilk üç sektör ${topByMarketCap} olarak öne çıkmaktadır. Sayfadaki dağılım şeridinden toplam ${initialData.totalSectors} sektör ve ${initialData.totalStocks} BIST hissesinin ağırlıklarını anlık izleyebilirsiniz.`
        : "Sayfa başındaki BIST Piyasa Değeri Sektör Ağırlığı bölümünden tüm ana BIST sektörlerinin toplam piyasa değeri paylarını ve sektör lideri şirketleri canlı olarak inceleyebilirsiniz."
    },
    {
      question: "Son 1 yılda en çok getiri sağlayan BIST sektörleri hangileri?",
      answer: topBy1Y
        ? `Canlı 1 yıllık performans verilerine göre en yüksek yıllık getiri sağlayan lider BIST sektörleri ${topBy1Y} şeklinde sıralanmaktadır. Sektör tarayıcı tablosundan günlük, haftalık, aylık, yılbaşı ve yıllık getirileri tek ekranda kıyaslayabilirsiniz.`
        : "Sektör Yıllık Getirileri grafiği ve çoklu dönem tarayıcı tablosu üzerinden 1 gün, 1 hafta, 1 ay, 3 ay, yılbaşı ve 1 yıllık getirileri anlık karşılaştırabilirsiniz."
    },
    {
      question: "Sektör F/K ve PD/DD çarpanları nasıl yorumlanır?",
      answer:
        "Sektör ortalama F/K (Fiyat/Kazanç) ve PD/DD (Piyasa Değeri/Defter Değeri) çarpanları, bir şirketin kendi sektörüne göre iskontolu mu yoksa primli mi fiyatlandığını gösterir. Tek bir hissenin çarpanı her zaman kendi sektör ortalaması ve özsermaye kârlılığı (ROE) ile birlikte değerlendirilmelidir."
    },
    {
      question: "Bir sektördeki tüm hisselerin bilançolarına ve detaylarına nasıl ulaşılır?",
      answer:
        "Tablodan veya grafiklerden herhangi bir sektörün adına tıklayarak o sektörün özel analiz sayfasına geçebilir; sektör içi ısı haritası, hisse bazlı F/K ve PD/DD sıralaması ile resmi çeyreklik bilanço karşılaştırmalarını ücretsiz inceleyebilirsiniz."
    }
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${baseUrl}/sektorler#webpage`,
        url: `${baseUrl}/sektorler`,
        name: "BIST Sektör Analizi, Yıllık Getiriler ve Sektör Çarpanları",
        description:
          "47 BIST sektörünün canlı yıllık getirileri, günün en çok yükselen ve düşen sektörleri, F/K ve PD/DD çarpanları ve sektör rotasyonu.",
        inLanguage: "tr-TR",
        dateModified: initialData.fetchedAt,
        breadcrumb: { "@id": `${baseUrl}/sektorler#breadcrumb` }
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${baseUrl}/sektorler#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: baseUrl },
          { "@type": "ListItem", position: 2, name: "BIST Sektörler", item: `${baseUrl}/sektorler` }
        ]
      },
      {
        "@type": "ItemList",
        name: "Borsa İstanbul (BIST) Ana Sektörleri",
        numberOfItems: initialData.sectors.length,
        itemListElement: initialData.sectors.map((sec, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${sec.name} Sektörü`,
          url: `${baseUrl}/varlik/sektor/${sec.slug}`
        }))
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer
          }
        }))
      }
    ]
  };

  return (
    <AdaptiveAppShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <SektorlerDashboardClient initialData={initialData} />
      <FinAiFaqAccordion
        title="BIST Sektör Analizi Hakkında Sıkça Sorulan Sorular"
        items={faqItems}
      />
    </AdaptiveAppShell>
  );
}
