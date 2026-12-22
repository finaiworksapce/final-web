import { NextResponse } from "next/server";
import * as cheerio from "cheerio";
import capitalSnapshot from "@/lib/halkarz-capital-snapshot.json";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export type CapitalIncreaseType = "bedelsiz" | "bedelli" | "tahsisli";

export interface HalkarzCapitalItem {
    id: string;
    symbol: string;
    companyName: string;
    link: string;
    type: CapitalIncreaseType;
    typeLabel: "Bedelsiz" | "Bedelli" | "Tahsisli";
    ratePercent: number;
    rateFormatted: string;
    amountFormatted: string;
    rightsPrice?: string | null;
    ykkDate: string;
    ykkIso?: string | null;
    ykkTimestamp: number;
    spkApprovalDate: string;
    spkApprovalIso?: string | null;
    spkApprovalTimestamp: number;
    isSpkApproved: boolean;
    dateText: string;
    startDate?: string | null;
    endDate?: string | null;
    dates: string[];
    timestamp: number;
    status: "dated" | "spk-approved" | "pending";
}

const SOURCE_URL = "https://halkarz.com/sermaye-artirimi/";
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes in-memory cache

let memoryCache: {
    expiresAt: number;
    items: HalkarzCapitalItem[];
    sourceUpdatedAt: string;
} | null = null;

function parseSingleTrDate(raw: string): {
    iso: string | null;
    timestamp: number;
    clean: string;
} {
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

function parseDateRangeFromText(raw: string): {
    startDate: string | null;
    endDate: string | null;
    dates: string[];
    timestamp: number;
} {
    const clean = String(raw || "").replace(/\s+/g, " ").trim();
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

    const dates: string[] = [];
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

function parseRatePercent(raw: string): number {
    const directMatch = String(raw || "").match(/(\d+(?:[.,]\d+)?)/);
    if (directMatch) {
        const val = parseFloat(directMatch[1].replace(",", "."));
        if (!isNaN(val)) return val;
    }
    return 0;
}

function detectCategoryType(
    tabTitle: string | undefined,
    index: number
): { type: CapitalIncreaseType; typeLabel: "Bedelsiz" | "Bedelli" | "Tahsisli" } {
    const t = (tabTitle || "").toLowerCase();
    if (t.includes("bedelsiz")) return { type: "bedelsiz", typeLabel: "Bedelsiz" };
    if (t.includes("bedelli")) return { type: "bedelli", typeLabel: "Bedelli" };
    if (t.includes("tahsisli")) return { type: "tahsisli", typeLabel: "Tahsisli" };
    if (index === 0) return { type: "bedelsiz", typeLabel: "Bedelsiz" };
    if (index === 1) return { type: "bedelli", typeLabel: "Bedelli" };
    return { type: "tahsisli", typeLabel: "Tahsisli" };
}

function parseCapitalIncreaseHtml(html: string): {
    sourceUpdatedAt: string;
    items: HalkarzCapitalItem[];
} {
    const $ = cheerio.load(html);
    const sourceUpdatedAt = $(".sermaye-artirimi-list time").first().text().trim() || "";

    const tabTitles: string[] = [];
    $(".sermaye-artirimi-list .tabs .tab h2").each((_, el) => {
        tabTitles.push($(el).text().trim());
    });

    const items: HalkarzCapitalItem[] = [];
    const seen = new Set<string>();

    $("table.rwd-table").each((tableIdx, tableEl) => {
        const { type, typeLabel } = detectCategoryType(tabTitles[tableIdx], tableIdx);

        $(tableEl)
            .find("tr")
            .each((_, trEl) => {
                const $tr = $(trEl);
                if ($tr.find("th").length > 0) return;

                let symbol = "";
                let companyName = "";
                let link = SOURCE_URL;
                let rateRaw = "";
                let amountRaw = "";
                let rightsRaw = "";
                let ykkRaw = "";
                let spkRaw = "";
                let dateRaw = "";

                $tr.find("td").each((__, tdEl) => {
                    const $td = $(tdEl);
                    const key = ($td.attr("data-th") || "").toLowerCase();
                    if (key.includes("bist")) {
                        const $a = $td.find("a").first();
                        const href = $a.attr("href");
                        if (href) link = href.trim();
                        symbol = ($a.text().trim() || $td.text().trim().split(/\s+/)[0] || "").toUpperCase();
                        companyName = $td.find("small").first().text().trim() || symbol;
                    } else if (key.includes("yüzde") || key.includes("yuzde")) {
                        rateRaw = $td.text().replace(/\s+/g, " ").trim();
                    } else if (key.includes("tutar")) {
                        amountRaw = $td.text().replace(/\s+/g, " ").trim();
                    } else if (key.includes("rüçhan") || key.includes("ruchan")) {
                        rightsRaw = $td.text().replace(/\s+/g, " ").trim();
                    } else if (key.includes("ykk")) {
                        ykkRaw = $td.text().replace(/\s+/g, " ").trim();
                    } else if (key.includes("spk")) {
                        spkRaw = $td.text().replace(/\s+/g, " ").trim();
                    } else if (key.includes("tarih")) {
                        dateRaw = $td.text().replace(/\s+/g, " ").trim();
                    }
                });

                if (!symbol || symbol === "..." || symbol === "-") return;

                const ykkParsed = parseSingleTrDate(ykkRaw);
                const spkParsed = parseSingleTrDate(spkRaw);
                const dateRange = parseDateRangeFromText(dateRaw);
                const isSpkApproved = Boolean($tr.hasClass("onay") || spkParsed.iso);
                const status: "dated" | "spk-approved" | "pending" = dateRange.startDate
                    ? "dated"
                    : isSpkApproved
                    ? "spk-approved"
                    : "pending";

                const ratePercent = parseRatePercent(rateRaw);
                const rateFormatted = rateRaw && rateRaw !== "..." ? rateRaw : `%${ratePercent}`;
                const amountFormatted =
                    amountRaw && amountRaw !== "..." ? amountRaw : "Belirtilmedi";
                const rightsPrice =
                    rightsRaw && rightsRaw !== "..." && rightsRaw !== "-" ? rightsRaw : null;

                const uniqueKey = `${type}_${symbol}_${ykkParsed.clean || ykkRaw}_${rateFormatted}`;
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
                    ykkDate: ykkParsed.clean || (ykkRaw && ykkRaw !== "..." ? ykkRaw : "—"),
                    ykkIso: ykkParsed.iso,
                    ykkTimestamp: ykkParsed.timestamp,
                    spkApprovalDate: spkParsed.clean || "Bekleniyor",
                    spkApprovalIso: spkParsed.iso,
                    spkApprovalTimestamp: spkParsed.timestamp,
                    isSpkApproved,
                    dateText:
                        dateRaw && dateRaw !== "..." && dateRaw !== "-"
                            ? dateRaw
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

export async function GET() {
    try {
        if (memoryCache && Date.now() < memoryCache.expiresAt && memoryCache.items.length > 0) {
            return NextResponse.json(
                {
                    success: true,
                    count: memoryCache.items.length,
                    data: memoryCache.items,
                    source: SOURCE_URL,
                    sourceUpdatedAt: memoryCache.sourceUpdatedAt,
                    mode: "live-cache",
                    updatedAt: new Date().toISOString(),
                },
                { headers: { "Cache-Control": "no-store, max-age=0" } }
            );
        }

        let liveItems: HalkarzCapitalItem[] = [];
        let sourceUpdatedAt = "";

        try {
            const response = await fetch(SOURCE_URL, {
                headers: {
                    "User-Agent":
                        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
                    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                    "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7",
                    Referer: SOURCE_URL,
                },
                cache: "no-store",
                signal: AbortSignal.timeout(4500),
            });

            if (response.ok) {
                const html = await response.text();
                const parsed = parseCapitalIncreaseHtml(html);
                if (parsed.items.length > 0) {
                    liveItems = parsed.items;
                    sourceUpdatedAt = parsed.sourceUpdatedAt;
                    memoryCache = {
                        expiresAt: Date.now() + CACHE_TTL_MS,
                        items: liveItems,
                        sourceUpdatedAt,
                    };
                }
            }
        } catch {
            // Vercel ABD IP'si halkarz.com güvenlik duvarına takılırsa otomatik olarak güncel snapshot kullanılır
        }

        const isLive = liveItems.length > 0;
        const snapshotData = capitalSnapshot as any;
        const finalItems: HalkarzCapitalItem[] = isLive
            ? liveItems
            : (snapshotData.items || []);

        return NextResponse.json(
            {
                success: true,
                count: finalItems.length,
                data: finalItems,
                source: SOURCE_URL,
                sourceUpdatedAt: sourceUpdatedAt || snapshotData.sourceUpdatedAt || "",
                mode: isLive ? "live" : "snapshot-fallback",
                updatedAt: new Date().toISOString(),
            },
            { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    } catch {
        const snapshotData = capitalSnapshot as any;
        const fallbackItems: HalkarzCapitalItem[] = snapshotData.items || [];
        return NextResponse.json(
            {
                success: true,
                count: fallbackItems.length,
                data: fallbackItems,
                source: SOURCE_URL,
                sourceUpdatedAt: snapshotData.sourceUpdatedAt || "",
                mode: "snapshot-fallback",
                updatedAt: new Date().toISOString(),
            },
            { headers: { "Cache-Control": "no-store, max-age=0" } }
        );
    }
}
