export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { normalizeSymbol } from "@/lib/api/finai-symbol";
import { getSelfRenewingBilanco } from "@/lib/bilanco-service";
import { getQuarterlyUsdTryRates } from "@/lib/usdtry-quarterly-rates";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> }
) {
  try {
    const { symbol: rawSymbol } = await params;
    const symbol = normalizeSymbol(rawSymbol);

    if (!symbol) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_SYMBOL",
            message: "Geçersiz hisse sembolü."
          }
        },
        { status: 400 }
      );
    }

    const { searchParams, origin } = new URL(request.url);
    const forceRefresh = searchParams.get("refresh") === "1" || searchParams.get("refresh") === "true";
    const skipLiveSync = searchParams.get("archiveOnly") === "1";

    const result = await getSelfRenewingBilanco(symbol, {
      originUrl: origin,
      forceRefresh,
      skipLiveSync
    });

    if (!result) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "NOT_FOUND",
            message: `${symbol} için resmi BIST bilanço verisi bulunamadı.`
          }
        },
        { status: 404 }
      );
    }

    const cacheHeader = forceRefresh
      ? "no-store"
      : result.meta.inEarningsWindow
      ? "public, s-maxage=900, stale-while-revalidate=3600"
      : "public, s-maxage=21600, stale-while-revalidate=86400";

    const fxRates = await getQuarterlyUsdTryRates(result.data.donemler);

    return NextResponse.json(
      {
        success: true,
        symbol,
        data: result.data,
        fxRates,
        meta: result.meta
      },
      {
        status: 200,
        headers: {
          "Cache-Control": cacheHeader
        }
      }
    );
  } catch (err: any) {
    console.error("[API /api/finai/bilanco] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: err?.message || "Bilanço verileri yüklenirken bir hata oluştu."
        }
      },
      { status: 500 }
    );
  }
}
