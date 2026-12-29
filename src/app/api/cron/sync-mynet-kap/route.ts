export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextRequest, NextResponse } from 'next/server';
import { syncMynetKapArchive } from '@/lib/kap-mynet-storage';

/**
 * Kendi Kendini Yenileyen Mynet KAP -> Supabase File Storage Senkronizasyon Cron Rotası
 * Mevcut Postgres veritabanına 0 bayt yük bindirir; tüm yeni KAP bildirimlerini
 * kap-archive File Storage bucket'ına aylık sıkıştırılmış .json.gz olarak işler.
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  const isVercelCron = request.headers.get('x-vercel-cron') === '1';
  const hasValidAuth = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isVercelCron && !hasValidAuth) {
    return NextResponse.json({ success: false, error: 'Yetkisiz istek' }, { status: 401 });
  }

  try {
    const stats = await syncMynetKapArchive({
      sinceDate: '2026-12-01T00:00:00+03:00',
      maxBatches: 50, // Up to 1000 new KAP items per sync run
    });

    return NextResponse.json({
      success: true,
      message: 'Mynet KAP File Storage senkronizasyonu tamamlandı.',
      stats,
    });
  } catch (error) {
    console.error('[CRON SYNC MYNET KAP ERROR]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Senkronizasyon hatası',
      },
      { status: 500 }
    );
  }
}
