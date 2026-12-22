export type CalendarTab = 'all' | 'earnings' | 'dividends' | 'ipo' | 'economic' | 'capital';

export type CapitalIncreaseType = 'bedelsiz' | 'bedelli' | 'tahsisli';

export type PageSizeOption = 10 | 20 | 50 | 100;

export const PAGE_SIZE_OPTIONS: PageSizeOption[] = [10, 20, 50, 100];

export interface CustomDateRange {
    start: string; // YYYY-MM-DD
    end: string;   // YYYY-MM-DD
}

export function normalizeSymbol(symbol?: string | null): string {
    return (symbol || '').toUpperCase().replace(/\.IS$/, '').trim();
}

export function toIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function toTrDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${d}.${m}.${y}`;
}

export function formatIsoToTr(iso?: string | null): string {
    if (!iso) return '';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function getDateRangeLabel(
    preset: string,
    customRange?: CustomDateRange | null
): string {
    const now = new Date();
    const todayTr = toTrDate(now);

    if (preset === 'custom' && customRange?.start && customRange?.end) {
        return `${formatIsoToTr(customRange.start)} - ${formatIsoToTr(customRange.end)} (Özel Aralık)`;
    }
    if (preset === 'today') {
        return `${todayTr} (Bugün)`;
    }
    if (preset === 'tomorrow') {
        const tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        return `${toTrDate(tom)} (Yarın)`;
    }
    if (preset === 'this-week') {
        const dayOfWeek = now.getDay();
        const diffMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffMon);
        const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
        return `${toTrDate(mon)} - ${toTrDate(sun)} (Bu Hafta)`;
    }
    if (preset === 'this-month') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return `${toTrDate(start)} - ${toTrDate(end)} (Tüm Ay)`;
    }
    if (preset === 'next-3-months') {
        const end = new Date(now.getFullYear(), now.getMonth() + 3, now.getDate());
        return `${todayTr} - ${toTrDate(end)} (3 Aylık)`;
    }
    return 'Tüm Tarihler (Tüm Dönem)';
}

export function isTimestampInCustomRange(
    ts: number,
    customRange?: CustomDateRange | null
): boolean {
    if (!ts || !customRange?.start || !customRange?.end) return true;
    const startTs = new Date(`${customRange.start}T00:00:00`).getTime();
    const endTs = new Date(`${customRange.end}T23:59:59`).getTime();
    if (isNaN(startTs) || isNaN(endTs)) return true;
    return ts >= startTs && ts <= endTs;
}

// ==========================================
// DATE MATCHING HELPERS (Real data only)
// ==========================================
export function isDividendDateMatch(item: any, target: Date): boolean {
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    const targetIso = `${year}-${month}-${day}`;
    const targetTr = `${day}.${month}.${year}`;

    if (item.parsedDate && item.parsedDate === targetIso) return true;
    if (item.paymentDate) {
        const trimmed = String(item.paymentDate).trim();
        if (
            trimmed === targetTr ||
            trimmed === `${parseInt(day, 10)}.${parseInt(month, 10)}.${year}`
        ) {
            return true;
        }
    }
    return false;
}

export function isEarningsDateMatch(item: any, target: Date): boolean {
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    const targetIso = `${year}-${month}-${day}`;
    const targetTr = `${day}.${month}.${year}`;

    if (item.parsedDate && item.parsedDate === targetIso) return true;
    if (item.earningsDate) {
        const trimmed = String(item.earningsDate).trim();
        if (
            trimmed === targetTr ||
            trimmed === `${parseInt(day, 10)}.${parseInt(month, 10)}.${year}`
        ) {
            return true;
        }
    }
    return false;
}

export function isIpoDateMatch(item: any, target: Date): boolean {
    const targetIso = toIsoDate(target);
    if (Array.isArray(item.dates) && item.dates.includes(targetIso)) return true;
    if (item.startDate && item.endDate) {
        return targetIso >= item.startDate && targetIso <= item.endDate;
    }
    return false;
}

export function isEconomicDateMatch(item: any, target: Date): boolean {
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    const targetIso = `${year}-${month}-${day}`;
    const targetTr = `${day}.${month}.${year}`;

    if (
        item.dateFormatted &&
        (String(item.dateFormatted).trim() === targetTr ||
            String(item.dateFormatted).includes(targetTr))
    ) {
        return true;
    }
    if (item.event_date && item.event_date === targetIso) return true;
    if (item.date && (item.date === targetIso || item.date === targetTr)) return true;
    return false;
}

// ==========================================
// TIMESTAMP & VALUE PARSING HELPERS
// ==========================================
export function getItemTimestamp(item: any, dateKey: string = 'paymentDate'): number {
    if (item?.timestamp && item.timestamp > 0) return item.timestamp;
    const val = item?.[dateKey] || item?.earningsDate || item?.paymentDate;
    if (
        val &&
        String(val).trim() !== '...' &&
        String(val).trim() !== 'Açıklanmadı' &&
        String(val).trim() !== '-'
    ) {
        const parts = String(val).split('.');
        if (parts.length === 3) {
            const d = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            const y = parseInt(parts[2], 10);
            if (!isNaN(d) && !isNaN(m) && !isNaN(y) && d > 0 && d <= 31 && m > 0 && m <= 12 && y >= 2020) {
                return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime();
            }
        }
        const t = new Date(val).getTime();
        if (!isNaN(t)) return t;
    }
    return 0;
}

export function isDividendDateAnnounced(item: any): boolean {
    if (!item) return false;
    const val = String(item.paymentDate || item.parsedDate || '').trim();
    if (!val || val === '...' || val === '-' || val.toLowerCase().includes('açıklanma')) {
        return false;
    }
    return getItemTimestamp(item, 'paymentDate') > 0;
}

export function getItemYield(item: any): number {
    if (item?.yieldPercent !== undefined && item.yieldPercent !== null) return Number(item.yieldPercent);
    if (item?.yield !== undefined && item.yield !== null) return Number(item.yield);
    return 0;
}

export function getItemAmount(item: any): number {
    if (item?.netAmountPerShare !== undefined && item.netAmountPerShare !== null) {
        return Number(item.netAmountPerShare);
    }
    if (item?.netAmount !== undefined && item.netAmount !== null) return Number(item.netAmount);
    if (item?.netAmountFormatted) {
        const parsed = parseFloat(
            String(item.netAmountFormatted).replace('TL', '').replace('₺', '').replace(',', '.').trim()
        );
        if (!isNaN(parsed)) return parsed;
    }
    return 0;
}

// ==========================================
// IPO HELPERS
// ==========================================
export function isIpoDateAnnounced(item: any): boolean {
    return Boolean(item && item.startDate && item.endDate);
}

export function getIpoTimeRange(item: any): { start: number; end: number } | null {
    if (!isIpoDateAnnounced(item)) return null;
    const s = new Date(item.startDate + 'T00:00:00').getTime();
    const e = new Date(item.endDate + 'T23:59:59').getTime();
    if (isNaN(s) || isNaN(e)) return null;
    return { start: s, end: e };
}

export function getIpoPhase(item: any): 'active' | 'upcoming' | 'completed' | null {
    if (!isIpoDateAnnounced(item)) return null;
    const todayIso = toIsoDate(new Date());
    if (todayIso < item.startDate) return 'upcoming';
    if (todayIso > item.endDate) return 'completed';
    return 'active';
}

export function compareIposByTalepToplama(a: any, b: any): number {
    const rank = (p: ReturnType<typeof getIpoPhase>) =>
        p === 'active' ? 0 : p === 'upcoming' ? 1 : p === 'completed' ? 2 : 3;
    const pa = getIpoPhase(a);
    const pb = getIpoPhase(b);
    if (rank(pa) !== rank(pb)) return rank(pa) - rank(pb);
    if (pa === 'completed') return String(b.endDate).localeCompare(String(a.endDate));
    if (pa === 'active' || pa === 'upcoming') return String(a.startDate).localeCompare(String(b.startDate));
    return 0;
}

export function getIpoStatusLabel(item: any): string {
    const badge = String(item?.status || '').trim();
    const phase = getIpoPhase(item);
    if (badge && !/talep|taslak/i.test(badge)) return badge;
    if (phase === 'active') return 'Talep Toplama Aktif';
    if (phase === 'upcoming') return 'SPK Onaylı / Yaklaşan';
    if (phase === 'completed') return 'Talep Toplama Tamamlandı';
    return badge || 'Taslak';
}

// ==========================================
// ECONOMIC HELPERS
// ==========================================
export function isEconomicEventReleased(item: any): boolean {
    if (!item) return false;
    if (item.is_released === true) return true;
    if (item.is_released === false) return false;
    const act = String(item.actual || '').trim();
    if (!act || act === '-' || act === '—' || act === '...' || act.toLowerCase() === 'bekleniyor') {
        return false;
    }
    return true;
}

export function getEconomicEventTimestamp(item: any): number {
    if (item?.timestamp && item.timestamp > 0) return item.timestamp;
    const dateStr = item?.dateFormatted || item?.event_date || item?.date;
    const timeStr = item?.time || '00:00';
    if (dateStr) {
        const parts = String(dateStr).split('.');
        if (parts.length === 3) {
            const d = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            const y = parseInt(parts[2], 10);
            const [hh, mm] = String(timeStr)
                .split(':')
                .map((x: string) => parseInt(x, 10) || 0);
            if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
                return new Date(y, m - 1, d, hh, mm).getTime();
            }
        }
        const t = new Date(dateStr).getTime();
        if (!isNaN(t)) return t;
    }
    return 0;
}

export function getEconomicImpactLevel(impact: any): 1 | 2 | 3 {
    if (
        impact === 'critical' ||
        impact === 'high' ||
        impact === 'Yüksek' ||
        impact === 'Kritik' ||
        impact === 3 ||
        impact === '3'
    ) {
        return 3;
    }
    if (impact === 'medium' || impact === 'Orta' || impact === 2 || impact === '2') {
        return 2;
    }
    return 1;
}

export function formatEconomicCountryCode(rawCountry?: string, rawCurrency?: string): string {
    const val = (rawCountry || rawCurrency || '').toLowerCase();
    if (val.includes('tr') || val.includes('try') || val.includes('türkiye')) return 'TR';
    if (val.includes('us') || val.includes('usd') || val.includes('abd')) return 'ABD';
    if (val.includes('uk') || val.includes('gbp') || val.includes('ingiltere')) return 'UK';
    if (val.includes('eu') || val.includes('eur') || val.includes('euro')) return 'AB';
    return (rawCountry || rawCurrency || 'ABD').toUpperCase();
}

// ==========================================
// CAPITAL INCREASE (SERMAYE ARTIRIMI) HELPERS
// ==========================================
export function isCapitalDateAnnounced(item: any): boolean {
    return Boolean(item && item.startDate);
}

export function getCapitalCalendarMatchKind(
    item: any,
    target: Date
): 'usage' | 'spk' | null {
    const targetIso = toIsoDate(target);
    if (Array.isArray(item?.dates) && item.dates.includes(targetIso)) return 'usage';
    if (item?.startDate && item?.endDate && targetIso >= item.startDate && targetIso <= item.endDate) {
        return 'usage';
    }
    if (item?.startDate && targetIso === item.startDate) return 'usage';
    if (item?.spkApprovalIso && item.spkApprovalIso === targetIso) return 'spk';
    return null;
}

export function isCapitalDateMatch(item: any, target: Date): boolean {
    return getCapitalCalendarMatchKind(item, target) !== null;
}

export function getCapitalTimeRange(item: any): { start: number; end: number } | null {
    if (item?.startDate) {
        const endIso = item.endDate || item.startDate;
        const s = new Date(`${item.startDate}T00:00:00`).getTime();
        const e = new Date(`${endIso}T23:59:59`).getTime();
        if (!isNaN(s) && !isNaN(e)) return { start: s, end: e };
    }
    if (item?.spkApprovalIso) {
        const s = new Date(`${item.spkApprovalIso}T00:00:00`).getTime();
        const e = new Date(`${item.spkApprovalIso}T23:59:59`).getTime();
        if (!isNaN(s) && !isNaN(e)) return { start: s, end: e };
    }
    return null;
}

export function getCapitalPhase(
    item: any
): 'active' | 'upcoming' | 'spk-approved' | 'completed' | 'pending' {
    const todayIso = toIsoDate(new Date());
    if (item?.startDate) {
        const endIso = item.endDate || item.startDate;
        if (todayIso < item.startDate) return 'upcoming';
        if (todayIso > endIso) return 'completed';
        return 'active';
    }
    if (item?.isSpkApproved || item?.status === 'spk-approved') {
        return 'spk-approved';
    }
    return 'pending';
}

export function getCapitalStatusLabel(item: any): string {
    const phase = getCapitalPhase(item);
    if (phase === 'active') return 'Aktif Süreç';
    if (phase === 'upcoming') return 'Tarih Kesinleşti';
    if (phase === 'spk-approved') return 'SPK Onaylı';
    if (phase === 'completed') return 'Tamamlandı';
    return 'SPK Onayı Bekliyor';
}

export function compareCapitalItemsDefault(a: any, b: any): number {
    const rank = (p: ReturnType<typeof getCapitalPhase>) => {
        if (p === 'active') return 0;
        if (p === 'upcoming') return 1;
        if (p === 'spk-approved') return 2;
        if (p === 'completed') return 3;
        return 4;
    };
    const pa = getCapitalPhase(a);
    const pb = getCapitalPhase(b);
    if (rank(pa) !== rank(pb)) return rank(pa) - rank(pb);

    if (pa === 'active' || pa === 'upcoming') {
        return String(a.startDate || '').localeCompare(String(b.startDate || ''));
    }
    if (pa === 'spk-approved') {
        return (b.spkApprovalTimestamp || 0) - (a.spkApprovalTimestamp || 0);
    }
    if (pa === 'completed') {
        return String(b.endDate || b.startDate || '').localeCompare(
            String(a.endDate || a.startDate || '')
        );
    }
    return (b.ykkTimestamp || 0) - (a.ykkTimestamp || 0);
}

