import type { Metadata } from "next";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SektorlerDashboardClient from "@/components/SektorlerDashboardClient";
import { getAllSectorsIntelligence } from "@/lib/services/all-sectors.service";

export const revalidate = 180;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "BIST Sektör Analizi, Yıllık Getiriler ve Sektör Çarpanları | FinAI",
  description:
    "Borsa İstanbul'daki 21 kanonik sektörün canlı yıllık getirileri, günün en çok yükselen, düşen ve en yüksek hacimli sektörleri, çoklu dönem getiri matrisi, değerleme çarpanları ve rotasyon radarı.",
  alternates: { canonical: `${baseUrl}/sektorler` },
  openGraph: {
    title: "FinAI Sektörler | BIST Sektör Performansı, Çarpanlar & Rotasyon",
    description:
      "21 BIST sektörünün canlı yıllık getirileri, günün enleri, değerleme çarpanları, bilanço büyümesi ve rotasyon analizi.",
    url: `${baseUrl}/sektorler`,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website"
  }
};

export default async function SektorlerPage() {
  const initialData = await getAllSectorsIntelligence();

  return (
    <AdaptiveAppShell>
      <SektorlerDashboardClient initialData={initialData} />
    </AdaptiveAppShell>
  );
}
