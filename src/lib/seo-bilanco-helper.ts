import fs from "fs";
import path from "path";
import type { BilancoDataset, BilancoRowTuple } from "@/lib/bilanco-service";
import { SEO_PUBLIC_STOCK_SYMBOLS } from "@/lib/seo-public-stock-symbols";
import { sectorMapping } from "@/data/sectorMapping";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import halkarzSnapshot from "@/lib/halkarz-real-snapshot.json";
import type { SymbolCalendarAlert } from "@/lib/seo-bilanco-shared";
import bundledHubSummary from "@/data/bilanco-hub-summary.json";

export const SEO_STOCK_NAMES: Record<string, string> = {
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
 * En yüksek arama hacmine sahip BIST 100 öncelikli semboller.
 * generateStaticParams() build anında alfabetik yerine bu yüksek hacimli hisseleri önceliklendirir.
 */
export const POPULAR_BIST_SYMBOLS: readonly string[] = [
  "THYAO", "ASELS", "TUPRS", "EREGL", "KCHOL", "SAHOL", "GARAN", "AKBNK", "ISCTR", "YKBNK",
  "BIMAS", "MGROS", "SOKM", "SISE", "FROTO", "TOASO", "TTRAK", "TCELL", "TTKOM", "SASA",
  "HEKTS", "ASTOR", "MIATK", "PGSUS", "TAVHL", "ENKAI", "EKGYO", "HALKB", "VAKBN", "PETKM",
  "KRDMD", "ARCLK", "CCOLA", "AEFES", "ULKER", "DOAS", "OTKAR", "ALARK", "ENJSA", "OYAKC",
  "CIMSA", "KOZAL", "GUBRF", "KONTR", "EUPWR", "GESAN", "CWENE", "SMRTG", "ALFAS", "ODAS",
  "ZOREN", "AKSEN", "AYDEM", "GWIND", "BRSAN", "VESTL", "VESBE", "MAVI", "DOHOL", "ISMEN",
  "TKFEN", "AKSA", "KORDS", "ISGYO", "TRGYO", "OZKGY", "MPARK", "SELEC", "DEVA", "LOGO",
  "REEDR", "TABGD", "CANTE", "AGHOL", "TSKB", "SKBNK", "TURSG", "ANSGR", "AGESA", "ANHYT",
  "AKGRT", "BRISA", "GOODY", "JANTS", "EGEEN", "KCAER", "ISDMR", "BTCIM", "NUHCM", "AKCNS",
  "YATAS", "KLSER", "CVKMD", "SDTTR", "ALTNY", "PASEU", "PATEK", "ENERY", "IZENR", "TATEN"
];

/**
 * Build anında statik üretilecek öncelikli hisse listesi (önce popüler BIST 100, sonra kalanlar).
 */
export function getPriorityStaticStockSymbols(limit: number = 100): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const sym of POPULAR_BIST_SYMBOLS) {
    if (!seen.has(sym)) {
      seen.add(sym);
      ordered.push(sym);
    }
  }
  for (const sym of SEO_PUBLIC_STOCK_SYMBOLS) {
    if (!seen.has(sym)) {
      seen.add(sym);
      ordered.push(sym);
    }
  }
  return ordered.slice(0, limit);
}

/**
 * BIST şirketi olmayan enstrümanlar (Emtia, Döviz, Kripto, BYF/ETF).
 * Bunlara Corporation schema veya "Bilanço Analizi" başlığı basılmaz.
 */
export const NON_CORPORATE_INSTRUMENTS = new Set<string>([
  "ALTIN", "GA", "GRAM-ALTIN", "ALTIN.S1", "GUMUS", "ONS",
  "USDTRY", "EURTRY", "BTC", "ETH",
  "GLDTR", "ZGOLD", "GMSTR", "USDTR", "APBDL", "APX30",
  "OPK30", "OPT25", "OPTGY", "OPTLR", "OPX30",
  "Z30KE", "Z30KP", "ZPBDL", "ZPLIB", "ZPT10", "ZRE20", "ZSR25"
]);

export function isNonCorporateInstrument(symbol: string): boolean {
  return NON_CORPORATE_INSTRUMENTS.has(symbol.toUpperCase().trim());
}

export interface BilancoManifestStock {
  s: string;
  sec: string;
  fg: string;
  q: number;
  rows: number;
  from: string;
  to: string;
  bytes: number;
}

export interface BilancoManifest {
  generatedAt: string;
  source: string;
  periodRange: string;
  stats: {
    totalUniverse: number;
    archivedStocks: number;
    totalQuarters: number;
  };
  stocks: BilancoManifestStock[];
}

export interface BilancoMetricItem {
  key: "revenue" | "grossProfit" | "operatingProfit" | "netProfit" | "totalAssets" | "equity" | "operatingCashFlow";
  label: string;
  code: string;
  values: Array<number | null>; // aligned with recentPeriods
  latest: number | null;
  prevYearSameQuarter: number | null;
  yoyChangePct: number | null;
}

export interface BilancoFaqItem {
  question: string;
  answer: string;
}

export interface BilancoSeoSummary {
  symbol: string;
  grup: string;
  sektor: string;
  paraBirimi: string;
  updatedAt: string;
  latestPeriod: string;
  latestPeriodShort: string; // e.g. "2026/3Ç"
  latestPeriodLong: string;  // e.g. "2026 3. Çeyrek (9 Aylık)"
  prevYearPeriod: string | null;
  periodRange: string;
  totalQuarters: number;
  totalRows: number;
  recentPeriods: string[]; // newest-first, up to 4 quarters
  metrics: BilancoMetricItem[];
  narrativeParagraphs: string[];
  metaTitlePart: string;
  metaDescription: string;
  faqItems: BilancoFaqItem[];
}

export interface BilancoHubRow {
  symbol: string;
  sector: string;
  grup: string;
  latestPeriod: string;
  totalQuarters: number;
  updatedAt: string;
  revenue: number | null;
  revenueLabel: string;
  revenueYoyPct: number | null;
  netProfit: number | null;
  netProfitYoyPct: number | null;
  equity: number | null;
  totalAssets: number | null;
}

export function formatPeriodShort(periodKey: string): string {
  const [yr, m] = periodKey.split("/");
  if (!yr || !m) return periodKey;
  if (m === "3") return `${yr}/1Ç`;
  if (m === "6") return `${yr}/2Ç`;
  if (m === "9") return `${yr}/3Ç`;
  if (m === "12") return `${yr}/4Ç`;
  return periodKey;
}

export function formatPeriodLong(periodKey: string): string {
  const [yr, m] = periodKey.split("/");
  if (!yr || !m) return periodKey;
  if (m === "3") return `${yr} 1. Çeyrek (3 Aylık)`;
  if (m === "6") return `${yr} 2. Çeyrek (6 Aylık)`;
  if (m === "9") return `${yr} 3. Çeyrek (9 Aylık)`;
  if (m === "12") return `${yr} Yıllık (12 Aylık)`;
  return periodKey;
}

export function formatCompactTry(amount: number | null | undefined, currency: string = "TRY"): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) return "—";
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  const unit = currency === "USD" ? "USD" : "TL";

  if (abs >= 1_000_000_000_000) {
    return `${sign}${(abs / 1_000_000_000_000).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Trilyon ${unit}`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Milyar ${unit}`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Milyon ${unit}`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toLocaleString("tr-TR", { maximumFractionDigits: 0 })} Bin ${unit}`;
  }
  return `${sign}${abs.toLocaleString("tr-TR", { maximumFractionDigits: 0 })} ${unit}`;
}

export function formatSignedPct(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  const sign = val > 0 ? "+" : "";
  return `${sign}%${val.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
}

function normalizeCode(code: string): string {
  return (code || "").trim().toUpperCase();
}

function findRow(
  rows: BilancoRowTuple[],
  matcher: (code: string, descTrUpper: string) => boolean
): BilancoRowTuple | null {
  for (const row of rows) {
    const code = normalizeCode(row[0]);
    const descUpper = (row[1] || "").toLocaleUpperCase("tr-TR").trim();
    if (matcher(code, descUpper)) {
      return row;
    }
  }
  return null;
}

function getValueAtPeriod(row: BilancoRowTuple | null, periodIndex: number): number | null {
  if (!row || periodIndex < 0 || periodIndex >= row[3].length) return null;
  const v = row[3][periodIndex];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function calcYoyPct(latest: number | null, prev: number | null): number | null {
  if (latest === null || prev === null || prev === 0) return null;
  // Negatiften pozitife veya pozitiften negatife geçişte yanıltıcı % göstermemek için yalnızca prev > 0 ise hesapla
  if (prev < 0) return null;
  return ((latest - prev) / Math.abs(prev)) * 100;
}

/**
 * Local filesystem öncelikli (build & dev'de 0ms), ardından CDN fallback'li statik bilanço okuyucu.
 */
export async function loadStaticBilancoForSeo(rawSymbol: string): Promise<BilancoDataset | null> {
  const symbol = rawSymbol.toUpperCase().replace(".IS", "").trim();
  if (!/^[A-Z0-9]{2,10}$/.test(symbol)) return null;

  // 1. Local filesystem (Next.js build / Node server / dev)
  try {
    const segments = ["public", "data", "bilanco", `${path.basename(symbol)}.json`];
    const fullPath = path.join(process.cwd(), ...segments);
    if (fs.existsSync(fullPath)) {
      const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8")) as BilancoDataset;
      if (parsed && Array.isArray(parsed.donemler) && parsed.donemler.length > 0 && Array.isArray(parsed.kalemler)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to CDN below
  }

  // 2. Vercel Edge CDN fallback
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.finai.net.tr";
  try {
    const res = await fetch(`${siteUrl}/data/bilanco/${encodeURIComponent(symbol)}.json`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(3500)
    });
    if (res.ok) {
      const parsed = (await res.json()) as BilancoDataset;
      if (parsed && Array.isArray(parsed.donemler) && parsed.donemler.length > 0 && Array.isArray(parsed.kalemler)) {
        return parsed;
      }
    }
  } catch {
    // No archive found
  }

  return null;
}

let _cachedManifest: BilancoManifest | null = null;

export function loadBilancoManifestSync(): BilancoManifest | null {
  if (_cachedManifest) return _cachedManifest;
  try {
    const segments = ["public", "data", "bilanco", "_manifest.json"];
    const fullPath = path.join(process.cwd(), ...segments);
    if (fs.existsSync(fullPath)) {
      const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8")) as BilancoManifest;
      if (parsed && Array.isArray(parsed.stocks)) {
        _cachedManifest = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function loadBilancoManifest(): Promise<BilancoManifest | null> {
  const local = loadBilancoManifestSync();
  if (local) return local;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.finai.net.tr";
  try {
    const res = await fetch(`${siteUrl}/data/bilanco/_manifest.json`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000)
    });
    if (res.ok) {
      const parsed = (await res.json()) as BilancoManifest;
      if (parsed && Array.isArray(parsed.stocks)) {
        _cachedManifest = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Tüm mali tablo gruplarından (XI_29, XI_29K, UFRS_K, UFRS, UFRS_B) ana finansal metrikleri
 * ve SEO / AI-SEO özetini çıkarır.
 */
export function extractBilancoSeoSummary(
  dataset: BilancoDataset,
  companyName: string
): BilancoSeoSummary | null {
  if (!dataset || !dataset.donemler?.length || !dataset.kalemler?.length) return null;

  const symbol = dataset.hisse.toUpperCase();
  const grup = (dataset.grup || "XI_29").toUpperCase();
  const isUfrs = grup.startsWith("UFRS");
  const isInsurance =
    isUfrs &&
    dataset.kalemler.some((r) => (r[1] || "").toLocaleLowerCase("tr-TR").includes("teknik bölüm"));
  const isBankOrFin = isUfrs && !isInsurance;

  const periods = dataset.donemler;
  const latestIdx = periods.length - 1;
  const latestPeriod = periods[latestIdx];
  const [latestYrStr, latestQStr] = latestPeriod.split("/");
  const prevYearPeriodKey = latestYrStr && latestQStr ? `${Number(latestYrStr) - 1}/${latestQStr}` : null;
  const prevYearIdx = prevYearPeriodKey ? periods.indexOf(prevYearPeriodKey) : -1;

  const recentPeriods = periods.slice(-4).reverse();
  const recentIndices = recentPeriods.map((p) => periods.indexOf(p));

  const rows = dataset.kalemler;

  // 1. Toplam Varlıklar / Aktif Toplamı
  const totalAssetsRow =
    findRow(rows, (c) => c === "1BL" || c === "1Z" || c === "A1AK") ||
    findRow(rows, (_, d) => d.startsWith("TOPLAM VARLIKLAR") || d.startsWith("AKTİF TOPLAMI"));

  // 2. Özkaynaklar (UFRS'de 2N başka bir kalemdir, mutlaka 2O kullan)
  const equityRow = isUfrs
    ? findRow(rows, (c) => c === "2O") ||
      findRow(rows, (_, d) => d.includes("ÖZKAYNAKLAR") || d.includes("ÖZSERMAYE TOPLAMI"))
    : findRow(rows, (c, d) => c === "2N" && d.includes("ÖZKAYNAK")) ||
      findRow(rows, (c) => c === "2O") ||
      findRow(rows, (_, d) => d === "ÖZKAYNAKLAR" || d.startsWith("ANA ORTAKLIĞA AİT ÖZKAYNAK"));

  // 3. Üst Satır Gelir (Sanayi: Satış Gelirleri, Banka: Faiz Gelirleri, Sigorta: Teknik Gelir, Faktoring/Kiralama XI_29K: Esas Faaliyet Gelirleri)
  const isFactoringOrLeasing = grup === "XI_29K";
  const revenueRow = isBankOrFin
    ? findRow(rows, (c) => c === "3A") || findRow(rows, (c) => c === "3CE")
    : isInsurance
    ? findRow(rows, (c) => c === "3D") || findRow(rows, (c) => c === "3A")
    : isFactoringOrLeasing
    ? findRow(rows, (c) => c === "A3A") || findRow(rows, (_, d) => d.includes("ESAS FAALİYET GELİRLERİ"))
    : findRow(rows, (c, d) => c === "3C" && d.includes("SATIŞ")) ||
      findRow(rows, (_, d) => d.startsWith("SATIŞ GELİRLERİ") || d.startsWith("HASILAT"));

  const revenueLabel = isBankOrFin
    ? "Faiz Gelirleri"
    : isInsurance
    ? "Teknik Gelir"
    : isFactoringOrLeasing
    ? "Esas Faaliyet Gelirleri"
    : "Satış Gelirleri";

  // 4. Brüt Kâr / Net Faiz Geliri / Genel Teknik Bölüm Dengesi
  const grossProfitRow = isBankOrFin
    ? findRow(rows, (c) => c === "3C")
    : isInsurance
    ? findRow(rows, (c) => c === "3K")
    : findRow(rows, (c) => c === "3D") || findRow(rows, (_, d) => d.startsWith("BRÜT KAR"));

  const grossProfitLabel = isBankOrFin
    ? "Net Faiz Geliri"
    : isInsurance
    ? "Genel Teknik Denge"
    : "Brüt Kâr";

  // 5. Faaliyet Kârı
  const operatingProfitRow = isBankOrFin
    ? findRow(rows, (c) => c === "3CE")
    : findRow(rows, (c) => c === "3DF") ||
      findRow(rows, (c) => c === "3H") ||
      findRow(rows, (_, d) => d.startsWith("FAALİYET KARI"));

  const operatingProfitLabel = isBankOrFin ? "Faaliyet Gelirleri" : "Faaliyet Kârı";

  // 6. Net Dönem Kârı (Ana Ortaklık Payları veya Dönem Karı)
  const netProfitRow =
    findRow(rows, (c) => c === "3Z") ||
    findRow(rows, (c) => c === "3L") ||
    findRow(rows, (_, d) => d.includes("NET DÖNEM KARI") || d.startsWith("DÖNEM KARI (ZARARI)"));

  // 7. İşletme Faaliyetlerinden Nakit Akışı (varsa)
  const ocfRow = findRow(rows, (c) => c === "4C");

  const buildMetric = (
    key: BilancoMetricItem["key"],
    label: string,
    row: BilancoRowTuple | null
  ): BilancoMetricItem | null => {
    if (!row) return null;
    const values = recentIndices.map((idx) => getValueAtPeriod(row, idx));
    const latest = getValueAtPeriod(row, latestIdx);
    const prev = getValueAtPeriod(row, prevYearIdx);
    if (latest === null && values.every((v) => v === null)) return null;
    return {
      key,
      label,
      code: row[0],
      values,
      latest,
      prevYearSameQuarter: prev,
      yoyChangePct: calcYoyPct(latest, prev)
    };
  };

  const metrics = [
    buildMetric("revenue", revenueLabel, revenueRow),
    buildMetric("grossProfit", grossProfitLabel, grossProfitRow),
    buildMetric("operatingProfit", operatingProfitLabel, operatingProfitRow),
    buildMetric("netProfit", "Net Dönem Kârı", netProfitRow),
    buildMetric("totalAssets", isUfrs ? "Aktif Toplamı" : "Toplam Varlıklar", totalAssetsRow),
    buildMetric("equity", "Özkaynaklar", equityRow),
    buildMetric("operatingCashFlow", "İşletme Nakit Akışı", ocfRow)
  ].filter((m): m is BilancoMetricItem => m !== null);

  const byKey = new Map(metrics.map((m) => [m.key, m]));
  const rev = byKey.get("revenue");
  const net = byKey.get("netProfit");
  const eq = byKey.get("equity");
  const assets = byKey.get("totalAssets");

  const latestShort = formatPeriodShort(latestPeriod);
  const latestLong = formatPeriodLong(latestPeriod);
  const currency = dataset.paraBirimi || "TRY";
  const cleanName = companyName !== symbol
    ? companyName.replace(/\s+(A\.Ş\.|A\.O\.|T\.A\.Ş\.|A\.S\.|Anonim Şirketi|Ortaklığı).*$/i, "").trim()
    : symbol;

  // Koşullu, veriye dayalı benzersiz Türkçe bilanço özeti (Thin content önler, GEO / AI-SEO güçlendirir)
  const narrativeParagraphs: string[] = [];

  const sentenceParts: string[] = [];
  if (rev?.latest !== null && rev?.latest !== undefined) {
    let revText = `${companyName} (${symbol}), ${latestLong} finansal sonuçlarına göre ${formatCompactTry(rev.latest, currency)} ${rev.label.toLocaleLowerCase("tr-TR")}`;
    if (rev.yoyChangePct !== null) {
      revText += rev.yoyChangePct >= 0
        ? ` (geçen yılın aynı dönemine göre %${rev.yoyChangePct.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} artış)`
        : ` (geçen yılın aynı dönemine göre %${Math.abs(rev.yoyChangePct).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} azalış)`;
    }
    sentenceParts.push(revText + " elde etti.");
  }

  if (net?.latest !== null && net?.latest !== undefined) {
    const netAbs = formatCompactTry(Math.abs(net.latest), currency);
    if (net.latest > 0) {
      let netText = `Şirketin ${latestShort} dönemi net dönem kârı ${netAbs} olarak gerçekleşti`;
      if (net.yoyChangePct !== null) {
        netText += net.yoyChangePct >= 0
          ? ` ve yıllık bazda %${net.yoyChangePct.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} büyüme kaydetti.`
          : ` ve yıllık bazda %${Math.abs(net.yoyChangePct).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} geriledi.`;
      } else if (net.prevYearSameQuarter !== null && net.prevYearSameQuarter < 0) {
        netText += ` (geçen yılın aynı döneminde ${formatCompactTry(Math.abs(net.prevYearSameQuarter), currency)} zarar açıklayan şirket kâra geçti).`;
      } else {
        netText += ".";
      }
      sentenceParts.push(netText);
    } else if (net.latest < 0) {
      sentenceParts.push(`Şirket ${latestShort} döneminde ${netAbs} net dönem zararı bildirdi.`);
    }
  }

  if (sentenceParts.length > 0) {
    narrativeParagraphs.push(sentenceParts.join(" "));
  }

  if (assets?.latest !== null && assets?.latest !== undefined && eq?.latest !== null && eq?.latest !== undefined) {
    const eqRatio = assets.latest > 0 ? (eq.latest / assets.latest) * 100 : null;
    let bsText = `Bilanço tarafında ${symbol} toplam varlıkları ${formatCompactTry(assets.latest, currency)}, özkaynakları ise ${formatCompactTry(eq.latest, currency)} seviyesindedir.`;
    if (eqRatio !== null && Number.isFinite(eqRatio)) {
      bsText += ` Özkaynakların aktif toplamına oranı %${eqRatio.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} olarak hesaplanmaktadır.`;
    }
    bsText += ` FinAi arşivinde ${symbol} için ${periods[0]} – ${latestPeriod} arasında toplam ${periods.length} çeyrek ve ${rows.length} mali tablo kalemi sunulmaktadır.`;
    narrativeParagraphs.push(bsText);
  }

  // Dinamik Meta Title & Meta Description (Rakam ve dönem odaklı)
  const shortBrandName = cleanName.length > 22 ? cleanName.split(" ").slice(0, 2).join(" ") : cleanName;
  const metaTitlePart =
    shortBrandName && shortBrandName !== symbol
      ? `${symbol} Hisse Fiyatı & ${latestShort} Bilanço | ${shortBrandName}`
      : `${symbol} Hisse Fiyatı & ${latestShort} Bilanço Analizi`;

  const descMetrics: string[] = [];
  if (rev?.latest != null) descMetrics.push(`${formatCompactTry(rev.latest, currency)} ${rev.label.toLocaleLowerCase("tr-TR")}`);
  if (net?.latest != null) {
    descMetrics.push(
      net.latest >= 0
        ? `${formatCompactTry(net.latest, currency)} net kâr`
        : `${formatCompactTry(Math.abs(net.latest), currency)} net zarar`
    );
  }
  if (eq?.latest != null) descMetrics.push(`${formatCompactTry(eq.latest, currency)} özkaynak`);

  const metaDescription =
    descMetrics.length > 0
      ? `${cleanName} (${symbol}) ${latestShort} bilançosu: ${descMetrics.join(", ")}. ${periods[0]}-${latestPeriod} arası tüm mali tablolar, canlı grafik ve rasyolar FinAi'da.`
      : `${companyName} (${symbol}) ${latestShort} güncel bilanço, gelir tablosu, nakit akışı ve canlı hisse grafiği FinAi'da.`;

  // Görünür SSS + Schema için gerçek verili sorular
  const faqItems: BilancoFaqItem[] = [];
  if (net?.latest != null || rev?.latest != null) {
    const answerParts: string[] = [];
    if (rev?.latest != null) {
      answerParts.push(`${formatCompactTry(rev.latest, currency)} ${rev.label.toLocaleLowerCase("tr-TR")}`);
    }
    if (net?.latest != null) {
      answerParts.push(
        net.latest >= 0
          ? `${formatCompactTry(net.latest, currency)} net dönem kârı`
          : `${formatCompactTry(Math.abs(net.latest), currency)} net dönem zararı`
      );
    }
    faqItems.push({
      question: `${symbol} ${latestLong} bilançosunda ne kadar kâr açıkladı?`,
      answer: `${companyName} (${symbol}), ${latestLong} döneminde ${answerParts.join(" ve ")} açıkladı.${net?.yoyChangePct != null ? ` Net kâr geçen yılın aynı dönemine göre ${formatSignedPct(net.yoyChangePct)} değişim gösterdi.` : ""}`
    });
  }

  if (assets?.latest != null && eq?.latest != null) {
    faqItems.push({
      question: `${symbol} toplam varlıkları ve özkaynakları ne kadar?`,
      answer: `${latestShort} bilançosuna göre ${companyName} (${symbol}) toplam varlıkları ${formatCompactTry(assets.latest, currency)}, toplam özkaynakları ise ${formatCompactTry(eq.latest, currency)} düzeyindedir.`
    });
  }

  faqItems.push({
    question: `${symbol} geçmiş yıllara ait tüm bilanço ve mali tablolarına nasıl bakılır?`,
    answer: `FinAi üzerinde ${symbol} hissesinin ${periods[0]} ile ${latestPeriod} dönemleri arasındaki ${periods.length} çeyreklik bilanço, gelir tablosu ve nakit akış tablosu (${rows.length} resmi kalem) ücretsiz olarak incelenebilir ve CSV formatında indirilebilir.`
  });

  return {
    symbol,
    grup,
    sektor: dataset.sektor || (sectorMapping as Record<string, string>)[symbol] || "Borsa İstanbul",
    paraBirimi: currency,
    updatedAt: dataset.guncelleme || new Date().toISOString().slice(0, 10),
    latestPeriod,
    latestPeriodShort: latestShort,
    latestPeriodLong: latestLong,
    prevYearPeriod: prevYearIdx >= 0 ? prevYearPeriodKey : null,
    periodRange: `${periods[0]} - ${latestPeriod}`,
    totalQuarters: periods.length,
    totalRows: rows.length,
    recentPeriods,
    metrics,
    narrativeParagraphs,
    metaTitlePart,
    metaDescription,
    faqItems
  };
}

let _cachedHubRows: BilancoHubRow[] | null = null;
const RUNTIME_HUB_ROW_OVERRIDES = new Map<string, BilancoHubRow>();

function datasetToHubRow(dataset: BilancoDataset, sym: string): BilancoHubRow | null {
  const summary = extractBilancoSeoSummary(dataset, sym);
  if (!summary) return null;

  const byKey = new Map(summary.metrics.map((m) => [m.key, m]));
  const rev = byKey.get("revenue");
  const net = byKey.get("netProfit");
  const eq = byKey.get("equity");
  const assets = byKey.get("totalAssets");

  return {
    symbol: sym,
    sector: summary.sektor,
    grup: summary.grup,
    latestPeriod: summary.latestPeriod,
    totalQuarters: summary.totalQuarters,
    updatedAt: summary.updatedAt,
    revenue: rev?.latest ?? null,
    revenueLabel: rev?.label || "Satış Gelirleri",
    revenueYoyPct: rev?.yoyChangePct ?? null,
    netProfit: net?.latest ?? null,
    netProfitYoyPct: net?.yoyChangePct ?? null,
    equity: eq?.latest ?? null,
    totalAssets: assets?.latest ?? null,
  };
}

function applyRuntimeOverrides(baseRows: BilancoHubRow[]): BilancoHubRow[] {
  if (RUNTIME_HUB_ROW_OVERRIDES.size === 0) return baseRows;
  const map = new Map(baseRows.map((r) => [r.symbol, r]));
  for (const [sym, row] of RUNTIME_HUB_ROW_OVERRIDES.entries()) {
    map.set(sym, row);
  }
  return Array.from(map.values());
}

/**
 * /varlik, /haberler/bilanco ve /varlik/sektor/[slug] sayfaları için tüm arşivlenmiş
 * BIST hisselerinin son dönem bilanço özet satırlarını üretir.
 *
 * 3 Katmanlı Güvenilir Yükleme (Vercel serverless'ta asla boş dönmez):
 * 1. Local FS (dev / build): public/data/bilanco/hub-summary.json veya tekil JSON'lar
 * 2. Vercel Edge CDN: /data/bilanco/hub-summary.json (tek HTTP isteği, 30 dk revalidate)
 * 3. Bundle Fallback: src/data/bilanco-hub-summary.json (0ms, %100 garantili 626+ şirket)
 * + Üzerine cron'un yakaladığı canlı bilanço güncellemeleri anında uygulanır.
 */
export async function loadAllBilancoHubRows(): Promise<BilancoHubRow[]> {
  if (_cachedHubRows && _cachedHubRows.length > 0) {
    return applyRuntimeOverrides(_cachedHubRows);
  }

  // 1a. Local FS hızlı yol: önceden derlenmiş hub-summary.json
  try {
    const summaryPath = path.join(process.cwd(), "public", "data", "bilanco", "hub-summary.json");
    if (fs.existsSync(summaryPath)) {
      const parsed = JSON.parse(fs.readFileSync(summaryPath, "utf8")) as { rows?: BilancoHubRow[] };
      if (Array.isArray(parsed?.rows) && parsed.rows.length > 0) {
        _cachedHubRows = parsed.rows;
        return applyRuntimeOverrides(_cachedHubRows);
      }
    }
  } catch {
    // Tekil dosyalara veya CDN/bundle'a düş
  }

  // 1b. Local FS tekil JSON taraması (dev/build sırasında hub-summary yoksa)
  try {
    const manifest = await loadBilancoManifest();
    const symbols = manifest
      ? manifest.stocks.map((s) => s.s)
      : SEO_PUBLIC_STOCK_SYMBOLS.filter((s) => !isNonCorporateInstrument(s));

    const results: BilancoHubRow[] = [];
    for (const sym of symbols) {
      try {
        const segments = ["public", "data", "bilanco", `${path.basename(sym)}.json`];
        const fullPath = path.join(process.cwd(), ...segments);
        if (!fs.existsSync(fullPath)) continue;
        const dataset = JSON.parse(fs.readFileSync(fullPath, "utf8")) as BilancoDataset;
        const row = datasetToHubRow(dataset, sym);
        if (row) results.push(row);
      } catch {
        // skip corrupted entry
      }
    }

    if (results.length > 0) {
      _cachedHubRows = results;
      return applyRuntimeOverrides(_cachedHubRows);
    }
  } catch {
    // Fallback to CDN / bundle below
  }

  // 2. Vercel Edge CDN tek istek fallback (public/data/bilanco/hub-summary.json)
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.finai.net.tr";
  try {
    const res = await fetch(`${siteUrl}/data/bilanco/hub-summary.json`, {
      next: { revalidate: 1800 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const parsed = (await res.json()) as { rows?: BilancoHubRow[] };
      if (Array.isArray(parsed?.rows) && parsed.rows.length > 0) {
        _cachedHubRows = parsed.rows;
        return applyRuntimeOverrides(_cachedHubRows);
      }
    }
  } catch {
    // Fallback to bundled JSON below
  }

  // 3. Bundle Fallback (Next.js server bundle içine gömülü 626+ şirket — asla 0 dönmez)
  const bundledRows = Array.isArray((bundledHubSummary as { rows?: BilancoHubRow[] })?.rows)
    ? ((bundledHubSummary as { rows: BilancoHubRow[] }).rows)
    : [];

  if (bundledRows.length > 0) {
    _cachedHubRows = bundledRows;
    return applyRuntimeOverrides(_cachedHubRows);
  }

  return [];
}

export interface SeoSectorDefinition {
  slug: string;
  name: string;
  displayTitle: string;
  description: string;
}

/**
 * BIST'te yeterli derinliğe sahip 22 ana Türkçe sektör sayfası.
 * 1-2 hisseli gürültülü/İngilizce etiketler yerine yüksek değerli sektör kümeleri seçilmiştir.
 */
export const SEO_SECTOR_DEFINITIONS: readonly SeoSectorDefinition[] = [
  { slug: "banka", name: "Banka", displayTitle: "Bankacılık Sektörü Hisseleri ve Bilançoları", description: "Borsa İstanbul bankacılık sektörü şirketlerinin son çeyrek faiz gelirleri, net dönem kârları, aktif büyüklükleri ve özkaynak karşılaştırmaları." },
  { slug: "holding", name: "Holding", displayTitle: "Holding Hisseleri ve Bilançoları", description: "BIST holding şirketlerinin son çeyrek satış gelirleri, konsolide net kârları ve özkaynak büyüklükleri karşılaştırmalı bilanço tablosu." },
  { slug: "elektrik", name: "Elektrik", displayTitle: "Enerji ve Elektrik Sektörü Hisseleri Bilançoları", description: "Borsa İstanbul elektrik ve enerji şirketlerinin güncel bilanço verileri, gelir büyümesi, net dönem kârı ve özkaynak analizi." },
  { slug: "sinai", name: "Sınai", displayTitle: "Sınai (Sanayi) Sektörü Hisseleri ve Bilançoları", description: "BIST sınai endeksi üretim ve sanayi şirketlerinin son çeyrek ciro, kârlılık ve özkaynak verileri tek tabloda." },
  { slug: "bilisim", name: "Bilişim", displayTitle: "Bilişim ve Yazılım Hisseleri Bilançoları", description: "Borsa İstanbul bilişim ve yazılım şirketlerinin son dönem satış gelirleri, yıllık büyüme oranları ve net kâr sonuçları." },
  { slug: "teknoloji", name: "Teknoloji", displayTitle: "Teknoloji ve Savunma Hisseleri Bilançoları", description: "BIST teknoloji şirketlerinin güncel bilanço, gelir tablosu, net dönem kârı ve özkaynak performansları." },
  { slug: "gayrimenkul-yatirim-ortakligi", name: "Gayrimenkul Yatırım Ortaklığı", displayTitle: "GYO Hisseleri ve Bilançoları", description: "Borsa İstanbul Gayrimenkul Yatırım Ortaklığı (GYO) şirketlerinin aktif toplamı, özkaynak ve dönem kârı karşılaştırması." },
  { slug: "gida", name: "Gıda", displayTitle: "Gıda ve İçecek Sektörü Hisseleri Bilançoları", description: "BIST gıda ve içecek şirketlerinin son çeyrek satış büyümesi, net dönem kârı ve bilanço verileri." },
  { slug: "metal-ana", name: "Metal Ana", displayTitle: "Metal Ana Sanayi (Demir-Çelik) Hisseleri Bilançoları", description: "Borsa İstanbul demir-çelik ve metal ana sanayi şirketlerinin güncel bilanço, ciro ve net kâr sonuçları." },
  { slug: "ticaret", name: "Ticaret", displayTitle: "Perakende ve Ticaret Hisseleri Bilançoları", description: "BIST perakende ve ticaret şirketlerinin son çeyrek satış gelirleri, kâr marjları ve özkaynak verileri." },
  { slug: "ulastirma", name: "Ulaştırma", displayTitle: "Ulaştırma ve Havacılık Hisseleri Bilançoları", description: "Borsa İstanbul havacılık, lojistik ve ulaştırma şirketlerinin güncel bilanço ve kârlılık karşılaştırması." },
  { slug: "finans", name: "Finans", displayTitle: "Finans ve Sigorta Sektörü Hisseleri Bilançoları", description: "BIST finans, sigorta ve faktoring şirketlerinin son dönem kâr, aktif toplamı ve özkaynak verileri." },
  { slug: "araci-kurum-ve-finans", name: "Aracı Kurum ve Finans", displayTitle: "Aracı Kurum ve Yatırım Ortaklığı Bilançoları", description: "Borsa İstanbul aracı kurum ve yatırım ortaklıklarının son çeyrek gelir, net kâr ve özkaynak tabloları." },
  { slug: "tekstil", name: "Tekstil", displayTitle: "Tekstil ve Giyim Sektörü Hisseleri Bilançoları", description: "BIST tekstil ve hazır giyim şirketlerinin son dönem ciro, net kâr ve bilanço büyüklükleri." },
  { slug: "hizmetler", name: "Hizmetler", displayTitle: "Hizmetler Sektörü Hisseleri ve Bilançoları", description: "Borsa İstanbul hizmetler sektörü şirketlerinin güncel bilanço sonuçları ve finansal karşılaştırmaları." },
  { slug: "insaat", name: "İnşaat", displayTitle: "İnşaat ve Taahhüt Sektörü Hisseleri Bilançoları", description: "BIST inşaat ve taahhüt şirketlerinin son çeyrek hasılat, net kâr ve özkaynak verileri." },
  { slug: "turizm", name: "Turizm", displayTitle: "Turizm Sektörü Hisseleri ve Bilançoları", description: "Borsa İstanbul turizm ve konaklama şirketlerinin dönemlik bilanço ve kârlılık sonuçları." },
  { slug: "madencilik", name: "Madencilik", displayTitle: "Madencilik Sektörü Hisseleri ve Bilançoları", description: "BIST madencilik şirketlerinin güncel satış, net kâr ve özkaynak bilanço verileri." },
  { slug: "tas-toprak-cimento", name: "Taş, Toprak, Çimento", displayTitle: "Çimento ve Taş Toprak Hisseleri Bilançoları", description: "Borsa İstanbul çimento ve taş-toprak şirketlerinin son çeyrek bilanço ve kârlılık karşılaştırmaları." },
  { slug: "gayrimenkul", name: "Gayrimenkul", displayTitle: "Gayrimenkul Geliştirme Hisseleri Bilançoları", description: "BIST gayrimenkul geliştirme şirketlerinin güncel bilanço, aktif ve özkaynak tabloları." },
  { slug: "iletisim", name: "İletişim", displayTitle: "İletişim ve Telekomünikasyon Hisseleri Bilançoları", description: "Borsa İstanbul iletişim ve telekomünikasyon şirketlerinin son çeyrek gelir, net kâr ve özkaynak sonuçları." },
  { slug: "spor", name: "Spor", displayTitle: "Spor Kulüpleri Hisseleri ve Bilançoları", description: "Borsa İstanbul spor kulübü şirketlerinin güncel bilanço, gelir tablosu ve özkaynak verileri." },
];

const SECTOR_BY_SLUG = new Map<string, SeoSectorDefinition>(
  SEO_SECTOR_DEFINITIONS.map((s) => [s.slug, s])
);

const SECTOR_BY_NAME = new Map<string, SeoSectorDefinition>(
  SEO_SECTOR_DEFINITIONS.map((s) => [s.name.toLocaleLowerCase("tr-TR"), s])
);

export function getSectorDefinitionBySlug(slug: string): SeoSectorDefinition | null {
  return SECTOR_BY_SLUG.get((slug || "").toLowerCase().trim()) || null;
}

export function getSectorDefinitionByName(sectorName: string): SeoSectorDefinition | null {
  return SECTOR_BY_NAME.get((sectorName || "").toLocaleLowerCase("tr-TR").trim()) || null;
}

export async function loadSectorBilancoData(slug: string) {
  const def = getSectorDefinitionBySlug(slug);
  if (!def) return null;

  const allRows = await loadAllBilancoHubRows();
  const rows = allRows
    .filter((r) => r.sector.toLocaleLowerCase("tr-TR") === def.name.toLocaleLowerCase("tr-TR"))
    .sort((a, b) => (b.netProfit ?? Number.NEGATIVE_INFINITY) - (a.netProfit ?? Number.NEGATIVE_INFINITY));

  const profitableCount = rows.filter((r) => r.netProfit !== null && r.netProfit > 0).length;
  const totalNetProfit = rows.reduce((acc, r) => acc + (r.netProfit ?? 0), 0);
  const totalRevenue = rows.reduce((acc, r) => acc + (r.revenue ?? 0), 0);
  const totalEquity = rows.reduce((acc, r) => acc + (r.equity ?? 0), 0);
  const growthSamples = rows
    .map((r) => r.revenueYoyPct)
    .filter((v): v is number => v !== null && Number.isFinite(v) && Math.abs(v) < 1000);
  const avgRevenueGrowthPct =
    growthSamples.length > 0
      ? growthSamples.reduce((a, b) => a + b, 0) / growthSamples.length
      : null;

  return {
    sector: def,
    rows,
    stats: {
      companyCount: rows.length,
      profitableCount,
      totalNetProfit,
      totalRevenue,
      totalEquity,
      avgRevenueGrowthPct,
      latestPeriod: rows[0]?.latestPeriod || "2026/9",
      updatedAt: rows[0]?.updatedAt || "2026-12-03",
    },
  };
}

// Canlı cron güncellemelerinde sembol bazlı taze lastModified kaydı (runtime bellek)
const RUNTIME_FRESHNESS_MAP = new Map<string, string>();

export function recordSymbolBilancoRefresh(
  symbol: string,
  isoTimestamp?: string,
  updatedDataset?: BilancoDataset
): void {
  const clean = symbol.toUpperCase().replace(".IS", "").trim();
  if (!clean) return;
  RUNTIME_FRESHNESS_MAP.set(clean, isoTimestamp || new Date().toISOString());
  if (updatedDataset) {
    const freshRow = datasetToHubRow(updatedDataset, clean);
    if (freshRow) {
      RUNTIME_HUB_ROW_OVERRIDES.set(clean, freshRow);
    }
  }
  // Hub önbelleğini temizle ki yeni değerler bir sonraki ISR'da yansısın
  _cachedHubRows = null;
}

export function getSymbolBilancoLastModified(symbol: string, fallback: Date): Date {
  const hit = RUNTIME_FRESHNESS_MAP.get(symbol.toUpperCase().trim());
  if (hit) {
    const parsed = new Date(hit);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return fallback;
}

function parseTrDateMs(trDate?: string | null): number | null {
  if (!trDate || !trDate.includes(".")) return null;
  const parts = trDate.trim().split(".");
  if (parts.length !== 3) return null;
  const d = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const y = parseInt(parts[2], 10);
  if (!d || !m || !y) return null;
  const ts = Date.UTC(y, m - 1, d);
  return Number.isFinite(ts) ? ts : null;
}

/**
 * W7: Hisse ve bilanço sayfaları için koşullu Yaklaşan Bilanço / Temettü Tarihi şeridi verisi.
 * Yalnızca takvimde aktif kaydı bulunan hisseler için dolu döner (yoksa null).
 */
export async function getSymbolCalendarAlerts(rawSymbol: string): Promise<SymbolCalendarAlert | null> {
  const symbol = rawSymbol.toUpperCase().replace(".IS", "").trim();
  if (!symbol || isNonCorporateInstrument(symbol)) return null;

  let earningsDate: string | null = null;
  let earningsPeriod: string | null = null;
  let earningsDaysSince: number | null = null;

  try {
    const feed = await getScheduledEarningsFeed(false);
    const matches = feed
      .filter((e) => e.symbol === symbol && e.daysSinceRelease >= -90 && e.daysSinceRelease <= 14)
      .sort((a, b) => Math.abs(a.daysSinceRelease) - Math.abs(b.daysSinceRelease));
    if (matches.length > 0) {
      earningsDate = matches[0].earningsDate;
      earningsPeriod = matches[0].period || null;
      earningsDaysSince = matches[0].daysSinceRelease;
    }
  } catch {
    // ignore
  }

  let dividendDate: string | null = null;
  let dividendAmount: string | null = null;
  let dividendYield: number | null = null;

  try {
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const rawDivs = (halkarzSnapshot as { rawDividends?: any[] })?.rawDividends || [];
    const matchingDivs = rawDivs
      .filter((d) => String(d?.t_bistkod || "").toUpperCase().trim() === symbol)
      .map((d) => ({
        date: String(d.t_tarih || "").trim(),
        ts: parseTrDateMs(d.t_tarih),
        net: d.t_temt_net ? `${String(d.t_temt_net).trim()} TL` : null,
        yieldNum: d.t_yuzde ? parseFloat(String(d.t_yuzde).replace(",", ".")) : null,
      }))
      .filter((d) => d.ts !== null && d.ts >= todayUtc - 14 * 24 * 60 * 60 * 1000)
      .sort((a, b) => (a.ts ?? 0) - (b.ts ?? 0));

    if (matchingDivs.length > 0) {
      dividendDate = matchingDivs[0].date;
      dividendAmount = matchingDivs[0].net;
      dividendYield =
        matchingDivs[0].yieldNum !== null && Number.isFinite(matchingDivs[0].yieldNum)
          ? matchingDivs[0].yieldNum
          : null;
    }
  } catch {
    // ignore
  }

  if (!earningsDate && !dividendDate) return null;

  return {
    earningsDate,
    earningsPeriod,
    earningsDaysSince,
    dividendDate,
    dividendAmount,
    dividendYield,
  };
}

