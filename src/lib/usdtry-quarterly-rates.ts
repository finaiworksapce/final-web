/**
 * FinAi Self-Renewing Historical Quarter-End USD/TRY Exchange Rate Service
 *
 * - Contains verified quarter-end USD/TRY closing rates from 2020/3 through 2026/12.
 * - Automatically fetches newer quarters (2027/3+) from Yahoo Finance (TRY=X)
 *   with a DST-safe calendar shift and 24-hour in-memory cache so USD financial
 *   statement conversions stay permanently synchronized without manual updates.
 */

export const BASELINE_USDTRY_QUARTER_RATES: Record<string, number> = {
  "2020/3": 6.565,
  "2020/6": 6.8495,
  "2020/9": 7.8113,
  "2020/12": 7.3737,
  "2021/3": 8.3247,
  "2021/6": 8.726,
  "2021/9": 8.9161,
  "2021/12": 13.2905,
  "2022/3": 14.651,
  "2022/6": 16.6282,
  "2022/9": 18.4975,
  "2022/12": 18.6808,
  "2023/3": 19.1757,
  "2023/6": 26.0386,
  "2023/9": 27.4589,
  "2023/12": 29.5198,
  "2024/3": 32.363,
  "2024/6": 32.7333,
  "2024/9": 34.1491,
  "2024/12": 35.3052,
  "2025/3": 37.9751,
  "2025/6": 39.8906,
  "2025/9": 41.5766,
  "2025/12": 42.952,
  "2026/3": 44.4739,
  "2026/6": 46.6407,
  "2026/9": 49.0081,
  "2026/12": 50.8818
};

const LIVE_FX_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
let liveRatesCache: { rates: Record<string, number>; expiresAt: number } | null = null;

async function fetchLiveUsdTryQuarterRates(): Promise<Record<string, number>> {
  const now = Date.now();
  if (liveRatesCache && liveRatesCache.expiresAt > now) {
    return liveRatesCache.rates;
  }

  const merged: Record<string, number> = { ...BASELINE_USDTRY_QUARTER_RATES };

  try {
    const res = await fetch(
      "https://query1.finance.yahoo.com/v8/finance/chart/TRY=X?interval=1mo&range=5y",
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
        },
        cache: "no-store",
        signal: AbortSignal.timeout(4000)
      }
    );

    if (res.ok) {
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      const ts: number[] = result?.timestamp || [];
      const closes: Array<number | null> = result?.indicators?.quote?.[0]?.close || [];

      for (let i = 0; i < ts.length; i++) {
        const val = closes[i];
        if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) continue;
        // +12h shift avoids Europe/UK DST end-of-previous-month UTC offset (23:00Z -> next day)
        const d = new Date((ts[i] + 43200) * 1000);
        const y = d.getUTCFullYear();
        const m = d.getUTCMonth() + 1;
        if (m === 3 || m === 6 || m === 9 || m === 12) {
          merged[`${y}/${m}`] = Number(val.toFixed(4));
        }
      }
    }
  } catch {
    // Fallback cleanly to verified baseline rates
  }

  liveRatesCache = { rates: merged, expiresAt: now + LIVE_FX_CACHE_TTL_MS };
  return merged;
}

/**
 * Returns a quarter-end USD/TRY rate map covering all requested periods.
 * Zero network delay when all periods are already in the verified baseline.
 */
export async function getQuarterlyUsdTryRates(
  periods: string[]
): Promise<Record<string, number>> {
  const needsLiveFetch = periods.some((p) => !(p in BASELINE_USDTRY_QUARTER_RATES));
  const fullMap = needsLiveFetch
    ? await fetchLiveUsdTryQuarterRates()
    : BASELINE_USDTRY_QUARTER_RATES;

  const fallbackLatestRate =
    Object.values(fullMap)[Object.values(fullMap).length - 1] || 50.8818;

  const out: Record<string, number> = {};
  for (const p of periods) {
    out[p] = fullMap[p] || fallbackLatestRate;
  }
  return out;
}
