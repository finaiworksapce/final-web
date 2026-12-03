import { NextResponse } from "next/server";
import { getSectorPeersAnalysis } from "@/lib/services/sector-peers.service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const symbolParam = searchParams.get("symbol");

    if (!symbolParam) {
      return NextResponse.json(
        { success: false, error: "symbol parametresi gereklidir (ör. ?symbol=AEFES)" },
        { status: 400 }
      );
    }

    const cleanSymbol = symbolParam.toUpperCase().replace(/\.IS$/, "").trim();
    const data = await getSectorPeersAnalysis(cleanSymbol);

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Bu hisse için sektör rakip verisi bulunamadı." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300"
        }
      }
    );
  } catch (error: any) {
    console.error("[API /finance/sector-peers] Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Sektör rakipleri hesaplanamadı." },
      { status: 500 }
    );
  }
}
