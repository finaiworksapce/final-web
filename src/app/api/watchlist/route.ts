import { NextRequest, NextResponse } from 'next/server';
import {
  getAuthenticatedWatchlistUser,
  getLiveBistPrice,
  getUserActivePortfolioSymbols,
  getWatchlistSupabaseAdmin,
  isValidBistStockSymbol,
  mapGroupRow,
  mapItemRow,
  resolveBistDisplayName,
} from '@/lib/watchlist-server';
import { normalizeBistSymbol, WatchlistPriority } from '@/types/watchlist';

export const dynamic = 'force-dynamic';

function isMissingTableError(err: any): boolean {
  const msg = String(err?.message || '').toLowerCase();
  return err?.code === '42P01' || msg.includes('does not exist') || msg.includes('schema cache');
}

function parseOptionalPrice(val: any): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return parseFloat(num.toFixed(4));
}

function parsePriority(val: any): WatchlistPriority {
  if (val === 'high' || val === 'low' || val === 'medium') return val;
  return 'medium';
}

function sanitizeTags(raw: any): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw
        .map((t) => String(t || '').trim())
        .filter((t) => t.length > 0 && t.length <= 32)
    )
  ).slice(0, 8);
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Favorilerinizi görmek için giriş yapmalısınız.' },
        { status: 401 }
      );
    }

    const admin = getWatchlistSupabaseAdmin();
    const [groupsRes, itemsRes, portfolioSet] = await Promise.all([
      admin
        .from('user_watchlist_groups')
        .select('*')
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true }),
      admin
        .from('user_watchlist_items')
        .select('*')
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      getUserActivePortfolioSymbols(user.id),
    ]);

    if (groupsRes.error || itemsRes.error) {
      const err = groupsRes.error || itemsRes.error;
      if (isMissingTableError(err)) {
        return NextResponse.json({
          success: true,
          migrationRequired: true,
          groups: [],
          items: [],
          portfolioSymbols: Array.from(portfolioSet),
        });
      }
      return NextResponse.json({ success: false, error: err?.message || 'Veri alınamadı.' }, { status: 500 });
    }

    const rawItems = (itemsRes.data || []).map(mapItemRow);

    // Belt-and-suspenders strict separation: if any item is now in portfolio, remove it cleanly
    const staleInPortfolio = rawItems.filter((item) => portfolioSet.has(item.symbol));
    if (staleInPortfolio.length > 0) {
      const idsToRemove = staleInPortfolio.map((i) => i.id);
      await admin
        .from('user_watchlist_items')
        .delete()
        .eq('user_id', user.id)
        .in('id', idsToRemove);
    }

    const cleanItems = rawItems.filter((item) => !portfolioSet.has(item.symbol));
    const groups = (groupsRes.data || []).map(mapGroupRow);

    return NextResponse.json({
      success: true,
      groups,
      items: cleanItems,
      portfolioSymbols: Array.from(portfolioSet),
    });
  } catch (e: any) {
    console.error('[GET /api/watchlist] Error:', e);
    return NextResponse.json({ success: false, error: e?.message || 'Sistem hatası.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Favori eklemek için giriş yapmalısınız.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const symbol = normalizeBistSymbol(String(body?.symbol || ''));

    if (!isValidBistStockSymbol(symbol)) {
      return NextResponse.json(
        { success: false, error: 'Yalnızca geçerli BIST hisse senetleri favorilenebilir.' },
        { status: 400 }
      );
    }

    // Strict Portfolio Separation: block adding if symbol is currently held in portfolio
    const portfolioSet = await getUserActivePortfolioSymbols(user.id);
    if (portfolioSet.has(symbol)) {
      return NextResponse.json(
        {
          success: false,
          code: 'IN_PORTFOLIO',
          error: `${symbol} zaten portföyünüzde yer alıyor. Favoriler yalnızca portföy dışı takip içindir.`,
        },
        { status: 409 }
      );
    }

    let addedPrice = parseOptionalPrice(body?.addedPrice);
    if (addedPrice === null) {
      addedPrice = await getLiveBistPrice(symbol);
    }

    const targetBuyPrice = parseOptionalPrice(body?.targetBuyPrice);
    let targetBuyLow = parseOptionalPrice(body?.targetBuyLow);
    if (targetBuyPrice !== null && targetBuyLow !== null && targetBuyLow > targetBuyPrice) {
      targetBuyLow = null;
    }

    const priority = parsePriority(body?.priority);
    const thesisTags = sanitizeTags(body?.thesisTags);
    const noteRaw = typeof body?.note === 'string' ? body.note.trim().slice(0, 500) : null;
    const note = noteRaw && noteRaw.length > 0 ? noteRaw : null;
    const groupId = typeof body?.groupId === 'string' && body.groupId.trim() ? body.groupId.trim() : null;
    const displayName = resolveBistDisplayName(symbol, body?.displayName);

    const admin = getWatchlistSupabaseAdmin();

    // Verify group ownership if groupId provided
    if (groupId) {
      const { data: grp } = await admin
        .from('user_watchlist_groups')
        .select('id')
        .eq('id', groupId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!grp) {
        return NextResponse.json({ success: false, error: 'Seçilen liste bulunamadı.' }, { status: 400 });
      }
    }

    const { data, error } = await admin
      .from('user_watchlist_items')
      .upsert(
        {
          user_id: user.id,
          symbol,
          display_name: displayName,
          group_id: groupId,
          added_price: addedPrice,
          target_buy_price: targetBuyPrice,
          target_buy_low: targetBuyLow,
          priority,
          thesis_tags: thesisTags,
          note,
        },
        { onConflict: 'user_id,symbol' }
      )
      .select('*')
      .single();

    if (error) {
      if (isMissingTableError(error)) {
        return NextResponse.json(
          { success: false, code: 'MIGRATION_REQUIRED', error: 'Favoriler veritabanı tablosu henüz oluşturulmamış.' },
          { status: 503 }
        );
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, item: mapItemRow(data) });
  } catch (e: any) {
    console.error('[POST /api/watchlist] Error:', e);
    return NextResponse.json({ success: false, error: e?.message || 'Favori eklenemedi.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const body = await request.json();
    const id = typeof body?.id === 'string' ? body.id.trim() : '';
    const symbol = body?.symbol ? normalizeBistSymbol(String(body.symbol)) : '';

    if (!id && !symbol) {
      return NextResponse.json({ success: false, error: 'Güncellenecek kayıt belirtilmelidir.' }, { status: 400 });
    }

    const admin = getWatchlistSupabaseAdmin();
    const updates: Record<string, any> = {};

    if ('groupId' in body) {
      const nextGroupId =
        typeof body.groupId === 'string' && body.groupId.trim() ? body.groupId.trim() : null;
      if (nextGroupId) {
        const { data: grp } = await admin
          .from('user_watchlist_groups')
          .select('id')
          .eq('id', nextGroupId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (!grp) {
          return NextResponse.json({ success: false, error: 'Seçilen liste bulunamadı.' }, { status: 400 });
        }
      }
      updates.group_id = nextGroupId;
    }

    if ('targetBuyPrice' in body) {
      updates.target_buy_price = parseOptionalPrice(body.targetBuyPrice);
    }

    if ('targetBuyLow' in body) {
      updates.target_buy_low = parseOptionalPrice(body.targetBuyLow);
    }

    if (
      updates.target_buy_price !== undefined &&
      updates.target_buy_low !== undefined &&
      updates.target_buy_price !== null &&
      updates.target_buy_low !== null &&
      updates.target_buy_low > updates.target_buy_price
    ) {
      updates.target_buy_low = null;
    }

    if ('priority' in body) {
      updates.priority = parsePriority(body.priority);
    }

    if ('thesisTags' in body) {
      updates.thesis_tags = sanitizeTags(body.thesisTags);
    }

    if ('note' in body) {
      const cleaned = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
      updates.note = cleaned.length > 0 ? cleaned : null;
    }

    if ('sortOrder' in body && Number.isFinite(Number(body.sortOrder))) {
      updates.sort_order = Math.floor(Number(body.sortOrder));
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'Güncellenecek alan bulunamadı.' }, { status: 400 });
    }

    let query = admin
      .from('user_watchlist_items')
      .update(updates)
      .eq('user_id', user.id);

    if (id) {
      query = query.eq('id', id);
    } else {
      query = query.eq('symbol', symbol);
    }

    const { data, error } = await query.select('*').single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, item: mapItemRow(data) });
  } catch (e: any) {
    console.error('[PATCH /api/watchlist] Error:', e);
    return NextResponse.json({ success: false, error: e?.message || 'Güncelleme başarısız.' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Yetkisiz erişim.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const { searchParams } = new URL(request.url);
    const id = typeof body?.id === 'string' ? body.id.trim() : searchParams.get('id') || '';
    const symbol = normalizeBistSymbol(String(body?.symbol || searchParams.get('symbol') || ''));

    if (!id && !symbol) {
      return NextResponse.json({ success: false, error: 'Silinecek hisse belirtilmelidir.' }, { status: 400 });
    }

    const admin = getWatchlistSupabaseAdmin();
    let query = admin.from('user_watchlist_items').delete().eq('user_id', user.id);
    if (id) {
      query = query.eq('id', id);
    } else {
      query = query.eq('symbol', symbol);
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, symbol: symbol || undefined, id: id || undefined });
  } catch (e: any) {
    console.error('[DELETE /api/watchlist] Error:', e);
    return NextResponse.json({ success: false, error: e?.message || 'Silme işlemi başarısız.' }, { status: 500 });
  }
}
