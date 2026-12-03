/**
 * FinAI Sector & Peers Intelligence Service
 *
 * Combines live TradingView Turkey Screener batch pricing/market-cap data
 * with FinAi's official local BIST financial statement archive (public/data/bilanco/{SYMBOL}.json)
 * to deliver 100% consistent, verified peer tables, sector medians/averages,
 * discount/premium summaries, 1v1 comparisons, and valuation-profitability maps.
 */

import fs from "fs";
import path from "path";
import type { SectorCategory } from "@/types/financials";
import { getSectorCategory, normalizeSymbol } from "@/lib/sector-categorizer";
import { SECTOR_PEER_MAP } from "@/lib/sector-comparison-engine";
import { sectorMapping } from "@/data/sectorMapping";
import type { BilancoDataset } from "@/lib/bilanco-service";

export type SectorMetricKey =
  | "pe"
  | "pb"
  | "evToEBITDA"
  | "grossMargin"
  | "netMargin"
  | "roe"
  | "netDebtToEBITDA"
  | "currentRatio"
  | "fcfYield"
  | "revenueGrowth"
  | "ebitdaGrowth"
  | "netIncomeGrowth";

export interface SectorPeerRow {
  symbol: string;
  name: string;
  isCurrent: boolean;
  price: number | null;
  changePercent: number | null;
  marketCap: number | null;
  revenueTTM: number | null;
  netIncomeTTM: number | null;
  equity: number | null;
  officialVerified: boolean;
  pe: number | null;
  pb: number | null;
  evToEBITDA: number | null;
  grossMargin: number | null;
  netMargin: number | null;
  roe: number | null;
  netDebtToEBITDA: number | null;
  currentRatio: number | null;
  fcfYield: number | null;
  revenueGrowth: number | null;
  ebitdaGrowth: number | null;
  netIncomeGrowth: number | null;
}

export interface DiscountMetricSummary {
  key: "pe" | "pb" | "evToEBITDA";
  label: string;
  companyValue: number | null;
  sectorMedian: number | null;
  diffPct: number | null; // negative = iskontolu (cheaper than median), positive = primli
  isDiscount: boolean | null;
}

export interface SectorPeersResponse {
  symbol: string;
  sectorCategory: SectorCategory;
  sectorDisplayName: string;
  isFinancialSector: boolean;
  fetchedAt: string;
  summary: {
    totalPeers: number;
    totalSectorMarketCap: number;
    currentMarketCap: number | null;
    currentMarketCapRank: number | null;
    currentMarketCapSharePct: number | null;
    discounts: DiscountMetricSummary[];
  };
  sectorMedian: Record<SectorMetricKey, number | null>;
  sectorAverage: Record<SectorMetricKey, number | null>;
  defaultCompareSymbol: string | null;
  peers: SectorPeerRow[];
}

const TV_PEER_COLUMNS = [
  "name", // 0
  "description", // 1
  "close", // 2
  "change", // 3
  "market_cap_basic", // 4
  "price_earnings_ttm", // 5
  "price_book_fq", // 6
  "enterprise_value_ebitda_ttm", // 7
  "gross_margin_ttm", // 8
  "net_margin_ttm", // 9
  "return_on_equity", // 10
  "net_debt_to_ebitda_fq", // 11
  "current_ratio_fq", // 12
  "price_free_cash_flow_ttm", // 13
  "free_cash_flow_ttm", // 14
  "total_revenue_yoy_growth_ttm", // 15
  "ebitda_yoy_growth_ttm", // 16
  "net_income_yoy_growth_ttm", // 17
  "total_revenue_ttm", // 18
  "net_income_ttm", // 19
  "total_equity_fq" // 20
];

const METRIC_KEYS: SectorMetricKey[] = [
  "pe",
  "pb",
  "evToEBITDA",
  "grossMargin",
  "netMargin",
  "roe",
  "netDebtToEBITDA",
  "currentRatio",
  "fcfYield",
  "revenueGrowth",
  "ebitdaGrowth",
  "netIncomeGrowth"
];

interface SectorCacheEntry {
  timestamp: number;
  rows: Omit<SectorPeerRow, "isCurrent">[];
}

const peerUniverseCache = new Map<SectorCategory, SectorCacheEntry>();
const CACHE_TTL_MS = 3 * 60 * 1000;

function readLocalBilancoSync(symbol: string): BilancoDataset | null {
  try {
    const filePath = path.join(process.cwd(), "public", "data", "bilanco", `${symbol}.json`);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as BilancoDataset;
    if (!parsed || !Array.isArray(parsed.donemler) || !Array.isArray(parsed.kalemler)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getBilancoVal(ds: BilancoDataset, code: string, periodKey: string): number | null {
  const idx = ds.donemler.indexOf(periodKey);
  if (idx === -1) return null;
  const row = ds.kalemler.find((r) => r[0] === code);
  if (!row) return null;
  const v = row[3][idx];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function computeTtm(ds: BilancoDataset, code: string, targetPeriod: string): number | null {
  const [yrStr, mStr] = targetPeriod.split("/");
  const yr = Number(yrStr);
  const m = Number(mStr);
  const curr = getBilancoVal(ds, code, targetPeriod);
  if (curr === null) return null;
  if (m === 12) return curr;
  const prev12 = getBilancoVal(ds, code, `${yr - 1}/12`);
  const prevSame = getBilancoVal(ds, code, `${yr - 1}/${m}`);
  if (prev12 === null || prevSame === null) return null;
  return curr + prev12 - prevSame;
}

function applyOfficialBilancoToPeer(
  peer: Omit<SectorPeerRow, "isCurrent">,
  isFinancialSector: boolean
): Omit<SectorPeerRow, "isCurrent"> {
  const ds = readLocalBilancoSync(peer.symbol);
  if (!ds || ds.donemler.length === 0) return peer;

  const latest = ds.donemler[ds.donemler.length - 1];
  const [latestYr, latestM] = latest.split("/").map(Number);
  const prevYrSame = `${latestYr - 1}/${latestM}`;
  const hasPrevYr = ds.donemler.includes(prevYrSame);
  const marketCap = peer.marketCap && peer.marketCap > 0 ? peer.marketCap : null;

  const out = { ...peer, officialVerified: true };

  if (ds.grup === "XI_29") {
    const currAssets = getBilancoVal(ds, "1A", latest);
    const currLiab = getBilancoVal(ds, "2A", latest);
    const cash = getBilancoVal(ds, "1AA", latest) ?? 0;
    const stFinInv = getBilancoVal(ds, "1AB", latest) ?? 0;
    const stDebt = getBilancoVal(ds, "2AA", latest) ?? 0;
    const ltDebt = getBilancoVal(ds, "2BA", latest) ?? 0;
    const equity = getBilancoVal(ds, "2O", latest) ?? getBilancoVal(ds, "2N", latest);

    const netDebt = stDebt + ltDebt - (cash + stFinInv);

    const revTTM = computeTtm(ds, "3C", latest);
    const grossTTM = computeTtm(ds, "3D", latest);
    const ebitTTM = computeTtm(ds, "3DF", latest);
    const daTTM = computeTtm(ds, "4B", latest);
    const ebitdaTTM = ebitTTM !== null && daTTM !== null ? ebitTTM + daTTM : ebitTTM;
    const netIncTTM = computeTtm(ds, "3Z", latest) ?? computeTtm(ds, "3L", latest);
    const fcfTTM = computeTtm(ds, "4CB", latest);

    const prevRevTTM = hasPrevYr ? computeTtm(ds, "3C", prevYrSame) : null;
    const prevEbitTTM = hasPrevYr ? computeTtm(ds, "3DF", prevYrSame) : null;
    const prevDaTTM = hasPrevYr ? computeTtm(ds, "4B", prevYrSame) : null;
    const prevEbitdaTTM =
      prevEbitTTM !== null && prevDaTTM !== null ? prevEbitTTM + prevDaTTM : prevEbitTTM;
    const prevNetIncTTM = hasPrevYr
      ? computeTtm(ds, "3Z", prevYrSame) ?? computeTtm(ds, "3L", prevYrSame)
      : null;

    if (revTTM !== null) out.revenueTTM = revTTM;
    if (netIncTTM !== null) out.netIncomeTTM = netIncTTM;
    if (equity !== null) out.equity = equity;

    if (marketCap && netIncTTM !== null) {
      out.pe = netIncTTM > 0 ? marketCap / netIncTTM : null;
    }
    if (marketCap && equity !== null) {
      out.pb = equity > 0 ? marketCap / equity : null;
    }
    if (marketCap && ebitdaTTM !== null) {
      const ev = marketCap + netDebt;
      out.evToEBITDA = ebitdaTTM > 0 && ev > 0 ? ev / ebitdaTTM : null;
    }
    if (ebitdaTTM !== null) {
      out.netDebtToEBITDA = ebitdaTTM > 0 ? netDebt / ebitdaTTM : null;
    }
    if (currAssets !== null && currLiab !== null && currLiab > 0) {
      out.currentRatio = currAssets / currLiab;
    }
    if (grossTTM !== null && revTTM !== null && revTTM > 0) {
      out.grossMargin = (grossTTM / revTTM) * 100;
    }
    if (netIncTTM !== null && revTTM !== null && revTTM > 0) {
      out.netMargin = (netIncTTM / revTTM) * 100;
    }
    if (netIncTTM !== null && equity !== null && equity > 0) {
      out.roe = (netIncTTM / equity) * 100;
    }
    if (marketCap && fcfTTM !== null) {
      out.fcfYield = (fcfTTM / marketCap) * 100;
    }
    if (revTTM !== null && prevRevTTM !== null && Math.abs(prevRevTTM) > 1000) {
      out.revenueGrowth = ((revTTM - prevRevTTM) / Math.abs(prevRevTTM)) * 100;
    }
    if (ebitdaTTM !== null && prevEbitdaTTM !== null && Math.abs(prevEbitdaTTM) > 1000) {
      out.ebitdaGrowth = ((ebitdaTTM - prevEbitdaTTM) / Math.abs(prevEbitdaTTM)) * 100;
    }
    if (netIncTTM !== null && prevNetIncTTM !== null && Math.abs(prevNetIncTTM) > 1000) {
      out.netIncomeGrowth = ((netIncTTM - prevNetIncTTM) / Math.abs(prevNetIncTTM)) * 100;
    }

    return out;
  }

  // UFRS_K / UFRS / UFRS_B (Bankalar ve Sigortalar)
  if (ds.grup === "UFRS_K" || ds.grup === "UFRS" || ds.grup === "UFRS_B") {
    const equity = getBilancoVal(ds, "2M", latest) ?? getBilancoVal(ds, "2O", latest);
    const netIncTTM = computeTtm(ds, "3Z", latest) ?? computeTtm(ds, "3L", latest);
    if (equity !== null) out.equity = equity;
    if (netIncTTM !== null) out.netIncomeTTM = netIncTTM;

    if (marketCap && equity !== null) {
      out.pb = equity > 0 ? marketCap / equity : null;
    }
    if (marketCap && netIncTTM !== null) {
      out.pe = netIncTTM > 0 ? marketCap / netIncTTM : null;
    }
    if (netIncTTM !== null && equity !== null && equity > 0) {
      out.roe = (netIncTTM / equity) * 100;
    }
    if (isFinancialSector) {
      out.evToEBITDA = null;
      out.netDebtToEBITDA = null;
      out.grossMargin = null;
      out.currentRatio = null;
    }
  }

  return out;
}

function collectSectorUniverse(sectorCat: SectorCategory, cleanSymbol: string): string[] {
  const seen = new Set<string>();
  const list: string[] = [];

  const pushSym = (s: string) => {
    const norm = normalizeSymbol(s);
    if (!norm || seen.has(norm)) return;
    seen.add(norm);
    list.push(norm);
  };

  pushSym(cleanSymbol);

  const curated = SECTOR_PEER_MAP[sectorCat] || [];
  for (const sym of curated) pushSym(sym);

  // Also include additional BIST stocks in sectorMapping belonging to the same category
  for (const sym of Object.keys(sectorMapping)) {
    if (list.length >= 60) break;
    if (seen.has(sym)) continue;
    if (getSectorCategory(sym).category === sectorCat) {
      pushSym(sym);
    }
  }

  return list;
}

function calcMedian(vals: number[]): number | null {
  if (vals.length === 0) return null;
  const s = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function calcTrimmedMean(vals: number[]): number | null {
  if (vals.length === 0) return null;
  if (vals.length <= 4) {
    return vals.reduce((a, b) => a + b, 0) / vals.length;
  }
  const s = [...vals].sort((a, b) => a - b);
  const trim = Math.max(1, Math.floor(s.length * 0.1));
  const sliced = s.slice(trim, s.length - trim);
  if (sliced.length === 0) return calcMedian(vals);
  return sliced.reduce((a, b) => a + b, 0) / sliced.length;
}

function filterValidForStats(key: SectorMetricKey, vals: Array<number | null>): number[] {
  const clean = vals.filter((v): v is number => v !== null && Number.isFinite(v));
  if (key === "pe" || key === "pb" || key === "evToEBITDA") {
    return clean.filter((v) => v > 0 && v < 400);
  }
  if (key === "currentRatio") {
    return clean.filter((v) => v > 0 && v < 100);
  }
  if (key === "netDebtToEBITDA") {
    return clean.filter((v) => v > -50 && v < 50);
  }
  // Margins / ROE / Growth / FCF Yield — clip extreme micro-base distortions
  return clean.filter((v) => v > -500 && v < 500);
}

export async function getSectorPeersAnalysis(rawSymbol: string): Promise<SectorPeersResponse | null> {
  const cleanSymbol = normalizeSymbol(rawSymbol);
  const sectorInfo = getSectorCategory(cleanSymbol);
  const sectorCat: SectorCategory = sectorInfo.category || "INDUSTRIAL";
  const sectorDisplayName = sectorInfo.displayName || "Sektör";
  const isFinancialSector = sectorCat === "BANK" || sectorCat === "INSURANCE";

  const now = Date.now();
  const cached = peerUniverseCache.get(sectorCat);
  let baseRows: Omit<SectorPeerRow, "isCurrent">[] = [];

  if (
    cached &&
    now - cached.timestamp < CACHE_TTL_MS &&
    cached.rows.some((r) => r.symbol === cleanSymbol)
  ) {
    baseRows = cached.rows;
  } else {
    const universe = collectSectorUniverse(sectorCat, cleanSymbol);
    const tickers = universe.map((s) => `BIST:${s}`);

    let rawTvRows: any[] = [];
    try {
      const res = await fetch("https://scanner.tradingview.com/turkey/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) FinAI/2.0"
        },
        body: JSON.stringify({
          symbols: { tickers },
          columns: TV_PEER_COLUMNS
        }),
        next: { revalidate: 180 }
      });

      if (res.ok) {
        const json = await res.json();
        rawTvRows = Array.isArray(json?.data) ? json.data : [];
      }
    } catch (err) {
      console.warn(`[SectorPeersService] Screener fetch failed for ${sectorCat}:`, err);
    }

    const num = (v: any): number | null => {
      if (v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };

    const parsed: Omit<SectorPeerRow, "isCurrent">[] = [];

    for (const row of rawTvRows) {
      const d = row?.d;
      if (!Array.isArray(d)) continue;
      const sym = String(d[0] || "").toUpperCase().trim();
      if (!sym) continue;

      const mcap = num(d[4]);
      const fcf = num(d[14]);
      const pfcf = num(d[13]);
      let fcfYield: number | null = null;
      if (fcf !== null && mcap !== null && mcap > 0) {
        fcfYield = (fcf / mcap) * 100;
      } else if (pfcf !== null && pfcf > 0) {
        fcfYield = 100 / pfcf;
      }

      const initialPeer: Omit<SectorPeerRow, "isCurrent"> = {
        symbol: sym,
        name: String(d[1] || sym).trim(),
        price: num(d[2]),
        changePercent: num(d[3]),
        marketCap: mcap,
        revenueTTM: num(d[18]),
        netIncomeTTM: num(d[19]),
        equity: num(d[20]),
        officialVerified: false,
        pe: num(d[5]),
        pb: num(d[6]),
        evToEBITDA: isFinancialSector ? null : num(d[7]),
        grossMargin: isFinancialSector ? null : num(d[8]),
        netMargin: num(d[9]),
        roe: num(d[10]),
        netDebtToEBITDA: isFinancialSector ? null : num(d[11]),
        currentRatio: isFinancialSector ? null : num(d[12]),
        fcfYield,
        revenueGrowth: num(d[15]),
        ebitdaGrowth: isFinancialSector ? null : num(d[16]),
        netIncomeGrowth: num(d[17])
      };

      parsed.push(applyOfficialBilancoToPeer(initialPeer, isFinancialSector));
    }

    // Sort by market cap descending
    parsed.sort((a, b) => (b.marketCap ?? -1) - (a.marketCap ?? -1));
    baseRows = parsed;

    if (baseRows.length > 0) {
      peerUniverseCache.set(sectorCat, { timestamp: now, rows: baseRows });
    }
  }

  if (baseRows.length === 0) return null;

  const peers: SectorPeerRow[] = baseRows.map((r) => ({
    ...r,
    isCurrent: r.symbol === cleanSymbol
  }));

  const totalSectorMarketCap = peers.reduce(
    (sum, p) => sum + (p.marketCap && p.marketCap > 0 ? p.marketCap : 0),
    0
  );

  const currentPeer = peers.find((p) => p.isCurrent) || null;
  const mcapRanked = peers.filter((p) => p.marketCap !== null && p.marketCap > 0);
  const currentMcapIdx = mcapRanked.findIndex((p) => p.isCurrent);
  const currentMarketCap = currentPeer?.marketCap ?? null;
  const currentMarketCapRank = currentMcapIdx >= 0 ? currentMcapIdx + 1 : null;
  const currentMarketCapSharePct =
    currentMarketCap && totalSectorMarketCap > 0
      ? (currentMarketCap / totalSectorMarketCap) * 100
      : null;

  const sectorMedian = {} as Record<SectorMetricKey, number | null>;
  const sectorAverage = {} as Record<SectorMetricKey, number | null>;

  for (const key of METRIC_KEYS) {
    const valid = filterValidForStats(
      key,
      peers.map((p) => p[key])
    );
    sectorMedian[key] = calcMedian(valid);
    sectorAverage[key] = calcTrimmedMean(valid);
  }

  const buildDiscount = (
    key: "pe" | "pb" | "evToEBITDA",
    label: string
  ): DiscountMetricSummary => {
    const companyValue = currentPeer ? currentPeer[key] : null;
    const med = sectorMedian[key];
    if (
      companyValue !== null &&
      companyValue > 0 &&
      med !== null &&
      med > 0
    ) {
      const diffPct = ((companyValue - med) / med) * 100;
      return {
        key,
        label,
        companyValue,
        sectorMedian: med,
        diffPct,
        isDiscount: diffPct < 0
      };
    }
    return {
      key,
      label,
      companyValue,
      sectorMedian: med,
      diffPct: null,
      isDiscount: null
    };
  };

  const discounts: DiscountMetricSummary[] = isFinancialSector
    ? [buildDiscount("pe", "F/K"), buildDiscount("pb", "PD/DD")]
    : [
        buildDiscount("pe", "F/K"),
        buildDiscount("pb", "PD/DD"),
        buildDiscount("evToEBITDA", "FD/FAVÖK")
      ];

  const defaultComparePeer = peers.find((p) => !p.isCurrent) || null;

  return {
    symbol: cleanSymbol,
    sectorCategory: sectorCat,
    sectorDisplayName,
    isFinancialSector,
    fetchedAt: new Date().toISOString(),
    summary: {
      totalPeers: peers.length,
      totalSectorMarketCap,
      currentMarketCap,
      currentMarketCapRank,
      currentMarketCapSharePct,
      discounts
    },
    sectorMedian,
    sectorAverage,
    defaultCompareSymbol: defaultComparePeer?.symbol ?? null,
    peers
  };
}
