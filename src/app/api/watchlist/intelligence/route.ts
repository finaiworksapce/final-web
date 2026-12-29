import { NextRequest, NextResponse } from 'next/server';
import {
  getAuthenticatedWatchlistUser,
  getBistScreenerQuoteMap,
  getXu100Benchmark,
} from '@/lib/watchlist-server';
import { queryKapArchive, type MynetKapItem } from '@/lib/kap-mynet-storage';
import {
  normalizeBistSymbol,
  type WatchlistMarketQuote,
  type Xu100Benchmark,
} from '@/types/watchlist';

export const dynamic = 'force-dynamic';

interface IntelCacheEntry {
  fetchedAtMs: number;
  fetchedAt: string;
  quotes: Record<string, WatchlistMarketQuote>;
  xu100: Xu100Benchmark;
  quoteSourceOk: boolean;
  kapItems: MynetKapItem[];
}

const INTEL_CACHE = new Map<string, IntelCacheEntry>();
const INTEL_CACHE_TTL_MS = 20 * 1000;
const MAX_INTEL_CACHE_KEYS = 80;

export async function GET(request: NextRequest) {
  try {
    // Enforce authenticated user session to prevent abuse / Worker CPU exhaustion
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'İstihbarat verisi için giriş yapmalısınız.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawSymbols = searchParams.get('symbols') || '';
    const includeKap = searchParams.get('includeKap') !== '0';
    const forceFresh = searchParams.get('fresh') === '1';

    const symbols = Array.from(
      new Set(
        rawSymbols
          .split(',')
          .map((s) => normalizeBistSymbol(s))
          .filter((s) => s.length >= 2 && s.length <= 12)
      )
    )
      .sort()
      .slice(0, 60);

    if (symbols.length === 0) {
      return NextResponse.json({
        success: true,
        quotes: {},
        xu100: { price: null, changePercent: null },
        quoteSourceOk: true,
        kapItems: [],
        fetchedAt: new Date().toISOString(),
      });
    }

    const cacheKey = `${includeKap ? 'k1' : 'k0'}:${symbols.join(',')}`;
    const cached = !forceFresh ? INTEL_CACHE.get(cacheKey) : undefined;
    if (cached && Date.now() - cached.fetchedAtMs < INTEL_CACHE_TTL_MS) {
      return NextResponse.json(
        {
          success: true,
          quotes: cached.quotes,
          xu100: cached.xu100,
          quoteSourceOk: cached.quoteSourceOk,
          kapItems: cached.kapItems,
          fetchedAt: cached.fetchedAt,
        },
        {
          headers: {
            'Cache-Control': 'private, max-age=15, stale-while-revalidate=30',
          },
        }
      );
    }

    const [quoteMap, xu100, kapResult] = await Promise.all([
      getBistScreenerQuoteMap(),
      getXu100Benchmark(),
      includeKap
        ? queryKapArchive({ symbols, limit: 60, page: 1 }).catch((err) => {
            console.warn('[WatchlistIntelligence] KAP archive query failed:', err);
            return { items: [] as MynetKapItem[] };
          })
        : Promise.resolve({ items: [] as MynetKapItem[] }),
    ]);

    const quotes: Record<string, WatchlistMarketQuote> = {};
    for (const sym of symbols) {
      const q = quoteMap.get(sym);
      if (q) {
        quotes[sym] = q;
      }
    }

    const quoteSourceOk = quoteMap.size > 0;
    const fetchedAt = new Date().toISOString();
    const kapItems = kapResult.items || [];

    if (INTEL_CACHE.size >= MAX_INTEL_CACHE_KEYS) {
      const oldestKey = INTEL_CACHE.keys().next().value;
      if (oldestKey) INTEL_CACHE.delete(oldestKey);
    }
    INTEL_CACHE.set(cacheKey, {
      fetchedAtMs: Date.now(),
      fetchedAt,
      quotes,
      xu100,
      quoteSourceOk,
      kapItems,
    });

    return NextResponse.json(
      {
        success: true,
        quotes,
        xu100,
        quoteSourceOk,
        kapItems,
        fetchedAt,
      },
      {
        headers: {
          'Cache-Control': 'private, max-age=15, stale-while-revalidate=30',
        },
      }
    );
  } catch (e: any) {
    console.error('[GET /api/watchlist/intelligence] Error:', e);
    return NextResponse.json(
      {
        success: false,
        quotes: {},
        xu100: { price: null, changePercent: null },
        quoteSourceOk: false,
        kapItems: [],
        error: e?.message || 'İstihbarat verisi alınamadı.',
        fetchedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  }
}
