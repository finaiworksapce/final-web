export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { fetchKapDetailText, KapDetailNotFoundError } from '@/lib/kap-mynet-storage';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ kapId: string }> }
) {
  try {
    const { kapId } = await params;
    if (!kapId || !/^(?:[a-f0-9]{24}|\d{5,12})$/i.test(kapId)) {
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
    if (error instanceof KapDetailNotFoundError) {
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 404 }
      );
    }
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
