/**
 * FinAi Mynet KAP Arşiv Geri Doldurma (Backfill) Scripti
 * 1 Aralık 2026'dan bugüne kadar tüm BIST KAP bildirimlerini çeker ve
 * Supabase File Storage (kap-archive bucket, 0 bayt Postgres DB!) içine
 * aylık sıkıştırılmış .json.gz olarak kaydeder.
 *
 * Kullanım:
 *   node scripts/backfill-mynet-kap.js                    (Varsayılan: 2026-12-01'den bugüne)
 *   node scripts/backfill-mynet-kap.js --since=2026-11-01
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Load .env.local
const envPath = path.resolve(__dirname, '../.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith('#') || !t.includes('=')) continue;
    const eq = t.indexOf('=');
    process.env[t.slice(0, eq).trim()] = t.slice(eq + 1).trim();
  }
}

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const BUCKET = 'kap-archive';

const sinceArg = process.argv.find(a => a.startsWith('--since='));
const SINCE_DATE_STR = sinceArg ? sinceArg.replace('--since=', '') : '2026-12-01';
const SINCE_MS = new Date(`${SINCE_DATE_STR}T00:00:00+03:00`).getTime();

const MONTH_MAP = {
  oca: 0, jan: 0, sub: 1, 'şub': 1, feb: 1, mar: 2, nis: 3, apr: 3,
  may: 4, haz: 5, jun: 5, tem: 6, jul: 6, agu: 7, 'ağu': 7, aug: 7,
  eyl: 8, sep: 8, eki: 9, oct: 9, kas: 10, nov: 10, ara: 11, dec: 11
};

function decodeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
    .replace(/&#039;|&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&ccedil;/g, 'ç').replace(/&Ccedil;/g, 'Ç')
    .replace(/&ouml;/g, 'ö').replace(/&Ouml;/g, 'Ö')
    .replace(/&uuml;/g, 'ü').replace(/&Uuml;/g, 'Ü')
    .replace(/&#305;/g, 'ı').replace(/&#304;/g, 'İ')
    .replace(/&#287;/g, 'ğ').replace(/&#286;/g, 'Ğ')
    .replace(/&#351;/g, 'ş').replace(/&#350;/g, 'Ş')
    .replace(/\s+/g, ' ').trim();
}

function parseSymbols(rawStock) {
  if (!rawStock) return [];
  return Array.from(new Set(
    rawStock.replace(/\*/g, ' ').trim().split(/[\s,;\/|]+/)
      .map(t => t.trim().toUpperCase())
      .filter(t => /^[A-Z0-9]{2,8}$/.test(t))
  ));
}

function parseDate(rawDate, id) {
  const clean = decodeHtml(rawDate || '');
  const m = clean.match(/^(\d{1,2})\s+([A-Za-zÇĞİÖŞÜçğıöşü]{3,})\s+(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) {
    const day = parseInt(m[1], 10);
    const mon = MONTH_MAP[m[2].slice(0, 3).toLowerCase()];
    const year = parseInt(m[3], 10);
    const hour = m[4] ? parseInt(m[4], 10) : 0;
    const min = m[5] ? parseInt(m[5], 10) : 0;
    if (mon !== undefined) {
      const dt = new Date(Date.UTC(year, mon, day, hour - 3, min, 0));
      return { iso: dt.toISOString(), monthKey: `${year}-${String(mon + 1).padStart(2, '0')}`, dateTr: clean };
    }
  }
  if (id && /^[0-9a-f]{24}$/i.test(id)) {
    const dt = new Date(parseInt(id.slice(0, 8), 16) * 1000);
    const tr = new Date(dt.getTime() + 3 * 3600 * 1000);
    return {
      iso: dt.toISOString(),
      monthKey: `${tr.getUTCFullYear()}-${String(tr.getUTCMonth() + 1).padStart(2, '0')}`,
      dateTr: clean || dt.toISOString()
    };
  }
  const now = new Date();
  return { iso: now.toISOString(), monthKey: `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`, dateTr: clean };
}

function classify(header, title) {
  const text = `${header} ${title}`.toLowerCase();
  if (text.includes('devre kesici') || text.includes('bistech')) return { category: 'Devre Kesici', isMaterial: false };
  if (text.includes('pay dışında sermaye piyasası aracı') || text.includes('borçlanma aracı') || text.includes('kira sertifikası') || text.includes('varant') || text.includes('kupon ödemesi') || text.includes('itfa')) return { category: 'Bono & Tahvil', isMaterial: false };
  if (text.includes('viop işlem iptali') || text.includes('piyasa yapıcılığı') || text.includes('likidite sağlayıcılık') || text.includes('endeks değişikliği')) return { category: 'Diğer KAP', isMaterial: false };
  if (text.includes('sermaye artırımı') || text.includes('sermaye azaltımı') || text.includes('kar payı') || text.includes('kâr payı') || text.includes('temettü') || text.includes('payların geri alınması') || text.includes('geri alım')) return { category: 'Sermaye & Temettü', isMaterial: true };
  if (text.includes('yeni iş ilişkisi') || text.includes('ihale') || text.includes('sözleşme') || text.includes('sipariş') || text.includes('maddi duran varlık') || text.includes('yatırım')) return { category: 'Yeni İş & Sözleşme', isMaterial: true };
  if (text.includes('finansal rapor') || text.includes('faaliyet raporu') || text.includes('bilanço') || text.includes('finansal tablo')) return { category: 'Bilanço & Finansal', isMaterial: true };
  if (text.includes('pay alım satım') || text.includes('sermayede doğrudan') || text.includes('ortaklık yapısı') || text.includes('pay satışı')) return { category: 'Pay Alım Satım', isMaterial: true };
  if (text.includes('spk') || text.includes('işlem yasağı') || text.includes('tedbir') || text.includes('brüt takas') || text.includes('kredili işlem') || text.includes('dava') || text.includes('ceza')) return { category: 'SPK & Denetim', isMaterial: true };
  if (text.includes('genel kurul')) return { category: 'Genel Kurul', isMaterial: true };
  if (text.includes('özel durum açıklaması') || text.includes('geleceğe dönük değerlendirmeler')) return { category: 'Özel Durum', isMaterial: true };
  if (text.includes('şirket genel bilgi formu') || text.includes('sorumluluk beyanı') || text.includes('kurumsal yönetim') || text.includes('sürdürülebilirlik')) return { category: 'Diğer KAP', isMaterial: false };
  return { category: 'Diğer KAP', isMaterial: true };
}

async function fetchBatch(lastId, attempt = 1) {
  const url = `https://finans.mynet.com/borsa/kaphaberleri/?lastNewsId=${encodeURIComponent(lastId || '')}`;
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36',
        'X-Requested-With': 'XMLHttpRequest',
        'Accept': 'application/json'
      },
      signal: AbortSignal.timeout(12000)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (err) {
    if (attempt < 4) {
      await new Promise(r => setTimeout(r, 700 * attempt));
      return fetchBatch(lastId, attempt + 1);
    }
    throw err;
  }
}

async function uploadToStorage(objectPath, buffer, contentType) {
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${objectPath}`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': contentType,
      'x-upsert': 'true',
      'Cache-Control': 'max-age=60'
    },
    body: buffer
  });
  if (!res.ok) {
    throw new Error(`Upload failed (${objectPath}): ${res.status} ${await res.text()}`);
  }
}

async function main() {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('Missing Supabase env vars');
    process.exit(1);
  }

  const start = Date.now();
  console.log(`\n================================================================`);
  console.log(`  FinAi Mynet KAP -> Supabase File Storage Arşivleyici`);
  console.log(`  Başlangıç Tarihi : ${SINCE_DATE_STR} (0 bayt Postgres DB!)`);
  console.log(`================================================================\n`);

  const byMonth = new Map();
  let cursor = '';
  let pageCount = 0;
  let totalKept = 0;
  let reachedBoundary = false;
  const seenIds = new Set();

  while (!reachedBoundary && pageCount < 900) {
    const batch = await fetchBatch(cursor);
    if (batch.length === 0) break;
    pageCount++;

    for (const raw of batch) {
      if (!raw || !raw.id || seenIds.has(raw.id)) continue;
      seenIds.add(raw.id);

      const rawStock = decodeHtml(raw.relatedStock || '');
      const companyTitle = decodeHtml(raw.title || '');
      const header = decodeHtml(raw.header || '');
      const { iso, monthKey, dateTr } = parseDate(raw.publishDate || '', raw.id);
      const itemMs = new Date(iso).getTime();

      if (itemMs < SINCE_MS) {
        reachedBoundary = true;
        break;
      }

      const { category, isMaterial } = classify(header, companyTitle);
      const item = {
        id: raw.id,
        symbols: parseSymbols(rawStock),
        rawStock,
        companyTitle,
        header: header || companyTitle,
        category,
        isMaterial,
        publishedAt: iso,
        dateTr,
        detailUrl: `https://finans.mynet.com/borsa/haberdetay/${raw.id}/`
      };

      const arr = byMonth.get(monthKey) || [];
      arr.push(item);
      byMonth.set(monthKey, arr);
      totalKept++;
    }

    if (pageCount % 25 === 0 || reachedBoundary) {
      const lastDate = batch[batch.length - 1]?.publishDate || '?';
      console.log(`Sayfa ${pageCount} | Toplanan KAP: ${totalKept} | Ulaşılan Tarih: ${lastDate} | Süre: ${((Date.now() - start) / 1000).toFixed(1)}s`);
    }

    cursor = batch[batch.length - 1].id;
    await new Promise(r => setTimeout(r, 80));
  }

  const monthMetas = [];
  let totalBytes = 0;
  let totalMaterial = 0;
  let newestKapId = null;
  let newestPubAt = null;

  const sortedMonthKeys = Array.from(byMonth.keys()).sort((a, b) => b.localeCompare(a));

  for (const mk of sortedMonthKeys) {
    const items = byMonth.get(mk).sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
    if (!newestKapId && items.length > 0) {
      newestKapId = items[0].id;
      newestPubAt = items[0].publishedAt;
    }
    const matCount = items.filter(x => x.isMaterial).length;
    totalMaterial += matCount;

    const gz = zlib.gzipSync(Buffer.from(JSON.stringify(items), 'utf8'), { level: 9 });
    await uploadToStorage(`months/${mk}.json.gz`, gz, 'application/gzip');
    totalBytes += gz.length;

    monthMetas.push({
      month: mk,
      count: items.length,
      materialCount: matCount,
      bytes: gz.length,
      updatedAt: new Date().toISOString()
    });
    console.log(`  ✓ Yüklendi: kap-archive/months/${mk}.json.gz (${items.length} bildirim, ${matCount} önemli, ${(gz.length / 1024).toFixed(1)} KB)`);
  }

  const indexPayload = {
    version: '1.0.0',
    storageType: 'supabase-storage-gzip',
    bucket: BUCKET,
    lastKapId: newestKapId,
    lastPublishedAt: newestPubAt,
    lastSyncedAt: new Date().toISOString(),
    sinceDate: `${SINCE_DATE_STR}T00:00:00+03:00`,
    months: monthMetas,
    totalCount: totalKept,
    totalMaterialCount: totalMaterial
  };

  await uploadToStorage('index.json', Buffer.from(JSON.stringify(indexPayload, null, 2), 'utf8'), 'application/json');

  console.log(`\n================================================================`);
  console.log(`  TAMAMLANDI!`);
  console.log(`  Toplam KAP Bildirimi : ${totalKept} (${totalMaterial} önemli şirket bildirimi)`);
  console.log(`  File Storage Boyutu  : ${(totalBytes / 1024).toFixed(1)} KB (Postgres DB artışı: 0 MB)`);
  console.log(`  Toplam Süre          : ${((Date.now() - start) / 1000).toFixed(1)} saniye`);
  console.log(`================================================================\n`);
}

main().catch(err => {
  console.error('Backfill Hatası:', err);
  process.exit(1);
});
