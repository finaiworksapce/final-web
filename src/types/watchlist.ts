import type { MynetKapItem } from '@/lib/kap-mynet-storage';

export type WatchlistPriority = 'high' | 'medium' | 'low';

export interface WatchlistGroup {
  id: string;
  userId: string;
  name: string;
  color: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface WatchlistItem {
  id: string;
  userId: string;
  groupId: string | null;
  symbol: string;
  displayName: string | null;
  addedPrice: number | null;
  targetBuyPrice: number | null;
  targetBuyLow: number | null;
  priority: WatchlistPriority;
  thesisTags: string[];
  note: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface WatchlistMarketQuote {
  symbol: string;
  name: string;
  sector: string;
  price: number | null;
  changePercent: number | null;
  changeAbs: number | null;
  high: number | null;
  low: number | null;
  high52w: number | null;
  low52w: number | null;
  pe: number | null;
  pb: number | null;
  evToEbitda: number | null;
  roe: number | null;
  netMargin: number | null;
  grossMargin: number | null;
  dividendYield: number | null;
  marketCap: number | null;
  valueTraded: number | null;
  perf1M: number | null;
  perf3M: number | null;
  perf1Y: number | null;
  perfYTD: number | null;
  rsi: number | null;
  sectorAvgPe: number | null;
  sectorAvgPb: number | null;
}

export interface WatchlistCalendarEvent {
  id: string;
  symbol: string;
  companyName: string;
  type: 'DIVIDEND' | 'EARNINGS';
  typeLabel: string;
  title: string;
  dateStr: string;
  isoDate: string;
  daysUntil: number;
  isToday: boolean;
  valueFormatted?: string;
  yieldPercent?: number;
}

export type FavoriteCalendarEventType =
  | 'ECONOMIC'
  | 'DIVIDEND'
  | 'EARNINGS'
  | 'CAPITAL'
  | 'IPO';

export interface FavoriteCalendarEvent {
  eventKey: string;
  type: FavoriteCalendarEventType;
  typeLabel: string;
  title: string;
  subtitle?: string;
  symbol?: string;
  countryCode?: string;
  dateStr: string;
  isoDate?: string;
  timeStr?: string;
  href?: string;
  createdAt: string;
}

export interface WatchlistNewsItem {
  id: string;
  slug?: string;
  symbol: string;
  symbols: string[];
  title: string;
  description: string;
  link?: string;
  source: string;
  pubDate: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
  impact: 'critical' | 'high' | 'medium';
}

export interface Xu100Benchmark {
  price: number | null;
  changePercent: number | null;
}

export interface WatchlistIntelligenceResponse {
  success: boolean;
  quotes: Record<string, WatchlistMarketQuote>;
  xu100?: Xu100Benchmark | null;
  quoteSourceOk?: boolean;
  kapItems: MynetKapItem[];
  calendarEvents?: WatchlistCalendarEvent[];
  newsItems?: WatchlistNewsItem[];
  fetchedAt: string;
}

export interface PortfolioFitInsight {
  status: 'diversifies' | 'balanced' | 'concentrated' | 'empty_portfolio';
  sectorName: string;
  currentSectorWeightPct: number;
  label: string;
  detail: string;
}

export const WATCHLIST_PRIORITY_META: Record<
  WatchlistPriority,
  { label: string; shortLabel: string; badgeClass: string; dotClass: string; order: number }
> = {
  high: {
    label: 'Alıma Hazır',
    shortLabel: 'Hazır',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotClass: 'bg-emerald-500',
    order: 1,
  },
  medium: {
    label: 'Yakın Takip',
    shortLabel: 'Yakın',
    badgeClass:
      'bg-[#D6E4FF]/60 text-[#040989] border-[#004BFA]/25 dark:bg-[#004BFA]/20 dark:text-[#D6E4FF] dark:border-[#5B80FF]/35',
    dotClass: 'bg-[#004BFA]',
    order: 2,
  },
  low: {
    label: 'Uzaktan İzle',
    shortLabel: 'İzle',
    badgeClass:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:border-slate-700',
    dotClass: 'bg-slate-400',
    order: 3,
  },
};

export const WATCHLIST_THESIS_TAGS = [
  'Alım Fırsatı',
  'İskontolu F/K',
  'Temettü Adayı',
  'Bilanço Beklentisi',
  'Büyüme Hikayesi',
  'Teknik Destek',
  'İhracat Odaklı',
  'Sektör Lideri',
] as const;

export const WATCHLIST_GROUP_TEMPLATES = [
  { name: 'Alım Fırsatı', color: '#004BFA' },
  { name: 'Temettü Adayları', color: '#10B981' },
  { name: 'Bilanço Radarı', color: '#8B5CF6' },
  { name: 'Uzun Vade Büyüme', color: '#F59E0B' },
] as const;

export const WATCHLIST_COLOR_PALETTE = [
  '#004BFA',
  '#10B981',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#06B6D4',
  '#EF4444',
  '#040989',
] as const;

export function normalizeBistSymbol(raw: string): string {
  return (raw || '').toUpperCase().replace(/\.IS$/i, '').trim();
}
