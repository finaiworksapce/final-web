#!/usr/bin/env node
/**
 * FinAi Self-Renewing Sermaye Artırımı Senkronizasyon Scripti
 * Kaynak: https://halkarz.com/sermaye-artirimi/
 * Çıktı : src/lib/halkarz-capital-snapshot.json
 * Zero-dependency (Node 20 native fetch)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.resolve(__dirname, "../src/lib/halkarz-capital-snapshot.json");
const SOURCE_URL = "https://halkarz.com/sermaye-artirimi/";

function decodeHtmlEntities(str) {
    if (!str) return "";
    return str
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#039;|&#39;|&apos;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&nbsp;/g, " ")
        .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
        .replace(/\s+/g, " ")
        .trim();
}

function stripTags(html) {
    return decodeHtmlEntities((html || "").replace(/<[^>]+>/g, " "));
}

function parseSingleTrDate(raw) {
    const match = String(raw || "").match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);
    if (!match) return { iso: null, timestamp: 0, clean: "" };
    const d = parseInt(match[1], 10);
    const m = parseInt(match[2], 10);
    const y = parseInt(match[3], 10);
    if (d < 1 || d > 31 || m < 1 || m > 12) return { iso: null, timestamp: 0, clean: "" };
    const dd = String(d).padStart(2, "0");
    const mm = String(m).padStart(2, "0");
    const iso = `${y}-${mm}-${dd}`;
    const ts = new Date(`${iso}T00:00:00.000Z`).getTime();
    return {
        iso: isNaN(ts) ? null : iso,
        timestamp: isNaN(ts) ? 0 : ts,
        clean: `${dd}.${mm}.${y}`,
    };
}

function parseDateRangeFromText(raw) {
    const clean = decodeHtmlEntities(raw || "");
    if (!clean || clean === "..." || clean === "-") {
        return { startDate: null, endDate: null, dates: [], timestamp: 0 };
    }
    const matches = [...clean.matchAll(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/g)];
    if (matches.length === 0) {
        return { startDate: null, endDate: null, dates: [], timestamp: 0 };
    }

    const parsedList = matches
        .map((m) => parseSingleTrDate(m[0]))
        .filter((p) => p.iso && p.timestamp > 0);

    if (parsedList.length === 0) {
        return { startDate: null, endDate: null, dates: [], timestamp: 0 };
    }

    const start = parsedList[0];
    const end = parsedList.length > 1 ? parsedList[parsedList.length - 1] : start;

    const dates = [];
    const cur = new Date(`${start.iso}T00:00:00.000Z`);
    const endDt = new Date(`${end.iso}T00:00:00.000Z`);
    let guard = 0;
    while (cur <= endDt && guard < 60) {
        dates.push(cur.toISOString().slice(0, 10));
        cur.setUTCDate(cur.getUTCDate() + 1);
        guard++;
    }

    return {
        startDate: start.iso,
        endDate: end.iso,
        dates,
        timestamp: start.timestamp,
    };
}

function parseRatePercent(raw) {
    const cleaned = String(raw || "")
        .replace(/%/g, "")
        .replace(/\./g, "")
        .replace(/,/g, ".")
        .trim();
    // Handle decimals that already used dot like "%59.55"
    const directMatch = String(raw || "").match(/(\d+(?:[.,]\d+)?)/);
    if (directMatch) {
        const val = parseFloat(directMatch[1].replace(",", "."));
        if (!isNaN(val)) return val;
    }
    const fallback = parseFloat(cleaned);
    return isNaN(fallback) ? 0 : fallback;
}

function detectCategoryType(tabTitle, index) {
    const t = (tabTitle || "").toLowerCase();
    if (t.includes("bedelsiz")) return { type: "bedelsiz", typeLabel: "Bedelsiz" };
    if (t.includes("bedelli")) return { type: "bedelli", typeLabel: "Bedelli" };
    if (t.includes("tahsisli")) return { type: "tahsisli", typeLabel: "Tahsisli" };
    if (index === 0) return { type: "bedelsiz", typeLabel: "Bedelsiz" };
    if (index === 1) return { type: "bedelli", typeLabel: "Bedelli" };
    return { type: "tahsisli", typeLabel: "Tahsisli" };
}

export function parseHalkarzCapitalHtml(html) {
    const timeMatch = html.match(/Son güncelleme:\s*<time[^>]*>([^<]+)<\/time>/i);
    const sourceUpdatedAt = timeMatch ? decodeHtmlEntities(timeMatch[1]) : "";

    // Extract tab titles from .tabs .tab h2
    const tabsSectionMatch = html.match(/<div class="tabs">([\s\S]*?)<\/div>/i);
    const tabTitles = [];
    if (tabsSectionMatch) {
        for (const m of tabsSectionMatch[1].matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)) {
            tabTitles.push(stripTags(m[1]));
        }
    }

    // Extract each <table class="rwd-table">...</table> in exact tab order
    const tables = [...html.matchAll(/<table class="rwd-table">([\s\S]*?)<\/table>/gi)];
    const items = [];
    const seen = new Set();

    tables.forEach((tableMatch, tableIdx) => {
        const { type, typeLabel } = detectCategoryType(tabTitles[tableIdx], tableIdx);
        const tableHtml = tableMatch[1];
        const rows = [...tableHtml.matchAll(/<tr([^>]*)>([\s\S]*?)<\/tr>/gi)];

        rows.forEach((rowMatch) => {
            const trAttrs = rowMatch[1] || "";
            const trInner = rowMatch[2] || "";
            if (/<th\b/i.test(trInner)) return; // Skip header row

            const cells = {};
            const tdList = [...trInner.matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/gi)];
            if (tdList.length === 0) return;

            let symbol = "";
            let companyName = "";
            let link = SOURCE_URL;

            tdList.forEach((tdMatch) => {
                const tdAttrs = tdMatch[1] || "";
                const tdInner = tdMatch[2] || "";
                const dataThMatch = tdAttrs.match(/data-th="([^"]+)"/i);
                const key = dataThMatch ? decodeHtmlEntities(dataThMatch[1]).toLowerCase() : "";

                if (key.includes("bist")) {
                    const aMatch = tdInner.match(/<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
                    const smallMatch = tdInner.match(/<small[^>]*>([\s\S]*?)<\/small>/i);
                    if (aMatch) {
                        link = aMatch[1].trim();
                        symbol = stripTags(aMatch[2]).toUpperCase();
                    } else {
                        symbol = stripTags(tdInner).split(" ")[0].toUpperCase();
                    }
                    companyName = smallMatch ? stripTags(smallMatch[1]) : symbol;
                } else if (key.includes("yüzde") || key.includes("yuzde")) {
                    cells.rate = stripTags(tdInner);
                } else if (key.includes("tutar")) {
                    cells.amount = stripTags(tdInner);
                } else if (key.includes("rüçhan") || key.includes("ruchan")) {
                    cells.rights = stripTags(tdInner);
                } else if (key.includes("ykk")) {
                    cells.ykk = stripTags(tdInner);
                } else if (key.includes("spk")) {
                    cells.spk = stripTags(tdInner);
                } else if (key.includes("tarih")) {
                    cells.date = stripTags(tdInner);
                }
            });

            if (!symbol || symbol === "..." || symbol === "-") return;

            const ykkParsed = parseSingleTrDate(cells.ykk);
            const spkParsed = parseSingleTrDate(cells.spk);
            const dateRange = parseDateRangeFromText(cells.date);
            const hasOnayClass = /class="[^"]*\bonay\b[^"]*"/i.test(trAttrs);
            const isSpkApproved = Boolean(hasOnayClass || spkParsed.iso);

            const hasOfficialDate = Boolean(dateRange.startDate);
            const status = hasOfficialDate
                ? "dated"
                : isSpkApproved
                ? "spk-approved"
                : "pending";

            const ratePercent = parseRatePercent(cells.rate);
            const rateFormatted = cells.rate && cells.rate !== "..." ? cells.rate : `%${ratePercent}`;
            const amountFormatted =
                cells.amount && cells.amount !== "..." ? cells.amount : "Belirtilmedi";
            const rightsPrice =
                cells.rights && cells.rights !== "..." && cells.rights !== "-"
                    ? cells.rights
                    : null;

            const uniqueKey = `${type}_${symbol}_${ykkParsed.clean || cells.ykk || ""}_${rateFormatted}`;
            if (seen.has(uniqueKey)) return;
            seen.add(uniqueKey);

            items.push({
                id: `${type}-${symbol}-${ykkParsed.iso || items.length + 1}`,
                symbol,
                companyName: companyName || symbol,
                link,
                type,
                typeLabel,
                ratePercent,
                rateFormatted,
                amountFormatted,
                rightsPrice,
                ykkDate: ykkParsed.clean || (cells.ykk && cells.ykk !== "..." ? cells.ykk : "—"),
                ykkIso: ykkParsed.iso,
                ykkTimestamp: ykkParsed.timestamp,
                spkApprovalDate: spkParsed.clean || "Bekleniyor",
                spkApprovalIso: spkParsed.iso,
                spkApprovalTimestamp: spkParsed.timestamp,
                isSpkApproved,
                dateText:
                    cells.date && cells.date !== "..." && cells.date !== "-"
                        ? cells.date
                        : "Açıklanmadı",
                startDate: dateRange.startDate,
                endDate: dateRange.endDate,
                dates: dateRange.dates,
                timestamp: dateRange.timestamp || spkParsed.timestamp || 0,
                status,
            });
        });
    });

    return { sourceUpdatedAt, items };
}

async function main() {
    console.log(`[FinAi Capital Sync] Fetching ${SOURCE_URL} ...`);
    const response = await fetch(SOURCE_URL, {
        headers: {
            "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7",
            Referer: SOURCE_URL,
        },
        signal: AbortSignal.timeout(15000),
    });

    let sourceUpdatedAt = null;
    let items = [];

    if (response.ok) {
        const html = await response.text();
        const parsed = parseHalkarzCapitalHtml(html);
        sourceUpdatedAt = parsed.sourceUpdatedAt;
        items = parsed.items;
    } else {
        console.warn(
            `[FinAi Capital Sync] Direct fetch returned HTTP ${response.status}; falling back to https://finaiworkspace.com/api/halkarz-capital ...`
        );
        const fallbackRes = await fetch("https://finaiworkspace.com/api/halkarz-capital", {
            headers: {
                "User-Agent": "FinAi-Capital-Sync/1.0",
                Accept: "application/json",
            },
            signal: AbortSignal.timeout(20000),
        });
        if (!fallbackRes.ok) {
            throw new Error(
                `HTTP ${response.status} from ${SOURCE_URL} and HTTP ${fallbackRes.status} from fallback API`
            );
        }
        const fallbackJson = await fallbackRes.json();
        items = Array.isArray(fallbackJson?.data) ? fallbackJson.data : [];
        sourceUpdatedAt = fallbackJson?.sourceUpdatedAt || fallbackJson?.updatedAt || null;
    }

    if (items.length < 10) {
        throw new Error(
            `Safety guard triggered: parsed only ${items.length} records (expected >= 10). Snapshot not overwritten.`
        );
    }

    const counts = {
        bedelsiz: items.filter((i) => i.type === "bedelsiz").length,
        bedelli: items.filter((i) => i.type === "bedelli").length,
        tahsisli: items.filter((i) => i.type === "tahsisli").length,
    };

    const payload = {
        updatedAt: new Date().toISOString(),
        sourceUpdatedAt,
        source: SOURCE_URL,
        count: items.length,
        counts,
        items,
    };

    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    fs.writeFileSync(OUTPUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
    console.log(
        `[FinAi Capital Sync] Saved ${items.length} records (Bedelsiz: ${counts.bedelsiz}, Bedelli: ${counts.bedelli}, Tahsisli: ${counts.tahsisli}) -> ${OUTPUT_PATH}`
    );
}

// Run when invoked directly via CLI
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
    main().catch((err) => {
        console.error("[FinAi Capital Sync] Error:", err.message);
        process.exit(1);
    });
}
