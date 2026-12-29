import { NextRequest, NextResponse } from 'next/server';
import {
  getAuthenticatedWatchlistUser,
  getWatchlistSupabaseAdmin,
  mapGroupRow,
} from '@/lib/watchlist-server';
import { WATCHLIST_COLOR_PALETTE, WATCHLIST_GROUP_TEMPLATES } from '@/types/watchlist';

export const dynamic = 'force-dynamic';

const MAX_GROUPS_PER_USER = 12;

function sanitizeColor(raw: any): string {
  const str = typeof raw === 'string' ? raw.trim() : '';
  if (/^#[0-9A-Fa-f]{6}$/.test(str)) return str;
  return WATCHLIST_COLOR_PALETTE[0];
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Giriş yapmalısınız.' }, { status: 401 });
    }

    const body = await request.json();
    const admin = getWatchlistSupabaseAdmin();

    // Check existing count
    const { data: existingGroups, error: countErr } = await admin
      .from('user_watchlist_groups')
      .select('id, name, sort_order')
      .eq('user_id', user.id);

    if (countErr) {
      return NextResponse.json({ success: false, error: countErr.message }, { status: 500 });
    }

    const existingList = existingGroups || [];

    // Batch template creation (e.g. "Hazır Listeleri Kur")
    if (body?.useTemplates === true) {
      const existingNames = new Set(existingList.map((g: any) => String(g.name).toLocaleLowerCase('tr-TR')));
      const toInsert = WATCHLIST_GROUP_TEMPLATES.filter(
        (tpl) => !existingNames.has(tpl.name.toLocaleLowerCase('tr-TR'))
      )
        .slice(0, Math.max(0, MAX_GROUPS_PER_USER - existingList.length))
        .map((tpl, idx) => ({
          user_id: user.id,
          name: tpl.name,
          color: tpl.color,
          sort_order: existingList.length + idx,
        }));

      if (toInsert.length === 0) {
        return NextResponse.json({ success: true, groups: [] });
      }

      const { data, error } = await admin
        .from('user_watchlist_groups')
        .insert(toInsert)
        .select('*');

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, groups: (data || []).map(mapGroupRow) });
    }

    // Single group creation
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (name.length < 1 || name.length > 40) {
      return NextResponse.json(
        { success: false, error: 'Liste adı 1 ile 40 karakter arasında olmalıdır.' },
        { status: 400 }
      );
    }

    if (existingList.length >= MAX_GROUPS_PER_USER) {
      return NextResponse.json(
        { success: false, error: `En fazla ${MAX_GROUPS_PER_USER} özel liste oluşturabilirsiniz.` },
        { status: 400 }
      );
    }

    const color = sanitizeColor(body?.color);

    const { data, error } = await admin
      .from('user_watchlist_groups')
      .insert({
        user_id: user.id,
        name,
        color,
        sort_order: existingList.length,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { success: false, error: 'Bu isimde bir listeniz zaten var.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, group: mapGroupRow(data) });
  } catch (e: any) {
    console.error('[POST /api/watchlist/groups] Error:', e);
    return NextResponse.json({ success: false, error: e?.message || 'Liste oluşturulamadı.' }, { status: 500 });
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
    if (!id) {
      return NextResponse.json({ success: false, error: 'Liste kimliği eksik.' }, { status: 400 });
    }

    const updates: Record<string, any> = {};
    if ('name' in body) {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (name.length < 1 || name.length > 40) {
        return NextResponse.json(
          { success: false, error: 'Liste adı 1 ile 40 karakter arasında olmalıdır.' },
          { status: 400 }
        );
      }
      updates.name = name;
    }
    if ('color' in body) {
      updates.color = sanitizeColor(body.color);
    }
    if ('sortOrder' in body && Number.isFinite(Number(body.sortOrder))) {
      updates.sort_order = Math.floor(Number(body.sortOrder));
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'Güncellenecek alan yok.' }, { status: 400 });
    }

    const admin = getWatchlistSupabaseAdmin();
    const { data, error } = await admin
      .from('user_watchlist_groups')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { success: false, error: 'Bu isimde başka bir listeniz zaten var.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, group: mapGroupRow(data) });
  } catch (e: any) {
    console.error('[PATCH /api/watchlist/groups] Error:', e);
    return NextResponse.json({ success: false, error: e?.message || 'Liste güncellenemedi.' }, { status: 500 });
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

    if (!id) {
      return NextResponse.json({ success: false, error: 'Silinecek liste belirtilmelidir.' }, { status: 400 });
    }

    const admin = getWatchlistSupabaseAdmin();
    const { error } = await admin
      .from('user_watchlist_groups')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id });
  } catch (e: any) {
    console.error('[DELETE /api/watchlist/groups] Error:', e);
    return NextResponse.json({ success: false, error: e?.message || 'Liste silinemedi.' }, { status: 500 });
  }
}
