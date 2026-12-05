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

  let loadedIncomes: AcademyCashItem[] = [];
  let week1Expenses: AcademyCashItem[] = [];

  // 1. Hafta 1 (veya Hafta 2 tarafından güncellenmiş) gelir & gider tablosunu oku
  for (const key of CASHFLOW_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.incomes) && parsed.incomes.length > 0 && loadedIncomes.length === 0) {
        loadedIncomes = parsed.incomes
          .map((inc: any, idx: number) => ({
            id: inc.id || `inc-${idx}`,
            name: String(inc.name || 'Ana Gelir'),
            amount: Math.max(0, Number(inc.amount) || 0),
          }))
          .filter((inc: AcademyCashItem) => inc.amount > 0 || inc.name.trim().length > 0);
      }
      if (parsed && Array.isArray(parsed.expenses) && parsed.expenses.length > 0 && week1Expenses.length === 0) {
        week1Expenses = parsed.expenses
          .map((exp: any, idx: number) => ({
            id: exp.id || `exp-${idx}`,
            name: String(exp.name || 'Harcama Kalemi'),
            amount: Math.max(0, Number(exp.amount) || 0),
          }))
          .filter((exp: AcademyCashItem) => exp.amount > 0 || exp.name.trim().length > 0);
      }
    } catch {
      // ignore malformed key
    }
  }

  // Supabase fallback (Hafta 1)
  if (loadedIncomes.length === 0 && Array.isArray(userMeta?.academy_cashflow_data?.incomes)) {
    loadedIncomes = userMeta!.academy_cashflow_data.incomes.map((inc: any, idx: number) => ({
      id: inc.id || `inc-${idx}`,
      name: String(inc.name || 'Ana Gelir'),
      amount: Math.max(0, Number(inc.amount) || 0),
    }));
  }
  if (week1Expenses.length === 0 && Array.isArray(userMeta?.academy_cashflow_data?.expenses)) {
    week1Expenses = userMeta!.academy_cashflow_data.expenses.map((exp: any, idx: number) => ({
      id: exp.id || `exp-${idx}`,
      name: String(exp.name || 'Harcama Kalemi'),
      amount: Math.max(0, Number(exp.amount) || 0),
    }));
  }

  // 2. Hafta 2 pazarlık çıktısını kontrol et (en güncel optimize harcamalar)
  let negotiatedRaw: any[] | null = null;
  try {
    const userScoped = userId ? localStorage.getItem(`finai_negotiated_${userId}`) : null;
    const generic = localStorage.getItem(NEGOTIATED_KEY);
    const chosen = userScoped || generic;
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

  const week2Completed =
    localStorage.getItem(LESSON_2_DONE_KEY) === 'true' ||
    localStorage.getItem(LESSON_2_ALT_DONE_KEY) === 'true' ||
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
    const incomes = loadedIncomes.length > 0 ? loadedIncomes : DEFAULT_INCOMES;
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
    localStorage.getItem(LESSON_1_DONE_KEY) === 'true' ||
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
    const scoped = userId ? localStorage.getItem(`${LESSON_3_BUDGET_KEY}_${userId}`) : null;
    const generic = localStorage.getItem(LESSON_3_BUDGET_KEY);
    const raw = scoped || generic;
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
    localStorage.setItem(LESSON_3_BUDGET_KEY, payload);
    if (userId) {
      localStorage.setItem(`${LESSON_3_BUDGET_KEY}_${userId}`, payload);
    }
    if (budget.isCompleted) {
      localStorage.setItem(LESSON_3_DONE_KEY, 'true');
      localStorage.setItem(LESSON_3_ALT_DONE_KEY, 'true');
    } else {
      localStorage.removeItem(LESSON_3_DONE_KEY);
      localStorage.removeItem(LESSON_3_ALT_DONE_KEY);
    }
  } catch (err) {
    console.warn('Week 3 localStorage save error:', err);
  }

  if (userId) {
    try {
      supabase.auth
        .updateUser({
          data: {
            academy_lesson_3_budget: budget,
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
    supabase.auth
      .updateUser({
        data: {
          academy_cashflow_data: { incomes, expenses },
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
    localStorage.getItem(LESSON_1_DONE_KEY) === 'true' ||
    meta.academy_lesson_1_completed === true;
  let p1 = l1Done ? 100 : 0;
  if (!l1Done) {
    const hasCashData = CASHFLOW_KEYS.some((k) => Boolean(localStorage.getItem(k)));
    if (hasCashData || meta.academy_cashflow_data) {
      p1 = 50;
    }
  }

  // Hafta 2 (1-2) — hem yeni hem eski anahtarlarla tam uyumlu
  const l2Done =
    localStorage.getItem(LESSON_2_DONE_KEY) === 'true' ||
    localStorage.getItem(LESSON_2_ALT_DONE_KEY) === 'true' ||
    meta.academy_lesson_2_completed === true;
  let p2 = l2Done ? 100 : 0;
  if (!l2Done) {
    try {
      const rawNeg =
        (userId ? localStorage.getItem(`finai_negotiated_${userId}`) : null) ||
        localStorage.getItem(NEGOTIATED_KEY) ||
        localStorage.getItem('finai_academy_1_2_data');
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
    localStorage.getItem(LESSON_3_DONE_KEY) === 'true' ||
    localStorage.getItem(LESSON_3_ALT_DONE_KEY) === 'true' ||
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
      localStorage.getItem(`finai_lesson_${wk}_completed`) === 'true' ||
      localStorage.getItem(`finai_academy_${idSlug}_completed`) === 'true' ||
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
