export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  queryKapArchive,
  ensureKapArchiveFreshWithStatus,
  KAP_CATEGORY_GUIDE,
} from '@/lib/kap-mynet-storage';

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
    const nocache = searchParams.get('nocache') === '1';

    // Kendi kendini yenileyen senkronizasyon: arşiv 10 dk+ eskiyse (veya Yenile tıklandıysa) farkı otomatik çeker
    const freshness = await ensureKapArchiveFreshWithStatus({ force: refresh });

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
          limit: result.limit,
          categories: result.categories,
          categoryGuide: KAP_CATEGORY_GUIDE,
          autoSynced: freshness.synced,
          refreshStatus: freshness.status,
          cooldownRemainingSec: freshness.cooldownRemainingSec,
          archive: result.index
            ? {
                lastSyncedAt: result.index.lastSyncedAt,
                sinceDate: result.index.sinceDate,
                totalCount: result.searchableCount || result.index.totalCount,
                totalArchivedCount: result.index.totalCount,
                totalMaterialCount: result.index.totalMaterialCount,
                months: result.index.months.map((m) => m.month),
              }
            : null,
        },
      },
      {
        headers: {
          'Cache-Control':
            refresh || nocache || freshness.synced
              ? 'no-store, max-age=0'
              : 'public, s-maxage=30, stale-while-revalidate=60',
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
