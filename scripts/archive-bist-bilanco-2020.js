/**
 * FinAi BIST Çeyreklik Bilanço Arşivleyici ve Otomatik Senkronizasyon Motoru (2020 Q1 - Güncel)
 *
 * Kaynak : İş Yatırım Resmi BIST Mali Tablo Veri Servisi (TRY)
 * Hedef  : public/data/bilanco/{SYMBOL}.json (ve varsa D:\Salih KAVAKCI\FinAi Workspace Project\bilanço yedeği)
 * Format : Sıfır veri kayıplı, 0 değerleri dahil sütunsal UTF-8 JSON
 *
 * Kullanım:
 *   node scripts/archive-bist-bilanco-2020.js                 (Eksik hisseleri tamamlar, kaldığı yerden devam eder)
 *   node scripts/archive-bist-bilanco-2020.js --sync-latest   (Hızlı mod: Tüm hisselerde sadece yeni çeyrekleri ekler)
 *   node scripts/archive-bist-bilanco-2020.js --from-calendar (Takvim güdümlü: Sadece Bilanço Takvimi penceresindeki D..D+3 hisselerini çeker)
 *   node scripts/archive-bist-bilanco-2020.js --from-calendar --window-days=5
 *   node scripts/archive-bist-bilanco-2020.js --only=LYDYE,THYAO,GARAN
 *   node scripts/archive-bist-bilanco-2020.js --force         (Tüm geçmişi baştan çeker ve üzerine yazar)
 */

const fs = require('fs');
const path = require('path');

const OUTPUT_DIR = path.resolve(__dirname, '../public/data/bilanco');
const MIRROR_DIR = 'D:\\Salih KAVAKCI\\FinAi Workspace Project\\bilanço';
const SECTOR_MAP_PATH = path.resolve(__dirname, '../src/data/sectorMapping.ts');

const START_YEAR = 2020;
const CURRENT_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: Math.max(1, CURRENT_YEAR - START_YEAR + 1) }, (_, i) => START_YEAR + i);
const CONCURRENCY = 5;
const REQUEST_TIMEOUT_MS = 12000;
const MAX_RETRIES = 3;

const args = process.argv.slice(2);
const forceOverwrite = args.includes('--force');
const fromCalendar = args.includes('--from-calendar');
const syncLatestOnly = args.includes('--sync-latest') || fromCalendar;
const windowDaysArg = args.find(a => a.startsWith('--window-days='));
const calendarWindowDays = Math.max(0, parseInt(windowDaysArg ? windowDaysArg.replace('--window-days=', '') : '3', 10) || 3);
const onlyArg = args.find(a => a.startsWith('--only='));
const onlySymbols = onlyArg
  ? new Set(onlyArg.replace('--only=', '').split(',').map(s => s.trim().toUpperCase()).filter(Boolean))
  : null;

function getIstanbulTodayIso() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const y = parts.find(p => p.type === 'year')?.value;
    const m = parts.find(p => p.type === 'month')?.value;
    const d = parts.find(p => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {}
  return new Date().toISOString().slice(0, 10);
}

function parseTrDateToIso(rawDate) {
  if (!rawDate || !rawDate.includes('.')) return null;
  const parts = rawDate.trim().split('.');
  if (parts.length !== 3) return null;
  const d = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const y = parseInt(parts[2], 10);
  if (!d || !m || !y || d > 31 || m > 12 || y < 2020) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function diffDaysIso(todayIso, targetIso) {
  const t0 = Date.parse(`${targetIso}T00:00:00Z`);
  const t1 = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(t0) || Number.isNaN(t1)) return 999;
  return Math.round((t1 - t0) / (1000 * 60 * 60 * 24));
}

async function fetchCalendarWindowSymbols(windowDays) {
  const todayIso = getIstanbulTodayIso();
  const matched = new Map(); // symbol -> { isoDate, source }

  // 1. halkarz.com/bilanco-takvimi/
  try {
    const res = await fetch(`https://halkarz.com/wp-content/themes/halkarz/api/bilanco.php?v=${Date.now()}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'application/json, text/plain, */*',
        Referer: 'https://halkarz.com/bilanco-takvimi/'
      },
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const raw = await res.json();
      if (Array.isArray(raw)) {
        for (const item of raw) {
          const sym = String(item?.b_bistkod || '').toUpperCase().trim();
          const iso = parseTrDateToIso(String(item?.b_tarih || ''));
          if (!sym || !iso) continue;
          const diff = diffDaysIso(todayIso, iso);
          if (diff >= 0 && diff <= windowDays) {
            matched.set(sym, { isoDate: iso, source: 'Halkarz Bilanço Takvimi' });
          }
        }
      }
    }
  } catch {}

  // 2. TradingView BIST resmi bilanço tarihleri
  try {
    const tvRes = await fetch('https://scanner.tradingview.com/turkey/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filter: [{ left: 'type', operation: 'equal', right: 'stock' }],
        columns: ['name', 'earnings_release_date', 'earnings_release_next_date'],
        range: [0, 700]
      }),
      signal: AbortSignal.timeout(7000)
    });
    if (tvRes.ok) {
      const tvJson = await tvRes.json();
      for (const row of tvJson?.data || []) {
        const [symRaw, prevSec, nextSec] = row.d || [];
        const sym = String(symRaw || '').toUpperCase().trim();
        if (!sym) continue;
        for (const sec of [prevSec, nextSec]) {
          if (typeof sec === 'number' && sec > 0) {
            const iso = new Date(sec * 1000).toISOString().slice(0, 10);
            const diff = diffDaysIso(todayIso, iso);
            if (diff >= 0 && diff <= windowDays && !matched.has(sym)) {
              matched.set(sym, { isoDate: iso, source: 'TradingView BIST Takvimi' });
            }
          }
        }
      }
    }
  } catch {}

  return { todayIso, matched };
}

function loadUniverse() {
  const raw = fs.readFileSync(SECTOR_MAP_PATH, 'utf8');
  const map = {};
  const regex = /"([A-Z0-9]+)"\s*:\s*"([^"]+)"/g;
  let m;
  while ((m = regex.exec(raw)) !== null) {
    map[m[1]] = m[2];
  }
  return map;
}

function getPreferredGroups(sector) {
  const s = (sector || '').toLowerCase();
  if (s.includes('banka') || s.includes('sigorta')) {
    return ['UFRS_K', 'UFRS', 'UFRS_B', 'XI_29', 'XI_29K'];
  }
  if (s.includes('finans') || s.includes('kiralama') || s.includes('faktoring')) {
    return ['XI_29K', 'UFRS_K', 'UFRS', 'UFRS_B', 'XI_29'];
  }
  return ['XI_29', 'XI_29K', 'UFRS_K', 'UFRS', 'UFRS_B'];
}

function parseNumeric(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const n = Number(String(val).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

async function fetchYearBlock(symbol, financialGroup, year, attempt = 1) {
  const url =
    `https://www.isyatirim.com.tr/_layouts/15/IsYatirim.Website/Common/Data.aspx/MaliTablo` +
    `?companyCode=${encodeURIComponent(symbol)}&exchange=TRY&financialGroup=${encodeURIComponent(financialGroup)}` +
    `&year1=${year}&period1=12&year2=${year}&period2=9&year3=${year}&period3=6&year4=${year}&period4=3`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*'
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });

    if (!res.ok) {
      if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, 800 * attempt));
        return fetchYearBlock(symbol, financialGroup, year, attempt + 1);
      }
      return null;
    }

    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      return null;
    }

    if (!json || !json.ok || !Array.isArray(json.value) || json.value.length === 0) {
      return null;
    }
    return json.value;
  } catch (err) {
    if (attempt < MAX_RETRIES) {
      await new Promise(r => setTimeout(r, 700 * attempt));
      return fetchYearBlock(symbol, financialGroup, year, attempt + 1);
    }
    return null;
  }
}

function hasAnyData(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return false;
  for (const r of rows) {
    if (
      parseNumeric(r.value1) !== null ||
      parseNumeric(r.value2) !== null ||
      parseNumeric(r.value3) !== null ||
      parseNumeric(r.value4) !== null
    ) {
      return true;
    }
  }
  return false;
}

async function discoverFinancialGroup(symbol, sector) {
  const candidates = getPreferredGroups(sector);
  const probeYears = [2025, 2026, 2024];

  for (const fg of candidates) {
    for (const yr of probeYears) {
      const rows = await fetchYearBlock(symbol, fg, yr);
      if (hasAnyData(rows)) {
        return { fg, cachedYear: yr, cachedRows: rows };
      }
    }
  }
  return null;
}

function comparePeriodKeys(a, b) {
  const [ay, ap] = a.split('/').map(Number);
  const [by, bp] = b.split('/').map(Number);
  if (ay !== by) return ay - by;
  return ap - bp;
}

function writeFormattedBilanco(outFile, symbol, sector, fg, periodKeys, compactRows) {
  const headerLines = [
    '{',
    `  "hisse": ${JSON.stringify(symbol)},`,
    `  "sektor": ${JSON.stringify(sector)},`,
    `  "grup": ${JSON.stringify(fg)},`,
    `  "paraBirimi": "TRY",`,
    `  "guncelleme": ${JSON.stringify(new Date().toISOString().slice(0, 10))},`,
    `  "donemler": ${JSON.stringify(periodKeys)},`,
    `  "kalemler": [`
  ];
  const rowLines = compactRows.map((row, i) => `    ${JSON.stringify(row)}${i < compactRows.length - 1 ? ',' : ''}`);
  const outText = headerLines.concat(rowLines, ['  ]', '}']).join('\n') + '\n';
  fs.writeFileSync(outFile, outText, 'utf8');
  if (fs.existsSync(MIRROR_DIR)) {
    try {
      fs.writeFileSync(path.join(MIRROR_DIR, `${symbol}.json`), outText, 'utf8');
    } catch {}
  }
  return Buffer.byteLength(outText, 'utf8');
}

async function processStock(symbol, sector) {
  const outFile = path.join(OUTPUT_DIR, `${symbol}.json`);

  // Resume / incremental --sync-latest support
  if (!forceOverwrite && fs.existsSync(outFile)) {
    const stat = fs.statSync(outFile);
    if (stat.size > 50) {
      try {
        const existing = JSON.parse(fs.readFileSync(outFile, 'utf8'));
        if (!syncLatestOnly) {
          return {
            symbol,
            sector,
            status: 'cached',
            fg: existing.grup,
            quarters: existing.donemler ? existing.donemler.length : 0,
            rows: existing.kalemler ? existing.kalemler.length : 0,
            bytes: stat.size,
            firstPeriod: existing.donemler?.[0] || null,
            lastPeriod: existing.donemler?.[existing.donemler.length - 1] || null
          };
        }

        // --sync-latest: probe only the latest year(s) for newly published quarters
        const lastPeriod = existing.donemler?.[existing.donemler.length - 1] || null;
        const yearsToProbe = [];
        if (lastPeriod) {
          const [lastYr, lastP] = lastPeriod.split('/').map(Number);
          if (lastP < 12) yearsToProbe.push(lastYr);
          for (let yr = lastYr + 1; yr <= CURRENT_YEAR; yr++) yearsToProbe.push(yr);
        }
        if (!yearsToProbe.includes(CURRENT_YEAR)) yearsToProbe.push(CURRENT_YEAR);

        const probed = await Promise.all(
          yearsToProbe.map(async yr => ({ yr, rows: await fetchYearBlock(symbol, existing.grup, yr) }))
        );
        const validBlocks = probed.filter(b => hasAnyData(b.rows));
        if (validBlocks.length === 0) {
          return {
            symbol,
            sector,
            status: 'cached',
            fg: existing.grup,
            quarters: existing.donemler.length,
            rows: existing.kalemler.length,
            bytes: stat.size,
            firstPeriod: existing.donemler[0] || null,
            lastPeriod
          };
        }

        const existingSet = new Set(existing.donemler);
        const periodSet = new Set(existing.donemler);
        const itemOrder = [];
        const itemMap = new Map();
        for (const [code, tr, en, vals] of existing.kalemler) {
          const vMap = new Map();
          existing.donemler.forEach((pk, idx) => vMap.set(pk, vals[idx] ?? null));
          itemOrder.push(code);
          itemMap.set(code, { tr, en, values: vMap });
        }

        const quarterDefs = [
          { period: 3, field: 'value4' },
          { period: 6, field: 'value3' },
          { period: 9, field: 'value2' },
          { period: 12, field: 'value1' }
        ];

        let addedAny = false;
        for (const block of validBlocks) {
          for (const q of quarterDefs) {
            const pKey = `${block.yr}/${q.period}`;
            let nonNullCount = 0;
            const pVals = new Map();
            for (const row of block.rows) {
              const code = String(row.itemCode || '').trim();
              if (!code) continue;
              if (!itemMap.has(code)) {
                itemOrder.push(code);
                itemMap.set(code, {
                  tr: String(row.itemDescTr || '').trim(),
                  en: String(row.itemDescEng || '').trim(),
                  values: new Map()
                });
              }
              const num = parseNumeric(row[q.field]);
              if (num !== null) nonNullCount++;
              pVals.set(code, num);
            }
            if (nonNullCount > 0) {
              if (!existingSet.has(pKey)) addedAny = true;
              periodSet.add(pKey);
              for (const [code, num] of pVals.entries()) {
                itemMap.get(code).values.set(pKey, num);
              }
            }
          }
        }

        if (!addedAny) {
          return {
            symbol,
            sector,
            status: 'cached',
            fg: existing.grup,
            quarters: existing.donemler.length,
            rows: existing.kalemler.length,
            bytes: stat.size,
            firstPeriod: existing.donemler[0] || null,
            lastPeriod
          };
        }

        const sortedPeriods = Array.from(periodSet).sort(comparePeriodKeys);
        const mergedRows = itemOrder.map(code => {
          const entry = itemMap.get(code);
          return [code, entry.tr, entry.en, sortedPeriods.map(pk => (entry.values.has(pk) ? entry.values.get(pk) : null))];
        });
        const outBytes = writeFormattedBilanco(outFile, symbol, existing.sektor || sector, existing.grup, sortedPeriods, mergedRows);
        return {
          symbol,
          sector,
          status: 'saved',
          fg: existing.grup,
          quarters: sortedPeriods.length,
          rows: mergedRows.length,
          bytes: outBytes,
          firstPeriod: sortedPeriods[0],
          lastPeriod: sortedPeriods[sortedPeriods.length - 1]
        };
      } catch {
        // Corrupted file, re-fetch
      }
    }
  }

  const discovery = await discoverFinancialGroup(symbol, sector);
  if (!discovery) {
    return { symbol, sector, status: 'no_data', quarters: 0, rows: 0, bytes: 0 };
  }

  const { fg, cachedYear, cachedRows } = discovery;

  // Fetch all remaining years 2020..2026 in parallel
  const yearDataMap = new Map();
  yearDataMap.set(cachedYear, cachedRows);

  const remainingYears = YEARS.filter(y => y !== cachedYear);
  const fetched = await Promise.all(
    remainingYears.map(async y => ({ y, rows: await fetchYearBlock(symbol, fg, y) }))
  );
  for (const item of fetched) {
    if (hasAnyData(item.rows)) {
      yearDataMap.set(item.y, item.rows);
    }
  }

  // Build chronological periods and deduplicated item dictionary
  // Column mapping in IsYatirim API: value4 = period 3 (Q1), value3 = period 6 (Q2), value2 = period 9 (Q3), value1 = period 12 (Q4)
  const periodKeys = [];
  const itemOrder = [];
  const itemMeta = new Map(); // code -> { tr, en }
  const periodValues = new Map(); // periodKey -> Map(code -> number|null)

  for (const year of YEARS) {
    const rows = yearDataMap.get(year);
    if (!rows) continue;

    const quarterDefs = [
      { period: 3, field: 'value4' },
      { period: 6, field: 'value3' },
      { period: 9, field: 'value2' },
      { period: 12, field: 'value1' }
    ];

    for (const q of quarterDefs) {
      let nonNullCount = 0;
      const valMap = new Map();
      for (const row of rows) {
        const code = String(row.itemCode || '').trim();
        if (!code) continue;
        if (!itemMeta.has(code)) {
          itemOrder.push(code);
          itemMeta.set(code, {
            tr: String(row.itemDescTr || '').trim(),
            en: String(row.itemDescEng || '').trim()
          });
        }
        const num = parseNumeric(row[q.field]);
        if (num !== null) nonNullCount++;
        valMap.set(code, num);
      }

      if (nonNullCount > 0) {
        const pKey = `${year}/${q.period}`;
        periodKeys.push(pKey);
        periodValues.set(pKey, valMap);
      }
    }
  }

  if (periodKeys.length === 0) {
    return { symbol, sector, status: 'no_data', quarters: 0, rows: 0, bytes: 0 };
  }

  // Build ultra-compact zero-loss columnar matrix
  // r: [ [itemCode, itemDescTr, itemDescEng, [val_p0, val_p1, ...]], ... ]
  const compactRows = itemOrder.map(code => {
    const meta = itemMeta.get(code);
    const vals = periodKeys.map(pk => {
      const m = periodValues.get(pk);
      return m && m.has(code) ? m.get(code) : null;
    });
    return [code, meta.tr, meta.en, vals];
  });

  const outBytes = writeFormattedBilanco(outFile, symbol, sector, fg, periodKeys, compactRows);

  return {
    symbol,
    sector,
    status: 'saved',
    fg,
    quarters: periodKeys.length,
    rows: compactRows.length,
    bytes: outBytes,
    firstPeriod: periodKeys[0],
    lastPeriod: periodKeys[periodKeys.length - 1]
  };
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const universe = loadUniverse();
  let entries = Object.entries(universe);

  if (fromCalendar) {
    const { todayIso, matched } = await fetchCalendarWindowSymbols(calendarWindowDays);
    console.log(`\n[Bilanço Takvimi] Tarih: ${todayIso} | Pencere: Son ${calendarWindowDays} gün (D..D+${calendarWindowDays})`);
    if (matched.size === 0) {
      console.log(`[Bilanço Takvimi] Aktif pencerede bilanço açıklayacak hisse bulunmadı. İşlem güvenle sonlandırıldı.\n`);
      return;
    }
    const calendarEntries = [];
    for (const [sym, info] of matched.entries()) {
      console.log(`  • Hedef Hisse: ${sym} (Takvim Tarihi: ${info.isoDate} | Kaynak: ${info.source})`);
      calendarEntries.push([sym, universe[sym] || 'BIST']);
    }
    entries = calendarEntries;
  }

  if (onlySymbols) {
    entries = entries.filter(([sym]) => onlySymbols.has(sym));
  }

  const startTime = Date.now();
  console.log(`\n================================================================`);
  console.log(`  FinAi BIST ${START_YEAR}-${CURRENT_YEAR} Çeyreklik Bilanço Arşivleyici`);
  console.log(`================================================================`);
  console.log(`Hedef Klasör   : ${OUTPUT_DIR}`);
  if (fs.existsSync(MIRROR_DIR)) {
    console.log(`Yerel Yedek    : ${MIRROR_DIR} (Aktif Çift Kayıt)`);
  }
  console.log(`Mod            : ${fromCalendar ? `Bilanço Takvimi Güdümlü (--from-calendar, D..D+${calendarWindowDays})` : syncLatestOnly ? 'Hızlı Senkronizasyon (--sync-latest)' : forceOverwrite ? 'Tam Yenileme (--force)' : 'Eksik Tamamlama'}`);
  console.log(`Toplam Sembol  : ${entries.length}`);
  console.log(`Dönem Aralığı  : ${START_YEAR}/3 - ${CURRENT_YEAR} (Tüm Çeyrekler)`);
  console.log(`Depolama Stili : Okunabilir Kompakt Sütunsal JSON (.json, UTF-8)`);
  console.log(`----------------------------------------------------------------\n`);

  const results = [];
  let cursor = 0;
  let completed = 0;
  let savedCount = 0;
  let cachedCount = 0;
  let noDataCount = 0;
  let totalBytes = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= entries.length) break;
      const [symbol, sector] = entries[idx];
      const res = await processStock(symbol, sector);
      results.push(res);
      completed++;
      totalBytes += res.bytes || 0;

      if (res.status === 'saved') savedCount++;
      else if (res.status === 'cached') cachedCount++;
      else noDataCount++;

      if (completed % 25 === 0 || completed === entries.length || onlySymbols) {
        const pct = ((completed / entries.length) * 100).toFixed(1);
        const mb = (totalBytes / (1024 * 1024)).toFixed(2);
        const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
        console.log(
          `[${pct}%] ${completed}/${entries.length} | Kaydedilen: ${savedCount} | Önbellek: ${cachedCount} | Veri Yok: ${noDataCount} | Disk: ${mb} MB | Süre: ${elapsedSec}s`
        );
      }
    }
  }

  const workers = Array.from({ length: Math.min(CONCURRENCY, entries.length) }, () => worker());
  await Promise.all(workers);

  results.sort((a, b) => a.symbol.localeCompare(b.symbol));

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: 'isyatirim.com.tr (BIST Resmi Mali Tablo)',
    periodRange: '2020/3 - 2026/9',
    storageFormat: 'Columnar JSON + Brotli Level 11 (.json.br)',
    schemaLegend: {
      s: 'Hisse Kodu',
      sec: 'Sektör',
      fg: 'Mali Tablo Grubu (XI_29, XI_29K, UFRS_K, UFRS)',
      cur: 'Para Birimi (TRY)',
      u: 'Güncelleme Tarihi',
      p: 'Kronolojik Çeyrek Dizisi (Örn: 2020/3 ... 2026/9)',
      r: 'Satır Matrisi: [itemCode, itemDescTr, itemDescEng, [değerler...]]'
    },
    stats: {
      totalUniverse: entries.length,
      archivedStocks: savedCount + cachedCount,
      newlySaved: savedCount,
      alreadyCached: cachedCount,
      noDataOrFund: noDataCount,
      totalCompressedBytes: totalBytes,
      totalCompressedMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
      durationSeconds: Number(((Date.now() - startTime) / 1000).toFixed(1))
    },
    stocks: results.filter(r => r.status !== 'no_data').map(r => ({
      s: r.symbol,
      sec: r.sector,
      fg: r.fg,
      q: r.quarters,
      rows: r.rows,
      from: r.firstPeriod,
      to: r.lastPeriod,
      bytes: r.bytes
    })),
    skipped: results.filter(r => r.status === 'no_data').map(r => ({
      s: r.symbol,
      sec: r.sector
    }))
  };

  if (!onlySymbols && !fromCalendar) {
    const manifestJson = JSON.stringify(manifest, null, 2);
    fs.writeFileSync(path.join(OUTPUT_DIR, '_manifest.json'), manifestJson, 'utf8');
    if (fs.existsSync(MIRROR_DIR)) {
      try {
        fs.writeFileSync(path.join(MIRROR_DIR, '_manifest.json'), manifestJson, 'utf8');
      } catch {}
    }
  }

  console.log(`\n================================================================`);
  console.log(`  ARŞİVLEME TAMAMLANDI`);
  console.log(`  Arşivlenen Hisse : ${manifest.stats.archivedStocks} / ${entries.length}`);
  console.log(`  Veri Olmayan/Fon : ${manifest.stats.noDataOrFund}`);
  console.log(`  Toplam Boyut     : ${manifest.stats.totalCompressedMB} MB`);
  console.log(`  Toplam Süre      : ${manifest.stats.durationSeconds} saniye`);
  console.log(`================================================================\n`);
}

main().catch(err => {
  console.error('Kritik arşivleme hatası:', err);
  process.exit(1);
});
