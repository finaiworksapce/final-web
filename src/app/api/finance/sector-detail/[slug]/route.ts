import { NextResponse } from "next/server";
import { getSectorDefinitionBySlug } from "@/lib/seo-bilanco-helper";
import { getSectorDetailIntelligence } from "@/lib/services/all-sectors.service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const def = getSectorDefinitionBySlug(slug);
    if (!def) {
      return NextResponse.json({ error: "Sektör bulunamadı" }, { status: 404 });
    }
    const detail = await getSectorDetailIntelligence(def.slug);
    if (!detail) {
      return NextResponse.json({ error: "Sektör verisi yok" }, { status: 404 });
    }
    return NextResponse.json(detail, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120"
      }
    });
  } catch (err) {
    console.error("[API /api/finance/sector-detail] error:", err);
    return NextResponse.json({ error: "Veri alınamadı" }, { status: 500 });
  }
}
