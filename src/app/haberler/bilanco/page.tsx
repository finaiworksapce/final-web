import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Bell,
  Calendar,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Layers,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import PublicSeoNavbar from "@/components/PublicSeoNavbar";
import StockLogo from "@/components/StockLogo";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import {
  SEO_SECTOR_DEFINITIONS,
  formatCompactTry,
  formatPeriodShort,
  formatSignedPct,
  loadAllBilancoHubRows,
  loadBilancoManifest,
} from "@/lib/seo-bilanco-helper";

export const revalidate = 1800; // 30 dakikada bir ISR + cron ile anlık revalidatePath

const BASE_URL = "https://www.finai.net.tr";
const PAGE_URL = `${BASE_URL}/haberler/bilanco`;

export const metadata: Metadata = {
  title: "Yeni Açıklanan Bilançolar & 2026 Bilanço Açıklama Tarihleri (BIST Takvimi)",
  description:
    "Bugün ve bu hafta yeni açıklanan BIST bilançoları, yaklaşan bilanço açıklama tarihleri, bilançosu en iyi gelen hisseler (net kâr ve satış artışı) FinAI canlı bilanço merkezinde.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Yeni Açıklanan Bilançolar & BIST Bilanço Takvimi | FinAI",
    description:
      "Son açıklanan BIST şirket bilançoları, yaklaşan bilanço tarihleri, kâr ve ciro büyümesi liderleri tek ekranda.",
    url: PAGE_URL,
    siteName: "FinAI",
    locale: "tr_TR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Yeni Açıklanan Bilançolar & BIST Bilanço Takvimi | FinAI",
    description:
      "Bugün/bu hafta açıklanan BIST bilançoları, bilanço takvimi ve en çok kâr artıran şirketler.",
  },
};

export default async function BilancoLiveHubPage() {
  const [feed, hubRows, manifest] = await Promise.all([
    getScheduledEarningsFeed(false).catch(() => []),
    loadAllBilancoHubRows(),
    loadBilancoManifest(),
  ]);

  const hubMap = new Map(hubRows.map((r) => [r.symbol, r]));
  const latestPeriod = hubRows[0]?.latestPeriod || "2026/9";
  const latestPeriodShort = formatPeriodShort(latestPeriod);
  const updatedAt = manifest?.generatedAt?.slice(0, 10) || "2026-12-03";

  // 1) Son 14 gün içinde açıklanmış / bugün açıklanan bilançolar (en yeni üstte)
  const recentlyReleased14d = feed
    .filter((item) => item.daysSinceRelease >= 0 && item.daysSinceRelease <= 14)
    .sort((a, b) => a.daysSinceRelease - b.daysSinceRelease)
    .slice(0, 30);

  // 14 gün dışında sezon arasındaysak bile en son açıklanan 15 şirketi tarih sırasıyla göster (sayfa asla boş kalmaz)
  const latestReleasedFallback = feed
    .filter((item) => item.daysSinceRelease >= 0)
    .sort((a, b) => a.daysSinceRelease - b.daysSinceRelease)
    .slice(0, 15);

  const displayedRecentReleases =
    recentlyReleased14d.length > 0 ? recentlyReleased14d : latestReleasedFallback;
  const isLive14dWindow = recentlyReleased14d.length > 0;

  // 2) Yaklaşan bilanço açıklama tarihleri (en yakın tarih üstte)
  const upcomingReleases = feed
    .filter((item) => item.daysSinceRelease < 0)
    .sort((a, b) => b.daysSinceRelease - a.daysSinceRelease)
    .slice(0, 40);

  // 3) Bilançosu En İyi Gelen Hisseler (Net Kâr pozitif + Yıllık Kâr Artışı en yüksek, minimum 250M TL net kâr)
  const topGrowthEarnings = [...hubRows]
    .filter(
      (r) =>
        r.netProfit !== null &&
        r.netProfit >= 250_000_000 &&
        r.netProfitYoyPct !== null &&
        r.netProfitYoyPct > 0 &&
        r.netProfitYoyPct < 5000
    )
    .sort((a, b) => (b.netProfitYoyPct ?? 0) - (a.netProfitYoyPct ?? 0))
    .slice(0, 15);

  // 4) En Yüksek Net Kâr Açıklayanlar (Son Dönem)
  const topProfitGiants = [...hubRows]
    .filter((r) => r.netProfit !== null && r.netProfit > 0)
    .sort((a, b) => (b.netProfit ?? 0) - (a.netProfit ?? 0))
    .slice(0, 12);

  // 5) Satış / Ciro Büyümesi Liderleri (500M+ TL satış, pozitif büyüme)
  const topRevenueGrowth = [...hubRows]
    .filter(
      (r) =>
        r.revenue !== null &&
        r.revenue >= 500_000_000 &&
        r.revenueYoyPct !== null &&
        r.revenueYoyPct > 0 &&
        r.revenueYoyPct < 5000
    )
    .sort((a, b) => (b.revenueYoyPct ?? 0) - (a.revenueYoyPct ?? 0))
    .slice(0, 10);

  // 6) Piyasa Geneli Bilanço Özeti & Sektör Karnesi (626+ şirketten canlı hesaplanır)
  const totalBistNetProfit = hubRows.reduce((acc, r) => acc + (r.netProfit ?? 0), 0);
  const profitableCount = hubRows.filter((r) => r.netProfit !== null && r.netProfit > 0).length;
  const profitableRatioPct =
    hubRows.length > 0 ? Math.round((profitableCount / hubRows.length) * 100) : 0;

  const maxGrowthPct = topGrowthEarnings[0]?.netProfitYoyPct ?? 100;
  const sectorCounts = new Map<string, number>();
  const sectorStatsMap = new Map<
    string,
    {
      count: number;
      profitable: number;
      totalNetProfit: number;
      totalRevenue: number;
      leader: (typeof hubRows)[number] | null;
    }
  >();

  for (const r of hubRows) {
    if (!r.sector) continue;
    sectorCounts.set(r.sector, (sectorCounts.get(r.sector) ?? 0) + 1);
    const cur = sectorStatsMap.get(r.sector) ?? {
      count: 0,
      profitable: 0,
      totalNetProfit: 0,
      totalRevenue: 0,
      leader: null,
    };
    cur.count += 1;
    if (r.netProfit !== null && r.netProfit > 0) cur.profitable += 1;
    cur.totalNetProfit += r.netProfit ?? 0;
    cur.totalRevenue += r.revenue ?? 0;
    if (
      r.netProfit !== null &&
      (!cur.leader || (cur.leader.netProfit ?? -Infinity) < r.netProfit)
    ) {
      cur.leader = r;
    }
    sectorStatsMap.set(r.sector, cur);
  }

  const topSectorsScorecard = SEO_SECTOR_DEFINITIONS.map((def) => {
    const st = sectorStatsMap.get(def.name);
    return {
      ...def,
      count: st?.count ?? 0,
      profitable: st?.profitable ?? 0,
      totalNetProfit: st?.totalNetProfit ?? 0,
      totalRevenue: st?.totalRevenue ?? 0,
      leader: st?.leader ?? null,
    };
  })
    .filter((s) => s.count > 0)
    .sort((a, b) => b.totalNetProfit - a.totalNetProfit)
    .slice(0, 6);

  // Sonraki bilanço dönemi etiketi (örn: 2026/9 -> 2026/4Ç, 2026/12 -> 2027/1Ç)
  const nextPeriodShort = (() => {
    const parts = latestPeriod.split("/");
    const yr = Number(parts[0]);
    const mo = Number(parts[1]);
    if (!Number.isFinite(yr) || !Number.isFinite(mo)) return "Yeni Dönem";
    if (mo === 3) return `${yr}/2Ç`;
    if (mo === 6) return `${yr}/3Ç`;
    if (mo === 9) return `${yr}/4Ç`;
    if (mo === 12) return `${yr + 1}/1Ç`;
    return "Yeni Dönem";
  })();

  const getRankBadgeClass = (idx: number) => {
    if (idx === 0) {
      return "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30";
    }
    if (idx === 1) {
      return "bg-slate-200/80 text-slate-700 border-slate-300 dark:bg-slate-700/60 dark:text-slate-200 dark:border-slate-600";
    }
    if (idx === 2) {
      return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30";
    }
    return "bg-slate-100 text-slate-500 border-slate-200/70 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700/70";
  };

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${PAGE_URL}#webpage`,
        url: PAGE_URL,
        name: `Yeni Açıklanan Bilançolar ve ${latestPeriodShort} BIST Bilanço Takvimi`,
        description:
          "Borsa İstanbul şirketlerinin son açıklanan bilançoları, yaklaşan bilanço açıklama tarihleri ve kârlılık liderleri.",
        inLanguage: "tr-TR",
        dateModified: updatedAt,
        breadcrumb: { "@id": `${PAGE_URL}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${PAGE_URL}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Haberler", item: `${BASE_URL}/haberler` },
          { "@type": "ListItem", position: 3, name: "Bilanço Takvimi ve Yeni Bilançolar", item: PAGE_URL },
        ],
      },
      {
        "@type": "ItemList",
        name: `${latestPeriodShort} Bilançosu En İyi Gelen BIST Hisseleri`,
        itemListElement: topGrowthEarnings.slice(0, 10).map((item, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: `${item.symbol} (${formatCompactTry(item.netProfit)} net kâr, ${formatSignedPct(item.netProfitYoyPct)})`,
          url: `${BASE_URL}/varlik/${item.symbol}/bilanco`,
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#02041A] text-[#0E1E38] dark:text-[#F5F7FA]">
      <PublicSeoNavbar ctaLabel="Bilanço Bildirimi Al" ctaHref="/login?tab=register" />

      <main className="py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />

        <div className="max-w-7xl mx-auto space-y-7 sm:space-y-8">
          {/* BREADCRUMB */}
          <nav aria-label="Sayfa yolu" className="text-xs text-slate-500 dark:text-slate-400">
            <ol className="flex items-center flex-wrap gap-1.5">
              <li>
                <Link href="/" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                  Ana Sayfa
                </Link>
              </li>
              <li>
                <ChevronRight className="w-3.5 h-3.5" />
              </li>
              <li>
                <Link href="/haberler" className="hover:text-[#0E1E38] dark:hover:text-white transition-colors">
                  Haberler
                </Link>
              </li>
              <li>
                <ChevronRight className="w-3.5 h-3.5" />
              </li>
              <li className="font-semibold text-[#0E1E38] dark:text-white">
                Yeni Açıklanan Bilançolar &amp; Takvim
              </li>
            </ol>
          </nav>

          {/* HERO */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1730] via-[#0E1E38] to-[#132C56] text-white p-6 sm:p-8 lg:p-10 shadow-xl border border-blue-900/60">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-emerald-400/10 blur-3xl"
            />

            <div className="relative space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] sm:text-xs font-semibold text-blue-100">
                  <FileSpreadsheet className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>Canlı BIST Bilanço Merkezi</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs text-blue-200/90 tabular-nums">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 font-semibold">
                    Son Arşiv Dönemi: {latestPeriodShort}
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                    Güncelleme: {updatedAt}
                  </span>
                  <Link
                    href="/varlik"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/15 transition-colors"
                  >
                    <span>Tüm {hubRows.length} Şirket</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="space-y-3 max-w-4xl">
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-white">
                  Yeni Açıklanan Bilançolar ve {latestPeriodShort} BIST Bilanço Takvimi
                </h1>
                <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed">
                  Borsa İstanbul şirketlerinin <strong>bugün ve bu hafta açıklanan bilançolarını</strong>, yaklaşan{" "}
                  <strong>bilanço açıklama tarihlerini</strong> ve son dönemde <strong>kârını en çok artıran hisseleri</strong> canlı tablolarla takip edin. Veriler her 30 dakikada bir otomatik tazelenir; her hissenin 2020–2026 arası tüm mali tablolarına tek tıkla ulaşabilirsiniz.
                </p>
              </div>

              {/* 4'lü Canlı BIST Bilanço Özeti KPI Çubuğu */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">
                    Toplam BIST Net Kâr ({latestPeriodShort})
                  </p>
                  <p className="text-base sm:text-lg font-bold text-white tabular-nums mt-0.5">
                    {formatCompactTry(totalBistNetProfit)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">Kârlı Şirket Oranı</p>
                  <p className="text-base sm:text-lg font-bold text-emerald-300 tabular-nums mt-0.5">
                    {profitableCount} / {hubRows.length}{" "}
                    <span className="text-xs font-semibold text-emerald-200/90">
                      (%{profitableRatioPct})
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">
                    {upcomingReleases.length > 0 ? "Yaklaşan Takvim" : "Takvim Kaydı"}
                  </p>
                  <p className="text-base sm:text-lg font-bold text-blue-200 tabular-nums mt-0.5">
                    {upcomingReleases.length > 0
                      ? `${upcomingReleases.length} Şirket`
                      : `${displayedRecentReleases.length} Son Bilanço`}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-3">
                  <p className="text-[11px] text-blue-200/80 font-medium">Kâr Büyüme Lideri</p>
                  {topGrowthEarnings[0] ? (
                    <p className="text-base sm:text-lg font-bold text-emerald-300 tabular-nums mt-0.5 truncate">
                      {topGrowthEarnings[0].symbol}{" "}
                      <span className="text-xs font-semibold">
                        {formatSignedPct(topGrowthEarnings[0].netProfitYoyPct)}
                      </span>
                    </p>
                  ) : (
                    <p className="text-base sm:text-lg font-bold text-white mt-0.5">—</p>
                  )}
                </div>
              </div>

              {/* Hızlı Atlama Butonları (#id anchor) */}
              <nav aria-label="Sayfa içi hızlı erişim" className="flex flex-wrap items-center gap-2 pt-1">
                {displayedRecentReleases.length > 0 && (
                  <a
                    href="#son-aciklananlar"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 border border-emerald-400/30 transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {isLive14dWindow
                        ? `Son Açıklananlar (${displayedRecentReleases.length})`
                        : `En Son Bilançolar (${displayedRecentReleases.length})`}
                    </span>
                  </a>
                )}
                <a
                  href="#en-iyi-gelenler"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
                >
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  <span>En İyi Gelenler</span>
                </a>
                <a
                  href="#takvim"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 text-blue-300" />
                  <span>Bilanço Takvimi</span>
                </a>
                <a
                  href="#sektor-karnesi"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Sektör Karnesi</span>
                </a>
                <a
                  href="#sektorler"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-300" />
                  <span>22 Sektör</span>
                </a>
              </nav>
            </div>
          </section>

          {/* BÖLÜM 1: SON AÇIKLANAN BİLANÇOLAR (CANLI 14 GÜN VEYA EN SON TARİHLİ 15 BİLANÇO) */}
          {displayedRecentReleases.length > 0 && (
            <section
              id="son-aciklananlar"
              aria-labelledby="recent-earnings-heading"
              className="scroll-mt-20 bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center shrink-0">
                    <Clock className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 id="recent-earnings-heading" className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
                      {isLive14dWindow
                        ? "Son Açıklanan Bilançolar (Son 14 Gün)"
                        : "En Son Açıklanan BIST Bilançoları (Tarih Sıralı)"}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isLive14dWindow
                        ? "Takvime göre yakın dönemde finansal sonuç bildiren BIST şirketleri ve en güncel arşiv rakamları"
                        : "Borsa İstanbul'da en son finansal tablo açıklayan şirketler, açıklama tarihleri ve kârlılık sonuçları"}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/25 tabular-nums">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {displayedRecentReleases.length} Şirket • Otomatik Güncel
                </span>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-3 sm:px-4 sticky left-0 z-20 bg-slate-50 dark:bg-[#0E1833] shadow-[1px_0_0_0_rgba(226,232,240,0.9)] dark:shadow-[1px_0_0_0_rgba(51,65,85,0.8)]">
                        Hisse
                      </th>
                      <th className="py-3 px-4 whitespace-nowrap">Açıklama Tarihi</th>
                      <th className="py-3 px-4 whitespace-nowrap">Dönem</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Satış / Gelir</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Net Dönem Kârı</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Yıllık Kâr Değişim</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Detay</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {displayedRecentReleases.map((entry) => {
                      const row = hubMap.get(entry.symbol);
                      const isPos = row?.netProfitYoyPct != null && row.netProfitYoyPct > 0;
                      const isNeg = row?.netProfitYoyPct != null && row.netProfitYoyPct < 0;
                      return (
                        <tr
                          key={`${entry.symbol}-${entry.isoDate}`}
                          className="group bg-white dark:bg-[#0B1228] hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="py-2.5 px-3 sm:px-4 font-bold whitespace-nowrap sticky left-0 z-10 bg-white dark:bg-[#0B1228] group-hover:bg-[#F3F8FF] dark:group-hover:bg-[#111B36] shadow-[1px_0_0_0_rgba(241,245,249,1)] dark:shadow-[1px_0_0_0_rgba(30,41,59,0.7)] transition-colors">
                            <div className="flex items-center gap-2">
                              <StockLogo
                                symbol={entry.symbol}
                                className="w-6 h-6 border border-slate-100 dark:border-slate-800"
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/varlik/${entry.symbol}/bilanco`}
                                  className="text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                                >
                                  {entry.symbol}
                                </Link>
                                <span className="block text-[10px] font-normal text-slate-400 truncate max-w-[140px] sm:max-w-[180px]">
                                  {entry.companyName}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                            {entry.earningsDate}
                            {entry.daysSinceRelease === 0 && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 text-[10px] font-semibold">
                                Bugün
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                            <span className="inline-flex px-2 py-0.5 rounded-md bg-slate-100/80 dark:bg-slate-800/80 text-[11px] font-medium tabular-nums">
                              {entry.period || (row ? formatPeriodShort(row.latestPeriod) : "—")}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                            {row ? formatCompactTry(row.revenue) : "—"}
                          </td>
                          <td
                            className={`py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold ${
                              row?.netProfit != null && row.netProfit < 0
                                ? "text-rose-600 dark:text-rose-400"
                                : row?.netProfit != null && row.netProfit > 0
                                ? "text-emerald-700 dark:text-emerald-400"
                                : ""
                            }`}
                          >
                            {row ? formatCompactTry(row.netProfit) : "—"}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                            {row?.netProfitYoyPct != null ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  isPos
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : isNeg
                                    ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                }`}
                              >
                                {isPos && <TrendingUp className="w-3 h-3" />}
                                {isNeg && <TrendingDown className="w-3 h-3" />}
                                {formatSignedPct(row.netProfitYoyPct)}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <Link
                              href={`/varlik/${entry.symbol}/bilanco`}
                              className="text-blue-700 dark:text-blue-400 font-semibold hover:underline"
                            >
                              Bilanço →
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* BÖLÜM 2: VİTRİN TABLO — BİLANÇOSU EN İYİ GELEN HİSSELER (KÂR ARTIŞI LİDERLERİ) */}
          <section
            id="en-iyi-gelenler"
            aria-labelledby="best-earnings-heading"
            className="scroll-mt-20 bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-blue-50 dark:bg-blue-500/15 border border-blue-200/70 dark:border-blue-500/25 flex items-center justify-center shrink-0">
                  <Award className="w-4.5 h-4.5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h2 id="best-earnings-heading" className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
                    {latestPeriodShort} Bilançosu En İyi Gelen Hisseler (Net Kâr Büyümesi Liderleri)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Minimum 250 Milyon TL net kâr elde edip kârını yıllık bazda en hızlı büyüten ilk 15 BIST şirketi
                  </p>
                </div>
              </div>
              <Link
                href="/varlik"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
              >
                <span>Tüm {hubRows.length} Şirketi Sırala</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0E1833] border-b border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-3 sm:px-4 sticky left-0 z-20 bg-slate-50 dark:bg-[#0E1833] shadow-[1px_0_0_0_rgba(226,232,240,0.9)] dark:shadow-[1px_0_0_0_rgba(51,65,85,0.8)]">
                      Hisse
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Sektör</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Satış / Gelir</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Net Dönem Kârı</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Yıllık Kâr Artışı</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Özkaynaklar</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Tablo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {topGrowthEarnings.map((row, idx) => {
                    const growthRatio =
                      row.netProfitYoyPct && maxGrowthPct > 0
                        ? Math.max(12, Math.min(100, Math.round((row.netProfitYoyPct / maxGrowthPct) * 100)))
                        : 12;
                    return (
                      <tr
                        key={row.symbol}
                        className="group bg-white dark:bg-[#0B1228] hover:bg-blue-50/40 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 sm:px-4 font-bold whitespace-nowrap sticky left-0 z-10 bg-white dark:bg-[#0B1228] group-hover:bg-[#F3F8FF] dark:group-hover:bg-[#111B36] shadow-[1px_0_0_0_rgba(241,245,249,1)] dark:shadow-[1px_0_0_0_rgba(30,41,59,0.7)] transition-colors">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-5 h-5 rounded-md border text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(
                                idx
                              )}`}
                            >
                              {idx + 1}
                            </span>
                            <StockLogo
                              symbol={row.symbol}
                              className="w-6 h-6 border border-slate-100 dark:border-slate-800"
                            />
                            <Link
                              href={`/varlik/${row.symbol}`}
                              className="text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                            >
                              {row.symbol}
                            </Link>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 truncate max-w-[160px]" title={row.sector}>
                          {row.sector}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                          {formatCompactTry(row.revenue)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums font-semibold text-emerald-700 dark:text-emerald-400">
                          {formatCompactTry(row.netProfit)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums">
                          <div className="inline-flex flex-col items-end gap-1 min-w-[96px]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                              <TrendingUp className="w-3 h-3" />
                              {formatSignedPct(row.netProfitYoyPct)}
                            </span>
                            <div
                              aria-hidden="true"
                              className="w-20 h-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                            >
                              <div
                                className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400"
                                style={{ width: `${growthRatio}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCompactTry(row.equity)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <Link
                            href={`/varlik/${row.symbol}/bilanco`}
                            className="text-blue-700 dark:text-blue-400 font-semibold hover:underline"
                          >
                            Bilanço →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* BÖLÜM 3: YAKLAŞAN BİLANÇO AÇIKLAMA TARİHLERİ + EN YÜKSEK NET KÂR DEVLERİ */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section
              id="takvim"
              aria-labelledby="upcoming-earnings-heading"
              className="scroll-mt-20 bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col space-y-4"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/25 flex items-center justify-center shrink-0">
                  <Calendar className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h2 id="upcoming-earnings-heading" className="text-base font-bold text-[#0E1E38] dark:text-white">
                    Yaklaşan Bilanço Açıklama Tarihleri
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Önümüzdeki dönemde finansal sonuç açıklayacak BIST şirketleri
                  </p>
                </div>
              </div>

              {upcomingReleases.length === 0 ? (
                <div className="flex-1 flex flex-col gap-4">
                  <div className="rounded-2xl bg-gradient-to-br from-slate-50 to-blue-50/60 dark:from-slate-900/80 dark:to-blue-950/30 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 space-y-3.5">
                    <div className="space-y-2">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-100/80 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-300 text-[11px] font-semibold">
                        <Bell className="w-3.5 h-3.5" />
                        <span>{nextPeriodShort} Bilanço Sezonu</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white">
                        Yeni {nextPeriodShort} Bilanço Sezonu Takvimi Yakında Açıklanacak
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        KAP ve TradingView üzerinden resmi bilanço tarihleri açıklandığında bu alan 30 dakikalık döngülerle otomatik dolacaktır. Takip ettiğin hisseler için anında bildirim alabilir veya{" "}
                        <Link href="/varlik" className="text-blue-700 dark:text-blue-400 font-semibold hover:underline">
                          BIST Bilanço Merkezi
                        </Link>{" "}
                        üzerinden tüm şirketleri inceleyebilirsin.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href="/login?tab=register"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-[#0E1E38] to-[#1D4ED8] hover:from-[#13294B] hover:to-[#2563EB] shadow-xs transition-all"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        <span>Bilanço Bildirimi Al (Ücretsiz)</span>
                      </Link>
                      <Link
                        href="/varlik"
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#0E1E38] dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                      >
                        <span>Tüm Bilançolar</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Takvim boşken bile sağ sütunla görsel denge & canlı veri: En Son Açıklanan 5 Şirket */}
                  {topRevenueGrowth.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-[#0E1E38] dark:text-white uppercase tracking-wide">
                          {latestPeriodShort} Satış Gelirini En Çok Büyüten İlk 6 Şirket
                        </h3>
                        <span className="text-[11px] text-slate-400">500M+ TL Ciro</span>
                      </div>
                      <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                        {topRevenueGrowth.slice(0, 6).map((item, idx) => (
                          <li
                            key={item.symbol}
                            className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-xl transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-5 h-5 rounded-md border text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(
                                  idx
                                )}`}
                              >
                                {idx + 1}
                              </span>
                              <StockLogo
                                symbol={item.symbol}
                                className="w-6 h-6 border border-slate-100 dark:border-slate-800"
                              />
                              <div className="min-w-0">
                                <Link
                                  href={`/varlik/${item.symbol}/bilanco`}
                                  className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                                >
                                  {item.symbol}
                                </Link>
                                <span className="text-[10px] text-slate-400 truncate block tabular-nums">
                                  Ciro: {formatCompactTry(item.revenue)}
                                </span>
                              </div>
                            </div>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold whitespace-nowrap tabular-nums text-[11px]">
                              {formatSignedPct(item.revenueYoyPct)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              ) : (
                <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs max-h-[460px] overflow-y-auto pr-1">
                  {upcomingReleases.map((item) => (
                    <li
                      key={`${item.symbol}-${item.isoDate}`}
                      className="py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StockLogo
                          symbol={item.symbol}
                          className="w-6 h-6 border border-slate-100 dark:border-slate-800"
                        />
                        <div className="min-w-0">
                          <Link
                            href={`/varlik/${item.symbol}/bilanco`}
                            className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                          >
                            {item.symbol}
                          </Link>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block max-w-[200px]">
                            {item.companyName}
                          </span>
                        </div>
                      </div>
                      <span className="whitespace-nowrap tabular-nums font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[11px]">
                        {item.earningsDate}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section
              id="kar-devleri"
              aria-labelledby="profit-giants-heading"
              className="scroll-mt-20 bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center shrink-0">
                  <Award className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h2 id="profit-giants-heading" className="text-base font-bold text-[#0E1E38] dark:text-white">
                    {latestPeriodShort} En Yüksek Net Kâr Açıklayan BIST Şirketleri
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Toplam kâr büyüklüğüne göre Borsa İstanbul liderleri
                  </p>
                </div>
              </div>
              <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {topProfitGiants.map((item, idx) => (
                  <li
                    key={item.symbol}
                    className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border text-[10px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeClass(
                          idx
                        )}`}
                      >
                        {idx + 1}
                      </span>
                      <StockLogo
                        symbol={item.symbol}
                        className="w-6 h-6 border border-slate-100 dark:border-slate-800"
                      />
                      <div className="min-w-0">
                        <Link
                          href={`/varlik/${item.symbol}/bilanco`}
                          className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline block leading-tight"
                        >
                          {item.symbol}
                        </Link>
                        <span className="text-[10px] text-slate-400 truncate block max-w-[160px]">
                          {item.sector}
                        </span>
                      </div>
                    </div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap tabular-nums">
                      {formatCompactTry(item.netProfit)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* BÖLÜM 3.5: SEKTÖRLERE GÖRE BİLANÇO KARNESİ (EN ÇOK KÂR ÜRETEN 6 SEKTÖR) */}
          {topSectorsScorecard.length > 0 && (
            <section
              id="sektor-karnesi"
              aria-labelledby="sector-scorecard-heading"
              className="scroll-mt-20 bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200/70 dark:border-emerald-500/25 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <h2 id="sector-scorecard-heading" className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white">
                      {latestPeriodShort} Sektör Bilanço Karnesi (En Yüksek Toplam Net Kâr)
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Borsa İstanbul&apos;da dönemin en fazla toplam net kâr üreten 6 sektörü, kârlı şirket oranları ve sektör liderleri
                    </p>
                  </div>
                </div>
                <a
                  href="#sektorler"
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Tüm 22 Sektörü Gör →
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {topSectorsScorecard.map((sec) => {
                  const profPct = sec.count > 0 ? Math.round((sec.profitable / sec.count) * 100) : 0;
                  return (
                    <div
                      key={sec.slug}
                      className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex flex-col justify-between gap-3 hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/varlik/sektor/${sec.slug}`}
                            className="text-sm font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                          >
                            {sec.name} Sektörü
                          </Link>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            {sec.count} şirket • {sec.profitable} kârlı (%{profPct})
                          </p>
                        </div>
                        <Link
                          href={`/varlik/sektor/${sec.slug}`}
                          className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline shrink-0"
                        >
                          İncele →
                        </Link>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                          <span className="text-[10px] text-slate-400 block">Toplam Net Kâr</span>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                            {formatCompactTry(sec.totalNetProfit)}
                          </span>
                        </div>
                        <div className="rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200/70 dark:border-slate-800 px-3 py-2">
                          <span className="text-[10px] text-slate-400 block">Toplam Gelir</span>
                          <span className="font-bold text-[#0E1E38] dark:text-white tabular-nums">
                            {formatCompactTry(sec.totalRevenue)}
                          </span>
                        </div>
                      </div>

                      {sec.leader && (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <StockLogo
                              symbol={sec.leader.symbol}
                              className="w-5 h-5 border border-slate-100 dark:border-slate-800"
                            />
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">Lider:</span>
                            <Link
                              href={`/varlik/${sec.leader.symbol}/bilanco`}
                              className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 dark:hover:text-blue-400 hover:underline"
                            >
                              {sec.leader.symbol}
                            </Link>
                          </div>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                            {formatCompactTry(sec.leader.netProfit)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* BÖLÜM 4: SEKTÖR BAZLI BİLANÇO SAYFALARINA İÇ LİNKLEME */}
          <section
            id="sektorler"
            aria-labelledby="sector-links-heading"
            className="scroll-mt-20 bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4 text-[#0E1E38] dark:text-blue-300" />
                </div>
                <div>
                  <h2 id="sector-links-heading" className="text-base font-bold text-[#0E1E38] dark:text-white">
                    Sektörlere Göre BIST Bilanço Karşılaştırmaları ({SEO_SECTOR_DEFINITIONS.length} Sektör)
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Her sektörün toplam kâr, gelir ve özkaynak karşılaştırma sayfasına doğrudan geçin.
                  </p>
                </div>
              </div>
              <Link
                href="/varlik"
                className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline"
              >
                Tüm BIST Bilançoları →
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {SEO_SECTOR_DEFINITIONS.map((sec) => {
                const count = sectorCounts.get(sec.name);
                return (
                  <Link
                    key={sec.slug}
                    href={`/varlik/sektor/${sec.slug}`}
                    className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100/90 dark:bg-slate-800/80 text-[#0E1E38] dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70 hover:bg-[#0E1E38] hover:text-white hover:border-[#0E1E38] dark:hover:bg-blue-600 dark:hover:border-blue-600 transition-colors"
                  >
                    <span>{sec.name} Bilançoları</span>
                    {count !== undefined && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 group-hover:bg-white/20 group-hover:text-white tabular-nums transition-colors">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>

          <aside className="border-t border-slate-200 dark:border-slate-800 pt-5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
            <span>Diğer kategoriler:</span>
            <Link className="text-blue-700 dark:text-blue-400 hover:underline font-medium" href="/haberler/ekonomi">
              Ekonomi
            </Link>
            <span>·</span>
            <Link className="text-blue-700 dark:text-blue-400 hover:underline font-medium" href="/haberler/temettu">
              Temettü
            </Link>
            <span>·</span>
            <Link className="text-blue-700 dark:text-blue-400 hover:underline font-medium" href="/haberler/halka-arz">
              Halka Arz
            </Link>
            <span>·</span>
            <Link className="text-blue-700 dark:text-blue-400 hover:underline font-medium" href="/varlik">
              Tüm BIST Bilançoları
            </Link>
          </aside>
        </div>
      </main>
    </div>
  );
}
