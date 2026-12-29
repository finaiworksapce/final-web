// 100% Web Standard (Cloudflare Workers workerd + Node.js 20+ compatible) — NO Node zlib/Buffer required!
import * as cheerio from 'cheerio';

async function gzipCompressUtf8(text: string): Promise<Uint8Array> {
  const inputBytes = new TextEncoder().encode(text);
  const stream = new Blob([inputBytes]).stream().pipeThrough(new CompressionStream('gzip'));
  const ab = await new Response(stream).arrayBuffer();
  return new Uint8Array(ab);
}

async function gzipDecompressUtf8(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const stream = new Blob([copy]).stream().pipeThrough(new DecompressionStream('gzip'));
  const ab = await new Response(stream).arrayBuffer();
  return new TextDecoder('utf-8').decode(ab);
}

export interface MynetKapItem {
  id: string;
  symbols: string[];
  rawStock: string;
  companyTitle: string;
  header: string;
  category: string;
  isMaterial: boolean;
  publishedAt: string; // ISO UTC
  dateTr: string;      // e.g. "26 Ara 2026 16:45"
  detailUrl: string;
}

export interface KapArchiveIndex {
  version: string;
  storageType: 'supabase-storage-gzip';
  bucket: string;
  lastKapId: string | null;
  lastPublishedAt: string | null;
  lastSyncedAt: string;
  sinceDate: string;
  months: {
    month: string; // YYYY-MM
    count: number;
    materialCount: number;
    bytes: number;
    updatedAt: string;
  }[];
  totalCount: number;
  totalMaterialCount: number;
}

export interface KapParsedTable {
  title?: string;
  headers: string[];
  rows: string[][];
  totalRows: number;
}

export type KapDocumentBlock =
  | { type: 'section'; title: string }
  | { type: 'kv'; rows: { label: string; value: string }[] }
  | { type: 'table'; title?: string; headers: string[]; rows: string[][]; totalRows: number }
  | { type: 'text'; paragraphs: string[]; footnote?: boolean };

export interface KapAttachment {
  label: string;
  url: string;
}

export interface KapDetailResult {
  id: string;
  title: string;
  publishedDateText: string;
  detailUrl: string;
  officialKapUrl?: string | null;
  attachments?: KapAttachment[];
  mentionsExternalAttachment?: boolean;
  summaryInfo: string | null;
  paragraphs: string[];
  keyValues: { label: string; value: string }[];
  tables: KapParsedTable[];
  blocks: KapDocumentBlock[];
  isFinancialTableTruncated: boolean;
  fromArchive?: boolean;
  fetchedAt: string;
}

export class KapDetailNotFoundError extends Error {
  readonly status = 404;
  constructor(message = 'Bu kimliğe ait KAP bildirimi bulunamadı.') {
    super(message);
    this.name = 'KapDetailNotFoundError';
  }
}

const BUCKET_NAME = 'kap-archive';
const INDEX_PATH = 'index.json';

const MONTH_MAP: Record<string, number> = {
  oca: 0, jan: 0,
  sub: 1, şub: 1, feb: 1,
  mar: 2,
  nis: 3, apr: 3,
  may: 4,
  haz: 5, jun: 5,
  tem: 6, jul: 6,
  agu: 7, ağu: 7, aug: 7,
  eyl: 8, sep: 8,
  eki: 9, oct: 9,
  kas: 10, nov: 10,
  ara: 11, dec: 11,
};

export const KAP_CATEGORY_GUIDE: Record<string, string> = {
  'Özel Durum': 'Şirketlerin hisse değerini veya yatırımcı kararlarını etkileyebilecek önemli iç gelişmeleri (yeni kararlar, anlaşmalar, yönetim değişiklikleri) resmen duyurduğu bildirimlerdir.',
  'Sermaye & Temettü': 'Bedelli/bedelsiz sermaye artırımı, kâr payı (temettü) dağıtımı veya hisse geri alım kararlarını içerir.',
  'Yeni İş & Sözleşme': 'Şirketin ciro ve faaliyet hacmini doğrudan büyüten yeni ihale, sipariş veya iş ilişkisi duyurularıdır.',
  'Bilanço & Finansal': 'Şirketin çeyreklik veya yıllık finansal raporları, kâr/zarar tabloları ve faaliyet raporlarıdır.',
  'Pay Alım Satım': 'Büyük ortakların, yönetim kurulu üyelerinin veya fonların hisse alım-satım işlemlerini bildirdiği zorunlu açıklamalardır.',
  'SPK & Denetim': 'Sermaye Piyasası Kurulu veya Borsa İstanbul tarafından alınan tedbir, onay, inceleme veya izin kararlarıdır.',
  'Genel Kurul': 'Ortakların katıldığı yıllık/olağanüstü genel kurul gündemleri ve alınan karar özetleridir.',
  'Devre Kesici': 'Hisse fiyatında seans içi sert dalgalanma yaşandığında Borsa İstanbul tarafından uygulanan geçici işlem durdurma bildirimidir.',
  'Bono & Tahvil': 'Şirketlerin borçlanma aracı (bono/tahvil/kira sertifikası) ihracı veya kupon faizi ödemelerine dair rutin bildirimlerdir.',
  'Diğer KAP': 'Şirketlerin genel bilgi formları, sorumluluk beyanları ve diğer resmi KAP açıklamalarıdır.',
};

function getSupabaseStorageConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) {
    throw new Error('Supabase Storage yapılandırması eksik (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).');
  }
  return { url: url.replace(/\/$/, ''), serviceKey };
}

export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&ccedil;/g, 'ç').replace(/&Ccedil;/g, 'Ç')
    .replace(/&ouml;/g, 'ö').replace(/&Ouml;/g, 'Ö')
    .replace(/&uuml;/g, 'ü').replace(/&Uuml;/g, 'Ü')
    .replace(/&igrave;|&#305;/g, 'ı').replace(/&#304;/g, 'İ')
    .replace(/&#287;/g, 'ğ').replace(/&#286;/g, 'Ğ')
    .replace(/&#351;/g, 'ş').replace(/&#350;/g, 'Ş')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseRelatedStocks(rawStock: string): string[] {
  if (!rawStock) return [];
  const cleaned = rawStock.replace(/\*/g, ' ').trim();
  const tokens = cleaned
    .split(/[\s,;\/|]+/)
    .map((t) => t.trim().toUpperCase())
    .filter((t) => /^[A-Z0-9]{2,8}$/.test(t));
  return Array.from(new Set(tokens));
}

const TR_MONTH_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

export function normalizeTurkishDateStr(raw: string): string {
  if (!raw) return '';
  return raw.replace(
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi,
    (match) => {
      const idx = MONTH_MAP[match.slice(0, 3).toLowerCase()];
      return idx !== undefined ? TR_MONTH_SHORT[idx] : match;
    }
  );
}

export function parseMynetDate(rawDate: string, fallbackId?: string): { iso: string; monthKey: string; dateTr: string } {
  const clean = normalizeTurkishDateStr(decodeHtmlEntities(rawDate || ''));
  // Format: "03 Ara 2026 14:26" or "03 Dec 2026 14:26"
  const m = clean.match(/^(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3,})\s+(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) {
    const day = parseInt(m[1], 10);
    const monRaw = m[2].slice(0, 3).toLowerCase();
    const month = MONTH_MAP[monRaw];
    const year = parseInt(m[3], 10);
    const hour = m[4] ? parseInt(m[4], 10) : 0;
    const min = m[5] ? parseInt(m[5], 10) : 0;
    if (month !== undefined) {
      // Mynet times are TRT (UTC+3)
      const utcMs = Date.UTC(year, month, day, hour - 3, min, 0);
      const dt = new Date(utcMs);
      const trMonth = String(month + 1).padStart(2, '0');
      const timePart = m[4] ? ` ${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}` : '';
      return {
        iso: dt.toISOString(),
        monthKey: `${year}-${trMonth}`,
        dateTr: `${String(day).padStart(2, '0')} ${TR_MONTH_SHORT[month]} ${year}${timePart}`,
      };
    }
  }

  // Fallback: MongoDB ObjectId timestamp (first 8 hex chars)
  if (fallbackId && /^[0-9a-f]{24}$/i.test(fallbackId)) {
    const unixSec = parseInt(fallbackId.slice(0, 8), 16);
    const dt = new Date(unixSec * 1000);
    // Shift +3h for TRT month bucket
    const trDt = new Date(dt.getTime() + 3 * 3600 * 1000);
    const y = trDt.getUTCFullYear();
    const mo = String(trDt.getUTCMonth() + 1).padStart(2, '0');
    return {
      iso: dt.toISOString(),
      monthKey: `${y}-${mo}`,
      dateTr: clean || dt.toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }),
    };
  }

  const now = new Date();
  return {
    iso: now.toISOString(),
    monthKey: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`,
    dateTr: clean || now.toISOString(),
  };
}

/**
 * Türkçe İ/I/ı/i/Ş/Ğ/Ç/Ö/Ü harflerini bozmadan küçük harfe çevirir.
 * Standart JS .toLowerCase() 'İ' harfini 'i\u0307', 'I' harfini 'i' yaptığı için Türkçe aramaları bozar.
 */
export function toTurkishLower(input: string): string {
  if (!input) return '';
  return input
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .toLocaleLowerCase('tr-TR')
    .replace(/\u0307/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Türkçe karakterleri ASCII karşılıklarına katlar (ör. "yatirim" -> "yatırım" araması için).
 */
export function foldTurkishAscii(input: string): string {
  const tr = toTurkishLower(input);
  return tr
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u');
}

export function classifyKapDisclosure(header: string, companyTitle: string): { category: string; isMaterial: boolean } {
  // Şirket unvanındaki "Yatırım" (GYO / Yatırım Menkul Değerler) gibi kelimeler kategori bozmasın diye
  // ana sınıflandırma başlık üzerinden yapılır; yalnızca Devre Kesici / BISTECH tespiti her iki alana bakar.
  const text = toTurkishLower(header || companyTitle);
  const titleLower = toTurkishLower(companyTitle);

  // 1. Routine / technical non-material noise (check both header & title for circuit breakers!)
  if (
    text.includes('devre kesici') ||
    text.includes('bistech') ||
    titleLower.includes('devre kesici') ||
    titleLower.includes('bistech')
  ) {
    return { category: 'Devre Kesici', isMaterial: false };
  }
  if (
    text.includes('pay dışında sermaye piyasası aracı') ||
    text.includes('borçlanma aracı') ||
    text.includes('kira sertifikası') ||
    text.includes('varant') ||
    text.includes('kupon ödemesi') ||
    text.includes('itfa') ||
    text.includes('repo - ters repo') ||
    text.includes('ters repo sözleşmesi') ||
    text.includes('borsa dışı repo')
  ) {
    return { category: 'Bono & Tahvil', isMaterial: false };
  }
  if (
    text.includes('viop işlem iptali') ||
    text.includes('piyasa yapıcılığı') ||
    text.includes('likidite sağlayıcılık') ||
    text.includes('endeks değişikliği') ||
    text.includes('fon ihraç sözleşmesi') ||
    text.includes('portföy dağılım') ||
    text.includes('fon sürekli bilgilendirme') ||
    text.includes('izahname') ||
    text.includes('yatırımcı bilgi formu')
  ) {
    return { category: 'Diğer KAP', isMaterial: false };
  }

  // 2. Specific material corporate disclosures (strict precedence)
  if (
    text.includes('sermaye artırımı') ||
    text.includes('sermaye azaltımı') ||
    text.includes('kar payı') ||
    text.includes('kâr payı') ||
    text.includes('temettü') ||
    text.includes('payların geri alınması') ||
    text.includes('geri alım')
  ) {
    return { category: 'Sermaye & Temettü', isMaterial: true };
  }
  if (
    text.includes('finansal rapor') ||
    text.includes('faaliyet raporu') ||
    text.includes('bilanço') ||
    text.includes('finansal tablo')
  ) {
    return { category: 'Bilanço & Finansal', isMaterial: true };
  }
  if (
    text.includes('pay alım satım') ||
    text.includes('sermayede doğrudan') ||
    text.includes('ortaklık yapısı') ||
    text.includes('pay satışı')
  ) {
    return { category: 'Pay Alım Satım', isMaterial: true };
  }
  if (
    text.includes('spk') ||
    text.includes('işlem yasağı') ||
    text.includes('tedbir') ||
    text.includes('brüt takas') ||
    text.includes('kredili işlem') ||
    text.includes('dava') ||
    text.includes('ceza')
  ) {
    return { category: 'SPK & Denetim', isMaterial: true };
  }
  if (text.includes('genel kurul') || text.includes('esas sözleşme')) {
    return { category: 'Genel Kurul', isMaterial: true };
  }
  if (text.includes('sözleşme feshi')) {
    return { category: 'Özel Durum', isMaterial: true };
  }
  if (
    text.includes('yeni iş ilişkisi') ||
    text.includes('ihale') ||
    text.includes('sipariş') ||
    text.includes('maddi duran varlık alımı') ||
    text.includes('maddi duran varlık satımı') ||
    text.includes('iş sözleşmesi') ||
    text.includes('satış sözleşmesi') ||
    text.includes('tedarik sözleşmesi') ||
    text.includes('hizmet sözleşmesi') ||
    text.includes('sözleşme imzalanması') ||
    text.includes('anlaşma imzalanması') ||
    text.includes('yatırım teşvik') ||
    text.includes('yatırım kararı') ||
    text.includes('yatırım harcaması') ||
    text.includes('kapasite artışı') ||
    text.includes('yeni yatırım')
  ) {
    return { category: 'Yeni İş & Sözleşme', isMaterial: true };
  }
  if (text.includes('özel durum açıklaması') || text.includes('geleceğe dönük değerlendirmeler')) {
    return { category: 'Özel Durum', isMaterial: true };
  }

  // General form / responsibility statements -> non-material by default
  if (
    text.includes('şirket genel bilgi formu') ||
    text.includes('sorumluluk beyanı') ||
    text.includes('kurumsal yönetim') ||
    text.includes('sürdürülebilirlik')
  ) {
    return { category: 'Diğer KAP', isMaterial: false };
  }

  return { category: 'Diğer KAP', isMaterial: true };
}

// =========================================================================
// Supabase File Storage Helpers (0 bytes added to Postgres Database size!)
// =========================================================================

async function storageUpload(objectPath: string, body: Uint8Array | string, contentType: string): Promise<void> {
  const { url, serviceKey } = getSupabaseStorageConfig();
  const payload = typeof body === 'string' ? new TextEncoder().encode(body) : body;
  const copy = new Uint8Array(payload.byteLength);
  copy.set(payload);
  const isImmutableDetail = objectPath.startsWith('details/');
  const res = await fetch(`${url}/storage/v1/object/${BUCKET_NAME}/${objectPath}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': contentType,
      'x-upsert': 'true',
      'Cache-Control': isImmutableDetail ? 'max-age=86400' : 'no-cache, max-age=0',
    },
    body: copy,
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Storage upload failed (${objectPath}): ${res.status} ${errText}`);
  }
}

async function storageDownloadBytes(objectPath: string, bustCache = false): Promise<Uint8Array | null> {
  const { url, serviceKey } = getSupabaseStorageConfig();
  const isMutable = !objectPath.startsWith('details/');
  const suffix = bustCache || isMutable ? `?t=${Date.now()}` : '';
  const res = await fetch(`${url}/storage/v1/object/${BUCKET_NAME}/${objectPath}${suffix}`, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    },
    cache: 'no-store',
  });
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) {
    throw new Error(`Storage download failed (${objectPath}): ${res.status}`);
  }
  const ab = await res.arrayBuffer();
  return new Uint8Array(ab);
}

// In-memory short-lived cache for blazing fast page loads on Cloudflare Workers / Serverless
interface CachedMonth {
  items: MynetKapItem[];
  fetchedAt: number;
}

interface IndexedKapRecord {
  item: MynetKapItem;
  searchTr: string;
  searchFold: string;
}

interface CachedArchiveView {
  key: string;
  records: IndexedKapRecord[];
  fetchedAt: number;
}

const monthMemoryCache = new Map<string, CachedMonth>();
let indexMemoryCache: { data: KapArchiveIndex; fetchedAt: number } | null = null;
let archiveViewCache: CachedArchiveView | null = null;

const detailMemoryCache = new Map<string, { data: KapDetailResult; fetchedAt: number }>();

const MEMORY_TTL_MS = 2 * 60 * 1000; // 2 minutes
const DETAIL_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_DETAIL_CACHE_ENTRIES = 120;
const MAX_ARCHIVED_MONTHS_IN_MEMORY = 12;

function comparePublishedAtDesc(a: MynetKapItem, b: MynetKapItem): number {
  const pa = a.publishedAt || '';
  const pb = b.publishedAt || '';
  if (pb > pa) return 1;
  if (pb < pa) return -1;
  return b.id > a.id ? 1 : b.id < a.id ? -1 : 0;
}

function setDetailCache(key: string, data: KapDetailResult) {
  if (detailMemoryCache.size >= MAX_DETAIL_CACHE_ENTRIES) {
    const oldestKey = detailMemoryCache.keys().next().value;
    if (oldestKey) detailMemoryCache.delete(oldestKey);
  }
  detailMemoryCache.set(key, { data, fetchedAt: Date.now() });
}

export async function getKapArchiveIndex(forceRefresh = false): Promise<KapArchiveIndex | null> {
  if (!forceRefresh && indexMemoryCache && Date.now() - indexMemoryCache.fetchedAt < MEMORY_TTL_MS) {
    return indexMemoryCache.data;
  }
  try {
    const bytes = await storageDownloadBytes(INDEX_PATH, forceRefresh);
    if (!bytes) return null;
    const parsed = JSON.parse(new TextDecoder('utf-8').decode(bytes)) as KapArchiveIndex;
    indexMemoryCache = { data: parsed, fetchedAt: Date.now() };
    return parsed;
  } catch (err) {
    console.warn('[KAP Storage Index Read Warning]:', err instanceof Error ? err.message : err);
    return null;
  }
}

export async function getKapMonthItems(monthKey: string, forceRefresh = false): Promise<MynetKapItem[]> {
  const cached = monthMemoryCache.get(monthKey);
  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < MEMORY_TTL_MS) {
    return cached.items;
  }
  try {
    const bytes = await storageDownloadBytes(`months/${monthKey}.json.gz`, forceRefresh);
    if (!bytes) return [];
    const jsonStr = await gzipDecompressUtf8(bytes);
    const items = JSON.parse(jsonStr) as MynetKapItem[];
    monthMemoryCache.set(monthKey, { items, fetchedAt: Date.now() });
    return items;
  } catch (err) {
    console.warn(`[KAP Storage Month Read Warning ${monthKey}]:`, err instanceof Error ? err.message : err);
    return [];
  }
}

export async function saveKapMonthItems(monthKey: string, items: MynetKapItem[]): Promise<number> {
  // Sort newest first & deduplicate by id (ISO string comparison avoids thousands of Date allocations)
  const map = new Map<string, MynetKapItem>();
  for (const item of items) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }
  const sorted = Array.from(map.values()).sort(comparePublishedAtDesc);

  const gz = await gzipCompressUtf8(JSON.stringify(sorted));
  await storageUpload(`months/${monthKey}.json.gz`, gz, 'application/gzip');
  monthMemoryCache.set(monthKey, { items: sorted, fetchedAt: Date.now() });
  archiveViewCache = null;
  return gz.byteLength;
}

// =========================================================================
// Mynet Finans Live JSON Fetcher & Incremental Self-Renewing Sync Engine
// =========================================================================

interface MynetRawItem {
  id: string;
  relatedStock?: string;
  title?: string;
  header?: string;
  publishDate?: string;
}

function normalizeMynetRaw(raw: MynetRawItem): { item: MynetKapItem; monthKey: string } | null {
  if (!raw || !raw.id) return null;
  const rawStock = decodeHtmlEntities(raw.relatedStock || '');
  const companyTitle = decodeHtmlEntities(raw.title || '');
  const header = decodeHtmlEntities(raw.header || '');
  const symbols = parseRelatedStocks(rawStock);
  const { iso, monthKey, dateTr } = parseMynetDate(raw.publishDate || '', raw.id);
  const { category, isMaterial } = classifyKapDisclosure(header, companyTitle);

  return {
    monthKey,
    item: {
      id: raw.id,
      symbols,
      rawStock,
      companyTitle,
      header: header || companyTitle,
      category,
      isMaterial,
      publishedAt: iso,
      dateTr,
      detailUrl: `https://finans.mynet.com/borsa/haberdetay/${raw.id}/`,
    },
  };
}

export async function fetchMynetKapBatch(lastNewsId?: string): Promise<MynetRawItem[]> {
  const url = lastNewsId
    ? `https://finans.mynet.com/borsa/kaphaberleri/?lastNewsId=${encodeURIComponent(lastNewsId)}`
    : 'https://finans.mynet.com/borsa/kaphaberleri/?lastNewsId=';

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'X-Requested-With': 'XMLHttpRequest',
      Accept: 'application/json, text/javascript, */*; q=0.01',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) {
    throw new Error(`Mynet KAP API HTTP ${res.status}`);
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

/**
 * Fetches newest KAP items from Mynet until reaching either:
 *  - existingIndex.lastKapId (incremental mode), OR
 *  - sinceIsoDate (backfill mode, default 2026-12-01), OR
 *  - maxBatches safety cap
 */
export async function syncMynetKapArchive(options?: {
  sinceDate?: string;
  maxBatches?: number;
  ignoreLastId?: boolean;
  preCacheDetails?: boolean;
}): Promise<{
  fetchedRaw: number;
  newlyAdded: number;
  monthsUpdated: string[];
  totalArchived: number;
  lastKapId: string | null;
  durationMs: number;
}> {
  const start = Date.now();
  const sinceDate = options?.sinceDate || '2026-12-01T00:00:00+03:00';
  const sinceMs = new Date(sinceDate).getTime();
  const maxBatches = options?.maxBatches ?? 45; // 45 * 20 = 900 items max per cron run

  const existingIndex = await getKapArchiveIndex(true);
  const stopAtKapId = options?.ignoreLastId ? null : existingIndex?.lastKapId || null;

  const collectedByMonth = new Map<string, MynetKapItem[]>();
  let cursor: string | undefined = undefined;
  let fetchedRaw = 0;
  let reachedBoundary = false;

  for (let b = 0; b < maxBatches; b++) {
    const batch = await fetchMynetKapBatch(cursor);
    if (batch.length === 0) break;

    fetchedRaw += batch.length;
    for (const raw of batch) {
      if (stopAtKapId && raw.id === stopAtKapId) {
        reachedBoundary = true;
        break;
      }
      const norm = normalizeMynetRaw(raw);
      if (!norm) continue;

      const itemMs = new Date(norm.item.publishedAt).getTime();
      if (itemMs < sinceMs) {
        reachedBoundary = true;
        break;
      }

      const arr = collectedByMonth.get(norm.monthKey) || [];
      arr.push(norm.item);
      collectedByMonth.set(norm.monthKey, arr);
    }

    if (reachedBoundary) break;
    cursor = batch[batch.length - 1].id;
    // Small polite delay
    await new Promise((r) => setTimeout(r, 120));
  }

  const monthsUpdated: string[] = [];
  let newlyAdded = 0;

  // Zero-work fast path: Mynet'te yeni bildirim yoksa 15.000 kaydı yeniden okuyup indeksleme (Cloudflare Worker CPU/503 koruması)
  if (collectedByMonth.size === 0 && existingIndex) {
    const refreshedIndex: KapArchiveIndex = {
      ...existingIndex,
      lastSyncedAt: new Date().toISOString(),
    };
    await storageUpload(INDEX_PATH, JSON.stringify(refreshedIndex, null, 2), 'application/json');
    indexMemoryCache = { data: refreshedIndex, fetchedAt: Date.now() };
    return {
      fetchedRaw,
      newlyAdded: 0,
      monthsUpdated: [],
      totalArchived: refreshedIndex.totalCount,
      lastKapId: refreshedIndex.lastKapId,
      durationMs: Date.now() - start,
    };
  }

  const monthMetaMap = new Map<string, KapArchiveIndex['months'][number]>();
  for (const m of existingIndex?.months || []) {
    monthMetaMap.set(m.month, m);
  }

  const newestByMonth = new Map<string, { id: string; publishedAt: string }>();
  const isLightweightRequestSync = options?.preCacheDetails === false;

  for (const [monthKey, newItems] of collectedByMonth.entries()) {
    const existingItems = await getKapMonthItems(monthKey, !isLightweightRequestSync);
    const existingIds = new Set(existingItems.map((i) => i.id));
    let addedInMonth = 0;
    for (const ni of newItems) {
      if (!existingIds.has(ni.id)) addedInMonth++;
    }
    newlyAdded += addedInMonth;

    if (addedInMonth === 0) continue;

    const merged = [...newItems, ...existingItems];
    // Deduplicate & sort
    const dedupMap = new Map<string, MynetKapItem>();
    for (const it of merged) dedupMap.set(it.id, it);
    const finalItems = Array.from(dedupMap.values()).sort(comparePublishedAtDesc);

    const bytes = await saveKapMonthItems(monthKey, finalItems);
    const materialCount = finalItems.filter((x) => x.isMaterial).length;
    if (finalItems.length > 0) {
      newestByMonth.set(monthKey, { id: finalItems[0].id, publishedAt: finalItems[0].publishedAt });
    }
    monthMetaMap.set(monthKey, {
      month: monthKey,
      count: finalItems.length,
      materialCount,
      bytes,
      updatedAt: new Date().toISOString(),
    });
    monthsUpdated.push(monthKey);
  }

  const sortedMonths = Array.from(monthMetaMap.values()).sort((a, b) => b.month.localeCompare(a.month));

  // Determine newest kapId across archive without extra gzip decompression when already computed
  let newestKapId = existingIndex?.lastKapId || null;
  let newestPubAt = existingIndex?.lastPublishedAt || null;
  if (sortedMonths.length > 0) {
    const topMonth = sortedMonths[0].month;
    const fromUpdated = newestByMonth.get(topMonth);
    if (fromUpdated) {
      newestKapId = fromUpdated.id;
      newestPubAt = fromUpdated.publishedAt;
    } else if (!newestKapId) {
      const newestMonthItems = await getKapMonthItems(topMonth, false);
      if (newestMonthItems.length > 0) {
        newestKapId = newestMonthItems[0].id;
        newestPubAt = newestMonthItems[0].publishedAt;
      }
    }
  }

  const newIndex: KapArchiveIndex = {
    version: '1.0.0',
    storageType: 'supabase-storage-gzip',
    bucket: BUCKET_NAME,
    lastKapId: newestKapId,
    lastPublishedAt: newestPubAt,
    lastSyncedAt: new Date().toISOString(),
    sinceDate: existingIndex?.sinceDate || sinceDate,
    months: sortedMonths,
    totalCount: sortedMonths.reduce((acc, m) => acc + m.count, 0),
    totalMaterialCount: sortedMonths.reduce((acc, m) => acc + m.materialCount, 0),
  };

  await storageUpload(INDEX_PATH, JSON.stringify(newIndex, null, 2), 'application/json');
  indexMemoryCache = { data: newIndex, fetchedAt: Date.now() };
  if (monthsUpdated.length > 0) {
    archiveViewCache = null;
  }

  // Pre-cache up to 10 newly added material KAP disclosures permanently into File Storage (details/v6/)
  if (options?.preCacheDetails !== false) {
    const newlyMaterialToPreCache: MynetKapItem[] = [];
    for (const newItems of collectedByMonth.values()) {
      for (const ni of newItems) {
        if (ni.isMaterial && newlyMaterialToPreCache.length < 10) {
          newlyMaterialToPreCache.push(ni);
        }
      }
    }
    for (const item of newlyMaterialToPreCache) {
      try {
        await fetchKapDetailText(item.id);
        await new Promise((r) => setTimeout(r, 150));
      } catch {
        // Non-fatal: detail will still be cached on first user view
      }
    }
  }

  return {
    fetchedRaw,
    newlyAdded,
    monthsUpdated,
    totalArchived: newIndex.totalCount,
    lastKapId: newestKapId,
    durationMs: Date.now() - start,
  };
}

// =========================================================================
// Self-Healing Auto-Sync (10-min automatic freshness + 2-min manual refresh)
// =========================================================================

const AUTO_SYNC_STALE_MS = 10 * 60 * 1000; // 10 dakika
const MANUAL_REFRESH_COOLDOWN_MS = 2 * 60 * 1000; // 2 dakika (Yenile butonu koruması)
let lastAutoSyncAttemptMs = 0;

export interface KapFreshnessStatus {
  synced: boolean;
  status: 'synced' | 'cooldown' | 'fresh';
  cooldownRemainingSec: number;
}

export async function ensureKapArchiveFreshWithStatus(options?: { force?: boolean }): Promise<KapFreshnessStatus> {
  const force = Boolean(options?.force);
  const thresholdMs = force ? MANUAL_REFRESH_COOLDOWN_MS : AUTO_SYNC_STALE_MS;

  try {
    const idx = await getKapArchiveIndex(force);
    const lastSyncMs = idx?.lastSyncedAt ? new Date(idx.lastSyncedAt).getTime() : 0;
    const ageMs = lastSyncMs > 0 ? Date.now() - lastSyncMs : Number.POSITIVE_INFINITY;

    if (ageMs < thresholdMs) {
      const remainingSec = Math.max(0, Math.ceil((thresholdMs - ageMs) / 1000));
      return {
        synced: false,
        status: force ? 'cooldown' : 'fresh',
        cooldownRemainingSec: force ? remainingSec : 0,
      };
    }

    // Plain timestamp guard (never share a Promise across Cloudflare Worker requests!)
    const now = Date.now();
    if (!force && now - lastAutoSyncAttemptMs < 30_000) {
      return { synced: false, status: 'fresh', cooldownRemainingSec: 0 };
    }
    lastAutoSyncAttemptMs = now;

    await syncMynetKapArchive({
      sinceDate: idx?.sinceDate || '2026-12-01T00:00:00+03:00',
      maxBatches: 5, // Hafif artımlı senkronizasyon (Worker CPU bütçesi içinde en fazla 100 yeni kayıt)
      preCacheDetails: false,
    }).catch((err) => {
      console.warn('[KAP Self-Healing Auto-Sync Warning]:', err instanceof Error ? err.message : err);
    });

    return { synced: true, status: 'synced', cooldownRemainingSec: 0 };
  } catch (err) {
    console.warn('[KAP Freshness Check Warning]:', err instanceof Error ? err.message : err);
    return { synced: false, status: 'fresh', cooldownRemainingSec: 0 };
  }
}

export async function ensureKapArchiveFresh(options?: { force?: boolean }): Promise<boolean> {
  const res = await ensureKapArchiveFreshWithStatus(options);
  return res.synced;
}

// =========================================================================
// Unified Query Engine (Powers /kap-haberleri, /haberler, /varlik/[symbol], Narrative Engine)
// =========================================================================

function isGenericKapPlaceholderTitle(title: string): boolean {
  const norm = toTurkishLower(title);
  return (
    !norm ||
    norm === 'kamuyu aydınlatma platformu' ||
    norm === 'kap' ||
    norm === 'borsa istanbul' ||
    norm === 'borsa istanbul a.ş.' ||
    norm.includes('devre kesici') ||
    norm.includes('bistech') ||
    norm.includes('merkezi kayıt kuruluşu') ||
    norm.includes('sermaye piyasası kurulu') ||
    norm.includes('takasbank')
  );
}

function buildIndexedArchiveRecords(rawItems: MynetKapItem[]): IndexedKapRecord[] {
  // 1. Build a symbol -> real company title map strictly from genuine corporate disclosures
  const symbolTitleMap = new Map<string, string>();
  for (const raw of rawItems) {
    if (
      raw.symbols.length === 1 &&
      !isGenericKapPlaceholderTitle(raw.companyTitle) &&
      !toTurkishLower(raw.header).includes('devre kesici')
    ) {
      const sym = raw.symbols[0];
      if (!symbolTitleMap.has(sym)) {
        symbolTitleMap.set(sym, raw.companyTitle);
      }
    }
  }

  // 2. Sort once using ISO string comparison (0 Date allocations)
  const sorted = [...rawItems].sort(comparePublishedAtDesc);

  // 3. Deduplicate (by id AND identical symbol+header+dateTr), re-classify with accurate header rules,
  //    fix placeholder titles without circuit-breaker contamination, and precompute Turkish search indexes once.
  const seenIds = new Set<string>();
  const seenSemantic = new Set<string>();
  const records: IndexedKapRecord[] = [];

  for (const raw of sorted) {
    if (!raw || !raw.id || seenIds.has(raw.id)) continue;
    seenIds.add(raw.id);

    const dateTr = normalizeTurkishDateStr(raw.dateTr);
    const headerLower = toTurkishLower(raw.header);
    const semanticKey = `${raw.symbols.join(',')}|${headerLower}|${dateTr}`;
    if (seenSemantic.has(semanticKey)) continue;
    seenSemantic.add(semanticKey);

    // First classify using original header & title (so circuit breaker titles stay Devre Kesici!)
    const { category, isMaterial } = classifyKapDisclosure(raw.header, raw.companyTitle);

    let resolvedTitle = raw.companyTitle;
    if (isGenericKapPlaceholderTitle(resolvedTitle) && raw.symbols.length > 0) {
      for (const sym of raw.symbols) {
        const known = symbolTitleMap.get(sym);
        if (known) {
          resolvedTitle = known;
          break;
        }
      }
    }

    const normalizedItem: MynetKapItem = {
      ...raw,
      companyTitle: resolvedTitle,
      category,
      isMaterial,
      dateTr,
    };

    const rawSearchBlob = `${normalizedItem.symbols.join(' ')} ${normalizedItem.header} ${normalizedItem.companyTitle}`;
    const searchTr = toTurkishLower(rawSearchBlob);
    const searchFold = foldTurkishAscii(rawSearchBlob);

    records.push({
      item: normalizedItem,
      searchTr,
      searchFold,
    });
  }

  return records;
}

async function loadIndexedArchiveRecords(index: KapArchiveIndex | null, month?: string): Promise<IndexedKapRecord[]> {
  if (index && index.months.length > 0) {
    const targetMonths = month
      ? index.months.filter((m) => m.month === month).map((m) => m.month)
      : index.months.slice(0, MAX_ARCHIVED_MONTHS_IN_MEMORY).map((m) => m.month);

    const cacheKey = `${index.lastSyncedAt}|${targetMonths.join(',')}`;
    if (
      archiveViewCache &&
      archiveViewCache.key === cacheKey &&
      Date.now() - archiveViewCache.fetchedAt < MEMORY_TTL_MS
    ) {
      return archiveViewCache.records;
    }

    const loadedArrays = await Promise.all(targetMonths.map((mk) => getKapMonthItems(mk)));
    const flat = loadedArrays.flat();
    const records = buildIndexedArchiveRecords(flat);
    archiveViewCache = { key: cacheKey, records, fetchedAt: Date.now() };
    return records;
  }

  // Graceful live fallback if archive hasn't been seeded yet
  try {
    const liveBatch = await fetchMynetKapBatch();
    const liveItems = liveBatch
      .map((r) => normalizeMynetRaw(r)?.item)
      .filter((x): x is MynetKapItem => Boolean(x));
    return buildIndexedArchiveRecords(liveItems);
  } catch {
    return [];
  }
}

function getDateRangeCutoffIso(range?: string): string | null {
  if (!range || range === 'all') return null;
  const nowMs = Date.now();
  if (range === 'today' || range === '24h') {
    // Rolling 24 hours (prevents misleading 0-item state after midnight TRT when BIST is closed)
    return new Date(nowMs - 24 * 3600 * 1000).toISOString();
  }
  if (range === '7d') {
    return new Date(nowMs - 7 * 24 * 3600 * 1000).toISOString();
  }
  if (range === '30d') {
    return new Date(nowMs - 30 * 24 * 3600 * 1000).toISOString();
  }
  return null;
}

export async function queryKapArchive(params: {
  symbol?: string;
  symbols?: string[];
  onlyMaterial?: boolean;
  category?: string;
  q?: string;
  month?: string;
  range?: string;
  id?: string;
  page?: number;
  limit?: number;
}): Promise<{
  items: MynetKapItem[];
  pinnedItem: MynetKapItem | null;
  total: number;
  page: number;
  totalPages: number;
  limit: number;
  searchableCount: number;
  index: KapArchiveIndex | null;
  categories: { name: string; count: number }[];
}> {
  const index = await getKapArchiveIndex();
  const allRecords = await loadIndexedArchiveRecords(index, params.month);
  const searchableCount = allRecords.length;

  // Deep-link pinned item lookup across the entire loaded archive (survives page drift!)
  let pinnedItem: MynetKapItem | null = null;
  if (params.id) {
    const targetId = params.id.trim();
    const found = allRecords.find((r) => r.item.id === targetId);
    if (found) pinnedItem = found.item;
  }

  // Filter by symbol or symbols list if specified
  let scoped = allRecords;
  if (params.symbols && params.symbols.length > 0) {
    const symSet = new Set(
      params.symbols
        .map((s) => s.toUpperCase().replace(/\.IS$/i, '').trim())
        .filter(Boolean)
    );
    scoped = scoped.filter((r) => r.item.symbols.some((s) => symSet.has(s)));
  } else if (params.symbol) {
    const sym = params.symbol.toUpperCase().replace(/\.IS$/i, '').trim();
    scoped = scoped.filter((r) => r.item.symbols.includes(sym));
  }

  // Filter by material flag
  if (params.onlyMaterial) {
    scoped = scoped.filter((r) => r.item.isMaterial);
  }

  // Filter by date range (today / 7d / 30d)
  const cutoffIso = getDateRangeCutoffIso(params.range);
  if (cutoffIso) {
    scoped = scoped.filter((r) => (r.item.publishedAt || '') >= cutoffIso);
  }

  // Apply Turkish-safe search query BEFORE building category counts so dropdown counts always match the active search!
  const rawQuery = (params.q || '').trim();
  if (rawQuery) {
    const needleTr = toTurkishLower(rawQuery);
    const needleFold = foldTurkishAscii(rawQuery);
    const hasTurkishSpecificChar = /[çğıöşü]/i.test(needleTr);
    const allowFoldedMatch = !hasTurkishSpecificChar && needleFold.length >= 3;

    scoped = scoped.filter(
      (r) => r.searchTr.includes(needleTr) || (allowFoldedMatch && r.searchFold.includes(needleFold))
    );
  }

  // Build accurate category counts reflecting active scope + date range + search query
  const catCounts = new Map<string, number>();
  for (const r of scoped) {
    catCounts.set(r.item.category, (catCounts.get(r.item.category) || 0) + 1);
  }
  const categories = Array.from(catCounts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Filter by category
  if (params.category && params.category !== 'all') {
    scoped = scoped.filter((r) => r.item.category === params.category);
  }

  const limit = Math.min(100, Math.max(1, params.limit || 25));
  const total = scoped.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const requestedPage = Number.isFinite(params.page) ? Math.floor(params.page as number) : 1;
  const page = Math.min(totalPages, Math.max(1, requestedPage));
  const startIdx = (page - 1) * limit;

  return {
    items: scoped.slice(startIdx, startIdx + limit).map((r) => r.item),
    pinnedItem,
    total,
    page,
    totalPages,
    limit,
    searchableCount,
    index,
    categories,
  };
}

// =========================================================================
// Permanent Supabase File Storage Detail Cache + Structured Turkish KAP Parser (v8)
// =========================================================================

const DETAIL_ARCHIVE_PREFIX = 'details/v8';

/**
 * Genel geçer KAP form kalıpları (mevcut ve yeni gelecek tüm bildirimlerden kesin olarak silinir)
 */
const KAP_BOILERPLATE_LABEL_PATTERNS: RegExp[] = [
  /yapılan açıklama güncelleme mi/i,
  /yapılan açıklama düzeltme mi/i,
  /yapılan açıklama ertelenmiş bir açıklama mı/i,
  /konuya ilişkin daha önce yapılan açıklamanın tarihi/i,
  /^(bildirim içeriği|pay alım satım bilgileri|eklenen dokümanlar|türkçe|ilgili şirketler|ilgili fonlar)$/i,
];

const KAP_BOILERPLATE_SENTENCE_PATTERNS: RegExp[] = [
  /yapılan açıklama güncelleme mi/i,
  /yapılan açıklama düzeltme mi/i,
  /yapılan açıklama ertelenmiş bir açıklama mı/i,
  /konuya ilişkin daha önce yapılan açıklamanın tarihi/i,
  /türkçe ve ingilizce versiyonları arasında[\s\S]*?(çelişki|farklılık)/i,
  /türkçe (açıklama|versiyon|metin) esas (kabul edilecektir|alınacaktır)/i,
  /bildirimlerin mkk tarafından kap'?a aktarılarak/i,
  /içeriğinin mkk tarafından incelendiği/i,
  /^(bildirim içeriği|açıklamalar|pay alım satım bilgileri|özet bilgi|eklenen dokümanlar|türkçe|ilgili şirketler|ilgili fonlar)$/i,
];

function stripInlineBoilerplate(text: string): string {
  return text
    .replace(
      /(?:İşbu\s+|Bu\s+)?(?:açıklamanın\s+)?Türkçe\s+ve\s+İngilizce\s+versiyonları\s+arasında[\s\S]*?(?:esas\s+kabul\s+edilecektir|esas\s+alınacaktır)\.?/gi,
      ' '
    )
    .replace(
      /Bildirimlerin\s+MKK\s+tarafından\s+KAP'?a\s+aktarılarak[\s\S]*?anlamına\s+gelmez\.?/gi,
      ' '
    )
    .replace(
      /Yapılan\s+Açıklama\s+(?:Güncelleme|Düzeltme|Ertelenmiş\s+Bir\s+Açıklama)\s+mi\??/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function isBoilerplateKapLabel(text: string): boolean {
  const s = text.replace(/\s+/g, ' ').trim();
  if (!s) return true;
  return KAP_BOILERPLATE_LABEL_PATTERNS.some((rx) => rx.test(s));
}

function isBoilerplateKapText(text: string): boolean {
  const s = text.replace(/\s+/g, ' ').trim();
  if (!s) return true;
  return KAP_BOILERPLATE_SENTENCE_PATTERNS.some((rx) => rx.test(s));
}

function cleanTurkishBilingualSuffix(val: string): string {
  return val
    .replace(/\u00A0/g, ' ')
    .replace(/\bHayır\s*\(\s*No\s*\)/gi, 'Hayır')
    .replace(/\bEvet\s*\(\s*Yes\s*\)/gi, 'Evet')
    .replace(/\bTürkçe\s*\(\s*Turkish\s*\)/gi, 'Türkçe')
    .replace(/\bAlış\s*\(\s*Buy\s*\)/gi, 'Alış')
    .replace(/\bSatış\s*\(\s*Sell\s*\)/gi, 'Satış')
    .replace(/\bVadesonu\b/g, 'Vade Sonu')
    .replace(/\bvadesonu\b/g, 'vade sonu')
    .replace(/\s+/g, ' ')
    .trim();
}

function isLikelyEnglishText(text: string): boolean {
  const s = text.trim();
  if (!s) return false;
  // Pure numeric / date / symbol values are never English text
  if (/^[%₺$€+\-\d.,\s\/:()]+$/.test(s)) return false;
  // Turkish diacritics are a strong indicator of Turkish content (unless bilingual disclaimer)
  if (/[çğıöşüÇĞİÖŞÜ]/.test(s)) return false;

  // Common exact single/two-word KAP English column headers & flags
  if (
    /^(English|Turkish|Explanations|Summary|Notifications?|Flag|Content|Information|Disclosure|Statement|Yes|No|None|Update|Correction|Postponed|Buy|Sell|Purchase|Sale|Shares Transaction Notification|Announcement Content|Update Notification Flag|Correction Notification Flag|Postponed Notification Flag|Shares Transaction Information|Related Companies|Related Funds|Material Event Disclosure|General Information)$/i.test(
      s
    )
  ) {
    return true;
  }

  const engHits = (
    s.match(
      /\b(the|and|of|by|in|to|for|our|company|shares|that|with|from|have|been|hereby|inform|public|best regards|pursuant|notification|transaction|board of directors|shareholder|total nominal|between|contradiction|english|turkish|prevail|discrepancy|flag|announcement|content|explanations|update|correction|postponed|previous|about|same|subject|related|companies|funds|purchased|sold|value|date|founder|event|disclosure|material|capital|dividend|general|assembly|statement)\b/gi
    ) || []
  ).length;
  const wordCount = s.split(/\s+/).length;
  return engHits >= 2 || (wordCount <= 4 && engHits >= 1);
}

function isTechnicalTaxonomyCell(text: string): boolean {
  return /^(oda_|ifrs-full_|kap-fr_)[A-Za-z0-9_]+\|?/i.test(text.trim());
}

/**
 * KAP XBRL formlarında şirketin cevabını boş bıraktığı tek başına soru satırlarını yakalar
 * (ör. "Değerleme Raporu Düzenlendi mi?", "Karşı Taraf ... İlişkili Taraf mıdır?").
 */
function isUnansweredKapFormQuestion(text: string): boolean {
  const t = text.trim();
  if (!t.endsWith('?') || t.length > 260) return false;
  return /(?:var mı|yok mu|mı|mi|mu|mü|mıdır|midir|mudur|müdür|nedir|nelerdir|bulunmakta mıdır|düzenlendi mi|alındı mı|yapıldı mı|oluştu mu|mevcut mudur|söz konusu mudur)\?$/i.test(
    t
  );
}

export async function fetchKapDetailText(kapId: string, forceRefresh = false): Promise<KapDetailResult> {
  const cleanId = kapId.replace(/[^a-zA-Z0-9]/g, '');

  // 1. Fast in-memory plain-data cache check (Cloudflare Worker safe — no cross-request Promises!)
  if (!forceRefresh) {
    const cached = detailMemoryCache.get(cleanId);
    if (cached && Date.now() - cached.fetchedAt < DETAIL_TTL_MS) {
      return cached.data;
    }
  }

  // 2. Permanent Supabase File Storage check (0 bytes in Postgres DB — Mynet is NEVER hit again!)
    if (!forceRefresh) {
      try {
        const archivedBytes = await storageDownloadBytes(`${DETAIL_ARCHIVE_PREFIX}/${cleanId}.json.gz`);
        if (archivedBytes) {
          const parsed = JSON.parse(await gzipDecompressUtf8(archivedBytes)) as KapDetailResult;
          const resultFromArchive: KapDetailResult = { ...parsed, fromArchive: true };
          setDetailCache(cleanId, resultFromArchive);
          return resultFromArchive;
        }
      } catch (err) {
        console.warn(`[KAP Detail Storage Read Warning ${cleanId}]:`, err instanceof Error ? err.message : err);
      }
    }

    // 3. First-time live fetch from Mynet Finans KAP
    const detailUrl = `https://finans.mynet.com/borsa/haberdetay/${cleanId}/`;
    const res = await fetch(detailUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(12000),
    });

    if (res.status === 404) {
      throw new KapDetailNotFoundError('Bu kimliğe ait KAP bildirimi bulunamadı.');
    }
    if (!res.ok) {
      throw new Error(`KAP detay sayfası alınamadı (HTTP ${res.status})`);
    }

    const html = await res.text();
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const title = h1Match ? decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, ' ')) : 'KAP Bildirimi';

    // Check if an official kap.org.tr disclosure URL appears anywhere in the HTML
    const officialKapMatch = html.match(/https?:\/\/(?:www\.)?kap\.org\.tr\/tr\/Bildirim\/\d+/i);
    const officialKapUrl = officialKapMatch ? officialKapMatch[0] : null;

    const isFinancialTableTruncated = /ifrs-full_|kap-fr_/i.test(html) && html.length > 250000;

    // Isolate main content area after <h1> and before related news/footer
    const h1End = h1Match && h1Match.index !== undefined ? h1Match.index + h1Match[0].length : 0;
    let contentSlice = html.slice(h1End, h1End + 360000);
    const stopMarkers = ['class="finans-news-section', 'id="responsive_body_', 'MynetAds.Gpt', 'Borsa Haberleri</h2>'];
    for (const marker of stopMarkers) {
      const idx = contentSlice.indexOf(marker);
      if (idx > 100) {
        contentSlice = contentSlice.slice(0, idx);
      }
    }

    // Parse DOM with cheerio and strip 100% of English (.content-en) & hidden nodes
    const $ = cheerio.load(contentSlice);
    $('script, style, .content-en, [style*="display: none"], [style*="display:none"]').remove();

    // Extract PDF / official document attachment links before stripping boilerplate labels
    const attachments: KapAttachment[] = [];
    const seenAttachmentUrls = new Set<string>();
    $('a[href]').each((_, a) => {
      const href = ($(a).attr('href') || '').trim();
      if (!href) return;
      const isDocLink =
        /\.pdf(\?|$)/i.test(href) ||
        /kap\.org\.tr\/tr\/ek-indir\//i.test(href) ||
        /FileDownload|Attachment/i.test(href);
      if (!isDocLink) return;
      let resolvedUrl = href;
      if (href.startsWith('/')) {
        resolvedUrl = `https://www.kap.org.tr${href}`;
      }
      if (!/^https?:\/\//i.test(resolvedUrl) || seenAttachmentUrls.has(resolvedUrl)) return;
      seenAttachmentUrls.add(resolvedUrl);
      const label = cleanTurkishBilingualSuffix(decodeHtmlEntities($(a).text())) || 'Ekli Belge (PDF)';
      attachments.push({ label: label.slice(0, 140), url: resolvedUrl });
    });

    const keyValues: { label: string; value: string }[] = [];
    const tables: KapParsedTable[] = [];
    const paragraphs: string[] = [];
    const blocks: KapDocumentBlock[] = [];
    let summaryInfo: string | null = null;

    const seenParagraphKeys = new Set<string>();
    const tableHeaderSet = new Set<string>();

    const pushTextBlock = (lines: string[], footnote = false) => {
      if (lines.length === 0) return;
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'text' && Boolean(prev.footnote) === footnote) {
        prev.paragraphs.push(...lines);
      } else {
        blocks.push({ type: 'text', paragraphs: [...lines], ...(footnote ? { footnote: true } : {}) });
      }
    };

    const pushKvRow = (row: { label: string; value: string }) => {
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'kv') {
        prev.rows.push(row);
      } else {
        blocks.push({ type: 'kv', rows: [row] });
      }
      if (keyValues.length < 150) {
        keyValues.push(row);
      }
    };

    const pushSectionBand = (rawTitle: string) => {
      const titleClean = cleanTurkishBilingualSuffix(decodeHtmlEntities(rawTitle));
      if (!titleClean || titleClean.length > 120) return;
      if (isLikelyEnglishText(titleClean)) return;
      if (/^(bildirim içeriği|türkçe|eklenen dokümanlar|ilgili şirketler|ilgili fonlar)$/i.test(titleClean)) return;
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'section' && prev.title.toLocaleLowerCase('tr-TR') === titleClean.toLocaleLowerCase('tr-TR')) {
        return;
      }
      blocks.push({ type: 'section', title: titleClean });
    };

    const addParagraph = (rawText: string, intoBlocks = true): string | null => {
      const strippedBoilerplate = stripInlineBoilerplate(rawText);
      const clean = cleanTurkishBilingualSuffix(decodeHtmlEntities(strippedBoilerplate));
      if (clean.length < 14) return null;
      if (isLikelyEnglishText(clean)) return null;
      if (isBoilerplateKapText(clean)) return null;
      if (isUnansweredKapFormQuestion(clean)) return null;
      if (/^(oda_|ifrs-full_|kap-fr_|CONSOLIDATION_METHOD)/i.test(clean)) return null;
      if (tableHeaderSet.has(toTurkishLower(clean))) return null;
      const key = toTurkishLower(clean.slice(0, 75));
      if (!seenParagraphKeys.has(key)) {
        seenParagraphKeys.add(key);
        paragraphs.push(clean);
        if (intoBlocks) {
          const isFoot = /^\*\s*/.test(clean) && clean.length < 160;
          pushTextBlock([clean], isFoot);
        }
        return clean;
      }
      return null;
    };

    // Extract clean individual paragraphs from a cell/container without smashing <p>/<br> together or pulling in nested tables
    const extractBlockParagraphs = ($node: ReturnType<typeof $>) => {
      const hasComplexChildren = $node.find('table, br, p, li').length > 0;
      if (!hasComplexChildren) {
        const text = $node.text().trim();
        if (text) addParagraph(text, true);
        return;
      }
      const $clone = $node.clone();
      $clone.find('table').remove();
      $clone.find('br').replaceWith('\n');
      const blockEls = $clone.find('p, li');
      if (blockEls.length > 0) {
        blockEls.each((_, el) => {
          const lines = $(el)
            .text()
            .split(/\n+/)
            .map((s) => s.trim())
            .filter(Boolean);
          for (const line of lines) addParagraph(line, true);
        });
        $clone.find('p, li').remove();
        const leftover = $clone
          .text()
          .split(/\n+/)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const line of leftover) addParagraph(line, true);
      } else {
        const lines = $clone
          .text()
          .split(/\n+/)
          .map((s) => s.trim())
          .filter(Boolean);
        for (const line of lines) addParagraph(line, true);
      }
    };

    // Shared pending sub-table heading across sibling rows/nested tables
    let sharedPendingTitle: string | undefined = undefined;

    const walkTable = ($tbl: ReturnType<typeof $>) => {
      const tblHtml = $tbl.html() || '';
      if (/ifrs-full_|kap-fr_|CONSOLIDATION_METHOD_TITLE/i.test(tblHtml)) return;

      const directRows = $tbl.children('thead, tbody, tfoot').children('tr').add($tbl.children('tr'));
      if (directRows.length === 0) return;

      let currentGroup: string[][] = [];

      const flushTableGroup = () => {
        if (currentGroup.length >= 2) {
          const maxCols = currentGroup.reduce((m, r) => Math.max(m, r.length), 0);
          const activeCols: number[] = [];
          for (let c = 0; c < maxCols; c++) {
            if (currentGroup.some((r) => r[c] && r[c].trim() !== '')) {
              activeCols.push(c);
            }
          }
          if (activeCols.length >= 3) {
            const headers = activeCols.map((c) => currentGroup[0][c] || '');
            headers.forEach((h) => {
              if (h) tableHeaderSet.add(toTurkishLower(h));
            });
            const dataRows = currentGroup
              .slice(1)
              .map((r) => activeCols.map((c) => r[c] || '-'))
              .filter((r) => r.some((v) => v && v !== '-'));

            if (dataRows.length > 0) {
              const parsedTbl: KapParsedTable = {
                title: sharedPendingTitle,
                headers,
                rows: dataRows,
                totalRows: dataRows.length,
              };
              tables.push(parsedTbl);
              blocks.push({ type: 'table', ...parsedTbl });
              sharedPendingTitle = undefined;
            }
          }
        }
        currentGroup = [];
      };

      directRows.each((_, tr) => {
        const $tr = $(tr);

        // If this row contains a nested table, walk its cells in exact document order!
        if ($tr.children('td, th').find('table').length > 0) {
          flushTableGroup();
          $tr.children('td, th').each((__, cell) => {
            const $cell = $(cell);
            const $textOnly = $cell.clone();
            $textOnly.find('table').remove();
            const looseText = cleanTurkishBilingualSuffix(decodeHtmlEntities($textOnly.text()));
            if (looseText && !isTechnicalTaxonomyCell(looseText)) {
              if ($textOnly.find('.bgGreen').length > 0) {
                pushSectionBand(looseText);
              } else if (looseText.length <= 90 && !/[.!?]$/.test(looseText) && !isBoilerplateKapText(looseText) && !isLikelyEnglishText(looseText)) {
                sharedPendingTitle = looseText;
              } else if (looseText.length >= 18) {
                extractBlockParagraphs($textOnly);
              }
            }
            $cell.find('table').each((___, nested) => {
              const $nested = $(nested);
              if ($nested.parentsUntil($cell, 'table').length === 0) {
                walkTable($nested);
              }
            });
          });
          return;
        }

        // Official KAP green section header band (<div class="bgGreen ..."><div class="txtWhite">...</div></div>)
        const $sectionBand = $tr.find('.bgGreen').first();
        if ($sectionBand.length > 0) {
          flushTableGroup();
          sharedPendingTitle = undefined;
          pushSectionBand($sectionBand.text());
          return;
        }

        const rawCells: string[] = [];
        const visibleCellNodes: ReturnType<typeof $>[] = [];
        let rowTaxonomyKey = '';
        const $cellEls = $tr.children('td, th');
        $cellEls.each((__, cell) => {
          const $cell = $(cell);
          let rawTxt: string;
          if ($cell.find('br, p, div, li').length > 0) {
            const $cellClone = $cell.clone();
            $cellClone.find('br').replaceWith(' ');
            $cellClone.find('p, div, li').each((___, b) => {
              $(b).append(' ');
            });
            rawTxt = $cellClone.text();
          } else {
            rawTxt = $cell.text();
          }
          const txt = cleanTurkishBilingualSuffix(decodeHtmlEntities(rawTxt));
          if (isTechnicalTaxonomyCell(txt)) {
            if (!rowTaxonomyKey) rowTaxonomyKey = txt;
          } else {
            rawCells.push(txt);
            if (txt) visibleCellNodes.push($cell);
          }
        });

        const nonEmpty = rawCells.filter(Boolean);
        if (nonEmpty.length === 0) {
          // Empty spacer row inside a table should not split a multi-row table unless followed by non-table content
          if (currentGroup.length === 0) flushTableGroup();
          return;
        }

        const joined = nonEmpty.join(' ');
        if (/^İlgili (Şirketler|Fonlar)|^Türkçe$|^Eklenen Dokümanlar$|^CONSOLIDATION_METHOD/i.test(joined)) {
          flushTableGroup();
          return;
        }
        if (isLikelyEnglishText(joined)) {
          return;
        }

        // Multi-column row (3+ visible cells) -> part of a KAP data table!
        if (nonEmpty.length >= 3) {
          currentGroup.push(rawCells);
          return;
        }

        // Keep partial rows (e.g. dividend rows like "15. Ortaklara İkinci Kâr Payı | 0 | ") inside the active table
        // instead of flushing and turning row 16 into a false <th> header!
        if (
          currentGroup.length >= 1 &&
          rawCells.length >= 3 &&
          nonEmpty.length >= 1 &&
          joined.length <= 220 &&
          !/^\*\s*/.test(nonEmpty[0])
        ) {
          currentGroup.push(rawCells);
          return;
        }

        // Not a multi-col data row -> flush any open table group first
        flushTableGroup();

        // Single-cell row: footnote (* ...), sub-table title (short), or verbatim Turkish explanation paragraph (long)
        if (nonEmpty.length === 1) {
          const sole = nonEmpty[0];
          const soleNorm = toTurkishLower(sole);

          // Skip duplicate question labels already captured as KV rows
          if (seenKvLabels.has(soleNorm)) {
            return;
          }

          // If this row came from an XBRL form field (e.g. oda_NumberOfPhysicalBoardMeetings...) and the company
          // left the answer cell blank, do NOT dump the unanswered form question as a fake narrative paragraph!
          const isTextBlockTaxonomy = /TextBlock|Explanation|Description|Note|Summary/i.test(rowTaxonomyKey);
          if (rowTaxonomyKey && !isTextBlockTaxonomy) {
            // Short heading-like abstract taxonomy can still be a sub-table title
            if (/Abstract|Section|Header|Title/i.test(rowTaxonomyKey) && sole.length <= 95 && !/[.!?]$/.test(sole)) {
              if (!isBoilerplateKapText(sole) && !isLikelyEnglishText(sole)) {
                sharedPendingTitle = sole;
              }
            }
            return;
          }

          // Also skip bare duplicate form labels inside nested XBRL wrapper rows (3+ empty cells surrounding 1 question)
          if (!rowTaxonomyKey && rawCells.length >= 4 && !/[.!?]$/.test(sole) && sole.length < 240) {
            return;
          }

          if (/^\*\s*/.test(sole)) {
            addParagraph(sole, true);
            return;
          }
          if (sole.length <= 95 && !/[.!?]$/.test(sole)) {
            if (!isTechnicalTaxonomyCell(sole) && !isBoilerplateKapText(sole) && !isLikelyEnglishText(sole)) {
              sharedPendingTitle = sole;
            }
          } else if (visibleCellNodes[0]) {
            extractBlockParagraphs(visibleCellNodes[0]);
          } else {
            addParagraph(sole, true);
          }
          return;
        }

        // 2-cell row: Key-Value metadata or Açıklamalar / Özet Bilgi (strictly Turkish, zero English pairs, zero boilerplate!)
        if (nonEmpty.length === 2) {
          const [label, value] = nonEmpty;
          const labelLower = toTurkishLower(label);
          seenKvLabels.add(labelLower);

          if (labelLower.includes('özet bilgi')) {
            const cleanSum = stripInlineBoilerplate(value);
            if (cleanSum && !isLikelyEnglishText(cleanSum) && !isBoilerplateKapText(cleanSum)) {
              if (!summaryInfo) summaryInfo = cleanSum;
              pushKvRow({ label: 'Özet Bilgi', value: cleanSum });
            }
            return;
          }
          if (labelLower === 'açıklamalar' || labelLower === 'ek açıklamalar') {
            pushSectionBand(label);
            if (visibleCellNodes[1]) {
              extractBlockParagraphs(visibleCellNodes[1]);
            } else {
              addParagraph(value, true);
            }
            return;
          }

          if (isBoilerplateKapLabel(label) || isBoilerplateKapText(label)) return;
          const cleanedValue = stripInlineBoilerplate(value);
          if (!cleanedValue || isBoilerplateKapText(cleanedValue)) return;
          if (isLikelyEnglishText(label) || isLikelyEnglishText(cleanedValue)) return;

          if (label.length < 260 && cleanedValue.length < 2500) {
            pushKvRow({ label, value: cleanedValue });
          }
        }
      });

      flushTableGroup();
    };

    // Track extracted KV question labels so duplicate inner-table question rows are never echoed as empty text
    const seenKvLabels = new Set<string>();

    // Walk ONLY top-level tables in exact document order (nested tables are visited in-place!)
    $('table').each((_, tbl) => {
      const $tbl = $(tbl);
      if ($tbl.parents('table').length === 0) {
        walkTable($tbl);
      }
    });

    // Also capture any standalone Turkish paragraphs outside tables (never pulling in nested tables)
    $('p, .text-block-value').each((_, el) => {
      const $el = $(el);
      if ($el.closest('table').length === 0 || $el.hasClass('text-block-value')) {
        extractBlockParagraphs($el);
      }
    });

    // Remove trailing or empty section headers that ended up with no body block below them
    const cleanBlocks: KapDocumentBlock[] = [];
    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      if (blk.type === 'section') {
        const next = blocks[i + 1];
        if (!next || next.type === 'section') continue;
      }
      cleanBlocks.push(blk);
    }

    // Remove any paragraph that accidentally duplicates a table header or KV question label
    const finalParagraphs = paragraphs
      .filter((p) => !tableHeaderSet.has(toTurkishLower(p)) && !seenKvLabels.has(toTurkishLower(p)))
      .slice(0, 24);

    // Detect if disclosure text references an attached file (e.g. CV, PDF, report) that Mynet HTML does not host
    const fullBodyText = `${summaryInfo || ''} ${finalParagraphs.join(' ')}`;
    const mentionsExternalAttachment =
      attachments.length === 0 &&
      /\b(ekte yer almaktadır|ekte sunulmaktadır|ekte paylaşılmıştır|ekteki|ektedir|ekli doküman|ekli rapor|ekli pdf|özgeçmişi ekte)\b/i.test(
        fullBodyText
      );

    const dateMatch = title.match(/\d{1,2}\s+[A-Za-zÇĞİÖŞÜçğıöşü]+\s+\d{4}/);
    const result: KapDetailResult = {
      id: cleanId,
      title,
      publishedDateText: dateMatch ? dateMatch[0] : '',
      detailUrl,
      officialKapUrl,
      attachments: attachments.length > 0 ? attachments : undefined,
      mentionsExternalAttachment: mentionsExternalAttachment || undefined,
      summaryInfo,
      paragraphs: finalParagraphs,
      keyValues,
      tables,
      blocks: cleanBlocks,
      isFinancialTableTruncated,
      fromArchive: false,
      fetchedAt: new Date().toISOString(),
    };

    // 4. Permanently save parsed clean Turkish detail + tables to Supabase File Storage (0 MB Postgres DB!)
    try {
      const gz = await gzipCompressUtf8(JSON.stringify(result));
      await storageUpload(`${DETAIL_ARCHIVE_PREFIX}/${cleanId}.json.gz`, gz, 'application/gzip');
    } catch (err) {
      console.warn(`[KAP Detail Storage Save Warning ${cleanId}]:`, err instanceof Error ? err.message : err);
    }

    setDetailCache(cleanId, { ...result, fromArchive: true });
    return result;
}
