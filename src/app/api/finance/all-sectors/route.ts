import { NextResponse } from "next/server";
import { getAllSectorsIntelligence } from "@/lib/services/all-sectors.service";

export async function GET() {
  try {
    const data = await getAllSectorsIntelligence();
    return NextResponse.json(
      { success: true, data },
      {
        headers: {
          "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300"
        }
      }
    );
  } catch (error: any) {
    console.error("[API /finance/all-sectors] Error:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "Sektör verileri yüklenemedi." },
      { status: 500 }
    );
  }
}
