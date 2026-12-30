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
    const symbolsParam = searchParams.get('symbols') || undefined;
    const symbols = symbolsParam
      ? symbolsParam
          .split(',')
          .map((s) => s.trim().toUpperCase().replace(/\.IS$/, ''))
          .filter(Boolean)
      : undefined;
    const onlyMaterial = searchParams.get('onlyMaterial') === 'true';
    const category = searchParams.get('category') || undefined;
    const q = searchParams.get('q') || undefined;
    const month = searchParams.get('month') || undefined;
    const range = searchParams.get('range') || undefined;
    const id = searchParams.get('id') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10) || 1;
    const limit = parseInt(searchParams.get('limit') || '25', 10) || 25;
    const refresh = searchParams.get('refresh') === '1' || searchParams.get('refresh') === 'true';
    const nocache = searchParams.get('nocache') === '1';

    // Sadece ilk sayfa varsayılan yüklemede veya Yenile basıldığında senkronizasyon kontrolü yap
    // (arama, kategori ve sayfa geçişlerinde Cloudflare Worker'ı gereksiz yormaz)
    const shouldCheckFreshness = refresh || (page === 1 && !q && !category && !month && !range && !symbols?.length);
    const freshness = shouldCheckFreshness
      ? await ensureKapArchiveFreshWithStatus({ force: refresh })
      : { synced: false, status: 'fresh' as const, cooldownRemainingSec: 0 };

    const result = await queryKapArchive({
      symbol,
      symbols,
      onlyMaterial,
      category,
      q,
      month,
      range,
      id,
      page,
      limit,
    });

    return NextResponse.json(
      {
        success: true,
        data: result.items,
        pinnedItem: result.pinnedItem,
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
