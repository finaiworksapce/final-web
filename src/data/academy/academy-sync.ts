import { supabase } from '@/lib/supabase';
import { UNIT_1_CONFIG, AcademyTopic } from '@/data/academy/unit-1';

export type BudgetBucketType = 'needs' | 'wants';

export interface AcademyCashItem {
  id: string;
  name: string;
  amount: number;
}

export interface BudgetExpenseItem {
  id: string;
  name: string;
  amount: number;
  autoBucket: BudgetBucketType;
  bucket: BudgetBucketType;
}

export interface UpstreamBudgetSnapshot {
  source: 'week2' | 'week1' | 'default';
  incomes: AcademyCashItem[];
  expenses: AcademyCashItem[];
  totalIncome: number;
  totalExpense: number;
  fingerprint: string;
}

export interface SavedWeek3Budget {
  version: 1;
  updatedAt: string;
  upstreamFingerprint: string;
  source: 'week2' | 'week1' | 'default';
  incomes: AcademyCashItem[];
  expenses: AcademyCashItem[];
  bucketOverrides: Record<string, BudgetBucketType>;
  targetNeedsPct: number;
  targetWantsPct: number;
  targetInvestPct: number;
  mandatoryFloorAmount: number;
  mandatoryFloorPct: number;
  targetNeedsAmount: number;
  targetWantsAmount: number;
  targetInvestMonthly: number;
  targetInvestYearly: number;
  isCompleted: boolean;
}

export const CASHFLOW_KEYS = [
  'finai_cashflow_data_v2',
  'finai_cashflow_data',
  'finai_cash_flow_data',
  'finai_cash_flow',
];

export const LESSON_1_DONE_KEY = 'finai_lesson_1_completed';
export const LESSON_2_DONE_KEY = 'finai_lesson_2_completed';
export const LESSON_2_ALT_DONE_KEY = 'finai_academy_1_2_completed';
export const NEGOTIATED_KEY = 'finai_negotiated_items_v2';

export const LESSON_3_BUDGET_KEY = 'finai_academy_1_3_budget';
export const LESSON_3_DONE_KEY = 'finai_lesson_3_completed';
export const LESSON_3_ALT_DONE_KEY = 'finai_academy_1_3_completed';

const DEFAULT_INCOMES: AcademyCashItem[] = [
  { id: 'inc-1', name: 'Aylık Maaş / Ana Gelir', amount: 35000 },
];

const DEFAULT_EXPENSES: AcademyCashItem[] = [
  { id: 'exp-1', name: 'Kira / Barınma', amount: 12000 },
  { id: 'exp-2', name: 'Mutfak ve Market Gideri', amount: 6000 },
  { id: 'exp-3', name: 'Faturalar (Elektrik, Su, İnternet)', amount: 2200 },
  { id: 'exp-4', name: 'Ulaşım ve Seyahat', amount: 2300 },
  { id: 'exp-5', name: 'Dışarıda Yeme-İçme & Kahve', amount: 2500 },
  { id: 'exp-6', name: 'Dijital Abonelikler & Sosyal Yaşam', amount: 1200 },
];

export function detectDefaultBucket(name: string, categoryHint?: string): BudgetBucketType {
  if (categoryHint === 'A' || categoryHint === 'B') return 'needs';
  if (categoryHint === 'C') return 'wants';

  const lower = (name || '').toLowerCase();
  if (
    /kira|barınma|konut|ev taksiti|mortgage|kredi|borç|aidat|market|mutfak|gıda|pazar|fatura|elektrik|su|doğalgaz|gaz|internet|telefon|ulaşım|akaryakıt|yakıt|benzin|servis|sağlık|ilaç|eğitim|okul|sigorta/i.test(
      lower
    )
  ) {
    return 'needs';
  }
  return 'wants';
}

export function buildBudgetFingerprint(
  incomes: AcademyCashItem[],
  expenses: AcademyCashItem[]
): string {
  const incPart = incomes
    .map((i) => `${i.name.trim().toLowerCase()}:${Math.round(Number(i.amount) || 0)}`)
    .sort()
    .join('|');
  const expPart = expenses
    .map((e) => `${e.name.trim().toLowerCase()}:${Math.round(Number(e.amount) || 0)}`)
    .sort()
    .join('|');
  return `inc[${incPart}]::exp[${expPart}]`;
}

export function getScopedStorageKey(baseKey: string, userId?: string | null): string {
  return userId ? `${baseKey}_${userId}` : baseKey;
}

export function readScopedStorage(baseKey: string, userId?: string | null): string | null {
  if (typeof window === 'undefined') return null;
  try {
    if (userId) {
      return localStorage.getItem(`${baseKey}_${userId}`);
    }
    return localStorage.getItem(baseKey);
  } catch {
    return null;
  }
}

export function writeScopedStorage(baseKey: string, value: string, userId?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getScopedStorageKey(baseKey, userId), value);
  } catch {
    // ignore quota / private mode errors
  }
}

export function removeScopedStorage(baseKey: string, userId?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(getScopedStorageKey(baseKey, userId));
  } catch {
    // ignore
  }
}

export function compactNegotiatedItemsForMetadata(items: any[]): Array<{
  id: string;
  name: string;
  category: string;
  originalAmount: number;
  currentAmount: number;
  targetCutAmount: number;
  status: string;
  turns: number;
}> {
  return items.slice(0, 30).map((it: any, idx: number) => ({
    id: String(it?.id || `item-${idx}`),
    name: String(it?.name || 'Harcama Kalemi').slice(0, 80),
    category: String(it?.category || 'C'),
    originalAmount: Math.max(0, Math.round(Number(it?.originalAmount) || 0)),
    currentAmount: Math.max(0, Math.round(Number(it?.currentAmount) || 0)),
    targetCutAmount: Math.max(0, Math.round(Number(it?.targetCutAmount) || 0)),
    status: String(it?.status || 'pending'),
    turns: Math.max(0, Math.round(Number(it?.turns) || 0)),
  }));
}

export function loadLesson1Cashflow(
  userId?: string | null,
  userMeta?: Record<string, any> | null
): { incomes: AcademyCashItem[]; expenses: AcademyCashItem[]; hasSavedData: boolean } {
  if (typeof window === 'undefined') {
    return { incomes: DEFAULT_INCOMES, expenses: DEFAULT_EXPENSES, hasSavedData: false };
  }

  let loadedIncomes: AcademyCashItem[] = [];
  let loadedExpenses: AcademyCashItem[] = [];
  let hasSavedData = false;

  for (const key of CASHFLOW_KEYS) {
    try {
      const raw = readScopedStorage(key, userId);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.incomes) && loadedIncomes.length === 0) {
        loadedIncomes = parsed.incomes
          .map((inc: any, idx: number) => ({
            id: inc.id || `inc-${idx}`,
            name: String(inc.name || 'Ana Gelir'),
            amount: Math.max(0, Number(inc.amount) || 0),
          }))
          .filter((inc: AcademyCashItem) => inc.amount > 0 || inc.name.trim().length > 0);
        hasSavedData = true;
      }
      if (parsed && Array.isArray(parsed.expenses) && loadedExpenses.length === 0) {
        loadedExpenses = parsed.expenses
          .map((exp: any, idx: number) => ({
            id: exp.id || `exp-${idx}`,
            name: String(exp.name || 'Harcama Kalemi'),
            amount: Math.max(0, Number(exp.amount) || 0),
          }))
          .filter((exp: AcademyCashItem) => exp.amount > 0 || exp.name.trim().length > 0);
        hasSavedData = true;
      }
      if (hasSavedData) break;
    } catch {
      // ignore malformed key
    }
  }

  if (!hasSavedData && userMeta?.academy_cashflow_data) {
    const remote = userMeta.academy_cashflow_data;
    if (Array.isArray(remote.incomes)) {
      loadedIncomes = remote.incomes.map((inc: any, idx: number) => ({
        id: inc.id || `inc-${idx}`,
        name: String(inc.name || 'Ana Gelir'),
        amount: Math.max(0, Number(inc.amount) || 0),
      }));
      hasSavedData = true;
    }
    if (Array.isArray(remote.expenses)) {
      loadedExpenses = remote.expenses.map((exp: any, idx: number) => ({
        id: exp.id || `exp-${idx}`,
        name: String(exp.name || 'Harcama Kalemi'),
        amount: Math.max(0, Number(exp.amount) || 0),
      }));
      hasSavedData = true;
    }
  }

  return {
    incomes: hasSavedData ? loadedIncomes : DEFAULT_INCOMES,
    expenses: hasSavedData ? loadedExpenses : DEFAULT_EXPENSES,
    hasSavedData,
  };
}

export function loadUpstreamBudgetSnapshot(
  userId?: string | null,
  userMeta?: Record<string, any> | null
): UpstreamBudgetSnapshot {
  if (typeof window === 'undefined') {
    const totalIncome = DEFAULT_INCOMES.reduce((s, i) => s + i.amount, 0);
    const totalExpense = DEFAULT_EXPENSES.reduce((s, e) => s + e.amount, 0);
    return {
      source: 'default',
      incomes: DEFAULT_INCOMES,
      expenses: DEFAULT_EXPENSES,
      totalIncome,
      totalExpense,
      fingerprint: buildBudgetFingerprint(DEFAULT_INCOMES, DEFAULT_EXPENSES),
    };
  }

  const w1 = loadLesson1Cashflow(userId, userMeta);
  const loadedIncomes = w1.hasSavedData ? w1.incomes : [];
  const week1Expenses = w1.hasSavedData ? w1.expenses : [];

  // 2. Hafta 2 pazarlık çıktısını kontrol et (en güncel optimize harcamalar)
  let negotiatedRaw: any[] | null = null;
  try {
    const chosen = userId
      ? localStorage.getItem(`finai_negotiated_${userId}`) || readScopedStorage(NEGOTIATED_KEY, userId)
      : localStorage.getItem(NEGOTIATED_KEY);
    if (chosen) {
      const parsed = JSON.parse(chosen);
      if (Array.isArray(parsed) && parsed.length > 0) {
        negotiatedRaw = parsed;
      }
    }
  } catch {
    // ignore
  }

  if ((!negotiatedRaw || negotiatedRaw.length === 0) && Array.isArray(userMeta?.academy_negotiated_items)) {
    negotiatedRaw = userMeta!.academy_negotiated_items;
  }

  // Hafta 2'ye özel gelirler (varsa)
  let week2Incomes: AcademyCashItem[] = [];
  try {
    const rawW2Inc = readScopedStorage('finai_week2_incomes_v2', userId);
    if (rawW2Inc) {
      const parsed = JSON.parse(rawW2Inc);
      if (Array.isArray(parsed) && parsed.length > 0) {
        week2Incomes = parsed.map((inc: any, idx: number) => ({
          id: inc.id || `inc-${idx}`,
          name: String(inc.name || 'Ana Gelir'),
          amount: Math.max(0, Number(inc.amount) || 0),
        }));
      }
    }
  } catch {
    // ignore
  }

  const week2Completed =
    readScopedStorage(LESSON_2_DONE_KEY, userId) === 'true' ||
    readScopedStorage(LESSON_2_ALT_DONE_KEY, userId) === 'true' ||
    userMeta?.academy_lesson_2_completed === true;

  const hasWeek2Progress =
    week2Completed ||
    (Array.isArray(negotiatedRaw) &&
      negotiatedRaw.some(
        (it: any) =>
          it?.status === 'settled' ||
          (Number(it?.turns) || 0) > 0 ||
          Number(it?.currentAmount) !== Number(it?.originalAmount)
      ));

  if (hasWeek2Progress && Array.isArray(negotiatedRaw) && negotiatedRaw.length > 0) {
    const incomes =
      week2Incomes.length > 0
        ? week2Incomes
        : loadedIncomes.length > 0
        ? loadedIncomes
        : DEFAULT_INCOMES;
    const expenses: AcademyCashItem[] = negotiatedRaw
      .map((it: any, idx: number) => {
        const currentAmt =
          it?.currentAmount !== undefined
            ? Number(it.currentAmount)
            : Number(it?.originalAmount) || Number(it?.amount) || 0;
        return {
          id: it?.id || `w2-exp-${idx}`,
          name: String(it?.name || 'Harcama Kalemi'),
          amount: Math.max(0, currentAmt),
        };
      })
      .filter((e) => e.amount > 0 || e.name.trim().length > 0);

    const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const totalExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

    return {
      source: 'week2',
      incomes,
      expenses,
      totalIncome,
      totalExpense,
      fingerprint: buildBudgetFingerprint(incomes, expenses),
    };
  }

  // 3. Yalnızca Hafta 1 verisi varsa
  const week1Completed =
    readScopedStorage(LESSON_1_DONE_KEY, userId) === 'true' ||
    userMeta?.academy_lesson_1_completed === true;

  if (loadedIncomes.length > 0 || week1Expenses.length > 0 || week1Completed) {
    const incomes = loadedIncomes.length > 0 ? loadedIncomes : DEFAULT_INCOMES;
    const expenses = week1Expenses.length > 0 ? week1Expenses : DEFAULT_EXPENSES;
    const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const totalExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

    return {
      source: 'week1',
      incomes,
      expenses,
      totalIncome,
      totalExpense,
      fingerprint: buildBudgetFingerprint(incomes, expenses),
    };
  }

  // 4. Henüz Hafta 1 ve 2 yapılmamışsa güvenli varsayılan profil
  const totalIncome = DEFAULT_INCOMES.reduce((s, i) => s + i.amount, 0);
  const totalExpense = DEFAULT_EXPENSES.reduce((s, e) => s + e.amount, 0);
  return {
    source: 'default',
    incomes: DEFAULT_INCOMES,
    expenses: DEFAULT_EXPENSES,
    totalIncome,
    totalExpense,
    fingerprint: buildBudgetFingerprint(DEFAULT_INCOMES, DEFAULT_EXPENSES),
  };
}

export function loadSavedWeek3Budget(
  userId?: string | null,
  userMeta?: Record<string, any> | null
): SavedWeek3Budget | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = readScopedStorage(LESSON_3_BUDGET_KEY, userId);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.targetNeedsPct === 'number') {
        return parsed as SavedWeek3Budget;
      }
    }
  } catch {
    // ignore
  }

  if (userMeta?.academy_lesson_3_budget && typeof userMeta.academy_lesson_3_budget.targetNeedsPct === 'number') {
    return userMeta.academy_lesson_3_budget as SavedWeek3Budget;
  }

  return null;
}

export function persistWeek3Budget(
  budget: SavedWeek3Budget,
  userId?: string | null
): void {
  if (typeof window === 'undefined') return;

  try {
    const payload = JSON.stringify(budget);
    writeScopedStorage(LESSON_3_BUDGET_KEY, payload, userId);
    if (budget.isCompleted) {
      writeScopedStorage(LESSON_3_DONE_KEY, 'true', userId);
      writeScopedStorage(LESSON_3_ALT_DONE_KEY, 'true', userId);
    } else {
      removeScopedStorage(LESSON_3_DONE_KEY, userId);
      removeScopedStorage(LESSON_3_ALT_DONE_KEY, userId);
    }
  } catch (err) {
    console.warn('Week 3 localStorage save error:', err);
  }

  if (userId) {
    try {
      // JWT metadata boyutunu düşük tutmak için yalnızca kompakt özet alanları gönder
      const compactBudget = {
        version: budget.version,
        updatedAt: budget.updatedAt,
        upstreamFingerprint: budget.upstreamFingerprint,
        source: budget.source,
        targetNeedsPct: budget.targetNeedsPct,
        targetWantsPct: budget.targetWantsPct,
        targetInvestPct: budget.targetInvestPct,
        mandatoryFloorAmount: budget.mandatoryFloorAmount,
        mandatoryFloorPct: budget.mandatoryFloorPct,
        targetNeedsAmount: budget.targetNeedsAmount,
        targetWantsAmount: budget.targetWantsAmount,
        targetInvestMonthly: budget.targetInvestMonthly,
        targetInvestYearly: budget.targetInvestYearly,
        bucketOverrides: budget.bucketOverrides,
        isCompleted: budget.isCompleted,
      };
      supabase.auth
        .updateUser({
          data: {
            academy_lesson_3_budget: compactBudget,
            academy_lesson_3_completed: budget.isCompleted,
          },
        })
        .catch(() => {});
    } catch {
      // ignore network error
    }
  }
}

export function syncLesson1ToSupabase(
  incomes: AcademyCashItem[],
  expenses: AcademyCashItem[],
  isCompleted: boolean,
  userId?: string | null
): void {
  if (!userId) return;
  try {
    const compactIncomes = incomes.slice(0, 20).map((i) => ({
      id: i.id,
      name: i.name.slice(0, 80),
      amount: Math.max(0, Math.round(Number(i.amount) || 0)),
    }));
    const compactExpenses = expenses.slice(0, 30).map((e) => ({
      id: e.id,
      name: e.name.slice(0, 80),
      amount: Math.max(0, Math.round(Number(e.amount) || 0)),
    }));
    supabase.auth
      .updateUser({
        data: {
          academy_cashflow_data: { incomes: compactIncomes, expenses: compactExpenses },
          academy_lesson_1_completed: isCompleted,
        },
      })
      .catch(() => {});
  } catch {
    // ignore
  }
}

export function getAcademyProgressSnapshot(
  userId?: string | null,
  userMeta?: Record<string, any> | null
): {
  completedTopics: Record<string, boolean>;
  topicProgress: Record<string, number>;
} {
  if (typeof window === 'undefined') {
    return { completedTopics: {}, topicProgress: {} };
  }

  const meta = userMeta || {};

  // Hafta 1 (1-1)
  const l1Done =
    readScopedStorage(LESSON_1_DONE_KEY, userId) === 'true' ||
    meta.academy_lesson_1_completed === true;
  let p1 = l1Done ? 100 : 0;
  if (!l1Done) {
    const hasCashData = CASHFLOW_KEYS.some((k) => Boolean(readScopedStorage(k, userId)));
    if (hasCashData || meta.academy_cashflow_data) {
      p1 = 50;
    }
  }

  // Hafta 2 (1-2) — hem yeni hem eski anahtarlarla tam uyumlu
  const l2Done =
    readScopedStorage(LESSON_2_DONE_KEY, userId) === 'true' ||
    readScopedStorage(LESSON_2_ALT_DONE_KEY, userId) === 'true' ||
    meta.academy_lesson_2_completed === true;
  let p2 = l2Done ? 100 : 0;
  if (!l2Done) {
    try {
      const rawNeg =
        (userId ? localStorage.getItem(`finai_negotiated_${userId}`) : null) ||
        readScopedStorage(NEGOTIATED_KEY, userId) ||
        readScopedStorage('finai_academy_1_2_data', userId);
      let items: any[] = [];
      if (rawNeg) {
        const parsed = JSON.parse(rawNeg);
        items = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
      } else if (Array.isArray(meta.academy_negotiated_items)) {
        items = meta.academy_negotiated_items;
      }
      if (items.length > 0) {
        const settledCount = items.filter((it: any) => it?.status === 'settled').length;
        const interacted = items.some((it: any) => (Number(it?.turns) || 0) > 0);
        if (settledCount > 0 || interacted) {
          p2 = Math.min(95, Math.max(15, Math.round((settledCount / items.length) * 100)));
        }
      }
    } catch {
      // ignore
    }
  }

  // Hafta 3 (1-3)
  const savedW3 = loadSavedWeek3Budget(userId, meta);
  const l3Done =
    readScopedStorage(LESSON_3_DONE_KEY, userId) === 'true' ||
    readScopedStorage(LESSON_3_ALT_DONE_KEY, userId) === 'true' ||
    meta.academy_lesson_3_completed === true ||
    savedW3?.isCompleted === true;
  let p3 = l3Done ? 100 : 0;
  if (!l3Done && savedW3) {
    p3 = 50;
  }

  const completedTopics: Record<string, boolean> = {
    '1-1': l1Done,
    '1-2': l2Done,
    '1-3': l3Done,
  };

  const topicProgress: Record<string, number> = {
    '1-1': p1,
    '1-2': p2,
    '1-3': p3,
  };

  // Gelecek haftalar (1-4 .. 1-12) için kendi kendini yenileyen genel anahtar taraması
  for (const topic of UNIT_1_CONFIG.topics) {
    if (topic.weekNumber <= 3) continue;
    const wk = topic.weekNumber;
    const idSlug = topic.id.replace('-', '_');
    const isDone =
      readScopedStorage(`finai_lesson_${wk}_completed`, userId) === 'true' ||
      readScopedStorage(`finai_academy_${idSlug}_completed`, userId) === 'true' ||
      meta[`academy_lesson_${wk}_completed`] === true;
    completedTopics[topic.id] = isDone;
    topicProgress[topic.id] = isDone ? 100 : 0;
  }

  return { completedTopics, topicProgress };
}

export function getNextActiveTopic(currentTopicId: string): AcademyTopic | null {
  const idx = UNIT_1_CONFIG.topics.findIndex((t) => t.id === currentTopicId);
  if (idx === -1) return null;
  const next = UNIT_1_CONFIG.topics[idx + 1];
  if (next && next.status === 'active') {
    return next;
  }
  return null;
}

export function getFocusWidgetState(completedTopics: Record<string, boolean>): {
  targetTopicId: string;
  title: string;
  description: string;
  buttonLabel: string;
  allActiveCompleted: boolean;
} {
  const activeTopics = UNIT_1_CONFIG.topics.filter((t) => t.status === 'active');
  const nextIncomplete = activeTopics.find((t) => !completedTopics[t.id]);

  if (nextIncomplete) {
    return {
      targetTopicId: nextIncomplete.id,
      title: nextIncomplete.shortTitle,
      description: nextIncomplete.description,
      buttonLabel: `${nextIncomplete.weekNumber}. Haftanın Dersine Başla`,
      allActiveCompleted: false,
    };
  }

  const lastActive = activeTopics[activeTopics.length - 1] || UNIT_1_CONFIG.topics[0];
  const allUnitCompleted = UNIT_1_CONFIG.topics.every((t) => completedTopics[t.id]);

  if (allUnitCompleted) {
    return {
      targetTopicId: lastActive.id,
      title: '1. Üniteyi Başarıyla Tamamladın!',
      description:
        'Tüm haftalık karar masalarını ve finansal temel sistemini başarıyla tamamladın. İstediğin dersi tekrar inceleyip rakamlarını güncelleyebilirsin.',
      buttonLabel: 'Dersleri İncele',
      allActiveCompleted: true,
    };
  }

  return {
    targetTopicId: lastActive.id,
    title: `İlk ${activeTopics.length} Haftayı Başarıyla Tamamladın!`,
    description:
      'Açık olan tüm karar masalarını tamamladın ve bütçe kurallarını kilitledin. Yeni haftalık ders aktif olana kadar tablolarını dilediğin zaman güncelleyebilirsin.',
    buttonLabel: 'Son Dersi İncele',
    allActiveCompleted: true,
  };
}
