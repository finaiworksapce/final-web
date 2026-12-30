/**
 * FinAi Self-Renewing BIST Financial Statements (Bilanço) Service
 *
 * 3-Layer Architecture:
 * 1. Instant Baseline Archive: Reads pre-archived official BIST statements (2020/3 - 2026/9)
 *    from Vercel Edge CDN (/data/bilanco/{SYMBOL}.json) or local filesystem fallback.
 * 2. Live Auto-Sync (İş Yatırım Official BIST MaliTablo API): Automatically probes
 *    the current & newer reporting years for newly published quarters (e.g., 2026/12, 2027/3),
 *    merges them seamlessly with zero data loss (preserving all 0 values), and supports
 *    brand-new IPO symbols not yet in the static archive.
 * 3. Multi-Level Caching: 6-hour in-memory TTL + Vercel Edge s-maxage=21600 + stale-while-revalidate=86400.
 */

import fs from "fs";
import path from "path";
import { sectorMapping } from "@/data/sectorMapping";
import { getSymbolEarningsWindowStatus } from "@/lib/earnings-calendar-feed";

export type BilancoRowTuple = [
  string, // itemCode (e.g., "1A", "1AA", "2N", "3C", "4B")
  string, // itemDescTr
  string, // itemDescEng
  Array<number | null> // values aligned 1:1 with donemler
];

export interface BilancoDataset {
  hisse: string;
  sektor: string;
  grup: string;
  paraBirimi: string;
  guncelleme: string;
  donemler: string[];
  kalemler: BilancoRowTuple[];
}

export type BilancoSyncStatus =
  | "live_synced"      // Archive loaded + live İş Yatırım check succeeded (new quarters merged if available)
  | "live_only"        // Symbol was not in static archive; fetched live from İş Yatırım
  | "archive_fallback" // Live probe timed out/failed; served complete static archive with zero downtime
  | "archive_only";    // Served directly from archive (sync disabled)

export interface BilancoServiceResult {
  data: BilancoDataset;
  meta: {
    source: string;
    syncStatus: BilancoSyncStatus;
    syncedAt: string;
    archiveLastPeriod: string | null;
    latestPeriod: string | null;
    newQuartersAdded: string[];
    totalQuarters: number;
    totalRows: number;
    cacheHit: boolean;
    inEarningsWindow: boolean;
    scheduledEarningsDate: string | null;
  };
}

interface IsYatirimRawRow {
  itemCode?: string;
  itemDescTr?: string;
  itemDescEng?: string;
  value1?: string | number | null; // Period 12 (Q4)
  value2?: string | number | null; // Period 9 (Q3)
  value3?: string | number | null; // Period 6 (Q2)
  value4?: string | number | null; // Period 3 (Q1)
}

const MEMORY_CACHE = new Map<string, { result: BilancoServiceResult; expiresAt: number }>();
const MEMORY_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const LIVE_REQUEST_TIMEOUT_MS = 6500;
const BASELINE_START_YEAR = 2020;

function parseNumeric(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : null;
  const cleaned = String(val).replace(/,/g, "").trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function comparePeriodKeys(a: string, b: string): number {
  const [ay, ap] = a.split("/").map(Number);
  const [by, bp] = b.split("/").map(Number);
  if (ay !== by) return ay - by;
  return ap - bp;
}

function getPreferredGroups(sector: string): string[] {
  const s = (sector || "").toLowerCase();
  if (s.includes("banka") || s.includes("sigorta")) {
    return ["UFRS_K", "UFRS", "UFRS_B", "XI_29", "XI_29K"];
  }
  if (s.includes("finans") || s.includes("kiralama") || s.includes("faktoring")) {
    return ["XI_29K", "UFRS_K", "UFRS", "UFRS_B", "XI_29"];
  }
  return ["XI_29", "XI_29K", "UFRS_K", "UFRS", "UFRS_B"];
}

function hasAnyData(rows: IsYatirimRawRow[] | null): boolean {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  for (const r of rows) {
    if (
      parseNumeric(r.value1) !== null ||
      parseNumeric(r.value2) !== null ||
      parseNumeric(r.value3) !== null ||
      parseNumeric(r.value4) !== null
    ) {
      return true;
    }
  }
  return false;
}

async function fetchIsYatirimYearBlock(
  symbol: string,
  financialGroup: string,
  year: number
): Promise<IsYatirimRawRow[] | null> {
  const url =
    `https://www.isyatirim.com.tr/_layouts/15/IsYatirim.Website/Common/Data.aspx/MaliTablo` +
    `?companyCode=${encodeURIComponent(symbol)}&exchange=TRY&financialGroup=${encodeURIComponent(financialGroup)}` +
    `&year1=${year}&period1=12&year2=${year}&period2=9&year3=${year}&period3=6&year4=${year}&period4=3`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*"
      },
      cache: "no-store",
      signal: AbortSignal.timeout(LIVE_REQUEST_TIMEOUT_MS)
    });

    if (!res.ok) return null;
    const text = await res.text();
    const json = JSON.parse(text);
    if (!json || !json.ok || !Array.isArray(json.value) || json.value.length === 0) {
      return null;
    }
    return json.value as IsYatirimRawRow[];
  } catch {
    return null;
  }
}

/**
 * Loads the baseline static JSON archive.
 * Strategy: Try CDN URL first (avoids bundling 21MB into Vercel serverless lambdas),
 * then fallback to local filesystem read for local dev / self-hosted environments.
 */
async function loadBaselineArchive(
  symbol: string,
  originUrl?: string
): Promise<BilancoDataset | null> {
  // 1. Try Edge CDN / self HTTP fetch when origin is available
  if (originUrl) {
    try {
      const assetUrl = new URL(`/data/bilanco/${encodeURIComponent(symbol)}.json`, originUrl);
      const res = await fetch(assetUrl.toString(), {
        next: { revalidate: 3600 },
        signal: AbortSignal.timeout(4000)
      });
      if (res.ok) {
        const parsed = (await res.json()) as BilancoDataset;
        if (parsed && Array.isArray(parsed.donemler) && Array.isArray(parsed.kalemler)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to fs below
    }
  }

  // 2. Local filesystem fallback (works cleanly in local dev & Node servers)
  try {
    const segments = ["public", "data", "bilanco", `${path.basename(symbol)}.json`];
    const fullPath = path.join(process.cwd(), ...segments);
    if (fs.existsSync(fullPath)) {
      const raw = fs.readFileSync(fullPath, "utf8");
      const parsed = JSON.parse(raw) as BilancoDataset;
      if (parsed && Array.isArray(parsed.donemler) && Array.isArray(parsed.kalemler)) {
        return parsed;
      }
    }
  } catch {
    // Ignore fs errors on read-only edge environments
  }

  return null;
}

/**
 * Extracts per-period value maps from raw İş Yatırım year blocks and merges them
 * with an existing baseline dataset (or builds a brand new dataset if baseline is null).
 */
function mergeLiveBlocksIntoDataset(
  symbol: string,
  sector: string,
  financialGroup: string,
  baseline: BilancoDataset | null,
  liveBlocks: Array<{ year: number; rows: IsYatirimRawRow[] }>
): { merged: BilancoDataset; newQuartersAdded: string[] } {
  const periodSet = new Set<string>(baseline ? baseline.donemler : []);
  const baselinePeriods = baseline ? baseline.donemler : [];
  const existingPeriodSet = new Set<string>(baselinePeriods);

  // Build lookup: code -> { tr, en, valuesByPeriod: Map<period, number|null> }
  const itemOrder: string[] = [];
  const itemMap = new Map<
    string,
    { tr: string; en: string; values: Map<string, number | null> }
  >();

  if (baseline) {
    for (const [code, tr, en, vals] of baseline.kalemler) {
      const vMap = new Map<string, number | null>();
      for (let i = 0; i < baselinePeriods.length; i++) {
        vMap.set(baselinePeriods[i], vals[i] ?? null);
      }
      itemOrder.push(code);
      itemMap.set(code, { tr, en, values: vMap });
    }
  }

  const quarterDefs: Array<{ period: number; field: keyof IsYatirimRawRow }> = [
    { period: 3, field: "value4" },
    { period: 6, field: "value3" },
    { period: 9, field: "value2" },
    { period: 12, field: "value1" }
  ];

  const newlyAddedPeriods: string[] = [];

  for (const block of liveBlocks) {
    for (const q of quarterDefs) {
      const pKey = `${block.year}/${q.period}`;
      let nonNullCount = 0;
      const periodVals = new Map<string, number | null>();

      for (const row of block.rows) {
        const code = String(row.itemCode || "").trim();
        if (!code) continue;
        if (!itemMap.has(code)) {
          itemOrder.push(code);
          itemMap.set(code, {
            tr: String(row.itemDescTr || "").trim(),
            en: String(row.itemDescEng || "").trim(),
            values: new Map()
          });
        }
        const num = parseNumeric(row[q.field]);
        if (num !== null) nonNullCount++;
        periodVals.set(code, num);
      }

      // Only add or update quarter if İş Yatırım returned real values for it
      if (nonNullCount > 0) {
        const isBrandNew = !existingPeriodSet.has(pKey);
        if (isBrandNew && !newlyAddedPeriods.includes(pKey)) {
          newlyAddedPeriods.push(pKey);
        }
        periodSet.add(pKey);
        for (const [code, num] of periodVals.entries()) {
          const entry = itemMap.get(code);
          if (entry) {
            entry.values.set(pKey, num);
          }
        }
      }
    }
  }

  const sortedPeriods = Array.from(periodSet).sort(comparePeriodKeys);
  newlyAddedPeriods.sort(comparePeriodKeys);

  const mergedKalemler: BilancoRowTuple[] = itemOrder.map((code) => {
    const entry = itemMap.get(code)!;
    const vals = sortedPeriods.map((pk) =>
      entry.values.has(pk) ? (entry.values.get(pk) ?? null) : null
    );
    return [code, entry.tr, entry.en, vals];
  });

  const merged: BilancoDataset = {
    hisse: symbol,
    sektor: baseline?.sektor || sector || "BIST",
    grup: baseline?.grup || financialGroup,
    paraBirimi: baseline?.paraBirimi || "TRY",
    guncelleme:
      newlyAddedPeriods.length > 0 || !baseline
        ? new Date().toISOString().slice(0, 10)
        : baseline.guncelleme,
    donemler: sortedPeriods,
    kalemler: mergedKalemler
  };

  return { merged, newQuartersAdded: newlyAddedPeriods };
}

/**
 * Main Entry Point: Returns complete official BIST financial statements for any symbol,
 * automatically syncing newer quarters from İş Yatırım with zero downtime fallback.
 */
export async function getSelfRenewingBilanco(
  rawSymbol: string,
  options?: { originUrl?: string; forceRefresh?: boolean; skipLiveSync?: boolean }
): Promise<BilancoServiceResult | null> {
  const symbol = rawSymbol.toUpperCase().replace(".IS", "").trim();
  if (!/^[A-Z0-9]{2,10}$/.test(symbol)) return null;

  const now = Date.now();
  const cached = MEMORY_CACHE.get(symbol);
  if (!options?.forceRefresh && cached && cached.expiresAt > now) {
    return {
      ...cached.result,
      meta: {
        ...cached.result.meta,
        cacheHit: true
      }
    };
  }

  const sector = (sectorMapping as Record<string, string>)[symbol] || "BIST";
  const skipLiveSync = Boolean(options?.skipLiveSync);

  // Fast-path: When skipLiveSync is enabled (e.g., /api/finance/ratios),
  // never block on remote earnings calendar lookups or multi-year live scraping.
  const baselinePromise = skipLiveSync
    ? Promise.race<BilancoArchiveData | null>([
        loadBaselineArchive(symbol, options?.originUrl),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500))
      ])
    : loadBaselineArchive(symbol, options?.originUrl);

  const [baseline, calendarWindow] = await Promise.all([
    baselinePromise,
    skipLiveSync
      ? Promise.resolve({ inWindow: false, scheduledDate: null as string | null })
      : getSymbolEarningsWindowStatus(symbol, 3)
  ]);
  const effectiveCacheTtlMs = calendarWindow.inWindow
    ? 15 * 60 * 1000 // 15 minutes fast-capture during D..D+3 earnings window
    : MEMORY_CACHE_TTL_MS;
  const archiveLastPeriod =
    baseline && baseline.donemler.length > 0
      ? baseline.donemler[baseline.donemler.length - 1]
      : null;

  const currentYear = new Date().getFullYear();

  // Case A: Baseline exists
  if (baseline) {
    if (skipLiveSync) {
      const result: BilancoServiceResult = {
        data: baseline,
        meta: {
          source: "FinAi Resmi BIST Arşivi (İş Yatırım)",
          syncStatus: "archive_only",
          syncedAt: new Date().toISOString(),
          archiveLastPeriod,
          latestPeriod: archiveLastPeriod,
          newQuartersAdded: [],
          totalQuarters: baseline.donemler.length,
          totalRows: baseline.kalemler.length,
          cacheHit: false,
          inEarningsWindow: calendarWindow.inWindow,
          scheduledEarningsDate: calendarWindow.scheduledDate
        }
      };
      MEMORY_CACHE.set(symbol, { result, expiresAt: now + effectiveCacheTtlMs });
      return result;
    }

    // Determine which year(s) might have newer quarters beyond archiveLastPeriod
    const yearsToProbe: number[] = [];
    if (archiveLastPeriod) {
      const [lastYr, lastPeriod] = archiveLastPeriod.split("/").map(Number);
      if (lastPeriod < 12) {
        yearsToProbe.push(lastYr);
      }
      for (let yr = lastYr + 1; yr <= Math.min(currentYear, lastYr + 2); yr++) {
        yearsToProbe.push(yr);
      }
    } else {
      yearsToProbe.push(currentYear);
    }

    // Always probe at least the current year if not already included
    if (!yearsToProbe.includes(currentYear) && currentYear >= 2026) {
      yearsToProbe.push(currentYear);
    }

    const probeResults = await Promise.all(
      yearsToProbe.map(async (yr) => ({
        year: yr,
        rows: await fetchIsYatirimYearBlock(symbol, baseline.grup, yr)
      }))
    );

    const validBlocks = probeResults.filter(
      (b): b is { year: number; rows: IsYatirimRawRow[] } => hasAnyData(b.rows)
    );

    if (validBlocks.length > 0) {
      const { merged, newQuartersAdded } = mergeLiveBlocksIntoDataset(
        symbol,
        sector,
        baseline.grup,
        baseline,
        validBlocks
      );
      const latestPeriod =
        merged.donemler.length > 0 ? merged.donemler[merged.donemler.length - 1] : null;
      const result: BilancoServiceResult = {
        data: merged,
        meta: {
          source: "FinAi Resmi BIST Arşivi + Canlı İş Yatırım Senkronizasyonu",
          syncStatus: "live_synced",
          syncedAt: new Date().toISOString(),
          archiveLastPeriod,
          latestPeriod,
          newQuartersAdded,
          totalQuarters: merged.donemler.length,
          totalRows: merged.kalemler.length,
          cacheHit: false,
          inEarningsWindow: calendarWindow.inWindow,
          scheduledEarningsDate: calendarWindow.scheduledDate
        }
      };
      MEMORY_CACHE.set(symbol, { result, expiresAt: now + effectiveCacheTtlMs });
      return result;
    }

    // Live check returned nothing (timeout/unavailable) -> zero-downtime fallback to complete archive
    const fallbackResult: BilancoServiceResult = {
      data: baseline,
      meta: {
        source: "FinAi Resmi BIST Arşivi (İş Yatırım)",
        syncStatus: "archive_fallback",
        syncedAt: new Date().toISOString(),
        archiveLastPeriod,
        latestPeriod: archiveLastPeriod,
        newQuartersAdded: [],
        totalQuarters: baseline.donemler.length,
        totalRows: baseline.kalemler.length,
        cacheHit: false,
        inEarningsWindow: calendarWindow.inWindow,
        scheduledEarningsDate: calendarWindow.scheduledDate
      }
    };
    // Shorter cache TTL on fallback (15 min in earnings window, 30 min otherwise)
    MEMORY_CACHE.set(symbol, {
      result: fallbackResult,
      expiresAt: now + Math.min(effectiveCacheTtlMs, 30 * 60 * 1000)
    });
    return fallbackResult;
  }

  // If caller explicitly disabled live sync (e.g., fast /api/finance/ratios path),
  // do not fall through to multi-year live İş Yatırım scraping.
  if (skipLiveSync) {
    return null;
  }

  // Case B: Brand-new IPO or symbol missing from static archive -> Live discovery & full fetch
  const candidates = getPreferredGroups(sector);
  const probeYears = [currentYear, currentYear - 1, currentYear - 2];
  let discoveredGroup: string | null = null;
  let initialYear = currentYear;
  let initialRows: IsYatirimRawRow[] | null = null;

  for (const fg of candidates) {
    for (const yr of probeYears) {
      const rows = await fetchIsYatirimYearBlock(symbol, fg, yr);
      if (hasAnyData(rows)) {
        discoveredGroup = fg;
        initialYear = yr;
        initialRows = rows;
        break;
      }
    }
    if (discoveredGroup) break;
  }

  if (!discoveredGroup || !initialRows) {
    return null;
  }

  const allYears: number[] = [];
  for (let yr = BASELINE_START_YEAR; yr <= currentYear; yr++) {
    if (yr !== initialYear) allYears.push(yr);
  }

  const fetchedRest = await Promise.all(
    allYears.map(async (yr) => ({
      year: yr,
      rows: await fetchIsYatirimYearBlock(symbol, discoveredGroup!, yr)
    }))
  );

  const liveBlocks: Array<{ year: number; rows: IsYatirimRawRow[] }> = [
    { year: initialYear, rows: initialRows }
  ];
  for (const item of fetchedRest) {
    if (hasAnyData(item.rows)) {
      liveBlocks.push({ year: item.year, rows: item.rows! });
    }
  }

  const { merged } = mergeLiveBlocksIntoDataset(
    symbol,
    sector,
    discoveredGroup,
    null,
    liveBlocks
  );

  if (merged.donemler.length === 0) return null;

  const latestPeriod = merged.donemler[merged.donemler.length - 1];
  const liveOnlyResult: BilancoServiceResult = {
    data: merged,
    meta: {
      source: "İş Yatırım Canlı BIST Mali Tablo Servisi",
      syncStatus: "live_only",
      syncedAt: new Date().toISOString(),
      archiveLastPeriod: null,
      latestPeriod,
      newQuartersAdded: merged.donemler,
      totalQuarters: merged.donemler.length,
      totalRows: merged.kalemler.length,
      cacheHit: false,
      inEarningsWindow: calendarWindow.inWindow,
      scheduledEarningsDate: calendarWindow.scheduledDate
    }
  };
  MEMORY_CACHE.set(symbol, { result: liveOnlyResult, expiresAt: now + effectiveCacheTtlMs });
  return liveOnlyResult;
}
