"use client";

/**
 * FinAI Client-Side Stale-While-Revalidate (SWR) Akıllı Hafıza Katmanı
 *
 * - Sayfalar arası geçişte 0 ms anlık veri gösterimi (sıfır bekleme ekranı)
 * - Süresi dolmuş verileri arka planda sessizce tazeleme (veri akışı asla kesilmez)
 * - Aynı anda aynı adrese giden çift istekleri tek istekte birleştirme (deduplication)
 * - Borsa İstanbul seans saatlerine (Hafta içi 09:45–18:20 TSİ) duyarlı akıllı süre yönetimi
 * - Kullanıcıya özel portföy verilerinde işlem anında sıfırlama ve çıkışta tam temizlik
 */

interface CacheEntry<T = unknown> {
  data: T;
  updatedAt: number;
  ttlMs: number;
}

const memoryStore = new Map<string, CacheEntry>();
const inflightStore = new Map<string, Promise<unknown>>();

const SESSION_PREFIX = "finai_swr_v1:";
const MAX_MEMORY_ENTRIES = 250;

/**
 * Borsa İstanbul seans saatlerinde miyiz? (Hafta içi 09:45 - 18:20 TSİ / UTC+3)
 */
export function isBistMarketOpenNow(): boolean {
  try {
    const now = new Date();
    // UTC+3 (Türkiye sabit saati)
    const trMs = now.getTime() + 3 * 60 * 60 * 1000;
    const trDate = new Date(trMs);
    const day = trDate.getUTCDay(); // 0 = Pazar, 6 = Cumartesi
    if (day === 0 || day === 6) return false;
    const minutes = trDate.getUTCHours() * 60 + trDate.getUTCMinutes();
    return minutes >= 9 * 60 + 45 && minutes <= 18 * 60 + 20;
  } catch {
    return true;
  }
}

/**
 * Canlı fiyat verileri için seans saatine göre dinamik tazelik süresi:
 * - Seans açıkken: 45 saniye
 * - Seans kapalıyken / hafta sonu: 10 dakika
 */
export function getLivePriceTtlMs(openMs = 45_000, closedMs = 10 * 60_000): number {
  return isBistMarketOpenNow() ? openMs : closedMs;
}

function readFromSession<T>(key: string): CacheEntry<T> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (!parsed || typeof parsed.updatedAt !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeToSession<T>(key: string, entry: CacheEntry<T>): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(entry);
    // 1.5 MB üzerindeki dev yanıtları sessionStorage'a yazma (yalnızca bellekte tut)
    if (serialized.length > 1_500_000) return;
    window.sessionStorage.setItem(SESSION_PREFIX + key, serialized);
  } catch {
    // Kota doluysa veya gizli moddaysa sessizce geç (bellek önbelleği çalışmaya devam eder)
  }
}

function removeFromSession(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_PREFIX + key);
  } catch {
    // ignore
  }
}

export function getCached<T>(
  key: string,
  opts?: { persistSession?: boolean; ttlMs?: number }
): { data: T; isFresh: boolean; updatedAt: number } | null {
  let entry = memoryStore.get(key) as CacheEntry<T> | undefined;

  if (!entry && opts?.persistSession) {
    const fromSession = readFromSession<T>(key);
    if (fromSession) {
      memoryStore.set(key, fromSession);
      entry = fromSession;
    }
  }

  if (!entry) return null;
  const effectiveTtl = opts?.ttlMs ?? entry.ttlMs;
  const isFresh = Date.now() - entry.updatedAt < effectiveTtl;
  return {
    data: entry.data,
    isFresh,
    updatedAt: entry.updatedAt,
  };
}

export function setCached<T>(
  key: string,
  data: T,
  ttlMs: number,
  persistSession = false
): void {
  if (memoryStore.size >= MAX_MEMORY_ENTRIES && !memoryStore.has(key)) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey) memoryStore.delete(oldestKey);
  }

  const entry: CacheEntry<T> = {
    data,
    updatedAt: Date.now(),
    ttlMs,
  };
  memoryStore.set(key, entry);

  if (persistSession) {
    writeToSession(key, entry);
  }
}

/**
 * Aynı anahtar için devam eden ağ isteklerini tek istekte birleştirir (deduplication)
 * ve başarılı yanıtı otomatik olarak önbelleğe yazar.
 */
export async function fetchWithSwr<T>(
  key: string,
  fetcher: () => Promise<T | null>,
  ttlMs: number,
  opts?: { force?: boolean; persistSession?: boolean }
): Promise<T | null> {
  if (!opts?.force) {
    const cached = getCached<T>(key, { persistSession: opts?.persistSession, ttlMs });
    if (cached?.isFresh) {
      return cached.data;
    }
  }

  const existing = inflightStore.get(key) as Promise<T | null> | undefined;
  if (existing && !opts?.force) {
    return existing;
  }

  const promise = (async (): Promise<T | null> => {
    try {
      const result = await fetcher();
      if (result !== null && result !== undefined) {
        setCached(key, result, ttlMs, opts?.persistSession ?? false);
      }
      return result;
    } finally {
      inflightStore.delete(key);
    }
  })();

  inflightStore.set(key, promise);
  return promise;
}

export function invalidateCacheByPrefix(prefix: string): void {
  for (const key of Array.from(memoryStore.keys())) {
    if (key.startsWith(prefix)) {
      memoryStore.delete(key);
    }
  }
  if (typeof window !== "undefined") {
    try {
      const fullPrefix = SESSION_PREFIX + prefix;
      for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
        const k = window.sessionStorage.key(i);
        if (k && k.startsWith(fullPrefix)) {
          window.sessionStorage.removeItem(k);
        }
      }
    } catch {
      // ignore
    }
  }
}

/**
 * Portföy alım/satım/silme/güncelleme işlemlerinden hemen sonra çağrılır.
 * Kullanıcının portföy ve haber (kişiselleştirilmiş) önbelleğini anında temizler.
 */
export function invalidateUserPortfolioCache(userId?: string): void {
  if (userId) {
    invalidateCacheByPrefix(`user:${userId}:`);
  } else {
    invalidateCacheByPrefix("user:");
  }
  removeFromSession("finai_global_prices");
}

/**
 * Hesaptan çıkış yapıldığında çağrılır; başka hesapla girişte eski veri kalmasını %100 engeller.
 */
export function clearAllUserCaches(): void {
  invalidateCacheByPrefix("user:");
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem("finai_global_prices");
    } catch {
      // ignore
    }
  }
}
