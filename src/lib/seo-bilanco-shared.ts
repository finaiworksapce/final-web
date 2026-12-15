/**
 * Client-safe (fs/node-free) shared types, formatters, and BIST sector catalog
 * for FinAI SEO / Bilanço components and pages.
 */

export interface BilancoMetricItem {
  key: "revenue" | "grossProfit" | "operatingProfit" | "netProfit" | "totalAssets" | "equity" | "operatingCashFlow";
  label: string;
  code: string;
  values: Array<number | null>;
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
  latestPeriodShort: string;
  latestPeriodLong: string;
  prevYearPeriod: string | null;
  periodRange: string;
  totalQuarters: number;
  totalRows: number;
  recentPeriods: string[];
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

export interface SymbolCalendarAlert {
  earningsDate?: string | null;
  earningsPeriod?: string | null;
  earningsDaysSince?: number | null;
  dividendDate?: string | null;
  dividendAmount?: string | null;
  dividendYield?: number | null;
}

export interface SeoSectorDefinition {
  slug: string;
  name: string;
  displayTitle: string;
  description: string;
}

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
