import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSelfRenewingBilanco } from "@/lib/bilanco-service";
import { getScheduledEarningsFeed } from "@/lib/earnings-calendar-feed";
import {
  POPULAR_BIST_SYMBOLS,
  getSectorDefinitionByName,
  isNonCorporateInstrument,
  recordSymbolBilancoRefresh,
} from "@/lib/seo-bilanco-helper";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const maxDuration = 60;

/**
 * Otomatik Bilanço & SEO Güncellik Senkronizasyon Cron Rotası
 *
 * Görevleri:
 * 1. Aktif bilanço penceresindeki (D-1 .. D+5 gün) şirketleri canlı takvimden otomatik tespit eder.
 * 2. Kalan bütçe ile BIST 100 öncelikli hisseleri rotasyonla tarar (yeni açıklanan çeyrek kontrolü).
 * 3. Yeni çeyrek veya aktif bilanço penceresi tespit edildiğinde Next.js On-Demand ISR
 *    (revalidatePath) ile /varlik/[symbol], /varlik/[symbol]/bilanco, ilgili sektör sayfası,
 *    /varlik hub, /haberler/bilanco ve /sitemap.xml sayfalarını anında tazeler.
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  const isVercelCron = request.headers.get("x-vercel-cron") === "1";
  const hasValidAuth = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isVercelCron && !hasValidAuth) {
    return NextResponse.json({ success: false, error: "Yetkisiz istek" }, { status: 401 });
  }

  const startedAt = Date.now();

  try {
    const { searchParams, origin } = new URL(request.url);
    const manualSymbolsParam = searchParams.get("symbols");
    const forceHubRevalidate = searchParams.get("revalidateHubs") === "1";

    const candidateSet = new Set<string>();
    const earningsWindowSymbols = new Set<string>();

    if (manualSymbolsParam) {
      for (const raw of manualSymbolsParam.split(",")) {
        const sym = raw.toUpperCase().replace(".IS", "").trim();
        if (/^[A-Z0-9]{2,10}$/.test(sym) && !isNonCorporateInstrument(sym)) {
          candidateSet.add(sym);
        }
      }
    } else {
      // 1. Canlı bilanço takviminden D-1 .. D+5 penceresindeki şirketleri al
      const feed = await getScheduledEarningsFeed(true).catch(() => []);
      for (const entry of feed) {
        if (entry.daysSinceRelease >= -1 && entry.daysSinceRelease <= 5) {
          const sym = entry.symbol.toUpperCase().trim();
          if (/^[A-Z0-9]{2,10}$/.test(sym) && !isNonCorporateInstrument(sym)) {
            candidateSet.add(sym);
            earningsWindowSymbols.add(sym);
          }
        }
      }

      // 2. BIST 100 öncelikli hisselerden günlük/saatlik rotasyonla ek tarama (toplam maks 20 sembol)
      const now = new Date();
      const slot = (now.getUTCDate() * 2 + (now.getUTCHours() >= 12 ? 1 : 0)) % 5;
      const sliceSize = 20;
      const startIdx = slot * sliceSize;
      const rotationSlice = POPULAR_BIST_SYMBOLS.slice(startIdx, startIdx + sliceSize);
      for (const sym of rotationSlice) {
        if (candidateSet.size >= 24) break;
        if (!isNonCorporateInstrument(sym)) {
          candidateSet.add(sym);
        }
      }
    }

    const candidates = Array.from(candidateSet).slice(0, 30);
    const updatedSymbols: string[] = [];
    const newQuartersBySymbol: Record<string, string[]> = {};
    const revalidatedPaths = new Set<string>();

    // Kontrollü paralellik (4'lü gruplar) ile canlı bilanço senkronizasyonu
    const BATCH_SIZE = 4;
    for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
      const batch = candidates.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map(async (symbol) => {
          const res = await getSelfRenewingBilanco(symbol, {
            originUrl: origin,
            forceRefresh: true,
          });
          return { symbol, res };
        })
      );

      for (const outcome of results) {
        if (outcome.status !== "fulfilled" || !outcome.value.res) continue;
        const { symbol, res } = outcome.value;
        const hasNewQuarters = res.meta.newQuartersAdded.length > 0;
        const isInWindow = res.meta.inEarningsWindow || earningsWindowSymbols.has(symbol);

        if (hasNewQuarters || isInWindow || Boolean(manualSymbolsParam)) {
          recordSymbolBilancoRefresh(symbol, res.meta.syncedAt, res.data);
          if (hasNewQuarters) {
            updatedSymbols.push(symbol);
            newQuartersBySymbol[symbol] = res.meta.newQuartersAdded;
          }

          const assetPath = `/varlik/${symbol}`;
          const bilancoPath = `/varlik/${symbol}/bilanco`;
          revalidatePath(assetPath);
          revalidatePath(bilancoPath);
          revalidatedPaths.add(assetPath);
          revalidatedPaths.add(bilancoPath);

          const sectorDef = getSectorDefinitionByName(res.data.sektor);
          if (sectorDef) {
            const sectorPath = `/varlik/sektor/${sectorDef.slug}`;
            revalidatePath(sectorPath);
            revalidatedPaths.add(sectorPath);
          }
        }
      }
    }

    // Hub, Bilanço Takvimi ve Sitemap'i tazele
    if (
      updatedSymbols.length > 0 ||
      earningsWindowSymbols.size > 0 ||
      forceHubRevalidate ||
      Boolean(manualSymbolsParam)
    ) {
      for (const hubPath of ["/varlik", "/haberler/bilanco", "/sitemap.xml"]) {
        revalidatePath(hubPath);
        revalidatedPaths.add(hubPath);
      }
    } else {
      // En azından günlük canlı takvim sayfasını taze tut
      revalidatePath("/haberler/bilanco");
      revalidatedPaths.add("/haberler/bilanco");
    }

    return NextResponse.json({
      success: true,
      syncedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      checkedCount: candidates.length,
      earningsWindowCount: earningsWindowSymbols.size,
      updatedSymbols,
      newQuartersBySymbol,
      revalidatedCount: revalidatedPaths.size,
      revalidatedPaths: Array.from(revalidatedPaths),
    });
  } catch (err: any) {
    console.error("[CRON /api/cron/bilanco-seo-sync] Error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Bilanço SEO senkronizasyonunda beklenmeyen hata oluştu.",
      },
      { status: 500 }
    );
  }
}
