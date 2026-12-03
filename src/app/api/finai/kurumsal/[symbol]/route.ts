import { NextRequest, NextResponse } from "next/server";
import { getSelfRenewingKurumsal } from "@/lib/kurumsal-service";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ symbol: string }> }
) {
  try {
    const { symbol: rawSymbol } = await params;
    const symbol = (rawSymbol || "").toUpperCase().replace(/\.IS$/, "").trim();
    if (!symbol) {
      return NextResponse.json(
        { success: false, error: "Geçersiz sembol." },
        { status: 400 }
      );
    }

    const forceRefresh = request.nextUrl.searchParams.get("refresh") === "1";
    const originUrl = request.nextUrl.origin;

    const data = await getSelfRenewingKurumsal(symbol, {
      originUrl,
      forceRefresh
    });

    if (!data) {
      return NextResponse.json(
        { success: false, error: "Kurumsal veri bulunamadı." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400"
        }
      }
    );
  } catch (err: any) {
    console.error("[API /finai/kurumsal] Error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Kurumsal veri alınamadı." },
      { status: 500 }
    );
  }
}
