import type { Metadata } from "next";
import { AdaptiveAppShell } from "@/components/layout/AdaptiveAppShell";
import SektorlerDashboardClient from "@/components/SektorlerDashboardClient";
import { getAllSectorsIntelligence } from "@/lib/services/all-sectors.service";

export const revalidate = 180;

const baseUrl = "https://www.finai.net.tr";

export const metadata: Metadata = {
  title: "BIST Sektör Analizi, Isı Haritası ve Sektör Çarpanları | FinAI",
  description:
    "Borsa İstanbul'daki 22 sektörün canlı ısı haritası, çoklu dönem getirileri, ortalama F/K ve PD/DD çarpanları, bilanço büyümesi, temettü verimi ve rotasyon radarı.",
  alternates: { canonical: `${baseUrl}/sektorler` },
  openGraph: {
    title: "FinAI Sektörler | BIST Sektör Isı Haritası, Çarpanlar & Rotasyon",
    description:
      "22 BIST sektörünün canlı performans, değerleme, bilanço büyümesi, temettü ve yabancı payı analizleri.",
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
