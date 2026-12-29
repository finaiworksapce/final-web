import { getCanonicalSector } from '@/lib/canonical-sectors';
import type { Asset } from '@/lib/portfolio-service';
import {
  normalizeBistSymbol,
  type PortfolioFitInsight,
} from '@/types/watchlist';

export type BuyZoneStatusType =
  | 'in_zone'
  | 'below_zone'
  | 'approaching'
  | 'above'
  | 'none';

export interface BuyZoneMetrics {
  status: BuyZoneStatusType;
  distancePct: number | null; // positive = above target (needs to drop X%), negative = below target
  label: string;
  badgeClass: string;
  progressPct: number; // 0..100 visual closeness to target zone
}

export function computeBuyZoneStatus(
  currentPrice: number | null | undefined,
  targetBuyPrice: number | null | undefined,
  targetBuyLow?: number | null | undefined
): BuyZoneMetrics {
  if (!currentPrice || currentPrice <= 0 || !targetBuyPrice || targetBuyPrice <= 0) {
    return {
      status: 'none',
      distancePct: null,
      label: 'Hedef belirlenmedi',
      badgeClass:
        'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700',
      progressPct: 0,
    };
  }

  const distancePct = ((currentPrice - targetBuyPrice) / targetBuyPrice) * 100;

  // Below lower bound of buy zone (deep discount)
  if (targetBuyLow && targetBuyLow > 0 && currentPrice < targetBuyLow) {
    const belowPct = ((targetBuyLow - currentPrice) / targetBuyLow) * 100;
    return {
      status: 'below_zone',
      distancePct,
      label: `Bant altı (-%${belowPct.toFixed(1)})`,
      badgeClass:
        'bg-emerald-500/15 text-emerald-700 border-emerald-400/50 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40',
      progressPct: 100,
    };
  }

  // Inside buy zone (<= targetBuyPrice)
  if (currentPrice <= targetBuyPrice) {
    return {
      status: 'in_zone',
      distancePct,
      label: 'Alım Bölgesinde',
      badgeClass:
        'bg-emerald-500 text-white border-emerald-600 shadow-xs shadow-emerald-500/20',
      progressPct: 100,
    };
  }

  // Within 6% above target buy price -> approaching
  if (distancePct <= 6) {
    return {
      status: 'approaching',
      distancePct,
      label: `Hedefe %${distancePct.toFixed(1)} kaldı`,
      badgeClass:
        'bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35',
      progressPct: Math.max(70, Math.min(96, 100 - distancePct * 4)),
    };
  }

  // Further above target
  const progressPct = Math.max(12, Math.min(68, 100 - distancePct * 1.8));
  return {
    status: 'above',
    distancePct,
    label: `Hedefe %${distancePct.toFixed(1)}`,
    badgeClass:
      'bg-[#D6E4FF]/50 text-[#040989] border-[#004BFA]/20 dark:bg-[#004BFA]/15 dark:text-[#D6E4FF] dark:border-[#5B80FF]/30',
    progressPct,
  };
}

export function computeAddedSincePerformance(
  currentPrice: number | null | undefined,
  addedPrice: number | null | undefined
): number | null {
  if (!currentPrice || currentPrice <= 0 || !addedPrice || addedPrice <= 0) {
    return null;
  }
  return ((currentPrice - addedPrice) / addedPrice) * 100;
}

export interface Range52WMetrics {
  positionPct: number; // 0 = at 52w low, 100 = at 52w high
  distanceFromHighPct: number; // <= 0
  zoneLabel: string;
}

export function compute52WeekPosition(
  currentPrice: number | null | undefined,
  low52w: number | null | undefined,
  high52w: number | null | undefined
): Range52WMetrics | null {
  if (
    !currentPrice ||
    currentPrice <= 0 ||
    !low52w ||
    !high52w ||
    high52w <= low52w
  ) {
    return null;
  }

  const rawPos = ((currentPrice - low52w) / (high52w - low52w)) * 100;
  const positionPct = Math.max(0, Math.min(100, rawPos));
  const distanceFromHighPct = ((currentPrice - high52w) / high52w) * 100;

  let zoneLabel = 'Orta Bant';
  if (positionPct <= 22) zoneLabel = '52H Dibine Yakın';
  else if (positionPct >= 82) zoneLabel = '52H Zirvesine Yakın';

  return {
    positionPct,
    distanceFromHighPct,
    zoneLabel,
  };
}

/**
 * Computes how adding this BIST stock would fit the user's current portfolio
 * based on official canonical sector weights (read-only; never mutates portfolio).
 */
export function computePortfolioFit(
  symbol: string,
  myAssets: Asset[] = [],
  prices: Record<string, number> = {}
): PortfolioFitInsight {
  const cleanSym = normalizeBistSymbol(symbol);
  const sectorName = getCanonicalSector(cleanSym)?.name || 'Borsa İstanbul';

  const activeNonCash = (myAssets || []).filter((a) => {
    const qty = Number(a.quantity) || 0;
    const sym = normalizeBistSymbol(a.symbol || '');
    return qty > 0 && a.type !== 'CASH' && sym !== 'NAKİT' && sym !== 'TRY_CASH';
  });

  if (activeNonCash.length === 0) {
    return {
      status: 'empty_portfolio',
      sectorName,
      currentSectorWeightPct: 0,
      label: 'İlk Aday',
      detail: 'Portföyün henüz boş; bu hisse ilk pozisyon adayın olabilir.',
    };
  }

  let totalValue = 0;
  let sameSectorValue = 0;

  for (const asset of activeNonCash) {
    const sym = normalizeBistSymbol(asset.symbol || '');
    const qty = Number(asset.quantity) || 0;
    const unitPrice =
      prices[sym] ??
      prices[`${sym}.IS`] ??
      prices[asset.symbol] ??
      Number(asset.avgCost) ??
      0;
    const val = qty * unitPrice;
    if (val <= 0) continue;
    totalValue += val;

    const assetSector = getCanonicalSector(sym)?.name;
    if (assetSector && assetSector === sectorName) {
      sameSectorValue += val;
    }
  }

  if (totalValue <= 0) {
    return {
      status: 'empty_portfolio',
      sectorName,
      currentSectorWeightPct: 0,
      label: 'İlk Aday',
      detail: 'Portföy değeri hesaplanamadı.',
    };
  }

  const weightPct = (sameSectorValue / totalValue) * 100;

  if (weightPct === 0) {
    return {
      status: 'diversifies',
      sectorName,
      currentSectorWeightPct: 0,
      label: 'Çeşitlendirir',
      detail: `Portföyünde henüz ${sectorName} sektörü yok; sektörel çeşitliliği artırır.`,
    };
  }

  if (weightPct >= 28) {
    return {
      status: 'concentrated',
      sectorName,
      currentSectorWeightPct: parseFloat(weightPct.toFixed(1)),
      label: `Yüksek Çakışma (%${weightPct.toFixed(0)})`,
      detail: `Portföyünün %${weightPct.toFixed(1)}'i zaten ${sectorName} sektöründe; yoğunlaşma riski oluşturabilir.`,
    };
  }

  return {
    status: 'balanced',
    sectorName,
    currentSectorWeightPct: parseFloat(weightPct.toFixed(1)),
    label: `Dengeli (%${weightPct.toFixed(0)})`,
    detail: `Portföyünde ${sectorName} ağırlığı %${weightPct.toFixed(1)}; dengeli ekleme yapılabilir.`,
  };
}

export function formatTry(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toLocaleString('tr-TR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })} ₺`;
}

export function formatCompactNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${(value / 1e9).toFixed(1)} Mr ₺`;
  if (abs >= 1e6) return `${(value / 1e6).toFixed(1)} M₺`;
  if (abs >= 1e3) return `${(value / 1e3).toFixed(1)} B₺`;
  return `${value.toFixed(0)} ₺`;
}

export interface SectorSimulationResult {
  sectorName: string;
  beforeWeightPct: number;
  afterWeightPct: number;
  deltaPct: number;
  statusAfter: 'diversifies' | 'balanced' | 'concentrated';
  summary: string;
}

export function computeSimulatedSectorWeight(
  symbol: string,
  buyAmountTry: number,
  myAssets: Asset[] = [],
  prices: Record<string, number> = {}
): SectorSimulationResult {
  const cleanSym = normalizeBistSymbol(symbol);
  const sectorName = getCanonicalSector(cleanSym)?.name || 'Borsa İstanbul';

  const activeNonCash = (myAssets || []).filter((a) => {
    const qty = Number(a.quantity) || 0;
    const sym = normalizeBistSymbol(a.symbol || '');
    return qty > 0 && a.type !== 'CASH' && sym !== 'NAKİT' && sym !== 'TRY_CASH';
  });

  let totalValue = 0;
  let sameSectorValue = 0;

  for (const asset of activeNonCash) {
    const sym = normalizeBistSymbol(asset.symbol || '');
    const qty = Number(asset.quantity) || 0;
    const unitPrice =
      prices[sym] ??
      prices[`${sym}.IS`] ??
      prices[asset.symbol] ??
      Number(asset.avgCost) ??
      0;
    const val = qty * unitPrice;
    if (val <= 0) continue;
    totalValue += val;
    if (getCanonicalSector(sym)?.name === sectorName) {
      sameSectorValue += val;
    }
  }

  const addAmt = Math.max(0, Number.isFinite(buyAmountTry) ? buyAmountTry : 0);
  const beforeWeightPct = totalValue > 0 ? (sameSectorValue / totalValue) * 100 : 0;
  const newTotal = totalValue + addAmt;
  const afterWeightPct = newTotal > 0 ? ((sameSectorValue + addAmt) / newTotal) * 100 : 0;
  const deltaPct = afterWeightPct - beforeWeightPct;

  const statusAfter: SectorSimulationResult['statusAfter'] =
    afterWeightPct >= 30 ? 'concentrated' : beforeWeightPct === 0 ? 'diversifies' : 'balanced';

  let summary = '';
  if (totalValue === 0) {
    summary = `Bu alım portföyünüzdeki ilk hisse pozisyonu olacak (${sectorName}).`;
  } else if (statusAfter === 'concentrated') {
    summary = `Dikkat: ${sectorName} sektör ağırlığı %${beforeWeightPct.toFixed(1)} → %${afterWeightPct.toFixed(1)} seviyesine çıkar (yüksek yoğunlaşma).`;
  } else if (beforeWeightPct === 0) {
    summary = `Harika çeşitlendirme: ${sectorName} sektörüne ilk kez %${afterWeightPct.toFixed(1)} ağırlıkla giriş yapacaksınız.`;
  } else {
    summary = `${sectorName} sektör ağırlığı %${beforeWeightPct.toFixed(1)} → %${afterWeightPct.toFixed(1)} olur (dengeli aralık).`;
  }

  return {
    sectorName,
    beforeWeightPct: parseFloat(beforeWeightPct.toFixed(1)),
    afterWeightPct: parseFloat(afterWeightPct.toFixed(1)),
    deltaPct: parseFloat(deltaPct.toFixed(1)),
    statusAfter,
    summary,
  };
}

export function formatDaysTracked(createdAt: string): string {
  const createdMs = new Date(createdAt).getTime();
  if (!Number.isFinite(createdMs)) return 'Yeni';
  const days = Math.max(0, Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24)));
  if (days === 0) return 'Bugün eklendi';
  if (days === 1) return '1 gündür takipte';
  return `${days} gündür takipte`;
}
