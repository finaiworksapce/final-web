/**
 * FinAi Official Bilanço-Verified Ratio Reconciliation Layer
 *
 * Cross-checks and overrides external screener ratios with exact TTM calculations
 * derived directly from FinAi's official BIST (KAP / İş Yatırım) financial statement
 * archive (public/data/bilanco/{SYMBOL}.json) + live Market Cap.
 *
 * Eliminates external screener artifacts (e.g., corrupted FCF yields or positive
 * EV/EBITDA when official TTM EBITDA is negative).
 */

import { getSelfRenewingBilanco, type BilancoDataset } from "@/lib/bilanco-service";
import type { TvScreenerRatiosResult } from "@/lib/services/tv-screener-ratios.service";

function getVal(dataset: BilancoDataset, code: string, periodKey: string): number | null {
  const idx = dataset.donemler.indexOf(periodKey);
  if (idx === -1) return null;
  const row = dataset.kalemler.find((r) => r[0] === code);
  if (!row) return null;
  const v = row[3][idx];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/**
 * Computes exact Trailing Twelve Months (TTM) sum for a cumulative flow line item
 * ending at `targetPeriod` (e.g., 2026/9 TTM = 2026/9 + 2025/12 - 2025/9).
 */
function computeTtmFlow(
  dataset: BilancoDataset,
  code: string,
  targetPeriod: string
): number | null {
  const [yrStr, mStr] = targetPeriod.split("/");
  const yr = Number(yrStr);
  const m = Number(mStr);
  const curr = getVal(dataset, code, targetPeriod);
  if (curr === null) return null;

  if (m === 12) return curr;

  const prevYearAnnual = getVal(dataset, code, `${yr - 1}/12`);
  const prevYearSame = getVal(dataset, code, `${yr - 1}/${m}`);
  if (prevYearAnnual === null || prevYearSame === null) return null;
  return curr + prevYearAnnual - prevYearSame;
}

function formatRatioValue(
  val: number,
  unitType: "multiple" | "percent" | "signed_percent"
): string {
  if (unitType === "multiple") {
    return `${val.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}x`;
  }
  if (unitType === "percent") {
    const neg = val < 0 ? "-" : "";
    return `${neg}%${Math.abs(val).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  const sign = val > 0 ? "+" : val < 0 ? "-" : "";
  return `${sign}%${Math.abs(val).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

interface RatioOverride {
  value: number | null;
  status: "valid" | "negative_input" | "not_applicable";
  unitType: "multiple" | "percent" | "signed_percent";
}

function applyOverride(
  result: TvScreenerRatiosResult,
  metricKey: string,
  override: RatioOverride
) {
  const formatted =
    override.status === "valid" && override.value !== null
      ? formatRatioValue(override.value, override.unitType)
      : override.status === "negative_input"
      ? "Negatif Girdi"
      : "Sektör Dışı";

  if (result.flat) {
    result.flat[metricKey] = override.status === "valid" ? override.value : null;
  }

  const patchBuckets = [result.screenerCategories, result.categories];
  for (const bucket of patchBuckets) {
    if (!bucket) continue;
    for (const catKey of Object.keys(bucket)) {
      const cat = (bucket as any)[catKey];
      const target = cat?.ratios?.find((r: any) => r.key === metricKey);
      if (target) {
        target.value = override.status === "valid" ? override.value : null;
        target.status = override.status;
        target.formattedValue = formatted;
      }
    }
  }
}

/**
 * Reconciles TradingView Screener ratios against FinAi's official BIST financial statement archive.
 * Runs only on standard XI_29 industrial/holding/REIT/service companies (591 stocks) and key
 * universal metrics for UFRS_K banks/insurers, preserving zero-downtime fallback if archive is absent.
 */
export async function reconcileRatiosWithOfficialBilanco(
  symbol: string,
  screenerResult: TvScreenerRatiosResult,
  originUrl?: string
): Promise<TvScreenerRatiosResult> {
  try {
    const archive = await getSelfRenewingBilanco(symbol, {
      originUrl,
      skipLiveSync: true
    });
    if (!archive?.data || archive.data.donemler.length === 0) {
      return screenerResult;
    }

    const ds = archive.data;
    const latest = ds.donemler[ds.donemler.length - 1];
    const [latestYr, latestM] = latest.split("/").map(Number);
    const prevYrSamePeriod = `${latestYr - 1}/${latestM}`;
    const hasPrevYrPeriod = ds.donemler.includes(prevYrSamePeriod);

    const marketCap =
      typeof screenerResult.marketCap === "number" && screenerResult.marketCap > 0
        ? screenerResult.marketCap
        : null;

    // 1. Standard XI_29 (591 BIST industrial, energy, service, holding, REIT stocks)
    if (ds.grup === "XI_29") {
      const currAssets = getVal(ds, "1A", latest);
      const currLiab = getVal(ds, "2A", latest);
      const cash = getVal(ds, "1AA", latest) ?? 0;
      const stFinInv = getVal(ds, "1AB", latest) ?? 0;
      const stDebt = getVal(ds, "2AA", latest) ?? 0;
      const ltDebt = getVal(ds, "2BA", latest) ?? 0;
      const equity = getVal(ds, "2O", latest) ?? getVal(ds, "2N", latest);

      const totalDebt = stDebt + ltDebt;
      const totalLiquid = cash + stFinInv;
      const netDebt = totalDebt - totalLiquid;

      const revTTM = computeTtmFlow(ds, "3C", latest);
      const grossTTM = computeTtmFlow(ds, "3D", latest);
      const ebitTTM = computeTtmFlow(ds, "3DF", latest);
      const daTTM = computeTtmFlow(ds, "4B", latest);
      const ebitdaTTM = ebitTTM !== null && daTTM !== null ? ebitTTM + daTTM : ebitTTM;
      const netIncTTM = computeTtmFlow(ds, "3Z", latest) ?? computeTtmFlow(ds, "3L", latest);
      const fcfTTM = computeTtmFlow(ds, "4CB", latest);

      // Prior-year TTM for YoY Growth
      const prevRevTTM = hasPrevYrPeriod ? computeTtmFlow(ds, "3C", prevYrSamePeriod) : null;
      const prevEbitTTM = hasPrevYrPeriod ? computeTtmFlow(ds, "3DF", prevYrSamePeriod) : null;
      const prevDaTTM = hasPrevYrPeriod ? computeTtmFlow(ds, "4B", prevYrSamePeriod) : null;
      const prevEbitdaTTM =
        prevEbitTTM !== null && prevDaTTM !== null ? prevEbitTTM + prevDaTTM : prevEbitTTM;
      const prevNetIncTTM = hasPrevYrPeriod
        ? computeTtmFlow(ds, "3Z", prevYrSamePeriod) ?? computeTtmFlow(ds, "3L", prevYrSamePeriod)
        : null;

      // F/K
      if (marketCap && netIncTTM !== null) {
        if (netIncTTM <= 0) {
          applyOverride(screenerResult, "pe", {
            value: null,
            status: "negative_input",
            unitType: "multiple"
          });
        } else {
          applyOverride(screenerResult, "pe", {
            value: marketCap / netIncTTM,
            status: "valid",
            unitType: "multiple"
          });
        }
      }

      // PD/DD
      if (marketCap && equity !== null) {
        if (equity <= 0) {
          applyOverride(screenerResult, "pb", {
            value: null,
            status: "negative_input",
            unitType: "multiple"
          });
        } else {
          applyOverride(screenerResult, "pb", {
            value: marketCap / equity,
            status: "valid",
            unitType: "multiple"
          });
        }
      }

      // FD/FAVÖK
      if (marketCap && ebitdaTTM !== null) {
        const ev = marketCap + netDebt;
        if (ebitdaTTM <= 0 || ev <= 0) {
          applyOverride(screenerResult, "evToEBITDA", {
            value: null,
            status: "negative_input",
            unitType: "multiple"
          });
        } else {
          applyOverride(screenerResult, "evToEBITDA", {
            value: ev / ebitdaTTM,
            status: "valid",
            unitType: "multiple"
          });
        }
      }

      // Net Borç / FAVÖK
      if (ebitdaTTM !== null) {
        if (ebitdaTTM <= 0) {
          applyOverride(screenerResult, "netDebtToEBITDA", {
            value: null,
            status: "negative_input",
            unitType: "multiple"
          });
        } else {
          applyOverride(screenerResult, "netDebtToEBITDA", {
            value: netDebt / ebitdaTTM,
            status: "valid",
            unitType: "multiple"
          });
        }
      }

      // Cari Oran
      if (currAssets !== null && currLiab !== null && currLiab > 0) {
        applyOverride(screenerResult, "currentRatio", {
          value: currAssets / currLiab,
          status: "valid",
          unitType: "multiple"
        });
      }

      // Brüt Kâr Marjı (%)
      if (grossTTM !== null && revTTM !== null && revTTM > 0) {
        const gm = (grossTTM / revTTM) * 100;
        applyOverride(screenerResult, "grossMargin", {
          value: gm,
          status: "valid",
          unitType: "percent"
        });
        if (screenerResult.profitability) screenerResult.profitability.grossMargin = gm;
      }

      // Net Kâr Marjı (%)
      if (netIncTTM !== null && revTTM !== null && revTTM > 0) {
        const nm = (netIncTTM / revTTM) * 100;
        applyOverride(screenerResult, "netMargin", {
          value: nm,
          status: "valid",
          unitType: "percent"
        });
        if (screenerResult.profitability) screenerResult.profitability.netMargin = nm;
      }

      // Özsermaye Kârlılığı (ROE %)
      if (netIncTTM !== null && equity !== null && equity > 0) {
        const roe = (netIncTTM / equity) * 100;
        applyOverride(screenerResult, "roe", {
          value: roe,
          status: "valid",
          unitType: "percent"
        });
        if (screenerResult.profitability) screenerResult.profitability.roe = roe;
      }

      // Serbest Nakit Verimi (FCF Yield %)
      if (fcfTTM !== null && marketCap) {
        applyOverride(screenerResult, "fcfYield", {
          value: (fcfTTM / marketCap) * 100,
          status: "valid",
          unitType: "percent"
        });
      }

      // Yıllık Ciro Büyümesi (YoY %)
      if (revTTM !== null && prevRevTTM !== null && Math.abs(prevRevTTM) > 0) {
        applyOverride(screenerResult, "revenueGrowth", {
          value: ((revTTM - prevRevTTM) / Math.abs(prevRevTTM)) * 100,
          status: "valid",
          unitType: "signed_percent"
        });
      }

      // Yıllık FAVÖK Büyümesi (YoY %)
      if (ebitdaTTM !== null && prevEbitdaTTM !== null && Math.abs(prevEbitdaTTM) > 0) {
        applyOverride(screenerResult, "ebitdaGrowth", {
          value: ((ebitdaTTM - prevEbitdaTTM) / Math.abs(prevEbitdaTTM)) * 100,
          status: "valid",
          unitType: "signed_percent"
        });
      }

      // Yıllık Net Kâr Büyümesi (YoY %)
      if (netIncTTM !== null && prevNetIncTTM !== null && Math.abs(prevNetIncTTM) > 0) {
        applyOverride(screenerResult, "netIncomeGrowth", {
          value: ((netIncTTM - prevNetIncTTM) / Math.abs(prevNetIncTTM)) * 100,
          status: "valid",
          unitType: "signed_percent"
        });
      }

      if (screenerResult.sourceMetadata) {
        screenerResult.sourceMetadata.source = `FinAi Resmi Bilanço (${latest}) + Canlı Piyasa Verisi`;
      }
    } else if (ds.grup === "UFRS_K" || ds.grup === "UFRS" || ds.grup === "UFRS_B") {
      // Banka / Sigorta için PD/DD, F/K ve ROE resmi bilanço ile doğrulanır
      const equity = getVal(ds, "2O", latest);
      const netIncTTM = computeTtmFlow(ds, "3ZA", latest) ?? computeTtmFlow(ds, "3Z", latest);

      if (marketCap && equity !== null && equity > 0) {
        applyOverride(screenerResult, "pb", {
          value: marketCap / equity,
          status: "valid",
          unitType: "multiple"
        });
      }
      if (marketCap && netIncTTM !== null) {
        if (netIncTTM <= 0) {
          applyOverride(screenerResult, "pe", {
            value: null,
            status: "negative_input",
            unitType: "multiple"
          });
        } else {
          applyOverride(screenerResult, "pe", {
            value: marketCap / netIncTTM,
            status: "valid",
            unitType: "multiple"
          });
        }
      }
      if (netIncTTM !== null && equity !== null && equity > 0) {
        const roe = (netIncTTM / equity) * 100;
        applyOverride(screenerResult, "roe", {
          value: roe,
          status: "valid",
          unitType: "percent"
        });
        if (screenerResult.profitability) screenerResult.profitability.roe = roe;
      }
    }

    return screenerResult;
  } catch {
    return screenerResult;
  }
}
