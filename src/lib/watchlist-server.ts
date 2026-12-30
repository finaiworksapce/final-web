import { NextRequest } from 'next/server';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { BIST_CATALOG } from '@/lib/asset-catalog';
import { sectorMapping } from '@/data/sectorMapping';
import { getCanonicalSector, isEtfOrCertificate } from '@/lib/canonical-sectors';
import {
  WatchlistGroup,
  WatchlistItem,
  WatchlistMarketQuote,
  WatchlistPriority,
  normalizeBistSymbol,
} from '@/types/watchlist';

let cachedAdmin: SupabaseClient | null = null;

export function getWatchlistSupabaseAdmin(): SupabaseClient {
  if (!cachedAdmin) {
    cachedAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false } }
    );
  }
  return cachedAdmin;
}

export async function getAuthenticatedWatchlistUser(req: NextRequest): Promise<User | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader) return null;
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;

  const admin = getWatchlistSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

const BIST_CATALOG_MAP = new Map<string, string>();
for (const entry of BIST_CATALOG) {
  const sym = normalizeBistSymbol(entry.symbol);
  if (sym && !BIST_CATALOG_MAP.has(sym)) {
    BIST_CATALOG_MAP.set(sym, entry.name || sym);
  }
}

export function resolveBistDisplayName(symbol: string, fallback?: string | null): string {
  const clean = normalizeBistSymbol(symbol);
  return (fallback && fallback.trim()) || BIST_CATALOG_MAP.get(clean) || clean;
}

export function isValidBistStockSymbol(symbol: string): boolean {
  const clean = normalizeBistSymbol(symbol);
  if (!clean || clean.length < 2 || clean.length > 12) return false;
  if (clean === 'NAKİT' || clean === 'TRY_CASH') return false;
  if (BIST_CATALOG_MAP.has(clean)) return true;
  if (sectorMapping[clean]) return true;
  // Allow newly listed BIST tickers matching 3-6 uppercase alphanumeric chars
  return /^[A-Z0-9]{3,6}$/.test(clean);
}

export async function getUserActivePortfolioSymbols(userId: string): Promise<Set<string>> {
  const admin = getWatchlistSupabaseAdmin();
  const { data, error } = await admin
    .from('user_portfolios')
    .select('symbol, asset_type, quantity')
    .eq('user_id', userId);

  const set = new Set<string>();
  if (error || !Array.isArray(data)) return set;

  for (const row of data) {
    const qty = Number(row.quantity) || 0;
    const assetType = String(row.asset_type || '').toUpperCase();
    const clean = normalizeBistSymbol(String(row.symbol || ''));
    const isBistStock =
      assetType === 'STOCK' &&
      (BIST_CATALOG_MAP.has(clean) || Boolean(sectorMapping[clean]));
    if (qty > 0 && isBistStock && clean && clean !== 'NAKİT' && clean !== 'TRY_CASH') {
      set.add(clean);
    }
  }
  return set;
}

export function mapGroupRow(row: any): WatchlistGroup {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    color: String(row.color || '#004BFA'),
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapItemRow(row: any): WatchlistItem {
  const rawPriority = String(row.priority || 'medium');
  const priority: WatchlistPriority =
    rawPriority === 'high' || rawPriority === 'low' ? rawPriority : 'medium';

  return {
    id: String(row.id),
    userId: String(row.user_id),
    groupId: row.group_id ? String(row.group_id) : null,
    symbol: normalizeBistSymbol(String(row.symbol || '')),
    displayName: row.display_name ? String(row.display_name) : null,
    addedPrice: row.added_price !== null && row.added_price !== undefined ? Number(row.added_price) : null,
    targetBuyPrice:
      row.target_buy_price !== null && row.target_buy_price !== undefined
        ? Number(row.target_buy_price)
        : null,
    targetBuyLow:
      row.target_buy_low !== null && row.target_buy_low !== undefined
        ? Number(row.target_buy_low)
        : null,
    priority,
    thesisTags: Array.isArray(row.thesis_tags) ? row.thesis_tags.map(String) : [],
    note: row.note ? String(row.note) : null,
    sortOrder: Number(row.sort_order ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

// Fast 30s in-memory TradingView Turkey Scanner cache for enriched BIST quotes + sector averages
interface ScreenerCache {
  fetchedAt: number;
  quotesBySymbol: Map<string, WatchlistMarketQuote>;
}

let screenerCache: ScreenerCache | null = null;
const SCREENER_CACHE_TTL_MS = 30 * 1000;

const WATCHLIST_TV_COLUMNS = [
  'name',                       // 0
  'description',                // 1
  'close',                      // 2
  'change',                     // 3
  'change_abs',                 // 4
  'high',                       // 5
  'low',                        // 6
  'price_52_week_high',         // 7
  'price_52_week_low',          // 8
  'price_earnings_ttm',         // 9
  'price_book_fq',              // 10
  'enterprise_value_ebitda_ttm',// 11
  'return_on_equity',           // 12
  'net_margin',                 // 13
  'gross_margin',               // 14
  'dividend_yield_recent',      // 15
  'market_cap_basic',           // 16
  'Value.Traded',               // 17
  'Perf.1M',                    // 18
  'Perf.3M',                    // 19
  'Perf.Y',                     // 20
  'Perf.YTD',                   // 21
  'RSI',                        // 22
];

function numOrNull(v: any): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function getBistScreenerQuoteMap(): Promise<Map<string, WatchlistMarketQuote>> {
  if (screenerCache && Date.now() - screenerCache.fetchedAt < SCREENER_CACHE_TTL_MS) {
    return screenerCache.quotesBySymbol;
  }

  try {
    const res = await fetch('https://scanner.tradingview.com/turkey/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      body: JSON.stringify({
        columns: WATCHLIST_TV_COLUMNS,
        range: [0, 800],
      }),
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`TV scanner status ${res.status}`);
    }

    const json = await res.json();
    const rows: any[] = Array.isArray(json?.data) ? json.data : [];

    // First pass: collect quotes and sector aggregates for positive P/E and P/B
    const tempQuotes: WatchlistMarketQuote[] = [];
    const sectorPeBuckets = new Map<string, number[]>();
    const sectorPbBuckets = new Map<string, number[]>();

    for (const item of rows) {
      const d = item?.d;
      if (!Array.isArray(d) || d.length < 10) continue;
      const sym = normalizeBistSymbol(String(d[0] || ''));
      if (!sym) continue;

      const canonical = getCanonicalSector(sym)?.name;
      const sector = canonical || (isEtfOrCertificate(sym) ? 'Borsa Yatırım Fonu' : 'Borsa İstanbul');

      const pe = numOrNull(d[9]);
      const pb = numOrNull(d[10]);

      // Exclude extreme outliers when computing sector averages
      if (pe !== null && pe > 0 && pe < 120) {
        const arr = sectorPeBuckets.get(sector) || [];
        arr.push(pe);
        sectorPeBuckets.set(sector, arr);
      }
      if (pb !== null && pb > 0 && pb < 30) {
        const arr = sectorPbBuckets.get(sector) || [];
        arr.push(pb);
        sectorPbBuckets.set(sector, arr);
      }

      tempQuotes.push({
        symbol: sym,
        name: resolveBistDisplayName(sym, typeof d[1] === 'string' ? d[1] : null),
        sector,
        price: numOrNull(d[2]),
        changePercent: numOrNull(d[3]),
        changeAbs: numOrNull(d[4]),
        high: numOrNull(d[5]),
        low: numOrNull(d[6]),
        high52w: numOrNull(d[7]),
        low52w: numOrNull(d[8]),
        pe,
        pb,
        evToEbitda: numOrNull(d[11]),
        roe: numOrNull(d[12]),
        netMargin: numOrNull(d[13]),
        grossMargin: numOrNull(d[14]),
        dividendYield: numOrNull(d[15]),
        marketCap: numOrNull(d[16]),
        valueTraded: numOrNull(d[17]),
        perf1M: numOrNull(d[18]),
        perf3M: numOrNull(d[19]),
        perf1Y: numOrNull(d[20]),
        perfYTD: numOrNull(d[21]),
        rsi: numOrNull(d[22]),
        sectorAvgPe: null,
        sectorAvgPb: null,
      });
    }

    const avgOf = (arr?: number[]) => {
      if (!arr || arr.length === 0) return null;
      const sum = arr.reduce((a, b) => a + b, 0);
      return parseFloat((sum / arr.length).toFixed(2));
    };

    const map = new Map<string, WatchlistMarketQuote>();
    for (const q of tempQuotes) {
      q.sectorAvgPe = avgOf(sectorPeBuckets.get(q.sector));
      q.sectorAvgPb = avgOf(sectorPbBuckets.get(q.sector));
      map.set(q.symbol, q);
    }

    screenerCache = { fetchedAt: Date.now(), quotesBySymbol: map };
    return map;
  } catch (err) {
    console.warn('[WatchlistServer] Screener quote fetch failed:', err);
    return screenerCache?.quotesBySymbol || new Map();
  }
}

export async function getLiveBistPrice(symbol: string): Promise<number | null> {
  const clean = normalizeBistSymbol(symbol);
  const map = await getBistScreenerQuoteMap();
  return map.get(clean)?.price ?? null;
}

interface Xu100Cache {
  fetchedAt: number;
  data: { price: number | null; changePercent: number | null };
}

let xu100Cache: Xu100Cache | null = null;
const XU100_CACHE_TTL_MS = 30 * 1000;

export async function getXu100Benchmark(): Promise<{
  price: number | null;
  changePercent: number | null;
}> {
  if (xu100Cache && Date.now() - xu100Cache.fetchedAt < XU100_CACHE_TTL_MS) {
    return xu100Cache.data;
  }

  try {
    const res = await fetch('https://scanner.tradingview.com/global/scan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      },
      body: JSON.stringify({
        symbols: { tickers: ['BIST:XU100'], query: { types: [] } },
        columns: ['close', 'change'],
      }),
      cache: 'no-store',
    });

    if (!res.ok) throw new Error(`XU100 status ${res.status}`);
    const json = await res.json();
    const row = Array.isArray(json?.data) ? json.data[0]?.d : null;
    const data = {
      price: row ? numOrNull(row[0]) : null,
      changePercent: row ? numOrNull(row[1]) : null,
    };
    xu100Cache = { fetchedAt: Date.now(), data };
    return data;
  } catch (err) {
    console.warn('[WatchlistServer] XU100 fetch failed:', err);
    return xu100Cache?.data || { price: null, changePercent: null };
  }
}
