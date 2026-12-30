import { NextResponse } from 'next/server';
import { fetchStockFundamentals } from '@/lib/fundamentals-service';
import { calculateFinancialRatios } from '@/lib/financial-ratio-engine';
import { fetchTvScreenerRatios } from '@/lib/services/tv-screener-ratios.service';
import { reconcileRatiosWithOfficialBilanco } from '@/lib/official-bilanco-ratios';

export async function GET(request: Request) {
  try {
    const { searchParams, origin } = new URL(request.url);
    const symbolParam = searchParams.get('symbol');

    if (!symbolParam) {
      return NextResponse.json(
        { error: 'Symbol parameter is required (e.g. ?symbol=THYAO)' },
        { status: 400 }
      );
    }

    const cleanSymbol = symbolParam.toUpperCase().replace(/^BIST:/, '').replace(/\.IS$/, '').trim();

    // 1. Primary Engine: TradingView Screener reconciled against FinAi Official BIST Bilanço (TTM)
    const screenerRatios = await fetchTvScreenerRatios(cleanSymbol);
    if (screenerRatios) {
      const verifiedRatios = await reconcileRatiosWithOfficialBilanco(
        cleanSymbol,
        screenerRatios,
        origin
      );
      return NextResponse.json(
        {
          success: true,
          data: verifiedRatios
        },
        {
          headers: {
            'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300'
          }
        }
      );
    }

    // 2. Fallback: Local Fundamentals & Financial Ratio Engine if ticker not found on Turkey Screener
    const fundamentals = await fetchStockFundamentals(cleanSymbol);

    let livePrice: number | null = null;
    try {
      const yfRes = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${cleanSymbol}.IS?range=1d&interval=1d`,
        { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }
      );
      if (yfRes.ok) {
        const yfJson = await yfRes.json();
        const close = yfJson?.chart?.result?.[0]?.meta?.regularMarketPrice;
        if (close != null && !isNaN(close) && close > 0) {
          livePrice = Number(close);
        }
      }
    } catch (e) {
      console.warn(`Yahoo live price lookup fallback failed for ${cleanSymbol}:`, e);
    }

    const ratioResults = calculateFinancialRatios(fundamentals, livePrice);

    return NextResponse.json({
      success: true,
      data: ratioResults
    });
  } catch (error: any) {
    console.error('Error in /api/finance/ratios:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to calculate financial ratios' },
      { status: 500 }
    );
  }
}
