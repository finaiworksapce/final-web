#!/usr/bin/env node
/**
 * Builds precomputed BIST bilanço hub summary JSON files from public/data/bilanco/*.json
 * so Vercel serverless functions (which don't trace public/ files) always have instant,
 * 0ms, 100%-reliable access to all 626+ companies without returning empty arrays.
 *
 * Outputs:
 *   - src/data/bilanco-hub-summary.json   (bundled into Next.js server build)
 *   - public/data/bilanco/hub-summary.json (served via Edge CDN)
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const BILANCO_DIR = path.join(ROOT, "public", "data", "bilanco");
const MANIFEST_PATH = path.join(BILANCO_DIR, "manifest.json");
const SRC_OUT_PATH = path.join(ROOT, "src", "data", "bilanco-hub-summary.json");
const PUBLIC_OUT_PATH = path.join(BILANCO_DIR, "hub-summary.json");

function normalizeCode(code) {
  return String(code || "").trim().toUpperCase();
}

function findRow(rows, matcher) {
  for (const row of rows) {
    const code = normalizeCode(row[0]);
    const descUpper = String(row[1] || "").toLocaleUpperCase("tr-TR").trim();
    if (matcher(code, descUpper)) return row;
  }
  return null;
}

function getValueAtPeriod(row, periodIndex) {
  if (!row || periodIndex < 0 || !Array.isArray(row[3]) || periodIndex >= row[3].length) {
    return null;
  }
  const v = row[3][periodIndex];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function calcYoyPct(latest, prev) {
  if (latest === null || prev === null || prev === 0) return null;
  if (prev < 0) return null;
  return Number((((latest - prev) / Math.abs(prev)) * 100).toFixed(2));
}

function extractHubRow(dataset, sym) {
  if (!dataset || !Array.isArray(dataset.donemler) || dataset.donemler.length === 0 || !Array.isArray(dataset.kalemler)) {
    return null;
  }

  const grup = String(dataset.grup || "XI_29").toUpperCase();
  const isUfrs = grup.startsWith("UFRS");
  const isInsurance =
    isUfrs &&
    dataset.kalemler.some((r) => String(r[1] || "").toLocaleLowerCase("tr-TR").includes("teknik bölüm"));
  const isBankOrFin = isUfrs && !isInsurance;
  const isFactoringOrLeasing = grup === "XI_29K";

  const periods = dataset.donemler;
  const latestIdx = periods.length - 1;
  const latestPeriod = periods[latestIdx];
  const [latestYrStr, latestQStr] = String(latestPeriod).split("/");
  const prevYearPeriodKey = latestYrStr && latestQStr ? `${Number(latestYrStr) - 1}/${latestQStr}` : null;
  const prevYearIdx = prevYearPeriodKey ? periods.indexOf(prevYearPeriodKey) : -1;

  const rows = dataset.kalemler;

  const totalAssetsRow =
    findRow(rows, (c) => c === "1BL" || c === "1Z" || c === "A1AK") ||
    findRow(rows, (_, d) => d.startsWith("TOPLAM VARLIKLAR") || d.startsWith("AKTİF TOPLAMI"));

  const equityRow = isUfrs
    ? findRow(rows, (c) => c === "2O") ||
      findRow(rows, (_, d) => d.includes("ÖZKAYNAKLAR") || d.includes("ÖZSERMAYE TOPLAMI"))
    : findRow(rows, (c, d) => c === "2N" && d.includes("ÖZKAYNAK")) ||
      findRow(rows, (c) => c === "2O") ||
      findRow(rows, (_, d) => d === "ÖZKAYNAKLAR" || d.startsWith("ANA ORTAKLIĞA AİT ÖZKAYNAK"));

  const revenueRow = isBankOrFin
    ? findRow(rows, (c) => c === "3A") || findRow(rows, (c) => c === "3CE")
    : isInsurance
    ? findRow(rows, (c) => c === "3D") || findRow(rows, (c) => c === "3A")
    : isFactoringOrLeasing
    ? findRow(rows, (c) => c === "A3A") || findRow(rows, (_, d) => d.includes("ESAS FAALİYET GELİRLERİ"))
    : findRow(rows, (c, d) => c === "3C" && d.includes("SATIŞ")) ||
      findRow(rows, (_, d) => d.startsWith("SATIŞ GELİRLERİ") || d.startsWith("HASILAT"));

  const revenueLabel = isBankOrFin
    ? "Faiz Gelirleri"
    : isInsurance
    ? "Teknik Gelir"
    : isFactoringOrLeasing
    ? "Esas Faaliyet Gelirleri"
    : "Satış Gelirleri";

  const netProfitRow =
    findRow(rows, (c) => c === "3Z") ||
    findRow(rows, (c) => c === "3L") ||
    findRow(rows, (_, d) => d.includes("NET DÖNEM KARI") || d.startsWith("DÖNEM KARI (ZARARI)"));

  const revLatest = getValueAtPeriod(revenueRow, latestIdx);
  const revPrev = getValueAtPeriod(revenueRow, prevYearIdx);
  const netLatest = getValueAtPeriod(netProfitRow, latestIdx);
  const netPrev = getValueAtPeriod(netProfitRow, prevYearIdx);
  const eqLatest = getValueAtPeriod(equityRow, latestIdx);
  const assetsLatest = getValueAtPeriod(totalAssetsRow, latestIdx);

  return {
    symbol: sym,
    sector: dataset.sektor || "Borsa İstanbul",
    grup,
    latestPeriod,
    totalQuarters: periods.length,
    updatedAt: dataset.guncelleme || new Date().toISOString().slice(0, 10),
    revenue: revLatest,
    revenueLabel,
    revenueYoyPct: calcYoyPct(revLatest, revPrev),
    netProfit: netLatest,
    netProfitYoyPct: calcYoyPct(netLatest, netPrev),
    equity: eqLatest,
    totalAssets: assetsLatest,
  };
}

function main() {
  if (!fs.existsSync(BILANCO_DIR)) {
    console.warn("[generate-bilanco-hub-summary] public/data/bilanco not found, skipping.");
    return;
  }

  let symbols = [];
  let manifestMeta = null;

  if (fs.existsSync(MANIFEST_PATH)) {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
    manifestMeta = {
      generatedAt: manifest.generatedAt,
      source: manifest.source,
      periodRange: manifest.periodRange,
      stats: manifest.stats,
    };
    if (Array.isArray(manifest.stocks)) {
      symbols = manifest.stocks.map((s) => s.s).filter(Boolean);
    }
  }

  if (symbols.length === 0) {
    symbols = fs
      .readdirSync(BILANCO_DIR)
      .filter((f) => f.endsWith(".json") && f !== "manifest.json" && f !== "hub-summary.json")
      .map((f) => f.replace(/\.json$/, ""));
  }

  const rows = [];
  for (const sym of symbols) {
    const filePath = path.join(BILANCO_DIR, `${sym}.json`);
    if (!fs.existsSync(filePath)) continue;
    try {
      const dataset = JSON.parse(fs.readFileSync(filePath, "utf8"));
      const row = extractHubRow(dataset, sym);
      if (row) rows.push(row);
    } catch {
      // skip invalid file
    }
  }

  const payload = {
    generatedAt: manifestMeta?.generatedAt || new Date().toISOString(),
    periodRange: manifestMeta?.periodRange || "2020/3 - 2026/9",
    totalCount: rows.length,
    rows,
  };

  fs.mkdirSync(path.dirname(SRC_OUT_PATH), { recursive: true });
  const serialized = JSON.stringify(payload);
  fs.writeFileSync(SRC_OUT_PATH, serialized, "utf8");
  fs.writeFileSync(PUBLIC_OUT_PATH, serialized, "utf8");

  console.log(
    `[generate-bilanco-hub-summary] Generated ${rows.length} BIST companies (${(serialized.length / 1024).toFixed(1)} KB).`
  );
}

main();
