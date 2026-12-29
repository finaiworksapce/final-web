import { NextRequest, NextResponse } from 'next/server';
import { getBistScreenerQuoteMap } from '@/lib/watchlist-server';
import { queryKapArchive, type MynetKapItem } from '@/lib/kap-mynet-storage';
import { normalizeBistSymbol, WatchlistMarketQuote } from '@/types/watchlist';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawSymbols = searchParams.get('symbols') || '';
    const includeKap = searchParams.get('includeKap') !== '0';

    const symbols = Array.from(
      new Set(
        rawSymbols
          .split(',')
          .map((s) => normalizeBistSymbol(s))
          .filter((s) => s.length >= 2 && s.length <= 12)
      )
    ).slice(0, 60);

    if (symbols.length === 0) {
      return NextResponse.json({
        success: true,
        quotes: {},
        kapItems: [],
        fetchedAt: new Date().toISOString(),
      });
    }

    const [quoteMap, kapResult] = await Promise.all([
      getBistScreenerQuoteMap(),
      includeKap
        ? queryKapArchive({ symbols, limit: 40, page: 1 }).catch((err) => {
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

    return NextResponse.json(
      {
        success: true,
        quotes,
        kapItems: kapResult.items || [],
        fetchedAt: new Date().toISOString(),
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
        kapItems: [],
        error: e?.message || 'İstihbarat verisi alınamadı.',
        fetchedAt: new Date().toISOString(),
      },
      { status: 200 }
    );
  }
}
