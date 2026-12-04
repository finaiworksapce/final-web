/**
 * FinAi Kurumsal Veri Servisi (Ortaklık Yapısı, Temettü Dağıtımı, Sermaye Artırımları)
 *
 * Kaynak: İş Yatırım Resmi BIST Şirket Kartı & GetSermayeArttirimlari Servisi
 * Mimari: Klasör-öncelikli statik arşiv (public/data/kurumsal/{SYMBOL}.json) +
 *         eksik/eski kayıtlar için kendi kendini yenileyen canlı senkronizasyon.
 */

import fs from "fs";
import path from "path";
import https from "https";
import zlib from "zlib";

export interface OrtaklikItem {
  ortak: string;
  payOraniPct: number;
}

export interface TemettuItem {
  tarih: string; // DD.MM.YYYY veya "Planlanan"
  tarihIso: string | null; // YYYY-MM-DD (sıralama için)
  durum: "tamamlandi" | "planlanan";
  verimPct: number | null;
  hisseBasiTL: number | null;
  brutOranPct: number | null;
  netOranPct: number | null;
  toplamTemettuTL: number | null;
  dagitmaOraniPct: number | null;
}

export interface SermayeArtirimItem {
  tarih: string; // DD.MM.YYYY veya "Planlanan"
  tarihIso: string | null;
  durum: "tamamlandi" | "planlanan";
  tip: string; // Bedelli, Bedelsiz, Rüçhan Hakkı Kısıtlanarak vb.
  bedelliOranPct: number;
  bedelliTutarTL: number;
  ruchhanKisitliOranPct: number;
  ruchhanKisitliTutarTL: number;
  bedelsizIcKaynakOranPct: number;
  bedelsizIcKaynakTutarTL: number;
  bedelsizTemettuOranPct: number;
  bedelsizTemettuTutarTL: number;
  bolunmeOncesiSermayeTL: number | null;
  bolunmeSonrasiSermayeTL: number | null;
}

export interface KurumsalDataset {
  hisse: string;
  guncelleme: string;
  kaynak: string;
  odenmisSermayeTL: number | null;
  halkaAciklikPct: number | null;
  yabanciOraniPct?: number | null;
  ortaklikYapisi: OrtaklikItem[];
  temettuDagitimlari: TemettuItem[];
  sermayeArtirimlari: SermayeArtirimItem[];
}

const ARCHIVE_DIR = path.join(process.cwd(), "public", "data", "kurumsal");
const memoryCache = new Map<string, { ts: number; data: KurumsalDataset }>();
const MEMORY_TTL_MS = 30 * 60 * 1000;

function httpsRequestIpv4(
  urlStr: string,
  options: { method?: "GET" | "POST"; body?: string; referer?: string; timeoutMs?: number } = {}
): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const method = options.method || "GET";
    const headers: Record<string, string | number> = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: method === "POST" ? "application/json, text/javascript, */*" : "text/html,application/xhtml+xml",
      "Accept-Encoding": "gzip, deflate"
    };
    if (options.referer) headers["Referer"] = options.referer;
    if (method === "POST") {
      headers["Content-Type"] = "application/json; charset=utf-8";
      headers["Content-Length"] = Buffer.byteLength(options.body || "");
    }

    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method,
        family: 4,
        timeout: options.timeoutMs ?? 12000,
        headers
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const buf = Buffer.concat(chunks);
          const enc = String(res.headers["content-encoding"] || "").toLowerCase();
          try {
            const decoded =
              enc.includes("gzip")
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
      reject(new Error("Request timeout"));
    });

    if (method === "POST" && options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

function parseTrNumber(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, "")
    .replace(/\s+/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  if (!cleaned || cleaned === "-" || cleaned === "—") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .trim();
}

function trDateToIso(trDate: string): string | null {
  const m = trDate.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

function msToTrAndIso(ms: number | null | undefined): { tarih: string; tarihIso: string | null; durum: "tamamlandi" | "planlanan" } {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) {
    return { tarih: "Planlanan", tarihIso: null, durum: "planlanan" };
  }
  const d = new Date(ms);
  const yr = d.getUTCFullYear();
  if (yr < 1985 || yr > 2100) {
    return { tarih: "Planlanan", tarihIso: null, durum: "planlanan" };
  }
  // Istanbul (+3h) kaymasıyla gece yarısı tarihleri bir gün geri düşmesin diye +6 saat ekle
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

export function parseOrtaklikFromHtml(html: string): OrtaklikItem[] {
  const match = html.match(/var\s+OrtaklikYapisidata\s*=\s*(\[[\s\S]*?\]);/);
  if (!match) return [];

  const rawArray = match[1];
  const items: OrtaklikItem[] = [];
  const itemRegex = /\{\s*name\s*:\s*['"]([^'"]*)['"]\s*,\s*y\s*:\s*([0-9.,]+)\s*\}/g;
  let m: RegExpExecArray | null;
  while ((m = itemRegex.exec(rawArray)) !== null) {
    const ortak = decodeHtmlEntities(m[1]).trim();
    const pct = Number(m[2].replace(",", "."));
    if (ortak && Number.isFinite(pct) && pct > 0) {
      items.push({ ortak, payOraniPct: Number(pct.toFixed(2)) });
    }
  }

  return items.sort((a, b) => b.payOraniPct - a.payOraniPct);
}

export function parseTemettuFromHtml(html: string): TemettuItem[] {
  const results: TemettuItem[] = [];

  const parseTable = (tableMarker: string, durum: "tamamlandi" | "planlanan") => {
    const idx = html.indexOf(tableMarker);
    if (idx === -1) return;
    const endIdx = html.indexOf("</table>", idx);
    if (endIdx === -1) return;
    const snippet = html.slice(idx, endIdx);
    const tbodyMatch = snippet.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
    if (!tbodyMatch) return;

    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let rMatch: RegExpExecArray | null;
    while ((rMatch = rowRegex.exec(tbodyMatch[1])) !== null) {
      const cells: string[] = [];
      const tdRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
      let cMatch: RegExpExecArray | null;
      while ((cMatch = tdRegex.exec(rMatch[1])) !== null) {
        cells.push(decodeHtmlEntities(cMatch[1].replace(/<[^>]+>/g, "")).trim());
      }
      if (cells.length < 7) continue;
      // Sütunlar: [0] Kod, [1] Dağ. Tarihi, [2] Temettü Verim, [3] Hisse Başı TL,
      // [4] Nakit Tem. Brüt Oran(%), [5] Nakit Tem. Net Oran(%), [6] Toplam Temettü (TL), [7] Dağıtma Oranı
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

  // Planlananlar en üstte, ardından tarih azalan sırada
  results.sort((a, b) => {
    if (a.durum !== b.durum) return a.durum === "planlanan" ? -1 : 1;
    return (b.tarihIso || "").localeCompare(a.tarihIso || "");
  });

  return results;
}

export function parseSermayeFromAjax(rawList: any[]): SermayeArtirimItem[] {
  if (!Array.isArray(rawList)) return [];

  const items: SermayeArtirimItem[] = [];
  for (const row of rawList) {
    const bedelliOran = Number(row?.SHHE_BDLI_ORAN) || 0;
    const bedelliTutar = Number(row?.SHHE_BDLI_TUTAR) || 0;
    const rhkOran = Number(row?.SHHE_RHK_ORAN) || 0;
    const rhkTutar = Number(row?.SHHE_RHK_TUTAR) || 0;
    const bdszIkOran = Number(row?.SHHE_BDSZ_IK_ORAN) || 0;
    const bdszIkTutar = Number(row?.SHHE_BDSZ_IK_TUTAR) || 0;
    const bdszTmOran = Number(row?.SHHE_BDSZ_TM_ORAN) || 0;
    const bdszTmTutar = Number(row?.SHHE_BDSZ_TM_TUTAR) || 0;

    // Yalnızca nakit temettü satırıysa (sermaye artırımı oranı yoksa) bu tablodan hariç tut
    const hasCapitalEvent =
      bedelliOran > 0 ||
      rhkOran > 0 ||
      bdszIkOran > 0 ||
      bdszTmOran > 0 ||
      bedelliTutar > 0 ||
      rhkTutar > 0 ||
      bdszIkTutar > 0 ||
      bdszTmTutar > 0;

    if (!hasCapitalEvent) continue;

    const dt = msToTrAndIso(row?.SHHE_TARIH);
    const rawTip = typeof row?.SHT_TANIMI === "string" ? row.SHT_TANIMI.trim() : "";

    let tip = rawTip;
    if (!tip) {
      const parts: string[] = [];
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

  // Planlananlar üstte, sonra en yeni tarih üstte
  items.sort((a, b) => {
    if (a.durum !== b.durum) return a.durum === "planlanan" ? -1 : 1;
    return (b.tarihIso || "").localeCompare(a.tarihIso || "");
  });

  return items;
}

export async function fetchLiveKurumsalFromIsYatirim(symbol: string): Promise<KurumsalDataset | null> {
  const clean = symbol.toUpperCase().replace(/\.IS$/, "").trim();
  const cardUrl = `https://www.isyatirim.com.tr/tr-tr/analiz/hisse/Sayfalar/sirket-karti.aspx?hisse=${encodeURIComponent(clean)}`;
  const sermayeUrl =
    "https://www.isyatirim.com.tr/_layouts/15/IsYatirim.Website/StockInfo/CompanyInfoAjax.aspx/GetSermayeArttirimlari";

  const [cardRes, sermayeRes] = await Promise.allSettled([
    httpsRequestIpv4(cardUrl, { method: "GET", timeoutMs: 14000 }),
    httpsRequestIpv4(sermayeUrl, {
      method: "POST",
      referer: cardUrl,
      timeoutMs: 14000,
      body: JSON.stringify({
        hisseKodu: clean,
        hisseTanimKodu: "",
        yil: 0,
        zaman: "HEPSI",
        endeksKodu: "09",
        sektorKodu: ""
      })
    })
  ]);

  let ortaklikYapisi: OrtaklikItem[] = [];
  let temettuDagitimlari: TemettuItem[] = [];
  let sermayeArtirimlari: SermayeArtirimItem[] = [];
  let odenmisSermayeTL: number | null = null;
  let yabanciOraniPct: number | null = null;
  let htmlCapRaw: number | null = null;

  if (cardRes.status === "fulfilled" && cardRes.value.status === 200) {
    const html = cardRes.value.text;
    ortaklikYapisi = parseOrtaklikFromHtml(html);
    temettuDagitimlari = parseTemettuFromHtml(html);

    // Yabancı Oranı (%) doğrudan İş Yatırım Şirket Kartı özet tablosundan
    const yabMatch = html.match(/Yabancı Oranı\s*\(%\)\s*<\/th>\s*<td[^>]*>([^<]+)</i);
    if (yabMatch) {
      const yVal = parseTrNumber(yabMatch[1]);
      if (yVal !== null && yVal >= 0 && yVal <= 100) {
        yabanciOraniPct = Number(yVal.toFixed(2));
      }
    }

    // Ödenmiş Sermaye (HTML tablosu XI_29 için milyon TL, bazı UFRS finans şirketleri için tam TL olabilir)
    const capMatch = html.match(/Ödenmiş Sermaye<\/td>\s*<td[^>]*>([^<]+)</i);
    htmlCapRaw = capMatch ? parseTrNumber(capMatch[1]) : null;
  }

  if (sermayeRes.status === "fulfilled" && sermayeRes.value.status === 200) {
    try {
      const outer = JSON.parse(sermayeRes.value.text);
      const inner = JSON.parse(outer?.d || "[]");
      sermayeArtirimlari = parseSermayeFromAjax(inner);
      // 1. Öncelik: Tamamlanan en son sermaye artırımındaki kesin TL sermaye tutarı
      const latestCompleted = sermayeArtirimlari.find(
        (s) => s.durum === "tamamlandi" && s.bolunmeSonrasiSermayeTL
      );
      if (latestCompleted?.bolunmeSonrasiSermayeTL) {
        odenmisSermayeTL = latestCompleted.bolunmeSonrasiSermayeTL;
      }
    } catch {
      // JSON parse hatasında boş bırak
    }
  }

  // 2. Öncelik: Resmi bilanço arşivindeki son dönem Ödenmiş Sermaye (tam TL)
  if (odenmisSermayeTL === null) {
    try {
      const bilPath = path.join(process.cwd(), "public", "data", "bilanco", `${clean}.json`);
      if (fs.existsSync(bilPath)) {
        const bil = JSON.parse(fs.readFileSync(bilPath, "utf8"));
        const row = Array.isArray(bil?.kalemler)
          ? bil.kalemler.find(
              (r: any) =>
                r[0] === "2OA" ||
                String(r[1] || "").toLocaleLowerCase("tr-TR").includes("ödenmiş sermaye")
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
    } catch {
      // ignore
    }
  }

  // 3. Yedek: HTML ödenmiş sermaye değeri (500.000 altındaysa milyon TL'dir, üstündeyse zaten tam TL'dir)
  if (odenmisSermayeTL === null && htmlCapRaw !== null && htmlCapRaw > 0) {
    odenmisSermayeTL = htmlCapRaw >= 500_000 ? Math.round(htmlCapRaw) : Math.round(htmlCapRaw * 1_000_000);
  }

  if (
    ortaklikYapisi.length === 0 &&
    temettuDagitimlari.length === 0 &&
    sermayeArtirimlari.length === 0
  ) {
    return null;
  }

  const digerRow = ortaklikYapisi.find((o) =>
    o.ortak.toLocaleLowerCase("tr-TR").includes("diğer")
  );
  const halkaAciklikPct = digerRow ? digerRow.payOraniPct : null;

  return {
    hisse: clean,
    guncelleme: new Date().toISOString().slice(0, 10),
    kaynak: "İş Yatırım Resmi BIST Şirket Kartı",
    odenmisSermayeTL,
    halkaAciklikPct,
    yabanciOraniPct,
    ortaklikYapisi,
    temettuDagitimlari,
    sermayeArtirimlari
  };
}

function readLocalArchive(symbol: string): KurumsalDataset | null {
  try {
    const filePath = path.join(ARCHIVE_DIR, `${symbol}.json`);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as KurumsalDataset;
    if (!parsed || !parsed.hisse) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSelfRenewingKurumsal(
  rawSymbol: string,
  options: { originUrl?: string; forceRefresh?: boolean } = {}
): Promise<KurumsalDataset | null> {
  const symbol = rawSymbol.toUpperCase().replace(/\.IS$/, "").trim();
  if (!symbol) return null;

  if (!options.forceRefresh) {
    const mem = memoryCache.get(symbol);
    if (mem && Date.now() - mem.ts < MEMORY_TTL_MS) {
      return mem.data;
    }
  }

  // 1. Yerel statik klasör arşivi
  let archived = readLocalArchive(symbol);

  // 2. Vercel serverless dosya sistemi yedek okuması (Edge CDN)
  if (!archived && options.originUrl) {
    try {
      const cdnRes = await fetch(
        `${options.originUrl}/data/kurumsal/${encodeURIComponent(symbol)}.json`,
        { signal: AbortSignal.timeout(4000) }
      );
      if (cdnRes.ok) {
        archived = (await cdnRes.json()) as KurumsalDataset;
      }
    } catch {
      // ignore
    }
  }

  const needsEnrichment =
    archived &&
    (archived.yabanciOraniPct === undefined ||
      (archived.odenmisSermayeTL !== null && archived.odenmisSermayeTL > 1_000_000_000_000));

  if (archived && !options.forceRefresh && !needsEnrichment) {
    memoryCache.set(symbol, { ts: Date.now(), data: archived });
    return archived;
  }

  // 3. Arşivde yoksa veya forceRefresh istendiyse İş Yatırım'dan canlı çek
  try {
    const live = await fetchLiveKurumsalFromIsYatirim(symbol);
    if (live) {
      memoryCache.set(symbol, { ts: Date.now(), data: live });
      try {
        if (!fs.existsSync(ARCHIVE_DIR)) fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
        fs.writeFileSync(path.join(ARCHIVE_DIR, `${symbol}.json`), JSON.stringify(live), "utf8");
      } catch {
        // Vercel read-only filesystem'da sessizce atla
      }
      return live;
    }
  } catch (err) {
    console.warn(`[KurumsalService] Live sync failed for ${symbol}:`, err);
  }

  return archived;
}
