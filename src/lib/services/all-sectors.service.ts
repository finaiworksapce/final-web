/**
 * FinAI All-Sectors Intelligence Service (22 BIST Sectors)
 *
 * Combines:
 * 1. Single-batch live TradingView Turkey Screener scan (all ~620 BIST stocks: price, 1D/1W/1M/3M/YTD/1Y returns, volume, mcap, volatility, multiples, margins, dividend yield)
 * 2. Official BIST 2020-2026 Bilanço Hub Summary (src/data/bilanco-hub-summary.json) for earnings season completion, YoY growth & profitability breadth
 * 3. Local İş Yatırım Kurumsal archive (public/data/kurumsal/*.json) for foreign ownership ratios (Yabancı Oranı) & official dividend payers
 */

import fs from "fs";
import path from "path";
import {
  CANONICAL_SECTORS,
  getCanonicalSector,
  isEtfOrCertificate
} from "@/lib/canonical-sectors";
import bundledHubSummary from "@/data/bilanco-hub-summary.json";

export interface SectorLeaderStock {
  symbol: string;
  name: string;
  price: number | null;
  change1D: number | null;
  marketCap: number | null;
  volumeTL: number | null;
}

export interface SectorAggregateItem {
  slug: string;
  name: string;
  description: string;
  stockCount: number;
  totalMarketCap: number;
  marketCapSharePct: number;
  totalVolumeTL: number;
  volumeSharePct: number;
  advancingCount: number;
  decliningCount: number;
  unchangedCount: number;
  change1D: number | null;
  perf1W: number | null;
  perf1M: number | null;
  perf3M: number | null;
  perfYTD: number | null;
  perf1Y: number | null;
  avgPE: number | null;
  avgPB: number | null;
  avgEvEbitda: number | null;
  avgGrossMargin: number | null;
  avgOperatingMargin: number | null;
  avgNetMargin: number | null;
  avgROE: number | null;
  avgCurrentRatio: number | null;
  avgNetDebtToEbitda: number | null;
  avgRevenueGrowth: number | null;
  avgNetIncomeGrowth: number | null;
  avgDividendYield: number | null;
  dividendPayerCount: number;
  avgForeignRatio: number | null;
  foreignSampleCount: number;
  avgVolatility: number | null;
  profitableCount: number;
  profitEvaluatedCount: number;
  profitablePct: number | null;
  reportedLatestCount: number;
  bilancoTotalCount: number;
  reportedLatestPct: number | null;
  topStocks: SectorLeaderStock[];
  topGainer: SectorLeaderStock | null;
  topLoser: SectorLeaderStock | null;
}

export interface SectorDetailStockItem {
  symbol: string;
  name: string;
  price: number | null;
  change1D: number | null;
  perf1W: number | null;
  perf1M: number | null;
  perf3M: number | null;
  perfYTD: number | null;
  perf1Y: number | null;
  volumeTL: number | null;
  marketCap: number | null;
  pe: number | null;
  pb: number | null;
  evEbitda: number | null;
  roe: number | null;
  netMargin: number | null;
  currentRatio: number | null;
  netDebtToEbitda: number | null;
  dividendYield: number | null;
  foreignRatio: number | null;
  revenueGrowth: number | null;
  netIncomeGrowth: number | null;
  netProfit: number | null;
  revenue: number | null;
  equity: number | null;
  latestPeriod: string | null;
}

export interface SectorDetailResponse {
  fetchedAt: string;
  latestBilancoPeriod: string;
  sector: SectorAggregateItem;
  bistAvgPE: number | null;
  bistAvgPB: number | null;
  totalBistMarketCap: number;
  stocks: SectorDetailStockItem[];
}

export interface AllSectorsResponse {
  fetchedAt: string;
  latestBilancoPeriod: string;
  totalSectors: number;
  totalStocks: number;
  totalBistMarketCap: number;
  totalBistVolumeTL: number;
  bistAvgPE: number | null;
  bistAvgPB: number | null;
  sectors: SectorAggregateItem[];
}

const TV_ALL_BIST_COLUMNS = [
  "name", // 0
  "description", // 1
  "close", // 2
  "change", // 3 (1D %)
  "Perf.W", // 4 (1W %)
  "Perf.1M", // 5 (1M %)
  "Perf.3M", // 6 (3M %)
  "Perf.YTD", // 7 (YTD %)
  "Perf.Y", // 8 (1Y %)
  "Value.Traded", // 9 (Daily TL volume)
  "market_cap_basic", // 10
  "price_earnings_ttm", // 11
  "price_book_fq", // 12
  "enterprise_value_ebitda_ttm", // 13
  "gross_margin_ttm", // 14
  "operating_margin_ttm", // 15
  "net_margin_ttm", // 16
  "return_on_equity", // 17
  "net_debt_to_ebitda_fq", // 18
  "current_ratio_fq", // 19
  "dividends_yield_current", // 20
  "total_revenue_yoy_growth_ttm", // 21
  "net_income_yoy_growth_ttm", // 22
  "Volatility.M" // 23 (Monthly volatility %)
];

let memoryCache: {
  ts: number;
  data: AllSectorsResponse;
  stocksBySector: Map<string, SectorDetailStockItem[]>;
} | null = null;
const CACHE_TTL_MS = 3 * 60 * 1000;

interface HubRow {
  symbol: string;
  sector: string;
  latestPeriod: string;
  revenue: number | null;
  revenueYoyPct: number | null;
  netProfit: number | null;
  netProfitYoyPct: number | null;
  equity: number | null;
}

function num(v: any): number | null {
  if (v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function meanFiltered(vals: Array<number | null>, minVal: number, maxVal: number): number | null {
  const valid = vals.filter(
    (v): v is number => v !== null && Number.isFinite(v) && v >= minVal && v <= maxVal
  );
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function mcapWeightedReturn(
  items: Array<{ ret: number | null; mcap: number | null }>
): number | null {
  const valid = items.filter(
    (i) => i.ret !== null && Number.isFinite(i.ret) && i.ret > -95 && i.ret < 1500
  );
  if (valid.length === 0) return null;

  let weightSum = 0;
  let weightedVal = 0;
  for (const item of valid) {
    const w = item.mcap && item.mcap > 0 ? item.mcap : 0;
    if (w > 0) {
      weightSum += w;
      weightedVal += (item.ret as number) * w;
    }
  }
  if (weightSum > 0) return weightedVal / weightSum;
  return valid.reduce((s, i) => s + (i.ret as number), 0) / valid.length;
}

function loadKurumsalForeignMap(): Map<string, number> {
  const map = new Map<string, number>();
  try {
    const dir = path.join(process.cwd(), "public", "data", "kurumsal");
    if (!fs.existsSync(dir)) return map;
    const files = fs.readdirSync(dir);
    for (const f of files) {
      if (!f.endsWith(".json")) continue;
      try {
        const parsed = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
        if (
          parsed?.hisse &&
          typeof parsed.yabanciOraniPct === "number" &&
          Number.isFinite(parsed.yabanciOraniPct)
        ) {
          map.set(String(parsed.hisse).toUpperCase(), parsed.yabanciOraniPct);
        }
      } catch {
        // skip single malformed file
      }
    }
  } catch {
    // ignore
  }
  return map;
}

function mapSymbolToSectorSlug(symbol: string): string | null {
  if (isEtfOrCertificate(symbol)) return null;
  return getCanonicalSector(symbol).slug;
}

export async function getAllSectorsIntelligence(): Promise<AllSectorsResponse> {
  const now = Date.now();
  if (memoryCache && now - memoryCache.ts < CACHE_TTL_MS) {
    return memoryCache.data;
  }

  // 1. Live TradingView Turkey Screener scan for all BIST stocks in 1 fast POST
  let tvRows: any[] = [];
  try {
    const res = await fetch("https://scanner.tradingview.com/turkey/scan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) FinAI/2.0"
      },
      body: JSON.stringify({
        filter: [
          { left: "exchange", operation: "equal", right: "BIST" },
          { left: "type", operation: "in_range", right: ["stock", "dr", "fund"] }
        ],
        options: { lang: "tr" },
        markets: ["turkey"],
        symbols: { query: { types: [] }, tickers: [] },
        columns: TV_ALL_BIST_COLUMNS,
        sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
        range: [0, 750]
      }),
      next: { revalidate: 180 }
    });
    if (res.ok) {
      const json = await res.json();
      tvRows = Array.isArray(json?.data) ? json.data : [];
    }
  } catch (err) {
    console.warn("[AllSectorsService] TV Screener fetch failed:", err);
  }

  // 2. Load bundled official Bilanço Hub Summary & local Kurumsal foreign map
  const hubRows: HubRow[] = ((bundledHubSummary as { rows?: HubRow[] })?.rows || []);
  const hubBySymbol = new Map<string, HubRow>();
  const periodCounts = new Map<string, number>();
  for (const r of hubRows) {
    hubBySymbol.set(r.symbol.toUpperCase(), r);
    if (r.latestPeriod) {
      periodCounts.set(r.latestPeriod, (periodCounts.get(r.latestPeriod) || 0) + 1);
    }
  }
  const latestBilancoPeriod =
    [...periodCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "2026/9";

  const foreignMap = loadKurumsalForeignMap();

  interface StockEntry {
    symbol: string;
    name: string;
    sectorSlug: string;
    price: number | null;
    change1D: number | null;
    perf1W: number | null;
    perf1M: number | null;
    perf3M: number | null;
    perfYTD: number | null;
    perf1Y: number | null;
    volumeTL: number | null;
    marketCap: number | null;
    pe: number | null;
    pb: number | null;
    evEbitda: number | null;
    grossMargin: number | null;
    operatingMargin: number | null;
    netMargin: number | null;
    roe: number | null;
    netDebtToEbitda: number | null;
    currentRatio: number | null;
    dividendYield: number | null;
    revenueGrowth: number | null;
    netIncomeGrowth: number | null;
    volatility: number | null;
    foreignRatio: number | null;
    hub: HubRow | null;
  }

  const bySector = new Map<string, StockEntry[]>();
  for (const def of CANONICAL_SECTORS) {
    bySector.set(def.slug, []);
  }

  const allPEs: number[] = [];
  const allPBs: number[] = [];

  for (const row of tvRows) {
    const d = row?.d;
    if (!Array.isArray(d)) continue;
    const sym = String(d[0] || "").toUpperCase().trim();
    if (!sym) continue;
    const sectorSlug = mapSymbolToSectorSlug(sym);
    if (!sectorSlug || !bySector.has(sectorSlug)) continue;

    const pe = num(d[11]);
    const pb = num(d[12]);
    if (pe !== null && pe > 0 && pe < 200) allPEs.push(pe);
    if (pb !== null && pb > 0 && pb < 50) allPBs.push(pb);

    const hub = hubBySymbol.get(sym) || null;
    const revGrowth =
      hub?.revenueYoyPct !== null && hub?.revenueYoyPct !== undefined
        ? hub.revenueYoyPct
        : num(d[21]);
    const netGrowth =
      hub?.netProfitYoyPct !== null && hub?.netProfitYoyPct !== undefined
        ? hub.netProfitYoyPct
        : num(d[22]);

    bySector.get(sectorSlug)!.push({
      symbol: sym,
      name: String(d[1] || sym).trim(),
      sectorSlug,
      price: num(d[2]),
      change1D: num(d[3]),
      perf1W: num(d[4]),
      perf1M: num(d[5]),
      perf3M: num(d[6]),
      perfYTD: num(d[7]),
      perf1Y: num(d[8]),
      volumeTL: num(d[9]),
      marketCap: num(d[10]),
      pe,
      pb,
      evEbitda: num(d[13]),
      grossMargin: num(d[14]),
      operatingMargin: num(d[15]),
      netMargin: num(d[16]),
      roe: num(d[17]),
      netDebtToEbitda: num(d[18]),
      currentRatio: num(d[19]),
      dividendYield: num(d[20]),
      revenueGrowth: revGrowth,
      netIncomeGrowth: netGrowth,
      volatility: num(d[23]),
      foreignRatio: foreignMap.get(sym) ?? null,
      hub
    });
  }

  let totalBistMarketCap = 0;
  let totalBistVolumeTL = 0;
  let totalStocks = 0;

  for (const entries of bySector.values()) {
    for (const s of entries) {
      totalStocks++;
      if (s.marketCap && s.marketCap > 0) totalBistMarketCap += s.marketCap;
      if (s.volumeTL && s.volumeTL > 0) totalBistVolumeTL += s.volumeTL;
    }
  }

  const sectors: SectorAggregateItem[] = [];
  const stocksBySector = new Map<string, SectorDetailStockItem[]>();

  for (const def of CANONICAL_SECTORS) {
    const entries = bySector.get(def.slug) || [];
    if (entries.length === 0) continue;

    const isFin =
      def.slug === "bankalar" ||
      def.slug === "sigorta-sirketleri" ||
      def.slug === "araci-kurumlar" ||
      def.slug === "finansal-kiralama-ve-faktoring-sirketleri" ||
      def.slug === "finansman-sirketleri";

    const totalMarketCap = entries.reduce(
      (sum, s) => sum + (s.marketCap && s.marketCap > 0 ? s.marketCap : 0),
      0
    );
    const totalVolumeTL = entries.reduce(
      (sum, s) => sum + (s.volumeTL && s.volumeTL > 0 ? s.volumeTL : 0),
      0
    );

    let advancingCount = 0;
    let decliningCount = 0;
    let unchangedCount = 0;
    for (const s of entries) {
      if (s.change1D === null) continue;
      if (s.change1D > 0.05) advancingCount++;
      else if (s.change1D < -0.05) decliningCount++;
      else unchangedCount++;
    }

    // Profitability breadth from official hub or netMargin/PE
    let profitableCount = 0;
    let profitEvaluatedCount = 0;
    let reportedLatestCount = 0;
    let bilancoTotalCount = 0;

    for (const s of entries) {
      if (s.hub) {
        bilancoTotalCount++;
        if (s.hub.latestPeriod === latestBilancoPeriod) reportedLatestCount++;
        if (s.hub.netProfit !== null) {
          profitEvaluatedCount++;
          if (s.hub.netProfit > 0) profitableCount++;
        }
      } else if (s.netMargin !== null) {
        profitEvaluatedCount++;
        if (s.netMargin > 0) profitableCount++;
      }
    }

    const divPayers = entries.filter((s) => s.dividendYield !== null && s.dividendYield > 0.1);
    const foreignEntries = entries.filter((s) => s.foreignRatio !== null);

    const sortedByMcap = [...entries].sort((a, b) => (b.marketCap ?? -1) - (a.marketCap ?? -1));
    const sortedByChange = [...entries]
      .filter((s) => s.change1D !== null)
      .sort((a, b) => (b.change1D as number) - (a.change1D as number));

    const toLeader = (s: StockEntry): SectorLeaderStock => ({
      symbol: s.symbol,
      name: s.name,
      price: s.price,
      change1D: s.change1D,
      marketCap: s.marketCap,
      volumeTL: s.volumeTL
    });

    stocksBySector.set(
      def.slug,
      sortedByMcap.map((s) => ({
        symbol: s.symbol,
        name: s.name,
        price: s.price,
        change1D: s.change1D,
        perf1W: s.perf1W,
        perf1M: s.perf1M,
        perf3M: s.perf3M,
        perfYTD: s.perfYTD,
        perf1Y: s.perf1Y,
        volumeTL: s.volumeTL,
        marketCap: s.marketCap,
        pe: s.pe,
        pb: s.pb,
        evEbitda: s.evEbitda,
        roe: s.roe,
        netMargin: s.netMargin,
        currentRatio: s.currentRatio,
        netDebtToEbitda: s.netDebtToEbitda,
        dividendYield: s.dividendYield,
        foreignRatio: s.foreignRatio,
        revenueGrowth: s.revenueGrowth,
        netIncomeGrowth: s.netIncomeGrowth,
        netProfit: s.hub?.netProfit ?? null,
        revenue: s.hub?.revenue ?? null,
        equity: s.hub?.equity ?? null,
        latestPeriod: s.hub?.latestPeriod ?? null
      }))
    );

    sectors.push({
      slug: def.slug,
      name: def.name,
      description: def.description,
      stockCount: entries.length,
      totalMarketCap,
      marketCapSharePct: totalBistMarketCap > 0 ? (totalMarketCap / totalBistMarketCap) * 100 : 0,
      totalVolumeTL,
      volumeSharePct: totalBistVolumeTL > 0 ? (totalVolumeTL / totalBistVolumeTL) * 100 : 0,
      advancingCount,
      decliningCount,
      unchangedCount,
      change1D: mcapWeightedReturn(entries.map((s) => ({ ret: s.change1D, mcap: s.marketCap }))),
      perf1W: mcapWeightedReturn(entries.map((s) => ({ ret: s.perf1W, mcap: s.marketCap }))),
      perf1M: mcapWeightedReturn(entries.map((s) => ({ ret: s.perf1M, mcap: s.marketCap }))),
      perf3M: mcapWeightedReturn(entries.map((s) => ({ ret: s.perf3M, mcap: s.marketCap }))),
      perfYTD: mcapWeightedReturn(entries.map((s) => ({ ret: s.perfYTD, mcap: s.marketCap }))),
      perf1Y: mcapWeightedReturn(entries.map((s) => ({ ret: s.perf1Y, mcap: s.marketCap }))),
      avgPE: meanFiltered(entries.map((s) => s.pe), 0.1, 200),
      avgPB: meanFiltered(entries.map((s) => s.pb), 0.05, 50),
      avgEvEbitda: isFin ? null : meanFiltered(entries.map((s) => s.evEbitda), 0.1, 150),
      avgGrossMargin: isFin ? null : meanFiltered(entries.map((s) => s.grossMargin), -100, 100),
      avgOperatingMargin: meanFiltered(entries.map((s) => s.operatingMargin), -100, 100),
      avgNetMargin: meanFiltered(entries.map((s) => s.netMargin), -150, 150),
      avgROE: meanFiltered(entries.map((s) => s.roe), -150, 200),
      avgCurrentRatio: isFin ? null : meanFiltered(entries.map((s) => s.currentRatio), 0.05, 30),
      avgNetDebtToEbitda: isFin ? null : meanFiltered(entries.map((s) => s.netDebtToEbitda), -25, 25),
      avgRevenueGrowth: meanFiltered(entries.map((s) => s.revenueGrowth), -90, 500),
      avgNetIncomeGrowth: meanFiltered(entries.map((s) => s.netIncomeGrowth), -150, 600),
      avgDividendYield:
        divPayers.length > 0
          ? meanFiltered(divPayers.map((s) => s.dividendYield), 0.1, 40)
          : null,
      dividendPayerCount: divPayers.length,
      avgForeignRatio:
        foreignEntries.length > 0
          ? meanFiltered(foreignEntries.map((s) => s.foreignRatio), 0, 100)
          : null,
      foreignSampleCount: foreignEntries.length,
      avgVolatility: meanFiltered(entries.map((s) => s.volatility), 0.1, 50),
      profitableCount,
      profitEvaluatedCount,
      profitablePct:
        profitEvaluatedCount > 0 ? (profitableCount / profitEvaluatedCount) * 100 : null,
      reportedLatestCount,
      bilancoTotalCount,
      reportedLatestPct:
        bilancoTotalCount > 0 ? (reportedLatestCount / bilancoTotalCount) * 100 : null,
      topStocks: sortedByMcap.slice(0, 3).map(toLeader),
      topGainer: sortedByChange.length > 0 ? toLeader(sortedByChange[0]) : null,
      topLoser:
        sortedByChange.length > 0 ? toLeader(sortedByChange[sortedByChange.length - 1]) : null
    });
  }

  sectors.sort((a, b) => b.totalMarketCap - a.totalMarketCap);

  const response: AllSectorsResponse = {
    fetchedAt: new Date().toISOString(),
    latestBilancoPeriod,
    totalSectors: sectors.length,
    totalStocks,
    totalBistMarketCap,
    totalBistVolumeTL,
    bistAvgPE: allPEs.length > 0 ? allPEs.reduce((a, b) => a + b, 0) / allPEs.length : null,
    bistAvgPB: allPBs.length > 0 ? allPBs.reduce((a, b) => a + b, 0) / allPBs.length : null,
    sectors
  };

  memoryCache = { ts: now, data: response, stocksBySector };
  return response;
}

export async function getSectorDetailIntelligence(
  slug: string
): Promise<SectorDetailResponse | null> {
  const allData = await getAllSectorsIntelligence();
  const sector = allData.sectors.find((s) => s.slug === slug);
  if (!sector) return null;
  const stocks = memoryCache?.stocksBySector.get(slug) || [];
  return {
    fetchedAt: allData.fetchedAt,
    latestBilancoPeriod: allData.latestBilancoPeriod,
    sector,
    bistAvgPE: allData.bistAvgPE,
    bistAvgPB: allData.bistAvgPB,
    totalBistMarketCap: allData.totalBistMarketCap,
    stocks
  };
}
