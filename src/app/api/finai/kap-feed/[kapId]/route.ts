export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { fetchKapDetailText } from '@/lib/kap-mynet-storage';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ kapId: string }> }
) {
  try {
    const { kapId } = await params;
    if (!kapId || !/^[a-zA-Z0-9]{10,40}$/.test(kapId)) {
      return NextResponse.json({ success: false, error: 'Geçersiz KAP bildirim kimliği.' }, { status: 400 });
    }

    const detail = await fetchKapDetailText(kapId);
    return NextResponse.json(
      {
        success: true,
        data: detail,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600',
        },
      }
    );
  } catch (error) {
    console.error('[FinAi KAP Detail API Error]:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'KAP detay metni alınamadı.',
      },
      { status: 500 }
    );
  }
}
