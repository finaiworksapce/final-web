/**
 * FinAi Shared Earnings Calendar Feed Reader (Read-Only)
 *
 * Reads scheduled BIST earnings release dates from the same sources used by
 * the Bilanço Takvimi page (halkarz.com/bilanco-takvimi + TradingView BIST
 * earnings release dates + local fallback snapshot), without altering the
 * calendar page or using Supabase.
 */

import halkarzSnapshot from "@/lib/halkarz-real-snapshot.json";

export interface ScheduledEarningsEntry {
  symbol: string;
  companyName: string;
  earningsDate: string; // DD.MM.YYYY
  isoDate: string; // YYYY-MM-DD
  period: string;
  daysSinceRelease: number; // 0 = today, 1 = yesterday, -2 = in 2 days
}

export interface SymbolEarningsWindowStatus {
  inWindow: boolean;
  scheduledDate: string | null;
  isoDate: string | null;
  period: string | null;
  daysSinceRelease: number | null;
}

const FEED_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
let cachedFeed: { items: ScheduledEarningsEntry[]; expiresAt: number } | null = null;

function getIstanbulTodayIso(): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Istanbul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // fallback to UTC date
  }
  return new Date().toISOString().slice(0, 10);
}

function diffDaysIso(todayIso: string, targetIso: string): number {
  const t0 = Date.parse(`${targetIso}T00:00:00Z`);
  const t1 = Date.parse(`${todayIso}T00:00:00Z`);
  if (Number.isNaN(t0) || Number.isNaN(t1)) return 999;
  return Math.round((t1 - t0) / (1000 * 60 * 60 * 24));
}

function parseTrDateToIso(rawDate: string): string | null {
  if (!rawDate || !rawDate.includes(".")) return null;
  const parts = rawDate.trim().split(".");
  if (parts.length !== 3) return null;
  const d = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const y = parseInt(parts[2], 10);
  if (!d || !m || !y || d > 31 || m > 12 || y < 2020) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function unixSecToDates(unixSec: unknown): { tr: string; iso: string } | null {
  if (typeof unixSec !== "number" || !Number.isFinite(unixSec) || unixSec <= 0) return null;
  const iso = new Date(unixSec * 1000).toISOString().slice(0, 10);
  const [y, m, d] = iso.split("-");
  return { tr: `${d}.${m}.${y}`, iso };
}

export async function getScheduledEarningsFeed(
  forceRefresh: boolean = false
): Promise<ScheduledEarningsEntry[]> {
  const now = Date.now();
  if (!forceRefresh && cachedFeed && cachedFeed.expiresAt > now) {
    return cachedFeed.items;
  }

  const todayIso = getIstanbulTodayIso();
  const map = new Map<string, ScheduledEarningsEntry>();

  const addEntry = (symbol: string, companyName: string, trDate: string, isoDate: string, period: string) => {
    const sym = symbol.toUpperCase().trim();
    if (!sym || sym === "..." || sym === "-") return;
    const key = `${sym}_${isoDate}`;
    if (map.has(key)) return;
    map.set(key, {
      symbol: sym,
      companyName: companyName || sym,
      earningsDate: trDate,
      isoDate,
      period,
      daysSinceRelease: diffDaysIso(todayIso, isoDate)
    });
  };

  // 1. Primary source: halkarz.com/bilanco-takvimi/
  try {
    const res = await fetch(
      `https://halkarz.com/wp-content/themes/halkarz/api/bilanco.php?v=${Date.now()}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "application/json, text/plain, */*",
          Referer: "https://halkarz.com/bilanco-takvimi/"
        },
        cache: "no-store",
        signal: AbortSignal.timeout(3500)
      }
    );
    if (res.ok) {
      const raw = await res.json();
      if (Array.isArray(raw)) {
        for (const item of raw) {
          const sym = String(item?.b_bistkod || "").trim();
          const trDate = String(item?.b_tarih || "").trim();
          const iso = parseTrDateToIso(trDate);
          if (sym && iso) {
            addEntry(sym, String(item?.b_sirket || sym), trDate, iso, String(item?.b_donem || ""));
          }
        }
      }
    }
  } catch {
    // Fallback to TradingView below
  }

  // 2. Secondary live source: TradingView BIST official earnings calendar
  try {
    const tvRes = await fetch("https://scanner.tradingview.com/turkey/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filter: [{ left: "type", operation: "equal", right: "stock" }],
        columns: ["name", "description", "earnings_release_date", "earnings_release_next_date"],
        range: [0, 700]
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(4500)
    });
    if (tvRes.ok) {
      const tvJson = await tvRes.json();
      for (const row of tvJson?.data || []) {
        const [sym, desc, prevSec, nextSec] = row.d || [];
        if (!sym) continue;
        const prevD = unixSecToDates(prevSec);
        const nextD = unixSecToDates(nextSec);
        if (prevD) {
          addEntry(String(sym), String(desc || sym), prevD.tr, prevD.iso, "");
        }
        if (nextD) {
          addEntry(String(sym), String(desc || sym), nextD.tr, nextD.iso, "");
        }
      }
    }
  } catch {
    // Fallback to local snapshot below if empty
  }

  // 3. Fallback snapshot if both live feeds failed
  if (map.size === 0 && Array.isArray((halkarzSnapshot as any)?.earnings)) {
    for (const item of (halkarzSnapshot as any).earnings) {
      const trDate = String(item?.earningsDate || "").trim();
      const iso = item?.parsedDate || parseTrDateToIso(trDate);
      if (item?.symbol && iso) {
        addEntry(item.symbol, item.companyName || item.symbol, trDate, iso, item.period || "");
      }
    }
  }

  const items = Array.from(map.values()).sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  cachedFeed = { items, expiresAt: now + FEED_CACHE_TTL_MS };
  return items;
}

/**
 * Checks whether a stock is inside its active earnings release window (D to D+windowDaysAfter).
 */
export async function getSymbolEarningsWindowStatus(
  symbol: string,
  windowDaysAfter: number = 3
): Promise<SymbolEarningsWindowStatus> {
  const sym = symbol.toUpperCase().replace(".IS", "").trim();
  try {
    const feed = await getScheduledEarningsFeed();
    const matches = feed.filter((item) => item.symbol === sym);
    if (matches.length === 0) {
      return { inWindow: false, scheduledDate: null, isoDate: null, period: null, daysSinceRelease: null };
    }

    // Check if any scheduled release date is within [0, windowDaysAfter] days ago (D to D+3)
    const activeMatch = matches.find(
      (m) => m.daysSinceRelease >= 0 && m.daysSinceRelease <= windowDaysAfter
    );
    if (activeMatch) {
      return {
        inWindow: true,
        scheduledDate: activeMatch.earningsDate,
        isoDate: activeMatch.isoDate,
        period: activeMatch.period || null,
        daysSinceRelease: activeMatch.daysSinceRelease
      };
    }

    // Otherwise return nearest upcoming date if any
    const upcoming = matches
      .filter((m) => m.daysSinceRelease < 0)
      .sort((a, b) => b.daysSinceRelease - a.daysSinceRelease)[0];
    if (upcoming) {
      return {
        inWindow: false,
        scheduledDate: upcoming.earningsDate,
        isoDate: upcoming.isoDate,
        period: upcoming.period || null,
        daysSinceRelease: upcoming.daysSinceRelease
      };
    }

    const latestPast = matches[matches.length - 1];
    return {
      inWindow: false,
      scheduledDate: latestPast.earningsDate,
      isoDate: latestPast.isoDate,
      period: latestPast.period || null,
      daysSinceRelease: latestPast.daysSinceRelease
    };
  } catch {
    return { inWindow: false, scheduledDate: null, isoDate: null, period: null, daysSinceRelease: null };
  }
}
