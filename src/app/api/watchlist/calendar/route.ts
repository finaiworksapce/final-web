import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedWatchlistUser } from '@/lib/watchlist-server';
import type { FavoriteCalendarEvent, FavoriteCalendarEventType } from '@/types/watchlist';

export const dynamic = 'force-dynamic';

const BUCKET_NAME = 'kap-archive';
const MAX_CALENDAR_FAVORITES = 100;
const VALID_TYPES = new Set<FavoriteCalendarEventType>([
  'ECONOMIC',
  'DIVIDEND',
  'EARNINGS',
  'CAPITAL',
  'IPO',
]);

function getStorageConfig() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) {
    throw new Error('Supabase Storage yapılandırması eksik.');
  }
  return { url, serviceKey };
}

function getUserObjectPath(userId: string): string {
  const safeId = userId.replace(/[^a-zA-Z0-9_-]/g, '');
  return `user-calendar-favorites/${safeId}.json`;
}

async function readUserCalendarFavorites(userId: string): Promise<FavoriteCalendarEvent[]> {
  const { url, serviceKey } = getStorageConfig();
  const objPath = getUserObjectPath(userId);
  const res = await fetch(`${url}/storage/v1/object/${BUCKET_NAME}/${objPath}?t=${Date.now()}`, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    cache: 'no-store',
  });
  if (res.status === 404 || res.status === 400) return [];
  if (!res.ok) {
    throw new Error(`Takvim favorileri okunamadı (${res.status}).`);
  }
  const parsed = (await res.json().catch(() => [])) as unknown;
  return Array.isArray(parsed) ? (parsed as FavoriteCalendarEvent[]) : [];
}

async function saveUserCalendarFavorites(
  userId: string,
  events: FavoriteCalendarEvent[]
): Promise<void> {
  const { url, serviceKey } = getStorageConfig();
  const objPath = getUserObjectPath(userId);
  const body = new TextEncoder().encode(JSON.stringify(events));
  const res = await fetch(`${url}/storage/v1/object/${BUCKET_NAME}/${objPath}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
      'Cache-Control': 'no-cache, max-age=0',
    },
    body,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Takvim favorileri kaydedilemedi (${res.status}): ${errText}`);
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Giriş yapmalısınız.' }, { status: 401 });
    }
    const events = await readUserCalendarFavorites(user.id);
    return NextResponse.json(
      { success: true, events },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Takvim favorileri alınamadı.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Giriş yapmalısınız.' }, { status: 401 });
    }
    const body = (await request.json().catch(() => null)) as Partial<FavoriteCalendarEvent> | null;
    if (!body || typeof body.eventKey !== 'string' || !body.eventKey.trim()) {
      return NextResponse.json({ success: false, error: 'Geçersiz etkinlik anahtarı.' }, { status: 400 });
    }
    const type = body.type as FavoriteCalendarEventType;
    if (!VALID_TYPES.has(type)) {
      return NextResponse.json({ success: false, error: 'Geçersiz takvim türü.' }, { status: 400 });
    }

    const cleanEvent: FavoriteCalendarEvent = {
      eventKey: body.eventKey.trim().slice(0, 180),
      type,
      typeLabel: String(body.typeLabel || 'Takvim').trim().slice(0, 40),
      title: String(body.title || '').trim().slice(0, 180),
      subtitle: body.subtitle ? String(body.subtitle).trim().slice(0, 180) : undefined,
      symbol: body.symbol ? String(body.symbol).toUpperCase().trim().slice(0, 12) : undefined,
      countryCode: body.countryCode ? String(body.countryCode).toUpperCase().trim().slice(0, 8) : undefined,
      dateStr: String(body.dateStr || 'Yakında').trim().slice(0, 60),
      isoDate: body.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(body.isoDate) ? body.isoDate : undefined,
      timeStr: body.timeStr ? String(body.timeStr).trim().slice(0, 20) : undefined,
      href: body.href ? String(body.href).trim().slice(0, 220) : undefined,
      createdAt: new Date().toISOString(),
    };

    const existing = await readUserCalendarFavorites(user.id);
    const filtered = existing.filter((e) => e.eventKey !== cleanEvent.eventKey);
    const next = [cleanEvent, ...filtered].slice(0, MAX_CALENDAR_FAVORITES);
    await saveUserCalendarFavorites(user.id, next);

    return NextResponse.json({ success: true, event: cleanEvent, events: next });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Takvim favorisi eklenemedi.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getAuthenticatedWatchlistUser(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Giriş yapmalısınız.' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const eventKey = (searchParams.get('eventKey') || '').trim();
    if (!eventKey) {
      return NextResponse.json({ success: false, error: 'Etkinlik anahtarı gerekli.' }, { status: 400 });
    }
    const existing = await readUserCalendarFavorites(user.id);
    const next = existing.filter((e) => e.eventKey !== eventKey);
    await saveUserCalendarFavorites(user.id, next);

    return NextResponse.json({ success: true, events: next });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Takvim favorisi silinemedi.' },
      { status: 500 }
    );
  }
}
