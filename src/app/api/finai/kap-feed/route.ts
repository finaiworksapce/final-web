export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { queryKapArchive, ensureKapArchiveFresh, KAP_CATEGORY_GUIDE } from '@/lib/kap-mynet-storage';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol') || undefined;
    const onlyMaterial = searchParams.get('onlyMaterial') === 'true';
    const category = searchParams.get('category') || undefined;
    const q = searchParams.get('q') || undefined;
    const month = searchParams.get('month') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10) || 1;
    const limit = parseInt(searchParams.get('limit') || '25', 10) || 25;
    const refresh = searchParams.get('refresh') === '1' || searchParams.get('refresh') === 'true';

    // Kendi kendini yenileyen senkronizasyon: arşiv 10 dk+ eskiyse (veya Yenile tıklandıysa) farkı otomatik çeker
    const didSync = await ensureKapArchiveFresh({ force: refresh });

    const result = await queryKapArchive({
      symbol,
      onlyMaterial,
      category,
      q,
      month,
      page,
      limit,
    });

    return NextResponse.json(
      {
        success: true,
        data: result.items,
        meta: {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          limit,
          categories: result.categories,
          categoryGuide: KAP_CATEGORY_GUIDE,
          autoSynced: didSync,
          archive: result.index
            ? {
                lastSyncedAt: result.index.lastSyncedAt,
                sinceDate: result.index.sinceDate,
                totalCount: result.index.totalCount,
                totalMaterialCount: result.index.totalMaterialCount,
                months: result.index.months.map((m) => m.month),
              }
            : null,
        },
      },
      {
        headers: {
          'Cache-Control':
            refresh || didSync
              ? 'no-store, max-age=0'
              : 'public, s-maxage=60, stale-while-revalidate=120',
        },
      }
    );
  } catch (error) {
    console.error('[FinAi KAP Feed API Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'KAP haber akışı alınamadı.',
      },
      { status: 500 }
    );
  }
}
