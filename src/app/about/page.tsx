import type { Metadata } from "next";
import AboutPageClient from "./page-client";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description:
    "FinAi’nin amacı, değerleri ve kurucusu Salih Kavakcı hakkında bilgi edinin. Borsa İstanbul (BIST) yatırımlarını anlaşılır, veri odaklı analizlerle takip edin.",
  alternates: {
    canonical: "https://finaiworkspace.com/about",
  },
  openGraph: {
    title: "Hakkımızda | FinAI",
    description:
      "FinAi’nin amacı, değerleri ve kurucusu Salih Kavakcı hakkında bilgi edinin.",
    url: "https://finaiworkspace.com/about",
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "FinAI logosu",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Hakkımızda | FinAI",
    description:
      "FinAi’nin amacı, değerleri ve kurucusu Salih Kavakcı hakkında bilgi edinin.",
    images: ["/icon-512.png"],
  },
};

export default function AboutPage() {
  return <AboutPageClient />;
}
