/**
 * FinAi BIST Kurumsal Veri Arşivleyici (Ortaklık Yapısı, Temettü Dağıtımı, Sermaye Artırımları)
 *
 * Kaynak : İş Yatırım Resmi BIST Şirket Kartı + GetSermayeArttirimlari Servisi
 * Hedef  : public/data/kurumsal/{SYMBOL}.json
 *
 * Kullanım:
 *   node scripts/sync-bist-kurumsal.js                     (Eksik hisseleri tamamlar)
 *   node scripts/sync-bist-kurumsal.js --force             (Tüm hisseleri baştan günceller)
 *   node scripts/sync-bist-kurumsal.js --only=SASA,THYAO,TUPRS
 */

const fs = require("fs");
const path = require("path");
const https = require("https");
const zlib = require("zlib");

const OUTPUT_DIR = path.resolve(__dirname, "../public/data/kurumsal");
const BILANCO_DIR = path.resolve(__dirname, "../public/data/bilanco");
const SECTOR_MAP_PATH = path.resolve(__dirname, "../src/data/sectorMapping.ts");

const CONCURRENCY = 4;
const TIMEOUT_MS = 16000;
const MAX_RETRIES = 3;

const args = process.argv.slice(2);
const forceOverwrite = args.includes("--force");
const onlyArg = args.find((a) => a.startsWith("--only="));
const onlySymbols = onlyArg
  ? new Set(
      onlyArg
        .replace("--only=", "")
        .split(",")
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean)
    )
  : null;

const ipv4Agent = new https.Agent({
  keepAlive: true,
  maxSockets: CONCURRENCY * 3,
  family: 4
});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function httpsRequest(urlStr, opts = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const method = opts.method || "GET";
    const headers = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: method === "POST" ? "application/json, text/javascript, */*" : "text/html,application/xhtml+xml",
      "Accept-Encoding": "gzip, deflate"
    };
    if (opts.referer) headers["Referer"] = opts.referer;
    if (method === "POST") {
      headers["Content-Type"] = "application/json; charset=utf-8";
      headers["Content-Length"] = Buffer.byteLength(opts.body || "");
    }

    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method,
        agent: ipv4Agent,
        family: 4,
        timeout: TIMEOUT_MS,
        headers
      },
      (res) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          const enc = String(res.headers["content-encoding"] || "").toLowerCase();
          try {
            const decoded = enc.includes("gzip")
              ? zlib.gunzipSync(buf).toString("utf8")
              : enc.includes("deflate")
              ? zlib.inflateSync(buf).toString("utf8")
              : buf.toString("utf8");
            resolve({ status: res.statusCode || 0, text: decoded });
          } catch {
            resolve({ status: res.statusCode || 0, text: buf.toString("utf8") });
          }
        });
      }
    );

    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("timeout"));
    });

    if (method === "POST" && opts.body) req.write(opts.body);
    req.end();
  });
}

async function withRetry(fn) {
  let lastErr;
  for (let i = 0; i < MAX_RETRIES; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      await sleep(500 * (i + 1));
    }
  }
  throw lastErr;
}

function parseTrNumber(raw) {
  if (!raw) return null;
  const cleaned = String(raw)
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, "")
    .replace(/\s+/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  if (!cleaned || cleaned === "-" || cleaned === "—") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .trim();
}

function trDateToIso(trDate) {
  const m = String(trDate || "").trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function msToTrAndIso(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) {
    return { tarih: "Planlanan", tarihIso: null, durum: "planlanan" };
  }
  const d = new Date(ms);
  const yr = d.getUTCFullYear();
  if (yr < 1985 || yr > 2100) {
    return { tarih: "Planlanan", tarihIso: null, durum: "planlanan" };
  }
  const adj = new Date(ms + 6 * 3600 * 1000);
  const dd = String(adj.getUTCDate()).padStart(2, "0");
  const mm = String(adj.getUTCMonth() + 1).padStart(2, "0");
  const yyyy = String(adj.getUTCFullYear());
  return {
    tarih: `${dd}.${mm}.${yyyy}`,
    tarihIso: `${yyyy}-${mm}-${dd}`,
    durum: "tamamlandi"
  };
}

function parseOrtaklikFromHtml(html) {
  const match = html.match(/var\s+OrtaklikYapisidata\s*=\s*(\[[\s\S]*?\]);/);
  if (!match) return [];
  const rawArray = match[1];
  const items = [];
  const re = /\{\s*name\s*:\s*['"]([^'"]*)['"]\s*,\s*y\s*:\s*([0-9.,]+)\s*\}/g;
  let m;
  while ((m = re.exec(rawArray)) !== null) {
    const ortak = decodeHtmlEntities(m[1]).trim();
    const pct = Number(m[2].replace(",", "."));
    if (ortak && Number.isFinite(pct) && pct > 0) {
      items.push({ ortak, payOraniPct: Number(pct.toFixed(2)) });
    }
  }
  return items.sort((a, b) => b.payOraniPct - a.payOraniPct);
}

function parseTemettuFromHtml(html) {
  const results = [];
  const parseTable = (marker, durum) => {
    const idx = html.indexOf(marker);
    if (idx === -1) return;
    const endIdx = html.indexOf("</table>", idx);
    if (endIdx === -1) return;
    const tbody = html.slice(idx, endIdx).match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbody) return;
    const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let rMatch;
    while ((rMatch = rowRe.exec(tbody[1])) !== null) {
      const cells = [];
      const tdRe = /<td[^>]*>([\s\S]*?)<\/td>/gi;
      let cMatch;
      while ((cMatch = tdRe.exec(rMatch[1])) !== null) {
        cells.push(decodeHtmlEntities(cMatch[1].replace(/<[^>]+>/g, "")).trim());
      }
      if (cells.length < 7) continue;
      const tarihRaw = cells[1] || "";
      const tarihIso = trDateToIso(tarihRaw);
      const hisseBasiTL = parseTrNumber(cells[3]);
      const toplamTemettuTL = parseTrNumber(cells[6]);
      if (!tarihRaw && hisseBasiTL === null && toplamTemettuTL === null) continue;
      results.push({
        tarih: tarihRaw || "Planlanan",
        tarihIso,
        durum: tarihIso ? durum : "planlanan",
        verimPct: parseTrNumber(cells[2]),
        hisseBasiTL,
        brutOranPct: parseTrNumber(cells[4]),
        netOranPct: parseTrNumber(cells[5]),
        toplamTemettuTL,
        dagitmaOraniPct: cells.length >= 8 ? parseTrNumber(cells[7]) : null
      });
    }
  };
  parseTable('data-csvname="temettuplan"', "planlanan");
  parseTable('data-csvname="temettugercek"', "tamamlandi");
  results.sort((a, b) => {
    if (a.durum !== b.durum) return a.durum === "planlanan" ? -1 : 1;
    return (b.tarihIso || "").localeCompare(a.tarihIso || "");
  });
  return results;
}

function parseSermayeFromAjax(rawList) {
  if (!Array.isArray(rawList)) return [];
  const items = [];
  for (const row of rawList) {
    const bedelliOran = Number(row?.SHHE_BDLI_ORAN) || 0;
    const bedelliTutar = Number(row?.SHHE_BDLI_TUTAR) || 0;
    const rhkOran = Number(row?.SHHE_RHK_ORAN) || 0;
    const rhkTutar = Number(row?.SHHE_RHK_TUTAR) || 0;
    const bdszIkOran = Number(row?.SHHE_BDSZ_IK_ORAN) || 0;
    const bdszIkTutar = Number(row?.SHHE_BDSZ_IK_TUTAR) || 0;
    const bdszTmOran = Number(row?.SHHE_BDSZ_TM_ORAN) || 0;
    const bdszTmTutar = Number(row?.SHHE_BDSZ_TM_TUTAR) || 0;

    const hasCap =
      bedelliOran > 0 ||
      rhkOran > 0 ||
      bdszIkOran > 0 ||
      bdszTmOran > 0 ||
      bedelliTutar > 0 ||
      rhkTutar > 0 ||
      bdszIkTutar > 0 ||
      bdszTmTutar > 0;
    if (!hasCap) continue;

    const dt = msToTrAndIso(row?.SHHE_TARIH);
    let tip = typeof row?.SHT_TANIMI === "string" ? row.SHT_TANIMI.trim() : "";
    if (!tip) {
      const parts = [];
      if (bedelliOran > 0) parts.push("Bedelli");
      if (bdszIkOran > 0 || bdszTmOran > 0) parts.push("Bedelsiz");
      if (rhkOran > 0) parts.push("Rüçhan Hakkı Kısıtlanarak");
      tip = parts.join(" & ") || "Sermaye Artırımı";
    }

    const beforeCap = Number(row?.HSP_BOLUNME_ONCESI_SERMAYE);
    const afterCap = Number(row?.HSP_BOLUNME_SONRASI_SERMAYE);

    items.push({
      tarih: dt.tarih,
      tarihIso: dt.tarihIso,
      durum: dt.durum,
      tip,
      bedelliOranPct: Number(bedelliOran.toFixed(2)),
      bedelliTutarTL: Math.round(bedelliTutar),
      ruchhanKisitliOranPct: Number(rhkOran.toFixed(2)),
      ruchhanKisitliTutarTL: Math.round(rhkTutar),
      bedelsizIcKaynakOranPct: Number(bdszIkOran.toFixed(2)),
      bedelsizIcKaynakTutarTL: Math.round(bdszIkTutar),
      bedelsizTemettuOranPct: Number(bdszTmOran.toFixed(2)),
      bedelsizTemettuTutarTL: Math.round(bdszTmTutar),
      bolunmeOncesiSermayeTL: Number.isFinite(beforeCap) && beforeCap > 0 ? Math.round(beforeCap) : null,
      bolunmeSonrasiSermayeTL: Number.isFinite(afterCap) && afterCap > 0 ? Math.round(afterCap) : null
    });
  }
  items.sort((a, b) => {
    if (a.durum !== b.durum) return a.durum === "planlanan" ? -1 : 1;
    return (b.tarihIso || "").localeCompare(a.tarihIso || "");
  });
  return items;
}

function collectSymbols() {
  const syms = new Set();
  if (fs.existsSync(BILANCO_DIR)) {
    for (const f of fs.readdirSync(BILANCO_DIR)) {
      if (f.endsWith(".json") && !f.startsWith("_")) {
        syms.add(f.replace(".json", "").toUpperCase());
      }
    }
  }
  if (fs.existsSync(SECTOR_MAP_PATH)) {
    const content = fs.readFileSync(SECTOR_MAP_PATH, "utf8");
    const re = /"([A-Z0-9]+)"\s*:\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(content)) !== null) {
      if (!m[2].includes("Borsa Yatırım Fonu")) {
        syms.add(m[1].toUpperCase());
      }
    }
  }
  const list = [...syms].sort();
  if (onlySymbols) return list.filter((s) => onlySymbols.has(s));
  return list;
}

async function syncSymbol(symbol) {
  const outPath = path.join(OUTPUT_DIR, `${symbol}.json`);
  if (!forceOverwrite && !onlySymbols && fs.existsSync(outPath)) {
    return "skipped";
  }

  const cardUrl = `https://www.isyatirim.com.tr/tr-tr/analiz/hisse/Sayfalar/sirket-karti.aspx?hisse=${encodeURIComponent(symbol)}`;
  const sermayeUrl =
    "https://www.isyatirim.com.tr/_layouts/15/IsYatirim.Website/StockInfo/CompanyInfoAjax.aspx/GetSermayeArttirimlari";

  const [cardRes, sermayeRes] = await Promise.allSettled([
    withRetry(() => httpsRequest(cardUrl, { method: "GET" })),
    withRetry(() =>
      httpsRequest(sermayeUrl, {
        method: "POST",
        referer: cardUrl,
        body: JSON.stringify({
          hisseKodu: symbol,
          hisseTanimKodu: "",
          yil: 0,
          zaman: "HEPSI",
          endeksKodu: "09",
          sektorKodu: ""
        })
      })
    )
  ]);

  let ortaklikYapisi = [];
  let temettuDagitimlari = [];
  let sermayeArtirimlari = [];
  let odenmisSermayeTL = null;
  let yabanciOraniPct = null;
  let htmlCapRaw = null;

  if (cardRes.status === "fulfilled" && cardRes.value.status === 200) {
    const html = cardRes.value.text;
    ortaklikYapisi = parseOrtaklikFromHtml(html);
    temettuDagitimlari = parseTemettuFromHtml(html);

    const yabMatch = html.match(/Yabancı Oranı\s*\(%\)\s*<\/th>\s*<td[^>]*>([^<]+)</i);
    if (yabMatch) {
      const yVal = parseTrNumber(yabMatch[1]);
      if (yVal !== null && yVal >= 0 && yVal <= 100) {
        yabanciOraniPct = Number(yVal.toFixed(2));
      }
    }

    const capMatch = html.match(/Ödenmiş Sermaye<\/td>\s*<td[^>]*>([^<]+)</i);
    htmlCapRaw = capMatch ? parseTrNumber(capMatch[1]) : null;
  }

  if (sermayeRes.status === "fulfilled" && sermayeRes.value.status === 200) {
    try {
      const outer = JSON.parse(sermayeRes.value.text);
      const inner = JSON.parse(outer?.d || "[]");
      sermayeArtirimlari = parseSermayeFromAjax(inner);
      const latestDone = sermayeArtirimlari.find(
        (s) => s.durum === "tamamlandi" && s.bolunmeSonrasiSermayeTL
      );
      if (latestDone?.bolunmeSonrasiSermayeTL) {
        odenmisSermayeTL = latestDone.bolunmeSonrasiSermayeTL;
      }
    } catch {}
  }

  if (odenmisSermayeTL === null) {
    try {
      const bilPath = path.join(BILANCO_DIR, `${symbol}.json`);
      if (fs.existsSync(bilPath)) {
        const bil = JSON.parse(fs.readFileSync(bilPath, "utf8"));
        const row = Array.isArray(bil?.kalemler)
          ? bil.kalemler.find(
              (r) => r[0] === "2OA" || String(r[1] || "").toLocaleLowerCase("tr-TR").includes("ödenmiş sermaye")
            )
          : null;
        if (row && Array.isArray(row[3])) {
          for (let i = row[3].length - 1; i >= 0; i--) {
            const v = row[3][i];
            if (typeof v === "number" && Number.isFinite(v) && v > 0) {
              odenmisSermayeTL = Math.round(v);
              break;
            }
          }
        }
      }
    } catch {}
  }

  if (odenmisSermayeTL === null && htmlCapRaw !== null && htmlCapRaw > 0) {
    odenmisSermayeTL = htmlCapRaw >= 500_000 ? Math.round(htmlCapRaw) : Math.round(htmlCapRaw * 1_000_000);
  }

  if (
    ortaklikYapisi.length === 0 &&
    temettuDagitimlari.length === 0 &&
    sermayeArtirimlari.length === 0
  ) {
    return "empty";
  }

  const digerRow = ortaklikYapisi.find((o) =>
    o.ortak.toLocaleLowerCase("tr-TR").includes("diğer")
  );
  const halkaAciklikPct = digerRow ? digerRow.payOraniPct : null;

  const payload = {
    hisse: symbol,
    guncelleme: new Date().toISOString().slice(0, 10),
    kaynak: "İş Yatırım Resmi BIST Şirket Kartı",
    odenmisSermayeTL,
    halkaAciklikPct,
    yabanciOraniPct,
    ortaklikYapisi,
    temettuDagitimlari,
    sermayeArtirimlari
  };

  fs.writeFileSync(outPath, JSON.stringify(payload), "utf8");
  return "saved";
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const symbols = collectSymbols();
  console.log(`[FinAi Kurumsal Sync] ${symbols.length} hisse taranıyor (concurrency=${CONCURRENCY})...`);

  let cursor = 0;
  let saved = 0;
  let skipped = 0;
  let empty = 0;
  let failed = 0;
  const startedAt = Date.now();

  async function worker() {
    while (cursor < symbols.length) {
      const idx = cursor++;
      const sym = symbols[idx];
      try {
        const st = await syncSymbol(sym);
        if (st === "saved") saved++;
        else if (st === "skipped") skipped++;
        else empty++;
      } catch (err) {
        failed++;
      }
      const done = saved + skipped + empty + failed;
      if (done % 50 === 0 || done === symbols.length) {
        const sec = ((Date.now() - startedAt) / 1000).toFixed(1);
        console.log(
          `[Progress ${done}/${symbols.length}] saved=${saved} skipped=${skipped} empty=${empty} failed=${failed} (${sec}s)`
        );
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  ipv4Agent.destroy();
  console.log(`[FinAi Kurumsal Sync] TAMAMLANDI: saved=${saved}, skipped=${skipped}, empty=${empty}, failed=${failed}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
