import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#02041A",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://finaiworkspace.com"),
  title: {
    default: "FinAI | Borsa İstanbul (BIST) Portföy Takibi & Analiz",
    template: "%s | FinAI"
  },
  description: "BIST hisselerinizi tek ekranda takip edin. FinAI ile portföyünüzü canlı seans verileri, kâr/zarar, maliyet analizi ve yapay zekâ destekli KAP bildirimleriyle inceleyin.",
  authors: [{ name: "Salih KAVAKCI", url: "https://finaiworkspace.com" }],
  creator: "Salih KAVAKCI",
  publisher: "FinAI",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/logo.png", type: "image/png" },
    ],
    shortcut: ["/icon-512.png"],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "FinAI | Borsa İstanbul (BIST) Portföy Takibi & Analiz",
    description: "BIST hisselerinizi tek ekranda takip edin. Portföyünüzü canlı seans verileri, maliyet analizi ve yapay zekâ destekli KAP bildirimleriyle inceleyin.",
    url: "https://finaiworkspace.com",
    images: [
      {
        url: "/og-finai.png",
        width: 1200,
        height: 630,
        alt: "FinAI Workspace — Borsa İstanbul Canlı Veri, Bilanço ve Portföy Analizi",
      },
    ],
    siteName: "FinAI",
  },
  twitter: {
    card: "summary_large_image",
    title: "FinAI | Borsa İstanbul (BIST) Portföy Takibi & Analiz",
    description: "BIST hisselerinizi tek ekranda takip edin. Portföyünüzü canlı seans verileri, maliyet analizi ve yapay zekâ destekli KAP bildirimleriyle inceleyin.",
    images: ["/og-finai.png"],
  },
};

import { UserProvider } from "@/components/providers/UserProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { WatchlistProvider } from "@/components/providers/WatchlistProvider";
import { NetworkStatusProvider } from "@/components/providers/NetworkStatusProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/Zodiak-Variable.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/Expose-Medium.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className="antialiased font-clash text-[#040989] dark:text-[#F5F7FA] bg-[#F5F7FA] dark:bg-[#02041A] selection:bg-[#004BFA]/20 selection:text-[#004BFA] min-h-screen">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange={false}
        >
          <UserProvider>
            <ToastProvider>
              <WatchlistProvider>
                <NetworkStatusProvider>
                  {children}
                </NetworkStatusProvider>
              </WatchlistProvider>
            </ToastProvider>
          </UserProvider>
        </ThemeProvider>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-VB6S97RHHZ"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-VB6S97RHHZ');
          `}
        </Script>
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "zuzzx035zo");
          `}
        </Script>
      </body>
    </html>
  );
}
