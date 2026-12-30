"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { fetchWithSwr, getCached, getLivePriceTtlMs } from "@/lib/client-swr-cache";
import { usePathname } from "next/navigation";
import { 
  ArrowLeft, 
  RefreshCw, 
  Plus, 
  BarChart3, 
  Zap, 
  ShieldCheck, 
  ChevronRight,
  ChevronDown,
  Newspaper,
  X,
  PieChart,
  Coins,
  Activity,
  Layers,
  HelpCircle,
  Info,
  Calculator,
  TrendingUp,
  TrendingDown,
  Minus,
  Table as TableIcon,
  Search,
  CheckCircle2,
  Users,
  Target,
  Building2,
  Globe,
  MapPin,
  Briefcase,
  AlertCircle,
  Database,
  FileText
} from "lucide-react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import halkarzAboutDb from "@/data/halkarz_about_db.json";
import { prefetchKurumsalDataset } from "@/lib/use-kurumsal-dataset";
import StockLogo from "@/components/StockLogo";
import { FavoriteToggleButton } from "@/components/watchlist/FavoriteToggleButton";
import RelatedSectorStocks from "@/components/RelatedSectorStocks";
import StockFinancialSummaryWidget from "@/components/StockFinancialSummaryWidget";
import StockBilancoSeoSummary from "@/components/StockBilancoSeoSummary";
import { FinAiFaqAccordion } from "@/components/seo/FinAiFaqAccordion";
import KapTablesRenderer from "@/components/kap/KapTablesRenderer";
import type { BilancoDataset } from "@/lib/bilanco-service";
import {
  formatCompactTry,
  formatSignedPct,
  type BilancoSeoSummary,
  type SymbolCalendarAlert,
} from "@/lib/seo-bilanco-shared";
import { sectorMapping } from "@/data/sectorMapping";

const TabSectionSkeleton = () => (
  <div className="h-[320px] w-full rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/80 dark:border-slate-800 p-6 animate-pulse flex flex-col gap-4">
    <div className="h-5 w-44 rounded bg-slate-200 dark:bg-slate-800" />
    <div className="h-24 w-full rounded-2xl bg-slate-100 dark:bg-slate-900/70" />
    <div className="h-32 w-full rounded-2xl bg-slate-100 dark:bg-slate-900/70" />
  </div>
);

const StockKeyStatisticsSection = dynamic(
  () => import("@/components/StockKeyStatisticsSection"),
  { loading: () => <TabSectionSkeleton /> }
);
const StockSectorPeersSection = dynamic(
  () => import("@/components/StockSectorPeersSection"),
  { loading: () => <TabSectionSkeleton /> }
);
const StockDividendsCapitalSection = dynamic(
  () => import("@/components/StockDividendsCapitalSection"),
  { loading: () => <TabSectionSkeleton /> }
);
const StockOwnershipStructureCard = dynamic(
  () => import("@/components/StockOwnershipStructureCard"),
  { loading: () => <TabSectionSkeleton /> }
);
const DetailedFinancialStatementsTable = dynamic(
  () => import("@/components/DetailedFinancialStatementsTable"),
  { loading: () => <TabSectionSkeleton /> }
);

// Mobil Core Web Vitals / LCP & INP optimizasyonu: ağır canvas grafik kütüphanesi (lightweight-charts)
// ilk boyama JS paketinden ayrılıp sabit yükseklikli (CLS=0) iskelet ile yüklenir.
const TradingViewSymbolOverview = dynamic(
  () => import("@/components/TradingViewSymbolOverview"),
  {
    ssr: false,
    loading: () => (
      <div
        aria-label="Hisse grafiği yükleniyor"
        className="h-[340px] md:h-[460px] w-full rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 shadow-xl p-4 md:p-6 flex flex-col justify-between animate-pulse"
      >
        <div className="flex items-center justify-between">
          <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="flex gap-1.5">
            <div className="h-6 w-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-6 w-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-6 w-9 rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        </div>
        <div className="h-[230px] md:h-[340px] w-full rounded-2xl bg-slate-100/80 dark:bg-slate-900/70" />
      </div>
    ),
  }
);

// REEL BIST FİYAT KATALOĞU (Yedek Referans)
const BIST_REAL_PRICES: Record<string, { current: number; high: number; low: number; change: number; changePercent: number; prevClose: number }> = {
  "ASELS": { current: 363.25, high: 433.09, low: 320.00, change: -17.25, changePercent: -4.54, prevClose: 380.50 },
  "THYAO": { current: 312.00, high: 345.50, low: 265.00, change: +4.50, changePercent: +1.46, prevClose: 307.50 },
  "EREGL": { current: 52.40, high: 61.20, low: 44.10, change: -0.80, changePercent: -1.50, prevClose: 53.20 },
  "TUPRS": { current: 168.50, high: 205.00, low: 142.00, change: +2.10, changePercent: +1.26, prevClose: 166.40 },
  "KCHOL": { current: 224.00, high: 270.00, low: 195.00, change: -3.50, changePercent: -1.54, prevClose: 227.50 },
  "SAHOL": { current: 98.50, high: 115.00, low: 82.00, change: +1.20, changePercent: +1.23, prevClose: 97.30 },
  "GARAN": { current: 118.00, high: 138.00, low: 94.00, change: -2.10, changePercent: -1.75, prevClose: 120.10 },
  "AKBNK": { current: 62.50, high: 74.00, low: 48.00, change: +0.90, changePercent: +1.46, prevClose: 61.60 },
  "ISCTR": { current: 14.80, high: 18.20, low: 11.50, change: -0.15, changePercent: -1.00, prevClose: 14.95 },
  "YKBNK": { current: 31.20, high: 39.00, low: 24.00, change: +0.40, changePercent: +1.30, prevClose: 30.80 }
};

// BIST Şirket Adları Kataloğu
const STOCK_NAMES: Record<string, string> = {
  "ASELS": "Aselsan Elektronik San. ve Tic. A.Ş.",
  "THYAO": "Türk Hava Yolları A.O.",
  "EREGL": "Ereğli Demir ve Çelik Fabrikaları T.A.Ş.",
  "TUPRS": "Tüpraş Türkiye Petrol Rafinerileri A.Ş.",
  "KCHOL": "Koç Holding A.Ş.",
  "SAHOL": "Hacı Ömer Sabancı Holding A.Ş.",
  "GARAN": "Türkiye Garanti Bankası A.Ş.",
  "AKBNK": "Akbank T.A.Ş.",
  "ISCTR": "Türkiye İş Bankası A.Ş.",
  "YKBNK": "Yapı ve Kredi Bankası A.Ş.",
  "BIMAS": "BİM Birleşik Mağazalar A.Ş.",
  "MGROS": "Migros Ticaret A.Ş.",
  "SOKM": "Şok Marketler Ticaret A.Ş.",
  "SISE": "Türkiye Şişe ve Cam Fabrikaları A.Ş.",
  "FROTO": "Ford Otomotiv Sanayi A.Ş.",
  "TOASO": "Tofaş Türk Otomobil Fabrikası A.Ş.",
  "TTRAK": "Türk Traktör ve Ziraat Makineleri A.Ş.",
  "TCELL": "Turkcell İletişim Hizmetleri A.Ş.",
  "TTKOM": "Türk Telekomünikasyon A.Ş.",
  "SASA": "Sasa Polyester Sanayi A.Ş.",
  "HEKTS": "Hektaş Ticaret T.A.Ş.",
  "ASTOR": "Astor Enerji A.Ş.",
  "MIATK": "Mia Teknoloji A.Ş.",
  "PGSUS": "Pegasus Hava Taşımacılığı A.Ş.",
  "BIGEN": "Birleşim Grup Enerji Yatırımları A.Ş.",
  "TKFEN": "Tekfen Holding A.Ş.",
  "KARSN": "Karsan Otomotiv Sanayii ve Ticaret A.Ş.",
  "ALTIN": "Gram Altın (24 Ayar Spot TL)",
  "GA": "Gram Altın (24 Ayar Spot TL)",
  "GRAM-ALTIN": "Gram Altın (24 Ayar Spot TL)",
  "ALTIN.S1": "Darphane Altın Sertifikası (BIST)",
  "GUMUS": "Gram Gümüş (Spot TL)",
  "ONS": "Ons Altın (XAU/USD)",
  "GLDTR": "QNB Finans Portföy Altın Borsa Yatırım Fonu",
  "ZGOLD": "Ziraat Portföy Altın Katılım Borsa Yatırım Fonu",
  "USDTRY": "Amerikan Doları / Türk Lirası (USD/TRY)",
  "EURTRY": "Euro / Türk Lirası (EUR/TRY)",
  "BTC": "Bitcoin (BTC/TRY)",
  "ETH": "Ethereum (ETH/TRY)"
};

/**
 * Format money in millions/billions/trillions with currency symbol
 * Strictly returns 'Veri Mevcut Değil' when amount is null/undefined
 */
function formatMoney(amount: number | null | undefined, currency: string = '₺'): string {
  if (amount == null || isNaN(amount)) return 'Veri Mevcut Değil';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  const curr = currency === 'USD' ? '$' : '₺';
  
  if (abs >= 1_000_000_000_000) {
    return `${sign}${curr}${(abs / 1_000_000_000_000).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Trilyon`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${curr}${(abs / 1_000_000_000).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Milyar`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${curr}${(abs / 1_000_000).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Milyon`;
  }
  if (abs >= 1_000) {
    return `${sign}${curr}${(abs / 1_000).toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} Bin`;
  }
  return `${sign}${curr}${abs.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Maps backend ratio status to exact Turkish UX badge and styling
 */
function getRatioStatusBadge(status: string) {
  switch (status) {
    case 'available':
    case 'VALID':
      return { label: 'Doğrulandı', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'insufficient_data':
      return { label: 'Eksik Veri', className: 'bg-slate-50 text-slate-600 border-slate-200' };
    case 'insufficient_history':
      return { label: 'Yetersiz Geçmiş Veri', className: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'negative_input':
      return { label: 'Negatif Girdi', className: 'bg-purple-50 text-purple-700 border-purple-200' };
    case 'not_applicable':
      return { label: 'Sektör Dışı', className: 'bg-zinc-100 text-zinc-600 border-zinc-200' };
    case 'insufficient_sample':
      return { label: 'Yetersiz Karşılaştırma Verisi', className: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'unavailable':
    case 'validation_failed':
    default:
      return { label: 'Kullanılamıyor', className: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
}

/**
 * Format percentage strictly
 */
function formatPercent(val: number | null | undefined): string {
  if (val == null || isNaN(val)) return 'Veri Mevcut Değil';
  const sign = val > 0 ? '+' : '';
  return `${sign}%${val.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format ratio multiplier strictly
 */
function formatRatio(val: number | null | undefined): string {
  if (val == null || isNaN(val)) return 'Veri Mevcut Değil';
  return val.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Maps trend direction to visual badge
 */
function getTrendDisplay(trend?: string) {
  switch (trend) {
    case 'IMPROVING':
      return { icon: TrendingUp, label: 'İyileşiyor', className: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    case 'DETERIORATING':
      return { icon: TrendingDown, label: 'Geriliyor', className: 'text-rose-700 bg-rose-50 border-rose-200' };
    case 'STABLE':
      return { icon: Minus, label: 'Yatay', className: 'text-blue-700 bg-blue-50 border-blue-200' };
    case 'VOLATILE':
      return { icon: Activity, label: 'Dalgalı', className: 'text-purple-700 bg-purple-50 border-purple-200' };
    case 'INSUFFICIENT_HISTORY':
    default:
      return { icon: HelpCircle, label: 'Yetersiz Geçmiş Veri', className: 'text-slate-600 bg-slate-50 border-slate-200' };
  }
}

export type NavTabType = "overview" | "financials" | "ratios" | "dividends" | "ownership" | "news";

export default function StockDetailClient({
  symbol: rawSymbol,
  initialBilancoDataset = null,
  bilancoSummary = null,
  initialTab = "overview",
  calendarAlert = null
}: {
  symbol: string;
  initialBilancoDataset?: BilancoDataset | null;
  bilancoSummary?: BilancoSeoSummary | null;
  initialTab?: NavTabType;
  calendarAlert?: SymbolCalendarAlert | null;
}) {
  // Clean symbol (Remove .IS suffix for clean UI display)
  const symbol = rawSymbol.toUpperCase().replace(/\.IS$/, '').trim();
  const pathname = usePathname() || "";
  const isDashboardRoute = pathname.startsWith("/dashboard/varlik");
  const isBilancoRoute = initialTab === "financials" && !isDashboardRoute;
  const isTemettuRoute = initialTab === "dividends" && !isDashboardRoute;
  const isOrtaklikRoute = initialTab === "ownership" && !isDashboardRoute;
  const isRakiplerRoute = initialTab === "ratios" && !isDashboardRoute;
  const isKapRoute = initialTab === "news" && !isDashboardRoute;
  const isSubSeoRoute = isBilancoRoute || isTemettuRoute || isOrtaklikRoute || isRakiplerRoute || isKapRoute;
  const sidebarSlotRef = useRef<HTMLDivElement>(null);
  const [sidebarLeft, setSidebarLeft] = useState<number>(isDashboardRoute ? 80 : 0);

  // Sol menünün sayfayı aşağı kaydırırken ekranda sabit kalması (overflow-x-clip ata katmanından bağımsız)
  useEffect(() => {
    const updateLeft = () => {
      if (sidebarSlotRef.current) {
        const rect = sidebarSlotRef.current.getBoundingClientRect();
        if (rect.width > 0) {
          setSidebarLeft(Math.round(rect.left));
          return;
        }
      }
      setSidebarLeft(isDashboardRoute ? 80 : 0);
    };
    updateLeft();
    window.addEventListener("resize", updateLeft);
    const observer =
      typeof ResizeObserver !== "undefined" && sidebarSlotRef.current
        ? new ResizeObserver(updateLeft)
        : null;
    if (observer && sidebarSlotRef.current) observer.observe(sidebarSlotRef.current);
    return () => {
      window.removeEventListener("resize", updateLeft);
      observer?.disconnect();
    };
  }, [isDashboardRoute]);

  // Temettü, Ortaklık ve Sektör verilerini arka planda önceden ısıt (sekmelere 0 ms anlık geçiş)
  useEffect(() => {
    prefetchKurumsalDataset(symbol);
    import("@/components/StockSectorPeersSection").then((m) => m.prefetchSectorPeers(symbol)).catch(() => {});
  }, [symbol]);

  const [activeTimeframe, setActiveTimeframe] = useState("1G");
  const [activeNavTab, setActiveNavTab] = useState<NavTabType>(initialTab);
  const [isMobileSectionOpen, setIsMobileSectionOpen] = useState(false);
  const [activeFinancialTab, setActiveFinancialTab] = useState<"income" | "balance" | "cashFlow">("income");
  const [statementPeriodType, setStatementPeriodType] = useState<"quarterly" | "annual">("quarterly");
  
  // Real BIST Price & Chart Data State
  const [stockData, setStockData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // News feeds state & filters (0ms instant hydrate from SWR cache if present)
  const [newsList, setNewsList] = useState<any[]>(() => getCached<any[]>(`stock:${symbol}:news`)?.data ?? []);
  const [newsLoading, setNewsLoading] = useState<boolean>(() => !getCached<any[]>(`stock:${symbol}:news`));
  const [selectedArticle, setSelectedArticle] = useState<any>(null);
  const [kapDetailData, setKapDetailData] = useState<any>(null);
  const [kapDetailLoading, setKapDetailLoading] = useState(false);
  const [newsCategoryFilter, setNewsCategoryFilter] = useState<string>("all");
  const [newsSearchQuery, setNewsSearchQuery] = useState<string>("");

  // Load full official KAP text whenever a KAP disclosure is opened in modal
  useEffect(() => {
    if (!selectedArticle?.kapId) {
      setKapDetailData(null);
      setKapDetailLoading(false);
      return;
    }
    const controller = new AbortController();
    setKapDetailLoading(true);
    setKapDetailData(null);
    fetch(`/api/finai/kap-feed/${selectedArticle.kapId}?v=8`, {
      signal: controller.signal,
    })
      .then((r) => r.json() as Promise<any>)
      .then((json: any) => {
        if (!controller.signal.aborted && json?.success && json.data) {
          setKapDetailData(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setKapDetailLoading(false);
      });
    return () => {
      controller.abort();
    };
  }, [selectedArticle?.kapId]);

  // Dividend history state
  const [dividendList, setDividendList] = useState<any[]>([]);
  const [dividendLoading, setDividendLoading] = useState(false);

  // Company Profile state (FinAi Company API)
  const [companyData, setCompanyData] = useState<any>(null);
  const [companyLoading, setCompanyLoading] = useState<boolean>(true);

  // Fundamentals & Ratio State
  const [fundamentalsData, setFundamentalsData] = useState<any>(null);
  const [fundamentalsLoading, setFundamentalsLoading] = useState<boolean>(true);

  const [ratiosData, setRatiosData] = useState<any>(null);
  const [ratiosLoading, setRatiosLoading] = useState<boolean>(true);
  const [isAboutExpanded, setIsAboutExpanded] = useState<boolean>(false);
  const [selectedRatioTooltip, setSelectedRatioTooltip] = useState<any>(null);
  const [activeRatioCategory, setActiveRatioCategory] = useState<string>("valuation");

  // Sector Comparison & Historical Trend State
  const [comparisonData, setComparisonData] = useState<any>(null);
  const [comparisonLoading, setComparisonLoading] = useState<boolean>(true);

  // Historical Multi-Period Analysis State (FAZ 12 Engine)
  const [historicalAnalysisData, setHistoricalAnalysisData] = useState<any>(null);
  const [historicalAnalysisLoading, setHistoricalAnalysisLoading] = useState<boolean>(true);

  // Corporate Actions & Splits state
  const [corporateActionsData, setCorporateActionsData] = useState<any>(null);
  const [corporateActionsLoading, setCorporateActionsLoading] = useState<boolean>(true);

  // Ownership & Major Holders state
  const [ownershipData, setOwnershipData] = useState<any>(null);
  const [ownershipLoading, setOwnershipLoading] = useState<boolean>(true);

  // Analyst Estimates state
  const [analystData, setAnalystData] = useState<any>(null);
  const [analystLoading, setAnalystLoading] = useState<boolean>(true);

  // Valuation Distribution state
  const [valuationData, setValuationData] = useState<any>(null);
  const [valuationLoading, setValuationLoading] = useState<boolean>(true);

  // Data Quality State
  const [qualityData, setQualityData] = useState<any>(null);
  const [qualityLoading, setQualityLoading] = useState<boolean>(true);

  // Sync tab with URL hash if present (and support #kap deep-linking from /kap-haberleri)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const applyHash = () => {
      const hash = window.location.hash.replace("#", "").toLowerCase();
      if (["overview", "financials", "ratios", "dividends", "ownership", "news"].includes(hash)) {
        setActiveNavTab(hash as NavTabType);
      } else if (hash === "genel") {
        setActiveNavTab("overview");
      } else if (hash === "tablolar" || hash === "finansal-tablolar") {
        setActiveNavTab("financials");
      } else if (hash === "sektor" || hash === "rakipler" || hash === "analysis" || hash === "risk" || hash === "analiz" || hash === "tarihsel" || hash === "rasyolar" || hash === "karsilastirma" || hash === "degerleme") {
        setActiveNavTab("ratios");
      } else if (hash === "temettuler" || hash === "kurumsal") {
        setActiveNavTab("dividends");
      } else if (hash === "ortaklik" || hash === "analist") {
        setActiveNavTab("ownership");
      } else if (hash === "haberler" || hash === "kap") {
        setActiveNavTab("news");
        if (hash === "kap") {
          setNewsCategoryFilter("kap");
          window.setTimeout(() => {
            document.getElementById("kap")?.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 180);
        }
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  const handleTabChange = (tabId: NavTabType) => {
    setActiveNavTab(tabId);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `#${tabId}`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Fetch all FinAi APIs with state safety and AbortController
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    // Akıllı SWR Hafıza: Daha önce açılmış hisseye dönüşte 0ms anında göster, süresi dolanları arkadan yenile
    const LIVE_TTL = getLivePriceTtlMs(120_000, 10 * 60_000); // 2 dk seans / 10 dk kapalı
    const MED_TTL = 15 * 60_000; // 15 dk
    const LONG_TTL = 30 * 60_000; // 30 dk

    const cCompany = getCached<any>(`stock:${symbol}:company`, { ttlMs: LONG_TTL });
    const cFund = getCached<any>(`stock:${symbol}:fundamentals`, { ttlMs: LIVE_TTL });
    const cRatios = getCached<any>(`stock:${symbol}:ratios`, { ttlMs: LIVE_TTL });
    const cComp = getCached<any>(`stock:${symbol}:comparison`, { ttlMs: MED_TTL });
    const cAnalysis = getCached<any>(`stock:${symbol}:analysis`, { ttlMs: MED_TTL });
    const cCorp = getCached<any>(`stock:${symbol}:corpActions`, { ttlMs: LONG_TTL });
    const cOwner = getCached<any>(`stock:${symbol}:ownership`, { ttlMs: LONG_TTL });
    const cAnalyst = getCached<any>(`stock:${symbol}:analyst`, { ttlMs: MED_TTL });
    const cVal = getCached<any>(`stock:${symbol}:valuation`, { ttlMs: LIVE_TTL });
    const cQuality = getCached<any>(`stock:${symbol}:quality`, { ttlMs: MED_TTL });
    const cDivs = getCached<any[]>(`stock:${symbol}:dividends`, { ttlMs: LONG_TTL });

    setStockData(null);
    setCompanyData(cCompany?.data ?? null);
    setFundamentalsData(cFund?.data ?? null);
    setRatiosData(cRatios?.data ?? null);
    setComparisonData(cComp?.data ?? null);
    setHistoricalAnalysisData(cAnalysis?.data ?? null);
    setCorporateActionsData(cCorp?.data ?? null);
    setOwnershipData(cOwner?.data ?? null);
    setAnalystData(cAnalyst?.data ?? null);
    setValuationData(cVal?.data ?? null);
    setQualityData(cQuality?.data ?? null);
    setDividendList(cDivs?.data ?? []);
    setNewsList([]);

    setLoading(true);
    setIsAboutExpanded(false);
    setCompanyLoading(!cCompany?.data);
    setFundamentalsLoading(!cFund?.data);
    setRatiosLoading(!cRatios?.data);
    setComparisonLoading(!cComp?.data);
    setHistoricalAnalysisLoading(!cAnalysis?.data);
    setCorporateActionsLoading(!cCorp?.data);
    setOwnershipLoading(!cOwner?.data);
    setAnalystLoading(!cAnalyst?.data);
    setValuationLoading(!cVal?.data);
    setQualityLoading(!cQuality?.data);
    setDividendLoading(!cDivs?.data);
    setNewsLoading(true);

    async function loadCompany() {
      if (cCompany?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:company`,
          async () => {
            const res = await fetch(`/api/finai/company/${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          LONG_TTL
        );
        if (!signal.aborted && data) setCompanyData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Company profile error:', e);
      } finally {
        if (!signal.aborted) setCompanyLoading(false);
      }
    }

    async function loadFundamentals() {
      if (cFund?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:fundamentals`,
          async () => {
            const res = await fetch(`/api/finance/fundamentals?symbol=${symbol}`, { signal });
            if (!res.ok) return null;
            return await res.json();
          },
          LIVE_TTL
        );
        if (!signal.aborted && data) setFundamentalsData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Fundamentals error:', e);
      } finally {
        if (!signal.aborted) setFundamentalsLoading(false);
      }
    }

    async function loadRatios() {
      if (cRatios?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:ratios`,
          async () => {
            const res = await fetch(`/api/finance/ratios?symbol=${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          LIVE_TTL
        );
        if (!signal.aborted && data) setRatiosData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Ratios error:', e);
      } finally {
        if (!signal.aborted) setRatiosLoading(false);
      }
    }

    async function loadComparison() {
      if (cComp?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:comparison`,
          async () => {
            const res = await fetch(`/api/finance/comparison?symbol=${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          MED_TTL
        );
        if (!signal.aborted && data) setComparisonData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Comparison error:', e);
      } finally {
        if (!signal.aborted) setComparisonLoading(false);
      }
    }

    async function loadHistoricalAnalysis() {
      if (cAnalysis?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:analysis`,
          async () => {
            const res = await fetch(`/api/finai/analysis/${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          MED_TTL
        );
        if (!signal.aborted && data) setHistoricalAnalysisData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Analysis error:', e);
      } finally {
        if (!signal.aborted) setHistoricalAnalysisLoading(false);
      }
    }

    async function loadValuation() {
      if (cVal?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:valuation`,
          async () => {
            const res = await fetch(`/api/finai/valuation/${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          LIVE_TTL
        );
        if (!signal.aborted && data) setValuationData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Valuation error:', e);
      } finally {
        if (!signal.aborted) setValuationLoading(false);
      }
    }

    async function loadDividends() {
      if (cDivs?.isFresh) return;
      try {
        const data = await fetchWithSwr<any[]>(
          `stock:${symbol}:dividends`,
          async () => {
            const [finaiDivRes, halkarzRes] = await Promise.all([
              fetch(`/api/finai/dividends/${symbol}`, { signal }),
              fetch('/api/halkarz-dividends', { signal })
            ]);
            if (finaiDivRes.ok) {
              const json = await finaiDivRes.json();
              if (json.success && Array.isArray(json.data?.events) && json.data.events.length > 0) {
                return json.data.events;
              }
            }
            if (halkarzRes.ok) {
              const json = await halkarzRes.json();
              if (json.success && Array.isArray(json.data)) {
                return json.data.filter((d: any) => d.symbol === symbol);
              }
            }
            return [];
          },
          LONG_TTL
        );
        if (!signal.aborted && Array.isArray(data)) setDividendList(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Dividend error:', e);
      } finally {
        if (!signal.aborted) setDividendLoading(false);
      }
    }

    async function loadCorporateActions() {
      if (cCorp?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:corpActions`,
          async () => {
            const res = await fetch(`/api/finai/corporate-actions/${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          LONG_TTL
        );
        if (!signal.aborted && data) setCorporateActionsData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Corporate actions error:', e);
      } finally {
        if (!signal.aborted) setCorporateActionsLoading(false);
      }
    }

    async function loadOwnership() {
      if (cOwner?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:ownership`,
          async () => {
            const res = await fetch(`/api/finai/ownership/${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          LONG_TTL
        );
        if (!signal.aborted && data) setOwnershipData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Ownership error:', e);
      } finally {
        if (!signal.aborted) setOwnershipLoading(false);
      }
    }

    async function loadAnalyst() {
      if (cAnalyst?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:analyst`,
          async () => {
            const res = await fetch(`/api/finai/analyst/${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          MED_TTL
        );
        if (!signal.aborted && data) setAnalystData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Analyst error:', e);
      } finally {
        if (!signal.aborted) setAnalystLoading(false);
      }
    }

    async function loadQuality() {
      if (cQuality?.isFresh) return;
      try {
        const data = await fetchWithSwr<any>(
          `stock:${symbol}:quality`,
          async () => {
            const res = await fetch(`/api/finai/quality/${symbol}`, { signal });
            if (!res.ok) return null;
            const json = await res.json();
            return json.success && json.data ? json.data : null;
          },
          MED_TTL
        );
        if (!signal.aborted && data) setQualityData(data);
      } catch (e: any) {
        if (e.name !== 'AbortError') console.warn('Quality error:', e);
      } finally {
        if (!signal.aborted) setQualityLoading(false);
      }
    }

    loadCompany();
    loadFundamentals();
    loadRatios();
    loadComparison();
    loadHistoricalAnalysis();
    loadValuation();
    loadDividends();
    loadCorporateActions();
    loadOwnership();
    loadAnalyst();
    loadQuality();

    return () => {
      controller.abort();
    };
  }, [symbol, statementPeriodType]);

  const fullName = STOCK_NAMES[symbol] || fundamentalsData?.companyName || `${symbol} Sanayi ve Ticaret A.Ş.`;

  // Instant local about text - Always in Turkish
  const displayAboutText = useMemo(() => {
    // 1. Direct Turkish cached database
    const cached = (halkarzAboutDb as Record<string, string>)[symbol];
    if (cached && cached.length > 30) {
      return cached;
    }
    // 2. If companyData.businessSummary exists and is in Turkish (not English)
    if (companyData?.businessSummary) {
      const englishMarkers = /\b(provides|operates|banking|services|subsidiary|headquartered|financial services|manufactures|founded in|segments|retail banking|commercial banking)\b/i;
      if (!englishMarkers.test(companyData.businessSummary)) {
        return companyData.businessSummary;
      }
    }
    // 3. Fallback Turkish structured description
    const sector = companyData?.sector || fundamentalsData?.sectorInfo?.displayName || "Borsa İstanbul";
    const industryText = companyData?.industry ? `${companyData.industry} alanında ` : "";
    return `${fullName} (${symbol}), ${sector} sektöründe ${industryText}faaliyet gösteren, Borsa İstanbul (BIST) piyasasında işlem gören Türkiye'nin lider kuruluşlarından biridir. Şirket; yenilikçi hizmet anlayışı, geniş operasyon ağı ve kurumsal yönetişim yapısıyla ulusal ve uluslararası pazarlarda sürdürülebilir katma değer üretmeyi sürdürmektedir.`;
  }, [symbol, fullName, companyData, fundamentalsData]);

  // Split about text into sentences (limit to 5 sentences for initial collapsed view)
  const { shortAboutText, hasMoreSentences } = useMemo(() => {
    if (!displayAboutText) return { shortAboutText: "", hasMoreSentences: false };
    const sentences = displayAboutText.split(/(?<=[.!?])\s+/);
    if (sentences.length <= 5) {
      return { shortAboutText: displayAboutText, hasMoreSentences: false };
    }
    return {
      shortAboutText: sentences.slice(0, 5).join(" "),
      hasMoreSentences: true
    };
  }, [displayAboutText]);

  // BIST Trading Hours Check (09:55 - 18:10 Istanbul Time)
  const isBistMarketOpen = useMemo(() => {
    try {
      const trTimeStr = new Date().toLocaleString("en-US", { timeZone: "Europe/Istanbul" });
      const trDate = new Date(trTimeStr);
      const day = trDate.getDay();
      if (day === 0 || day === 6) return false;
      const mins = trDate.getHours() * 60 + trDate.getMinutes();
      return mins >= 595 && mins <= 1090;
    } catch (e) {
      return false;
    }
  }, []);

  // Fetch stock detail & chart data with AbortController + 1 automatic retry on transient 502/503/504
  const fetchStockData = async (tf: string, isQuiet: boolean = false, signal?: AbortSignal) => {
    if (!isQuiet) setLoading(true);
    try {
      let res = await fetch(`/api/bist/stock?symbol=${symbol}&timeframe=${tf}`, { signal });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && !signal?.aborted) {
        await new Promise((r) => setTimeout(r, 700));
        if (!signal?.aborted) {
          res = await fetch(`/api/bist/stock?symbol=${symbol}&timeframe=${tf}`, { signal });
        }
      }
      if (res.ok) {
        const data = await res.json();
        setStockData(data);
      }
    } catch (e: any) {
      if (e.name !== 'AbortError') console.error("Failed to fetch stock data:", e);
    } finally {
      if (!isQuiet && (!signal || !signal.aborted)) setLoading(false);
    }
  };

  // Fetch live news feeds for symbol from FinAi News API (SWR cached for 0ms instant tab switch)
  const fetchNews = async () => {
    const cached = getCached<any[]>(`stock:${symbol}:news`);
    if (cached?.data) {
      setNewsList(cached.data);
      setNewsLoading(false);
      if (cached.isFresh) return;
    } else {
      setNewsLoading(true);
    }
    try {
      const data = await fetchWithSwr<any[]>(
        `stock:${symbol}:news`,
        async () => {
          const res = await fetch(`/api/finai/news/${symbol}`);
          if (!res.ok) return [];
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) return json.data;
          if (Array.isArray(json.articles)) return json.articles;
          return [];
        },
        3 * 60 * 1000
      );
      if (Array.isArray(data)) setNewsList(data);
    } catch (e) {
      console.error("Failed to fetch stock news:", e);
    } finally {
      setNewsLoading(false);
    }
  };

  // 60-Second background polling for live price
  useEffect(() => {
    const controller = new AbortController();
    fetchStockData(activeTimeframe, false, controller.signal);
    fetchNews();

    const intervalId = setInterval(() => {
      if (typeof document === "undefined" || !document.hidden) fetchStockData(activeTimeframe, true);
    }, 60000);

    return () => {
      controller.abort();
      clearInterval(intervalId);
    };
  }, [symbol, activeTimeframe]);

  // Escape key listener for dismissing open modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedRatioTooltip) setSelectedRatioTooltip(null);
        if (selectedArticle) setSelectedArticle(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedRatioTooltip, selectedArticle]);

  // Currency of financial statements (TRY vs USD)
  const finCurrency = fundamentalsData?.quarters?.[0]?.period?.currency || fundamentalsData?.ttm?.periodsUsed?.[0]?.currency || fundamentalsData?.currency || 'TRY';
  const isUsdFinancials = finCurrency === 'USD';

  // Derived Financial Summary Values from Fundamentals Data
  const ttmIncome = fundamentalsData?.ttm?.incomeStatementTTM;
  const ttmCashFlow = fundamentalsData?.ttm?.cashFlowTTM;
  const latestBs = fundamentalsData?.ttm?.latestBalanceSheetSnapshot;
  const isBank = fundamentalsData?.sectorInfo?.category === 'BANK';

  // Multi-Period Statements (Quarterly vs Annual)
  const displayedPeriods = useMemo(() => {
    if (statementPeriodType === 'annual') {
      return fundamentalsData?.annuals && fundamentalsData.annuals.length > 0
        ? fundamentalsData.annuals
        : (fundamentalsData?.quarters || []);
    }
    return fundamentalsData?.quarters || [];
  }, [fundamentalsData, statementPeriodType]);

  // Combined Historical Dividends
  const combinedDividends = useMemo(() => {
    const livePrice = stockData?.currentPrice || BIST_REAL_PRICES[symbol]?.current || null;
    const historyDivs = fundamentalsData?.dividends || [];
    
    if (historyDivs.length > 0) {
      return historyDivs.map((d: any) => ({
        paymentDate: d.exDate || d.paymentDate,
        grossAmount: d.grossAmount,
        grossAmountFormatted: d.grossAmount != null ? `${d.grossAmount.toFixed(4)} ₺` : '—',
        netAmount: d.netAmount ?? null,
        netAmountFormatted: d.netAmount != null ? `${d.netAmount.toFixed(4)} ₺` : 'Net veri mevcut değil',
        yieldPercent: livePrice && livePrice > 0 && d.grossAmount != null ? ((d.grossAmount / livePrice) * 100) : null,
        source: d.source || 'FinAi Doğrulanmış Temettü Arşivi'
      }));
    }
    
    return dividendList.map((item: any) => ({
      ...item,
      netAmountFormatted: item.netAmount != null ? `${item.netAmount.toFixed(4)} ₺` : 'Net veri mevcut değil',
      source: item.source || 'FinAi / BIST Kataloğu'
    }));
  }, [fundamentalsData, dividendList, stockData, symbol]);

  // Filtered News Items for Dedicated News Studio
  const filteredNews = useMemo(() => {
    return newsList.filter((item) => {
      // Category match
      const category = (item.category || "").toLowerCase();
      let matchCat = true;
      if (newsCategoryFilter === "kap") {
        matchCat = category.includes("kap") || category.includes("bildirim");
      } else if (newsCategoryFilter === "analysis") {
        matchCat = category.includes("analiz") || category.includes("finans") || category.includes("bilanço");
      } else if (newsCategoryFilter === "other") {
        matchCat = !category.includes("kap") && !category.includes("analiz");
      }

      // Query match
      const title = (item.title || "").toLowerCase();
      const content = (item.content || item.summary || "").toLowerCase();
      const query = newsSearchQuery.trim().toLowerCase();
      const matchQuery = !query || title.includes(query) || content.includes(query);

      return matchCat && matchQuery;
    });
  }, [newsList, newsCategoryFilter, newsSearchQuery]);

  // News category counts
  const newsCounts = useMemo(() => {
    const all = newsList.length;
    const kap = newsList.filter(n => (n.category || "").toLowerCase().includes("kap") || (n.category || "").toLowerCase().includes("bildirim")).length;
    const analysis = newsList.filter(n => (n.category || "").toLowerCase().includes("analiz") || (n.category || "").toLowerCase().includes("finans") || (n.category || "").toLowerCase().includes("bilanço")).length;
    const other = all - kap - analysis;
    return { all, kap, analysis, other: other > 0 ? other : 0 };
  }, [newsList]);

  // Navigation Items
  const navItems: { id: NavTabType; label: string; icon: any; count?: number }[] = [
    { id: "overview", label: "Genel Bakış", icon: BarChart3 },
    { id: "financials", label: "Finansal Tablolar", icon: TableIcon },
    { id: "ratios", label: "Sektör & Rakipler", icon: Layers },
    { id: "dividends", label: "Temettü & Kurumsal", icon: Coins, count: combinedDividends.length > 0 ? combinedDividends.length : undefined },
    { id: "ownership", label: "Ortaklık Yapısı", icon: Users },
    { id: "news", label: "KAP & Haberler", icon: Newspaper, count: newsList.length > 0 ? newsList.length : undefined }
  ];

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-[#02041A] w-full overflow-x-clip relative">
      
      {/* ========================================================================= */}
      {/* 1. SOL MENÜ: SABİT (FIXED) LACİVERT SOL PANEL - KAYDIRMADA TAKİP EDER */}
      {/* ========================================================================= */}
      <div ref={sidebarSlotRef} className="w-64 shrink-0 hidden md:block">
        <aside
          style={{ left: `${sidebarLeft}px`, top: "64px" }}
          className="fixed bottom-0 w-64 overflow-y-auto bg-gradient-to-b from-[#02041A] via-[#040989] to-[#02041A] text-white p-5 space-y-6 flex flex-col justify-between shadow-2xl z-30"
        >
        <div className="space-y-6">
          
          {/* SEMBOL, ŞİRKET ADI VE CANLI FİYAT */}
          <div className="border-b border-white/20 pb-5 space-y-3">
            <div className="flex items-center gap-3">
              <StockLogo symbol={symbol} className="w-11 h-11 ring-2 ring-white/30 shadow-md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="text-xl font-normal text-white tracking-tight truncate">{symbol}</div>
                  </div>
                  <span className="text-sm font-medium text-white whitespace-nowrap tabular-nums">
                    {stockData?.currentPrice ? `${stockData.currentPrice.toFixed(2)} ₺` : (BIST_REAL_PRICES[symbol]?.current ? `${BIST_REAL_PRICES[symbol].current.toFixed(2)} ₺` : "--- ₺")}
                  </span>
                </div>
                <p className="text-xs font-normal text-white/90 truncate max-w-[150px] mt-0.5">{fullName}</p>
              </div>
            </div>
          </div>

          {/* MODÜLER SEKME BUTONLARI (Public rotada Genel Bakış <-> Bilanço gerçek SEO Link'i olarak çalışır) */}
          <div className="space-y-1.5 pt-1">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeNavTab === tab.id;
              const itemClass = cn(
                "w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-normal transition-all border text-left",
                isActive
                  ? "bg-white text-[#0E1E38] border-white shadow-xl scale-[1.02]"
                  : "bg-blue-950/40 text-blue-100 border-blue-800/40 hover:bg-blue-800/70 hover:text-white"
              );
              const content = (
                <>
                  <div className="flex items-center gap-3">
                    <Icon className={cn("w-4 h-4", isActive ? "text-[#0E1E38]" : "text-blue-300")} />
                    <span>{tab.label}</span>
                  </div>
                  {tab.count != null && (
                    <span className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full font-normal",
                      isActive ? "bg-blue-100 text-[#0E1E38]" : "bg-blue-900/80 text-blue-200 border border-blue-700/60"
                    )}>
                      {tab.count}
                    </span>
                  )}
                </>
              );

              if (!isDashboardRoute && tab.id === "financials" && bilancoSummary && !isBilancoRoute) {
                return (
                  <Link key={tab.id} href={`/varlik/${symbol}/bilanco`} className={itemClass}>
                    {content}
                  </Link>
                );
              }
              if (!isDashboardRoute && tab.id === "ratios" && !isRakiplerRoute) {
                return (
                  <Link key={tab.id} href={`/varlik/${symbol}/rakipler`} className={itemClass}>
                    {content}
                  </Link>
                );
              }
              if (!isDashboardRoute && tab.id === "dividends" && !isTemettuRoute) {
                return (
                  <Link key={tab.id} href={`/varlik/${symbol}/temettu`} className={itemClass}>
                    {content}
                  </Link>
                );
              }
              if (!isDashboardRoute && tab.id === "ownership" && !isOrtaklikRoute) {
                return (
                  <Link key={tab.id} href={`/varlik/${symbol}/ortaklik`} className={itemClass}>
                    {content}
                  </Link>
                );
              }
              if (!isDashboardRoute && tab.id === "news" && !isKapRoute) {
                return (
                  <Link key={tab.id} href={`/varlik/${symbol}/kap`} className={itemClass}>
                    {content}
                  </Link>
                );
              }
              if (isSubSeoRoute && tab.id === "overview") {
                return (
                  <Link key={tab.id} href={`/varlik/${symbol}`} className={itemClass}>
                    {content}
                  </Link>
                );
              }

              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  className={itemClass}
                >
                  {content}
                </button>
              );
            })}
          </div>
        </div>

        {/* ALT BİLGİ */}
        <div className="border-t border-white/20 pt-4 text-[10px] font-normal text-white/70 text-center">
          FinAI ® Doğrulanmış Finansal Katman
        </div>
        </aside>
      </div>

      {/* ========================================================================= */}
      {/* 2. ORTA VE SAĞ İÇERİK ALANI (CLEAN #F8FAFC) */}
      {/* ========================================================================= */}
      <main className="flex-1 min-w-0 bg-[#F8FAFC] dark:bg-[#02041A] min-h-screen px-4 pb-6 pt-[env(safe-area-inset-top,0px)] sm:px-6 md:p-8 space-y-5 md:space-y-6 text-[#0E1E38] dark:text-[#F5F7FA] max-w-full overflow-x-clip">
        
        {/* MOBİL SABİT ÜST ŞERİT + AÇILIR BÖLÜM SEÇİCİ (Yatay kaydırmasız) */}
        <div className="md:hidden sticky top-0 z-30 -mx-4 px-3 py-2 bg-[#F8FAFC]/95 dark:bg-[#02041A]/95 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800">
          {(() => {
            const activeTabObj = navItems.find((t) => t.id === activeNavTab) || navItems[0];
            const ActiveIcon = activeTabObj.icon;
            const livePrice = stockData?.currentPrice ?? BIST_REAL_PRICES[symbol]?.current;
            return (
              <div className="relative">
                <div className="flex items-center justify-between gap-2 min-h-[44px]">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Link
                      href={isDashboardRoute ? "/dashboard/data" : "/varlik"}
                      aria-label="Geri dön"
                      className="w-10 h-10 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl bg-white dark:bg-[#040989] text-[#0E1E38] dark:text-white border border-slate-200/80 dark:border-[#5B80FF]/30 shadow-2xs shrink-0 active:scale-95"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </Link>
                    <StockLogo symbol={symbol} className="w-7 h-7 shrink-0 ring-1 ring-slate-200/80" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0E1E38] dark:text-white leading-tight truncate">
                        {symbol}
                      </div>
                      <div className="text-[11px] font-numbers text-slate-500 dark:text-[#D6E4FF] leading-tight truncate">
                        {livePrice ? `${Number(livePrice).toFixed(2)} ₺` : "--- ₺"}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <FavoriteToggleButton
                      symbol={symbol}
                      displayName={fullName}
                      currentPrice={livePrice}
                      variant="icon"
                      className="w-10 h-10 min-w-[40px] min-h-[40px]"
                    />
                    <button
                      type="button"
                      onClick={() => setIsMobileSectionOpen((prev) => !prev)}
                      aria-expanded={isMobileSectionOpen}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-[#0E1E38] dark:bg-[#004BFA] text-white text-xs font-medium shadow-sm shrink-0 active:scale-95"
                    >
                      <ActiveIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="max-w-[100px] truncate">{activeTabObj.label}</span>
                      <ChevronDown className={cn("w-3.5 h-3.5 shrink-0 transition-transform duration-150", isMobileSectionOpen && "rotate-180")} />
                    </button>
                  </div>
                </div>

                {isMobileSectionOpen && (
                  <div className="mt-2 p-2 rounded-2xl bg-white dark:bg-[#040989] border border-slate-200/90 dark:border-[#5B80FF]/30 shadow-xl grid grid-cols-2 gap-1.5">
                    {navItems.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeNavTab === tab.id;
                      const mobileClass = cn(
                        "px-3 py-2.5 text-xs font-medium rounded-xl transition-all border flex items-center gap-2 min-h-[44px]",
                        isActive
                          ? "bg-[#0E1E38] text-white border-[#0E1E38] dark:bg-[#004BFA] dark:border-[#5B80FF]"
                          : "bg-slate-50/80 text-slate-700 border-slate-200/70 dark:bg-[#02041A]/50 dark:text-[#F5F7FA] dark:border-[#5B80FF]/20"
                      );
                      const mobileContent = (
                        <>
                          <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-white" : "text-[#004BFA] dark:text-[#78B8F5]")} />
                          <span className="truncate">{tab.label}</span>
                        </>
                      );

                      if (!isDashboardRoute && tab.id === "financials" && bilancoSummary && !isBilancoRoute) {
                        return (
                          <Link key={tab.id} href={`/varlik/${symbol}/bilanco`} onClick={() => setIsMobileSectionOpen(false)} className={mobileClass}>
                            {mobileContent}
                          </Link>
                        );
                      }
                      if (!isDashboardRoute && tab.id === "ratios" && !isRakiplerRoute) {
                        return (
                          <Link key={tab.id} href={`/varlik/${symbol}/rakipler`} onClick={() => setIsMobileSectionOpen(false)} className={mobileClass}>
                            {mobileContent}
                          </Link>
                        );
                      }
                      if (!isDashboardRoute && tab.id === "dividends" && !isTemettuRoute) {
                        return (
                          <Link key={tab.id} href={`/varlik/${symbol}/temettu`} onClick={() => setIsMobileSectionOpen(false)} className={mobileClass}>
                            {mobileContent}
                          </Link>
                        );
                      }
                      if (!isDashboardRoute && tab.id === "ownership" && !isOrtaklikRoute) {
                        return (
                          <Link key={tab.id} href={`/varlik/${symbol}/ortaklik`} onClick={() => setIsMobileSectionOpen(false)} className={mobileClass}>
                            {mobileContent}
                          </Link>
                        );
                      }
                      if (!isDashboardRoute && tab.id === "news" && !isKapRoute) {
                        return (
                          <Link key={tab.id} href={`/varlik/${symbol}/kap`} onClick={() => setIsMobileSectionOpen(false)} className={mobileClass}>
                            {mobileContent}
                          </Link>
                        );
                      }
                      if (isSubSeoRoute && tab.id === "overview") {
                        return (
                          <Link key={tab.id} href={`/varlik/${symbol}`} onClick={() => setIsMobileSectionOpen(false)} className={mobileClass}>
                            {mobileContent}
                          </Link>
                        );
                      }
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setIsMobileSectionOpen(false);
                            handleTabChange(tab.id);
                          }}
                          className={mobileClass}
                        >
                          {mobileContent}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* W7: KOŞULLU YAKLAŞAN BİLANÇO / TEMETTÜ TARİHİ ŞERİDİ (YALNIZCA PUBLIC & VERİSİ VARSA) */}
        {!isDashboardRoute && calendarAlert && (calendarAlert.earningsDate || calendarAlert.dividendDate) && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-blue-50/90 dark:bg-blue-950/35 border border-blue-200/80 dark:border-blue-900/70 rounded-2xl px-4 py-2.5 text-xs text-[#0E1E38] dark:text-blue-100">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {calendarAlert.earningsDate && (
                <span>
                  <strong className="font-semibold">{symbol} Bilanço Tarihi:</strong>{" "}
                  <span className="tabular-nums font-bold">{calendarAlert.earningsDate}</span>
                  {calendarAlert.earningsPeriod ? ` (${calendarAlert.earningsPeriod})` : ""}
                  {calendarAlert.earningsDaysSince === 0 ? " — Bugün" : calendarAlert.earningsDaysSince !== null && calendarAlert.earningsDaysSince !== undefined && calendarAlert.earningsDaysSince > 0 ? " — Açıklandı" : ""}
                </span>
              )}
              {calendarAlert.dividendDate && (
                <span>
                  <strong className="font-semibold">{symbol} Temettü Tarihi:</strong>{" "}
                  <span className="tabular-nums font-bold">{calendarAlert.dividendDate}</span>
                  {calendarAlert.dividendAmount ? ` (${calendarAlert.dividendAmount})` : ""}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {calendarAlert.earningsDate && (
                <Link href="/takvim/bilanco" className="font-semibold text-blue-700 dark:text-blue-300 hover:underline">
                  Bilanço Takvimi →
                </Link>
              )}
              {calendarAlert.dividendDate && (
                <Link href="/haberler/temettu" className="font-semibold text-emerald-700 dark:text-emerald-300 hover:underline">
                  Temettü Takvimi →
                </Link>
              )}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODÜL 1: GENEL BAKIŞ & GRAFİK (OVERVIEW) */}
        {/* ========================================================================= */}
        {activeNavTab === "overview" && (
          <div className="space-y-6">
            
            {/* ŞİRKET HEADER & BİST PROFİLİ & BİLANÇO ANALİZİ ÖZETİ */}
            <div className="bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] text-white rounded-3xl p-6 md:p-8 space-y-5 shadow-2xl border border-blue-900/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/20 pb-4">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <StockLogo symbol={symbol} className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/30 shadow-lg shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h1 className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-2xl sm:text-3xl font-normal text-white tracking-tight">{symbol}</span>
                      <span className="text-xs sm:text-sm font-medium text-blue-200">
                        {bilancoSummary
                          ? `${bilancoSummary.latestPeriodShort} Bilanço ve Hisse Analizi`
                          : "Bilanço ve Hisse Analizi Özeti"}
                      </span>
                    </h1>
                    <h2 className="text-xs sm:text-[13px] font-normal text-white mt-1 line-clamp-1 truncate" title={fullName}>{fullName}</h2>
                    <p className="text-[11px] sm:text-xs text-blue-200/80 font-normal mt-0.5">
                      Borsa İstanbul {(sectorMapping as Record<string, string>)[symbol] || companyData?.sector || "Borsa İstanbul"} sektörü yapay zekâ destekli finansal değerlendirmesi
                    </p>
                  </div>
                </div>

                {/* CANLI FİYAT VE GÜNLÜK DEĞİŞİM */}
                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0 w-full sm:w-auto">
                  <div className="text-left sm:text-right">
                    <div className="text-2xl sm:text-3xl font-normal text-white tracking-tight tabular-nums">
                      {stockData?.currentPrice ? `${stockData.currentPrice.toFixed(2)} ₺` : (BIST_REAL_PRICES[symbol]?.current ? `${BIST_REAL_PRICES[symbol].current.toFixed(2)} ₺` : "--- ₺")}
                    </div>
                    <div className={cn(
                      "text-xs font-bold flex items-center sm:justify-end gap-1 mt-0.5 tabular-nums",
                      (stockData?.changePercent || 0) >= 0 ? "text-emerald-300" : "text-rose-300"
                    )}>
                      {(stockData?.changePercent || 0) >= 0 ? "+" : ""}{stockData?.change ? stockData.change.toFixed(2) : "0.00"} ₺ ({(stockData?.changePercent || 0) >= 0 ? "+" : ""}{stockData?.changePercent ? stockData.changePercent.toFixed(2) : "0.00"}%)
                    </div>
                  </div>
                </div>
              </div>

              {/* USD PARA BİRİMİ DÖNÜŞÜM BİLGİLENDİRMESİ */}
              {isUsdFinancials && (
                <div className="bg-blue-900/40 border border-white/20 p-3.5 rounded-2xl flex items-center gap-3 text-xs text-white">
                  <Info className="w-4 h-4 text-white shrink-0" />
                  <p className="leading-relaxed font-normal text-xs sm:text-[13px]">
                    <strong className="text-white">Para Birimi Bilgisi:</strong> Şirket finansal tablolarını <strong>USD ($)</strong> bazında raporlamaktadır. F/K ve PD/DD gibi borsa çarpanlarında güncel döviz kuru ile para birimi dönüşümü uygulanmıştır.
                  </p>
                </div>
              )}

              {/* BİLANÇO VE HİSSE ANALİZİ ÖZET METİNLERİ (YAPAY ZEKÂ DESTEKLİ DEĞERLENDİRME & ŞİRKET PROFİLİ) */}
              <div className="space-y-3 pt-1 text-xs sm:text-[13px] font-normal leading-relaxed text-slate-200">
                <p>
                  <strong className="text-white font-semibold">{fullName} ({symbol})</strong>, Borsa İstanbul bünyesinde{" "}
                  <span className="text-sky-200 font-semibold">{(sectorMapping as Record<string, string>)[symbol] || companyData?.sector || "Borsa İstanbul"}</span> sektöründe işlem görmektedir. Şirket payları son seans itibarıyla{" "}
                  <strong className="text-white">{stockData?.currentPrice ? `${stockData.currentPrice.toFixed(2)} TL` : (BIST_REAL_PRICES[symbol]?.current ? `${BIST_REAL_PRICES[symbol].current.toFixed(2)} TL` : "güncel piyasa fiyatı")}</strong> seviyesinden işlem görmüş olup, çeyreklik bilanço kârlılığı, özsermaye büyümesi ve nakit akım tabloları FinAi algoritmaları tarafından düzenli olarak analiz edilmektedir.
                </p>
                <p>
                  Temel analiz göstergelerinde{" "}
                  {ratiosData?.valuation?.pe?.value && ratiosData.valuation.pe.value > 0 ? `hissenin F/K (Fiyat/Kazanç) oranı ${ratiosData.valuation.pe.value.toFixed(2)} ve ` : ""}
                  {ratiosData?.valuation?.pb?.value && ratiosData.valuation.pb.value > 0 ? `PD/DD (Piyasa Değeri / Defter Değeri) oranı ${ratiosData.valuation.pb.value.toFixed(2)} ` : "değerleme çarpanları "}
                  sektörel ortalamalarla kıyaslanarak hissenin çarpan bazlı iskontosu hesaplanmaktadır.{" "}
                  {isAboutExpanded || !hasMoreSentences ? (
                    <>
                      {displayAboutText}
                      {hasMoreSentences && (
                        <button
                          type="button"
                          onClick={() => setIsAboutExpanded(false)}
                          className="ml-2 font-bold text-white hover:text-sky-200 underline underline-offset-2 transition-colors cursor-pointer inline-flex items-center"
                        >
                          (Daha Az Göster)
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {shortAboutText}
                      <button
                        type="button"
                        onClick={() => setIsAboutExpanded(true)}
                        className="ml-2 font-bold text-white hover:text-sky-200 underline underline-offset-2 transition-colors cursor-pointer inline-flex items-center"
                      >
                        ... Devamını Oku
                      </button>
                    </>
                  )}
                </p>
              </div>

              {/* ABOVE-THE-FOLD SSR SON ÇEYREK BİLANÇO ŞERİDİ (MOBİL LCP OPTİMİZASYONU) */}
              {bilancoSummary && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {bilancoSummary.metrics
                    .filter((m) => m.key === "revenue" || m.key === "netProfit" || m.key === "equity")
                    .slice(0, 3)
                    .map((m) => (
                      <div key={m.key} className="bg-white/5 border border-white/10 rounded-2xl p-3 text-center">
                        <div className="text-sky-100 text-[11px] mb-0.5 leading-tight line-clamp-2" title={`${m.label} (${bilancoSummary.latestPeriodShort})`}>
                          {m.label} ({bilancoSummary.latestPeriodShort})
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-white tabular-nums">
                          {formatCompactTry(m.latest, bilancoSummary.paraBirimi)}
                        </div>
                        {m.yoyChangePct !== null && (
                          <div className={`text-[10px] font-semibold mt-0.5 tabular-nums ${m.yoyChangePct >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                            Yıllık {formatSignedPct(m.yoyChangePct)}
                          </div>
                        )}
                      </div>
                    ))}
                  <Link
                    href={`/varlik/${symbol}/bilanco`}
                    className="bg-blue-600/30 hover:bg-blue-600/50 border border-blue-400/30 rounded-2xl p-3 text-center flex flex-col items-center justify-center transition-colors"
                  >
                    <div className="flex items-center justify-center gap-1 text-blue-200 text-[11px] mb-0.5">
                      <FileText className="w-3.5 h-3.5" />
                      <span>Resmi Mali Tablo</span>
                    </div>
                    <span className="text-xs font-semibold text-white">
                      {bilancoSummary.totalRows} Kalem Bilanço →
                    </span>
                  </Link>
                </div>
              )}

              {/* ŞİRKET KÜNYESİ (LOKASYON, ÇALIŞAN, RESMİ WEB SİTESİ) */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-xs text-white border-t border-white/20 font-normal">
                <div className="flex flex-wrap items-center gap-4 text-white">
                  <span className="flex items-center gap-1.5 text-white">
                    <Globe className="w-3.5 h-3.5 text-white" />
                    {(companyData?.country === "Turkey" ? "Türkiye" : companyData?.country) || "Türkiye"}{companyData?.city ? ` • ${companyData.city === "Istanbul" ? "İstanbul" : companyData.city === "Izmir" ? "İzmir" : companyData.city}` : ""}
                  </span>
                  {companyData?.employees != null && (
                    <span className="flex items-center gap-1.5 text-white">
                      <Users className="w-3.5 h-3.5 text-white" />
                      {companyData.employees.toLocaleString('tr-TR')} Çalışan
                    </span>
                  )}
                </div>

                {companyData?.website && (
                  <a 
                    href={companyData.website.startsWith('http') ? companyData.website : `https://${companyData.website}`}
                    target="_blank" 
                    rel="noreferrer"
                    className="ml-auto flex items-center gap-1.5 text-white hover:text-blue-200 transition-colors font-medium underline underline-offset-4"
                  >
                    <Building2 className="w-3.5 h-3.5 text-white" />
                    Resmi Web Sitesi
                  </a>
                )}
              </div>
            </div>

            {/* GRAFİK VE ÖNEMLİ İSTATİSTİKLER (YAN YANA %50 - %50 DÜZEN) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <div className="w-full h-full">
                <TradingViewSymbolOverview symbol={symbol} fullName={fullName} height={460} className="h-full" />
              </div>
              <div className="w-full h-full">
                <StockKeyStatisticsSection
                  symbol={symbol}
                  ratiosData={ratiosData}
                  stockData={stockData}
                  fundamentalsData={fundamentalsData}
                  loading={ratiosLoading}
                  className="h-full"
                />
              </div>
            </div>

            {/* SSR GÖRÜNÜR SON ÇEYREK BİLANÇO TABLOSU & KOŞULLU ANALİZ (LACİVERT GRADYAN) */}
            <StockBilancoSeoSummary
              summary={bilancoSummary}
              companyName={fullName}
              onOpenFullFinancials={() => handleTabChange("financials")}
            />

            {/* SEKTÖR İÇİ ÇAPRAZ LİNKLEME VE BENZER VARLIKLAR (INTERNAL PAGERANK BOOST) */}
            <RelatedSectorStocks currentSymbol={symbol} maxCount={8} />

            {/* SAYFA EN ALTINDA ORTAK FİNAİ SSS AKORDEONU */}
            {bilancoSummary && bilancoSummary.faqItems.length > 0 && (
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                <FinAiFaqAccordion
                  title={`${symbol} Bilanço Hakkında Sıkça Sorulan Sorular`}
                  items={bilancoSummary.faqItems}
                />
              </div>
            )}

            {isKapRoute && <RelatedSectorStocks currentSymbol={symbol} maxCount={8} variant="navy" />}
            {isKapRoute && (
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                <FinAiFaqAccordion
                  title={`${symbol} KAP Haberleri Hakkında Sıkça Sorulan Sorular`}
                  items={[
                    {
                      question: `${symbol} son dakika KAP haberleri nereden takip edilir?`,
                      answer: `${fullName} (${symbol}) şirketinin Kamuyu Aydınlatma Platformu (KAP) üzerinden yayımladığı tüm resmi özel durum açıklamaları, yeni iş ilişkileri, bilanço ve temettü bildirimleri bu sayfada tarih sırasıyla takip edilebilir.`,
                    },
                    {
                      question: `${symbol} KAP bildirimleri hisse fiyatını nasıl etkiler?`,
                      answer: `${symbol} tarafından açıklanan yeni ihale veya sözleşme anlaşmaları, sermaye artırımı kararları, temettü duyuruları, pay geri alımları ve finansal raporlar yatırımcı beklentilerini doğrudan şekillendirdiği için hisse fiyatında yüksek etki yaratabilir.`,
                    },
                    {
                      question: `${symbol} geçmiş KAP duyuruları ve mali tablolarına ulaşabilir miyim?`,
                      answer: `Evet. Bu sayfada ${symbol} hissesine ait güncel ve arşivlenmiş KAP duyurularını kategoriye göre filtreleyebilir; sol menüden şirketin resmi bilanço, temettü, ortaklık yapısı ve sektör rakipleri sayfalarına tek tıkla geçebilirsiniz.`,
                    },
                  ]}
                />
              </div>
            )}

          </div>
        )}

        {/* ========================================================================= */}
        {/* MODÜL 2: FİNANSAL TABLOLAR (FINANCIALS) */}
        {/* ========================================================================= */}
        {activeNavTab === "financials" && (
          <div className="space-y-6">
            {/* /varlik/[symbol]/bilanco PUBLIC SEO HERO (Tek Görünür H1 + 4 KPI + Özet) */}
            {isBilancoRoute && bilancoSummary && (
              <header className="bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-blue-900/60 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
                  <div className="space-y-1 min-w-0">
                    <div className="text-[11px] font-medium text-blue-200 flex flex-wrap items-center gap-x-2">
                      <span>{bilancoSummary.sektor}</span>
                      <span>•</span>
                      <span>Dönem: {bilancoSummary.periodRange} ({bilancoSummary.totalQuarters} Çeyrek)</span>
                      <span>•</span>
                      <span>Güncelleme: {bilancoSummary.updatedAt}</span>
                    </div>
                    <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
                      {fullName} ({symbol}) {bilancoSummary.latestPeriodLong} Bilanço ve Mali Tablolar
                    </h1>
                  </div>
                  <Link
                    href={`/varlik/${symbol}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white border border-white/15 transition-colors shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Canlı Grafik & Özet</span>
                  </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {bilancoSummary.metrics
                    .filter((m) => m.key === "revenue" || m.key === "netProfit" || m.key === "totalAssets" || m.key === "equity")
                    .slice(0, 4)
                    .map((m) => (
                      <div key={m.key} className="bg-white/5 border border-white/10 rounded-2xl p-3 space-y-0.5">
                        <div className="text-[11px] text-blue-200 truncate">
                          {m.label} ({bilancoSummary.latestPeriodShort})
                        </div>
                        <div className="text-sm sm:text-base font-bold text-white tabular-nums">
                          {formatCompactTry(m.latest, bilancoSummary.paraBirimi)}
                        </div>
                        {m.yoyChangePct !== null && (
                          <div className={`text-[10px] font-semibold tabular-nums ${m.yoyChangePct >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                            Yıllık {formatSignedPct(m.yoyChangePct)}
                          </div>
                        )}
                      </div>
                    ))}
                </div>

                {bilancoSummary.narrativeParagraphs.length > 0 && (
                  <div className="space-y-1.5 text-xs sm:text-[13px] text-slate-200 leading-relaxed">
                    {bilancoSummary.narrativeParagraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                  </div>
                )}
              </header>
            )}

            {/* RESMİ BIST MALİ TABLOLAR (0 DEĞERLERİ DAHİL + SERBEST ÇEYREK SEÇİCİ + TAKVİM GÜDÜMLÜ OTOMATİK SENKRONİZASYON) */}
            <div className="min-h-[760px]">
              <DetailedFinancialStatementsTable
                symbol={symbol}
                companyName={fullName}
                initialDataset={initialBilancoDataset}
              />
            </div>

            {isBilancoRoute && <RelatedSectorStocks currentSymbol={symbol} maxCount={8} variant="navy" />}

            {/* /varlik/[symbol]/bilanco ALT SEO KATMANI: ORTAK FİNAİ SSS AKORDEONU */}
            {isBilancoRoute && bilancoSummary && bilancoSummary.faqItems.length > 0 && (
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                <FinAiFaqAccordion
                  title={`${symbol} Bilanço Sıkça Sorulan Sorular`}
                  items={bilancoSummary.faqItems}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODÜL 3: SEKTÖR & RAKİPLER (SECTOR PEERS & BENCHMARK) */}
        {/* ========================================================================= */}
        {activeNavTab === "ratios" && (
          <div className="space-y-6">
            {isRakiplerRoute && (
              <h1 className="sr-only">
                {fullName} ({symbol}) Sektör Karşılaştırması ve BIST Rakipleri
              </h1>
            )}
            <StockSectorPeersSection symbol={symbol} />
            {isRakiplerRoute && <RelatedSectorStocks currentSymbol={symbol} maxCount={8} variant="navy" />}
            {isRakiplerRoute && (
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                <FinAiFaqAccordion
                  title={`${symbol} Sektör ve Rakip Analizi Hakkında Sıkça Sorulan Sorular`}
                  items={[
                    {
                      question: `${symbol} hangi sektörde yer alıyor ve en yakın rakipleri hangileri?`,
                      answer: `${fullName} (${symbol}) hissesi ile aynı BIST sektöründe işlem gören benzer şirketlerin piyasa değeri, değerleme çarpanları ve finansal performansları bu sayfada yan yana karşılaştırılmaktadır.`,
                    },
                    {
                      question: `${symbol} sektör ortalamasına göre ucuz mu pahalı mı nasıl anlaşılır?`,
                      answer: `Şirketin F/K, PD/DD ve FD/FAVÖK oranlarını yukarıdaki tabloda sektör medyanı ve rakipleriyle kıyaslayarak görece iskontolu veya primli işlem görüp görmediğini analiz edebilirsiniz.`,
                    },
                    {
                      question: `Sektör karşılaştırması yaparken tek başına F/K oranına bakmak yeterli mi?`,
                      answer: `Hayır. F/K oranı tek seferlik kârlardan etkilenebilir; bu nedenle PD/DD, özsermaye kârlılığı (ROE), borçluluk ve satış büyümesi rakiplerle birlikte değerlendirilmelidir.`,
                    },
                  ]}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODÜL 4: TEMETTÜ & KURUMSAL (İŞ YATIRIM RESMİ TEMETTÜ + SERMAYE ARTIRIMI) */}
        {/* ========================================================================= */}
        {activeNavTab === "dividends" && (
          <div className="space-y-6">
            {isTemettuRoute && (
              <h1 className="sr-only">
                {fullName} ({symbol}) Temettü Geçmişi, Sermaye Artırımı ve Bedelsiz Oranları
              </h1>
            )}
            <StockDividendsCapitalSection symbol={symbol} />
            {isTemettuRoute && <RelatedSectorStocks currentSymbol={symbol} maxCount={8} variant="navy" />}
            {isTemettuRoute && (
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                <FinAiFaqAccordion
                  title={`${symbol} Temettü ve Sermaye Artırımı Hakkında Sıkça Sorulan Sorular`}
                  items={[
                    {
                      question: `${symbol} temettü veriyor mu ve temettü tarihleri nasıl takip edilir?`,
                      answer: `${fullName} (${symbol}) şirketinin açıklanan tüm geçmiş ve güncel nakit temettü kararları, hisse başına brüt/net ödeme tutarları ve ödeme tarihleri bu sayfada resmi verilerle listelenmektedir.`,
                    },
                    {
                      question: `${symbol} bedelsiz veya bedelli sermaye artırımı yaptı mı?`,
                      answer: `${symbol} hissesinin geçmiş tüm bedelli ve bedelsiz sermaye artırımı oranları, bölünme tarihleri ve yeni sermaye tutarları yukarıdaki Sermaye Artırımları tablosunda yer almaktadır.`,
                    },
                    {
                      question: `${symbol} temettü alabilmek için hisse ne zaman alınmalı?`,
                      answer: `Borsa İstanbul kurallarına göre bir şirketin nakit temettüsünden yararlanabilmek için, hisse senedini temettü hak kullanım (dağıtım) tarihinden en az 1 iş günü önce portföyünüzde bulundurmanız gerekir.`,
                    },
                  ]}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODÜL 6: ORTAKLIK YAPISI (İŞ YATIRIM RESMİ ORTAKLIK & YABANCI ORANI) */}
        {/* ========================================================================= */}
        {activeNavTab === "ownership" && (
          <div className="space-y-6">
            {isOrtaklikRoute && (
              <h1 className="sr-only">
                {fullName} ({symbol}) Ortaklık Yapısı, Ana Hissedarlar ve Yabancı Oranı
              </h1>
            )}
            <div className="min-h-[720px]">
              <StockOwnershipStructureCard
                symbol={symbol}
                fallbackPaidInCapital={fundamentalsData?.sharesOutstanding ?? null}
              />
            </div>
            {isOrtaklikRoute && <RelatedSectorStocks currentSymbol={symbol} maxCount={8} variant="navy" />}
            {isOrtaklikRoute && (
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                <FinAiFaqAccordion
                  title={`${symbol} Ortaklık Yapısı Hakkında Sıkça Sorulan Sorular`}
                  items={[
                    {
                      question: `${symbol} şirketi kimin ve en büyük ortakları kimlerdir?`,
                      answer: `${fullName} (${symbol}) şirketinin sermayesinde %5 ve üzeri paya sahip resmi ortakları, pay tutarları ve sermaye oranları bu sayfada güncel KAP ve takas verileriyle listelenmektedir.`,
                    },
                    {
                      question: `${symbol} halka açıklık (fiili dolaşım) ve yabancı oranı nedir?`,
                      answer: `${symbol} hissesinin borsada işlem gören fiili dolaşım oranı ile yabancı yatırımcı takas oranı bu sayfadaki Ortaklık Yapısı & Yabancı Oranı kartında düzenli olarak güncellenir.`,
                    },
                    {
                      question: `Ortaklık yapısı ve yabancı oranı hisse analizinde neden önemlidir?`,
                      answer: `Güçlü ana ortak yapısı kurumsal yönetim istikrarını, fiili dolaşım oranı hissenin likidite ve oynaklık karakterini, yabancı oranındaki değişimler ise kurumsal fon ilgisini gösterir.`,
                    },
                  ]}
                />
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODÜL 5: ÖZEL KAP & HABERLER STÜDYOSU (ELEGANT EDİTORYAL TASARIM) */}
        {/* ========================================================================= */}
        {activeNavTab === "news" && (
          <div id="kap" className="space-y-6 scroll-mt-24">
            {isKapRoute && (
              <h1 className="sr-only">
                {fullName} ({symbol}) KAP Haberleri, Resmi Bildirimler ve Şirket Duyuruları
              </h1>
            )}
            
            {/* HABER STÜDYOSU BAŞLIĞI — KURUMSAL LACİVERT GRADYAN & HİSSE LOGOSU */}
            <div className="bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white rounded-3xl px-6 py-6 md:px-8 md:py-7 space-y-5 shadow-xl border border-blue-400/15">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-3.5 min-w-0">
                  <StockLogo
                    symbol={symbol}
                    className="w-12 h-12 rounded-2xl bg-white p-1 border border-white/25 shadow-md shrink-0"
                  />
                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-2xl font-semibold text-white tracking-tight truncate">
                      {symbol} KAP & Haberler
                    </h2>
                    <p className="text-xs text-blue-200/80 font-normal truncate mt-0.5">
                      Kamuoyu Aydınlatma Platformu (KAP) Duyuruları ve Finansal Basın Akışı
                    </p>
                  </div>
                </div>

                {/* Arama Inputu (Şık, minimal cam efekti) */}
                <div className="relative w-full sm:w-64 shrink-0">
                  <Search className="w-3.5 h-3.5 text-blue-200/70 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={newsSearchQuery}
                    onChange={(e) => setNewsSearchQuery(e.target.value)}
                    placeholder="Duyuru veya haber ara..."
                    className="w-full pl-9 pr-8 py-2 bg-white/[0.08] border border-white/15 rounded-xl text-xs text-white placeholder-blue-200/60 focus:outline-none focus:border-white/40 focus:bg-white/[0.12] transition-colors"
                  />
                  {newsSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setNewsSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-200 hover:text-white"
                      aria-label="Aramayı temizle"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* KUTUSUZ ELEGANT FİLTRE SEKMELERİ */}
              <div className="flex items-center gap-6 overflow-x-auto scrollbar-none -mb-1">
                {[
                  { id: "all", label: "Tüm Haberler", count: newsCounts.all },
                  { id: "kap", label: "KAP Bildirimleri", count: newsCounts.kap },
                  { id: "analysis", label: "Bilanço & Finansal Analiz", count: newsCounts.analysis },
                  { id: "other", label: "Genel Haberler", count: newsCounts.other },
                ].map((cat) => {
                  const isActive = newsCategoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setNewsCategoryFilter(cat.id)}
                      className={cn(
                        "relative pb-2.5 text-xs whitespace-nowrap transition-colors flex items-center gap-1.5",
                        isActive
                          ? "text-white font-semibold after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-white"
                          : "text-blue-200/75 hover:text-white font-normal"
                      )}
                    >
                      <span>{cat.label}</span>
                      <span className={cn(
                        "text-[11px] tabular-nums",
                        isActive ? "text-blue-200 font-semibold" : "text-blue-300/60"
                      )}>
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* HABER LİSTESİ — KUTUSUZ, SATIR SATIR EDİTORYAL AKIŞ (CLS=0 sabit minimum yükseklik) */}
            <div className="min-h-[640px]">
            {newsLoading && newsList.length === 0 ? (
              <div className="divide-y divide-slate-200/75">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="py-4 flex items-start gap-3.5 animate-pulse">
                    <div className="w-8 h-8 rounded-xl bg-slate-200/70 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="flex justify-between">
                        <div className="h-3 w-24 bg-slate-200/70 rounded" />
                        <div className="h-3 w-20 bg-slate-200/70 rounded" />
                      </div>
                      <div className="h-4 w-3/4 bg-slate-200/70 rounded" />
                      <div className="h-3 w-full bg-slate-200/60 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredNews.length > 0 ? (
              <div className="divide-y divide-slate-200/80">
                {filteredNews.map((article) => {
                  const rawCat = String(article.kapCategory || article.category || "Haber");
                  const cleanCategory = rawCat.replace(/^KAP\s+Bildirimi\s*[·•:\-–—]\s*/i, "").trim() || "KAP";
                  const isKap = String(article.category || "").includes("KAP") || Boolean(article.kapId);
                  const isAnalysis = rawCat.includes("Analiz") || rawCat.includes("Finans");

                  return (
                    <article
                      key={article.id}
                      onClick={() => setSelectedArticle(article)}
                      className="group cursor-pointer py-4 px-3 -mx-3 rounded-xl hover:bg-slate-100/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <StockLogo
                          symbol={symbol}
                          className="w-8 h-8 rounded-xl shrink-0 border border-slate-200/80 bg-white p-0.5 mt-0.5"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <span className={cn(
                              "text-[11px] font-semibold uppercase tracking-wider",
                              isKap
                                ? "text-[#040989]"
                                : isAnalysis
                                ? "text-emerald-700"
                                : "text-slate-600"
                            )}>
                              {cleanCategory}
                            </span>
                            <span className="text-slate-300 text-[10px]">•</span>
                            <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                              {article.pubDate}
                            </span>
                          </div>

                          <h4 className="font-semibold text-[#0E1E38] group-hover:text-[#040989] text-[14.5px] leading-snug transition-colors">
                            {article.title}
                          </h4>

                          {(() => {
                            const rawSummary = (article.summary || article.content || "").trim();
                            const rawTitle = (article.title || "").trim();
                            if (!rawSummary || rawSummary.toLowerCase() === rawTitle.toLowerCase()) return null;
                            const cleaned = rawSummary.toLowerCase().startsWith(rawTitle.toLowerCase())
                              ? rawSummary.slice(rawTitle.length).replace(/^[\s:–—-]+/, "")
                              : rawSummary;
                            if (!cleaned) return null;
                            return (
                              <p className="text-xs text-slate-500 font-normal line-clamp-1 leading-relaxed">
                                {cleaned}
                              </p>
                            );
                          })()}
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#040989] shrink-0 pl-11 sm:pl-0 group-hover:translate-x-0.5 transition-transform">
                        Detaylı Oku <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center space-y-2">
                <p className="text-[#0E1E38] font-medium text-sm">Arama kriterlerine uygun haber bulunamadı.</p>
                <p className="text-slate-400 text-xs">Filtreleri sıfırlayarak tüm haber akışını görüntüleyebilirsiniz.</p>
                {newsSearchQuery && (
                  <button
                    type="button"
                    onClick={() => { setNewsSearchQuery(""); setNewsCategoryFilter("all"); }}
                    className="mt-3 px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0E1E38] text-xs font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    Filtreleri Temizle
                  </button>
                )}
              </div>
            )}
            </div>

            {isKapRoute && <RelatedSectorStocks currentSymbol={symbol} maxCount={8} variant="navy" />}
            {isKapRoute && (
              <div className="rounded-3xl overflow-hidden border border-slate-200/80 dark:border-slate-800">
                <FinAiFaqAccordion
                  title={`${symbol} KAP Haberleri Hakkında Sıkça Sorulan Sorular`}
                  items={[
                    {
                      question: `${symbol} son dakika KAP haberleri nereden takip edilir?`,
                      answer: `${fullName} (${symbol}) şirketinin Kamuyu Aydınlatma Platformu (KAP) üzerinden yayımladığı tüm resmi özel durum açıklamaları, yeni iş ilişkileri, bilanço ve temettü bildirimleri bu sayfada tarih sırasıyla takip edilebilir.`,
                    },
                    {
                      question: `${symbol} KAP bildirimleri hisse fiyatını nasıl etkiler?`,
                      answer: `${symbol} tarafından açıklanan yeni ihale veya sözleşme anlaşmaları, sermaye artırımı kararları, temettü duyuruları, pay geri alımları ve finansal raporlar yatırımcı beklentilerini doğrudan şekillendirdiği için hisse fiyatında yüksek etki yaratabilir.`,
                    },
                    {
                      question: `${symbol} geçmiş KAP duyuruları ve mali tablolarına ulaşabilir miyim?`,
                      answer: `Evet. Bu sayfada ${symbol} hissesine ait güncel ve arşivlenmiş KAP duyurularını kategoriye göre filtreleyebilir; sol menüden şirketin resmi bilanço, temettü, ortaklık yapısı ve sektör rakipleri sayfalarına tek tıkla geçebilirsiniz.`,
                    },
                  ]}
                />
              </div>
            )}

          </div>
        )}

        

      </main>

      {/* ========================================================================= */}
      {/* EDUCATIONAL RATIO TOOLTIP MODAL */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {selectedRatioTooltip && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              role="dialog"
              aria-modal="true"
              aria-label={`${selectedRatioTooltip.name} Eğitici Analiz ve Metodoloji`}
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 0 }}
              className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-xl w-full shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto"
            >
              <button 
                onClick={() => setSelectedRatioTooltip(null)}
                aria-label="Kapat"
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-2 border-b border-slate-100 pb-3 pr-10">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-normal px-2.5 py-0.5 rounded-md bg-blue-50 text-[#0E1E38] border border-blue-200 uppercase">
                    FinAI Öğretici Analiz
                  </span>
                  <span className="text-xs font-bold text-slate-400">• {symbol}</span>
                </div>

                <h3 className="text-xl font-normal text-[#0E1E38] tracking-tight">
                  {selectedRatioTooltip.name} ({selectedRatioTooltip.formattedValue || "Veri Mevcut Değil"})
                </h3>
              </div>

              <div className="space-y-4 text-xs font-semibold leading-relaxed">
                {selectedRatioTooltip.reason && selectedRatioTooltip.status !== 'available' && (
                  <div className="bg-amber-50/80 border border-amber-200 p-3.5 rounded-2xl space-y-1">
                    <span className="font-normal text-amber-800 block uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                      Veri Durumu: {getRatioStatusBadge(selectedRatioTooltip.status || 'unavailable').label}
                    </span>
                    <p className="text-slate-800 font-medium">{selectedRatioTooltip.reason}</p>
                  </div>
                )}

                <div className="bg-blue-50/70 border border-blue-100 p-3.5 rounded-2xl space-y-1">
                  <span className="font-normal text-[#0E1E38] block uppercase tracking-wider text-[10px]">
                    Bu Oran Neyi Ölçer?
                  </span>
                  <p className="text-slate-800">{selectedRatioTooltip.educationalTooltip?.whatItMeasures || "Oran analizi şirket kârlılığı ve değerlemesini ölçer."}</p>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-100 p-3.5 rounded-2xl space-y-1">
                  <span className="font-normal text-emerald-800 block uppercase tracking-wider text-[10px]">
                    Nasıl Yorumlanır?
                  </span>
                  <p className="text-slate-800">{selectedRatioTooltip.educationalTooltip?.howToInterpret || "Sektör medyanı ile birlikte değerlendirilmelidir."}</p>
                </div>

                <div className="bg-amber-50/70 border border-amber-100 p-3.5 rounded-2xl space-y-1">
                  <span className="font-normal text-amber-800 block uppercase tracking-wider text-[10px]">
                    Sektörel Dikkat Noktaları
                  </span>
                  <p className="text-slate-800">{selectedRatioTooltip.educationalTooltip?.sectorCaution || "Sektör dinamiklerine göre değişkenlik gösterir."}</p>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl space-y-1">
                  <span className="font-normal text-slate-700 block uppercase tracking-wider text-[10px]">
                    FinAI Formülü & Metodoloji
                  </span>
                  <p className="font-mono text-[#0E1E38] text-[11px]">{selectedRatioTooltip.educationalTooltip?.finaiFormula || selectedRatioTooltip.methodology}</p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400">
                  * FinAI analizleri öğretici amaçlıdır; doğrudan yatırım tavsiyesi içermez.
                </span>
                <button 
                  onClick={() => setSelectedRatioTooltip(null)}
                  className="px-5 py-2 rounded-xl bg-[#0E1E38] hover:bg-blue-800 text-white text-xs font-normal transition-all shadow-md"
                >
                  Anladım
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* SADE HABER OKUMA MODALI */}
      <AnimatePresence>
        {selectedArticle && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              role="dialog"
              aria-modal="true"
              aria-label={selectedArticle.title || "KAP ve Piyasa Haberi"}
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 0 }}
              className="bg-white border border-slate-200 rounded-xl p-6 md:p-8 max-w-4xl w-full shadow-2xl space-y-6 relative max-h-[90vh] overflow-y-auto"
            >
              <button 
                onClick={() => setSelectedArticle(null)}
                aria-label="Kapat"
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-all"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-3 border-b border-slate-100 pb-4 pr-10">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#040989]">
                    {String(selectedArticle.kapCategory || selectedArticle.category || "Haber")
                      .replace(/^KAP\s+Bildirimi\s*[·•:\-–—]\s*/i, "")
                      .trim() || "KAP"}
                  </span>
                  <span className="text-slate-300 text-[10px]">•</span>
                  <span className="text-xs font-medium text-slate-400 tabular-nums">{selectedArticle.pubDate}</span>
                </div>

                <div className="flex items-center gap-3">
                  <StockLogo
                    symbol={symbol}
                    className="w-9 h-9 rounded-xl shrink-0 border border-slate-200/80 bg-white p-0.5"
                  />
                  <h3 className="text-lg sm:text-xl font-semibold text-[#0E1E38] tracking-tight leading-snug">
                    {selectedArticle.title}
                  </h3>
                </div>
              </div>

              <div className="space-y-4 text-slate-800 text-sm leading-relaxed">
                {selectedArticle.kapId ? (
                  kapDetailLoading ? (
                    <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
                      <RefreshCw className="w-4 h-4 animate-spin text-[#004BFA]" />
                      <span>Resmi KAP bildirim metni yükleniyor...</span>
                    </div>
                  ) : kapDetailData ? (
                    <div className="space-y-5">
                      {kapDetailData.summaryInfo && (
                        <div className="space-y-1">
                          <span className="text-[11px] font-semibold uppercase text-slate-500">Özet Bilgi</span>
                          <p className="text-sm font-medium text-[#0E1E38] leading-relaxed">
                            {kapDetailData.summaryInfo}
                          </p>
                        </div>
                      )}
                      <KapTablesRenderer tables={kapDetailData.tables} maxInitialRows={20} />
                      {kapDetailData.keyValues && kapDetailData.keyValues.length > 0 && (
                        <dl className="divide-y divide-slate-200/80 text-xs">
                          {kapDetailData.keyValues.slice(0, 14).map((kv: any, idx: number) => (
                            <div key={idx} className="py-2 grid grid-cols-12 gap-2">
                              <dt className="col-span-5 text-slate-500 font-medium">{kv.label}</dt>
                              <dd className="col-span-7 text-[#0E1E38] font-normal">{kv.value}</dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      {kapDetailData.paragraphs && kapDetailData.paragraphs.length > 0 && (
                        <div className="space-y-2 text-xs text-slate-700 font-normal">
                          {kapDetailData.paragraphs.slice(0, 10).map((p: string, idx: number) => (
                            <p key={idx}>{p}</p>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600">{selectedArticle.summary || selectedArticle.content}</p>
                  )
                ) : (
                  selectedArticle.content?.split('\n\n').map((paragraph: string, idx: number) => (
                    <p key={idx} className="font-normal">{paragraph}</p>
                  )) || <p className="font-normal">{selectedArticle.summary}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                {selectedArticle.url ? (
                  <a
                    href={selectedArticle.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-[#004BFA] hover:underline"
                  >
                    Orijinal Kaynağı Aç →
                  </a>
                ) : <span />}
                <button 
                  onClick={() => setSelectedArticle(null)}
                  className="px-6 py-2.5 rounded-xl bg-[#0E1E38] hover:bg-blue-800 text-white text-xs font-normal transition-all shadow-md"
                >
                  Kapat
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
