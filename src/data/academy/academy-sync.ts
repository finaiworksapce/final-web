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

export type DebtClassification = 'good' | 'gray' | 'bad';
export type PayoffStrategy = 'avalanche' | 'snowball' | 'debt_free';

export interface ActiveDebtItem {
  id: string;
  name: string;
  balance: number;
  monthlyPayment: number;
  /** Aylık akdi faiz yüzdesi (örn. 4.25 -> %4,25). Efektif maliyet TR'de ×1,30 (KKDF+BSMV) ile hesaplanır. */
  monthlyNominalRate: number;
  /** Hafta 1-3 giderlerinde zaten kayıtlıysa true (Hafta 5+ hesaplarında çift sayımı engeller). */
  includedInWeek3Budget: boolean;
  sourceExpenseId?: string;
}

export interface SavedWeek4DebtProfile {
  version: 1;
  updatedAt: string;
  upstreamFingerprint: string;
  /** Kullanıcının 6 senaryo kartındaki sınıflandırma seçimleri */
  cardChoices: Record<string, DebtClassification>;
  /** 6 karttaki borç okuryazarlığı röntgen puanı (0-100) */
  xrayScore: number;
  /** Kullanıcının seçtiği referans yıllık enflasyon oranı (örn. 38 -> %38) */
  inflationRefPct: number;
  /** Aktif borcu var mı? (İleriki haftalardan da canlı değiştirilebilir) */
  hasActiveDebt: boolean;
  /** Aktif borç listesi */
  activeDebts: ActiveDebtItem[];
  /** Seçili güvenli taksit / gelir tavan yüzdesi (varsayılan 30 -> %30) */
  safeDebtCeilingPct: number;
  /** Seçili borç çıkış stratejisi */
  preferredPayoffStrategy: PayoffStrategy;
  /** Borçsuz kullanıcılar için onaylanan kırmızı çizgiler */
  acceptedRedLines: boolean;
  /** 3 İstasyonlu Borç Stüdyosunda gezilen istasyonlar (örn. [1, 2, 3]) */
  visitedStations?: number[];
  /** Alt "x. İstasyona Geç" / "Tamamla" butonuyla tamamlanan istasyonlar (örn. [1, 2, 3]) */
  completedStations?: number[];
  isCompleted: boolean;
}

export interface EffectiveFinancialProfile {
  source: 'week3' | 'week2' | 'week1' | 'default';
  totalIncome: number;
  baseMandatoryFloor: number;
  extraMonthlyDebtNotInBudget: number;
  /** Çift sayım korumalı gerçek aylık zorunlu gider tabanı (Hafta 5 Acil Durum Fonu'nun doğrudan girdisi) */
  effectiveMandatoryFloor: number;
  targetInvestMonthly: number;
  targetWantsAmount: number;
  /** Yeni eklenen bütçe dışı borçlar düşüldükten sonra kalan serbest yatırım kapasitesi */
  effectiveInvestCapacity: number;
  hasActiveDebt: boolean;
  activeDebts: ActiveDebtItem[];
  totalMonthlyDebtBurden: number;
  totalDebtBalance: number;
  debtToIncomePct: number;
  /** Herhangi bir aktif borçta efektif aylık faiz >= %3.0 (yüksek faizli borç bayrağı — SEC kuralı) */
  hasHighInterestDebt: boolean;
  safeDebtCeilingPct: number;
  safeDebtCeilingAmount: number;
  preferredPayoffStrategy: PayoffStrategy;
  upstreamFingerprint: string;
  hasUpstreamDrift: boolean;
  detectedBudgetDebtExpenses: AcademyCashItem[];
  /** Hafta 1-3 giderlerinden otomatik algılanan profil ipuçları (Hafta 5 "Eğer" kriz motoru için) */
  hasRentExpense: boolean;
  hasVehicleExpense: boolean;
  activeExpenses: AcademyCashItem[];
  debtProfile: SavedWeek4DebtProfile | null;
}

export type EmergencyProfileRole = 'student' | 'employee' | 'business';
export type EmergencyParkType = 'vadesiz' | 'vadeli' | 'ppf' | 'hisse';

export interface SavedWeek5EmergencyPlan {
  version: 1;
  updatedAt: string;
  upstreamFingerprint: string;
  role: EmergencyProfileRole;
  regularIncome: boolean;
  singleEarner: boolean;
  highDependents: boolean;
  targetMonths: number;
  targetAmount: number;
  monthlyContribution: number;
  currentEmergencyCash: number;
  selectedPark: EmergencyParkType;
  visitedSteps: number[];
  isCompleted: boolean;
}

export interface PersonalizedCrisisScenario {
  id: string;
  title: string;
  subtitle: string;
  cost: number;
  evening: boolean;
  midBreak: boolean;
  marketDrop: boolean;
}

export interface EmergencyTimelineMonthRow {
  month: number;
  fund: number;
  investment: number;
  debt: number;
}

export interface EmergencyTimelineResult {
  crisis: PersonalizedCrisisScenario;
  targetAmount: number;
  preCrisisFund: number;
  preCrisisInv: number;
  usedFromInv: number;
  burnedInterest: number;
  marketDropLossOnFund: number;
  crisisDebtAdded: number;
  history: EmergencyTimelineMonthRow[];
}

export interface PayoffSimulationResult {
  months: number;
  totalInterestPaid: number;
  totalPaid: number;
  payoffOrder: string[];
  cappedAtMax: boolean;
}

export interface AmortizationMonthRow {
  month: number;
  payment: number;
  principalPart: number;
  interestPart: number;
  taxPart: number;
  remainingBalance: number;
  remainingFutureInterestAndTax: number;
}

export interface AmortizationScheduleResult {
  monthlyPayment: number;
  effectiveMonthlyRatePct: number;
  annualCompoundRatePct: number;
  totalPaid: number;
  totalInterest: number;
  totalTax: number;
  totalCostOverPrincipal: number;
  /** İlk 6 ayda (veya vade < 6 ise tüm vadede) ödenen taksitlerin % kaçı faiz+vergiye gidiyor */
  earlyInterestSharePct: number;
  /** Erken kapatmanın toplam faiz+verginin en az %50'sini kurtardığı son ay */
  bestEarlyCloseMonth: number;
  rows: AmortizationMonthRow[];
}

export interface CheckoutArbitrageResult {
  price: number;
  installments: number;
  monthlyInstallment: number;
  /** Peşin ödemede indirim sonrası net çıkış */
  cashNetOutflow: number;
  /** Peşin indirimden sağlanan nakdin aynı vade sonunda likit getiride ulaştığı değer */
  cashDiscountFutureValue: number;
  /** Vade farksız taksit + kalan nakdi likit getiride değerlendirme sonucu vade sonunda cepte kalan net kazanç */
  installmentNetGain: number;
  /** Taksit + değerlendirmenin peşin + indirime göre net TL farkı (+ ise Taksit kazanır, - ise Peşin indirim kazanır) */
  installmentAdvantageOverCash: number;
  /** Satıcı en az bu oranda peşin indirim yapmıyorsa vade farksız taksit + değerlendirme matematiksel olarak daha kârlıdır */
  breakEvenCashDiscountPct: number;
  /** Kredi kartı asgari ödeme tuzağı karşılaştırması */
  ccMinMonths: number;
  ccMinTotalPaid: number;
  ccMinTotalInterestAndTax: number;
  ccMinCapped: boolean;
  /** Ay bazlı taksit + likit değerlendirme nakit bakiyesi */
  monthlyBalances: Array<{
    month: number;
    startingCash: number;
    yieldEarned: number;
    installmentPaid: number;
    endingCash: number;
  }>;
}

/** Türkiye'de bireysel kredilerde KKDF (%15) + BSMV (%15) efektif faiz çarpanı (TBB / Dr. Ferudun Kaya) */
export const TR_DEBT_TAX_MULTIPLIER = 1.3;

export const ACADEMY_PROFILE_UPDATED_EVENT = 'finai:academy-profile-updated';

export const LESSON_3_BUDGET_KEY = 'finai_academy_1_3_budget';
export const LESSON_3_DONE_KEY = 'finai_lesson_3_completed';
export const LESSON_3_ALT_DONE_KEY = 'finai_academy_1_3_completed';

export const LESSON_4_DEBT_KEY = 'finai_academy_1_4_debt_profile';
export const LESSON_4_DONE_KEY = 'finai_lesson_4_completed';
export const LESSON_4_ALT_DONE_KEY = 'finai_academy_1_4_completed';

export type InflationExpenseGroupId = 'housing' | 'food' | 'transport' | 'social';
export type InflationScenarioId = 'cash' | 'tax_trap' | 'dezenf' | 'beat';

export interface InflationExpenseGroup {
  id: InflationExpenseGroupId;
  name: string;
  amount: number;
  inflationPct: number;
}

export interface SavedWeek6InflationPlan {
  version: 1;
  updatedAt: string;
  upstreamFingerprint: string;
  groupInflationRates: Record<InflationExpenseGroupId, number>;
  personalInflationPct: number;
  taxPct: number;
  selectedScenario: InflationScenarioId;
  grossReturnPct: number;
  years: number;
  useRoundSample: boolean;
  visitedCurtains: number[];
  isCompleted: boolean;
}

export interface InflationSimulationResult {
  principal: number;
  nominalEnd: number;
  realEnd: number;
  realDiff: number;
  realPct: number;
  netAnnualPct: number;
  cumInflationFactor: number;
  inflationPath: number[];
  breakevenGrossPct: number;
  startMonthsCovered: number;
  endMonthsCovered: number;
}

export const LESSON_5_EMERGENCY_KEY = 'finai_academy_1_5_emergency_plan';
export const LESSON_5_DONE_KEY = 'finai_lesson_5_completed';
export const LESSON_5_ALT_DONE_KEY = 'finai_academy_1_5_emergency_completed';

export const LESSON_6_INFLATION_KEY = 'finai_academy_1_6_state_v1';
export const LESSON_6_DONE_KEY = 'finai_lesson_6_completed';
export const LESSON_6_ALT_DONE_KEY = 'finai_academy_1_6_completed';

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
    syncAcademyWeekToDb('1-3', budget, budget.isCompleted, userId);
  }

  notifyAcademyProfileUpdated('week3');
}

export function notifyAcademyProfileUpdated(scope: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(ACADEMY_PROFILE_UPDATED_EVENT, {
        detail: { scope, timestamp: Date.now() },
      })
    );
  } catch {
    // ignore
  }
}

export function calculateEffectiveMonthlyRate(
  monthlyNominalRatePct: number,
  includeTrTaxes = true
): number {
  const clean = Math.max(0, Number(monthlyNominalRatePct) || 0);
  const raw = includeTrTaxes ? clean * TR_DEBT_TAX_MULTIPLIER : clean;
  return Math.round(raw * 100) / 100;
}

export function calculateAnnualCompoundRate(monthlyEffectiveRatePct: number): number {
  const r = Math.max(0, Number(monthlyEffectiveRatePct) || 0) / 100;
  return Math.round((Math.pow(1 + r, 12) - 1) * 1000) / 10;
}

/** Kesin Fisher Denklemi: r_reel = ((1 + r_nominal) / (1 + enflasyon)) - 1 */
export function calculateRealAnnualRate(
  annualNominalPct: number,
  annualInflationPct: number
): number {
  const rNom = (Number(annualNominalPct) || 0) / 100;
  const inf = Math.max(-0.99, (Number(annualInflationPct) || 0) / 100);
  const real = (1 + rNom) / (1 + inf) - 1;
  return Math.round(real * 1000) / 10;
}

/**
 * Eşit taksitli kredi (anüite) amortisman dökümü.
 * Türkiye bireysel kredilerinde %15 KKDF + %15 BSMV (×1,30) ayrımını ve
 * ilk aylardaki önden faiz yükleme etkisini ay ay hesaplar (TBB / Dr. Ferudun Kaya).
 */
export function calculateLoanAmortization(
  principal: number,
  months: number,
  monthlyNominalRatePct: number,
  includeTrTaxes = true
): AmortizationScheduleResult {
  const P = Math.max(0, Number(principal) || 0);
  const N = Math.max(1, Math.min(120, Math.round(Number(months) || 1)));
  const nomPct = Math.max(0, Number(monthlyNominalRatePct) || 0);
  const effPct = calculateEffectiveMonthlyRate(nomPct, includeTrTaxes);
  const rNom = nomPct / 100;
  const rTax = includeTrTaxes ? rNom * (TR_DEBT_TAX_MULTIPLIER - 1) : 0;
  const rEff = rNom + rTax;
  const annualCompoundRatePct = calculateAnnualCompoundRate(effPct);

  if (P === 0) {
    return {
      monthlyPayment: 0,
      effectiveMonthlyRatePct: effPct,
      annualCompoundRatePct,
      totalPaid: 0,
      totalInterest: 0,
      totalTax: 0,
      totalCostOverPrincipal: 0,
      earlyInterestSharePct: 0,
      bestEarlyCloseMonth: 1,
      rows: [],
    };
  }

  const payment =
    rEff === 0 ? P / N : (P * rEff * Math.pow(1 + rEff, N)) / (Math.pow(1 + rEff, N) - 1);

  const rawRows: Array<{
    month: number;
    payment: number;
    principalPart: number;
    interestPart: number;
    taxPart: number;
    remainingBalance: number;
  }> = [];

  let bal = P;
  let totalInterest = 0;
  let totalTax = 0;

  for (let m = 1; m <= N; m++) {
    const interestPart = bal * rNom;
    const taxPart = bal * rTax;
    const actualPay = m === N ? bal + interestPart + taxPart : payment;
    const principalPart = Math.max(0, actualPay - interestPart - taxPart);
    bal = Math.max(0, bal - principalPart);

    totalInterest += interestPart;
    totalTax += taxPart;

    rawRows.push({
      month: m,
      payment: Math.round(actualPay),
      principalPart: Math.round(principalPart),
      interestPart: Math.round(interestPart),
      taxPart: Math.round(taxPart),
      remainingBalance: Math.round(bal),
    });
  }

  // Her aydan sonra kalan gelecek faiz+vergi toplamı (erken kapatma kazancı)
  let runningFutureCost = 0;
  const rows: AmortizationMonthRow[] = new Array(rawRows.length);
  for (let i = rawRows.length - 1; i >= 0; i--) {
    rows[i] = {
      ...rawRows[i],
      remainingFutureInterestAndTax: Math.round(runningFutureCost),
    };
    runningFutureCost += rawRows[i].interestPart + rawRows[i].taxPart;
  }

  const totalCostOverPrincipal = Math.round(totalInterest + totalTax);
  const earlyWindow = Math.min(6, N);
  const earlyRows = rows.slice(0, earlyWindow);
  const earlyPaymentsSum = earlyRows.reduce((s, x) => s + x.payment, 0);
  const earlyCostSum = earlyRows.reduce((s, x) => s + x.interestPart + x.taxPart, 0);
  const earlyInterestSharePct =
    earlyPaymentsSum > 0 ? Math.round((earlyCostSum / earlyPaymentsSum) * 100) : 0;

  // Toplam faiz+verginin en az %50'sini kurtarmaya izin veren son ay
  let bestEarlyCloseMonth = 1;
  if (totalCostOverPrincipal > 0) {
    for (const row of rows) {
      if (row.remainingFutureInterestAndTax >= totalCostOverPrincipal * 0.5) {
        bestEarlyCloseMonth = row.month;
      }
    }
  }

  return {
    monthlyPayment: Math.round(payment),
    effectiveMonthlyRatePct: effPct,
    annualCompoundRatePct,
    totalPaid: Math.round(P + totalInterest + totalTax),
    totalInterest: Math.round(totalInterest),
    totalTax: Math.round(totalTax),
    totalCostOverPrincipal,
    earlyInterestSharePct,
    bestEarlyCloseMonth,
    rows,
  };
}

/**
 * Peşin Ödeme (% İndirim) vs. Vade Farksız Taksit + Kalan Nakdi Değerlendirme (Paranın Zaman Değeri Arbitrajı)
 * + Kredi Kartı Asgari Ödeme Kıyaslaması.
 * Kaynak: TBB / Dr. Ferudun Kaya (Bölüm 8.1.4 & 8.1.8) + Lusardi & Tufano (3. Borç Okuryazarlığı Sorusu).
 */
export function calculateCheckoutArbitrage(
  price: number,
  installments: number,
  cashDiscountPct: number,
  monthlyLiquidYieldPct: number,
  ccMonthlyNominalRatePct = 4.5
): CheckoutArbitrageResult {
  const P = Math.max(1000, Number(price) || 1000);
  const N = Math.max(2, Math.min(24, Math.round(Number(installments) || 6)));
  const disc = Math.max(0, Math.min(50, Number(cashDiscountPct) || 0)) / 100;
  const r = Math.max(0, Math.min(15, Number(monthlyLiquidYieldPct) || 0)) / 100;
  const monthlyInstallment = P / N;

  // 1. Vade Farksız Taksit + Kalan Nakdi Aylık Likit Enstrümanda Tutma (ay sonu ekstre ödemesi)
  let cash = P;
  const monthlyBalances: CheckoutArbitrageResult['monthlyBalances'] = [];
  for (let m = 1; m <= N; m++) {
    const startingCash = cash;
    const yieldEarned = startingCash * r;
    cash = startingCash + yieldEarned - monthlyInstallment;
    monthlyBalances.push({
      month: m,
      startingCash: Math.round(startingCash),
      yieldEarned: Math.round(yieldEarned),
      installmentPaid: Math.round(monthlyInstallment),
      endingCash: Math.round(cash),
    });
  }
  const installmentNetGain = Math.round(cash);

  // 2. Peşin Ödeme + İndirim (indirimle cepte kalan nakit aynı N ay boyunca likit getiride büyür)
  const cashNetOutflow = Math.round(P * (1 - disc));
  const cashDiscountFutureValue = Math.round(P * disc * Math.pow(1 + r, N));
  const installmentAdvantageOverCash = installmentNetGain - cashDiscountFutureValue;

  // 3. Kesin Başabaş Peşin İndirim Oranı (Bugünkü Değer Anüite Formülü)
  const pvInstallments =
    r === 0 ? P : monthlyInstallment * ((1 - Math.pow(1 + r, -N)) / r);
  const breakEvenCashDiscountPct = Math.max(
    0,
    Math.round((1 - pvInstallments / P) * 1000) / 10
  );

  // 4. Kredi Kartı Asgari Ödeme Tuzağı (%20 asgari ödeme, ×1,30 TR vergili efektif faiz)
  const ccEff = calculateEffectiveMonthlyRate(ccMonthlyNominalRatePct, true) / 100;
  let ccBal = P;
  let ccTotalPaid = 0;
  let ccMonths = 0;
  const CC_MAX_MONTHS = 72;
  while (ccBal > 50 && ccMonths < CC_MAX_MONTHS) {
    ccMonths += 1;
    ccBal = ccBal * (1 + ccEff);
    const minPay = Math.min(ccBal, Math.max(ccBal * 0.2, 500));
    ccBal -= minPay;
    ccTotalPaid += minPay;
  }
  const ccMinCapped = ccBal > 50;
  if (ccMinCapped) {
    ccTotalPaid += ccBal;
  }

  return {
    price: Math.round(P),
    installments: N,
    monthlyInstallment: Math.round(monthlyInstallment),
    cashNetOutflow,
    cashDiscountFutureValue,
    installmentNetGain,
    installmentAdvantageOverCash,
    breakEvenCashDiscountPct,
    ccMinMonths: ccMonths,
    ccMinTotalPaid: Math.round(ccTotalPaid),
    ccMinTotalInterestAndTax: Math.max(0, Math.round(ccTotalPaid - P)),
    ccMinCapped,
    monthlyBalances,
  };
}

/**
 * Çığ (Avalanche — en yüksek efektif faiz) veya Kartopu (Snowball — en küçük bakiye)
 * yöntemine göre aylık bileşik borç kapanış simülasyonu (McAllister 2018 / Gal & McShane 2012).
 */
export function simulateDebtPayoff(
  debts: ActiveDebtItem[],
  extraMonthlyBudget: number,
  strategy: 'avalanche' | 'snowball'
): PayoffSimulationResult {
  const valid = debts
    .filter((d) => (Number(d.balance) || 0) > 0)
    .map((d) => ({
      id: d.id,
      name: d.name || 'Borç',
      balance: Math.max(0, Number(d.balance) || 0),
      minPayment: Math.max(100, Number(d.monthlyPayment) || 0),
      effMonthlyRate: calculateEffectiveMonthlyRate(d.monthlyNominalRate, true) / 100,
    }));

  if (valid.length === 0) {
    return { months: 0, totalInterestPaid: 0, totalPaid: 0, payoffOrder: [], cappedAtMax: false };
  }

  // Sıralama: Avalanche = en yüksek efektif faiz önce; Snowball = en küçük bakiye önce
  const ordered = [...valid].sort((a, b) => {
    if (strategy === 'avalanche') {
      if (b.effMonthlyRate !== a.effMonthlyRate) return b.effMonthlyRate - a.effMonthlyRate;
      return a.balance - b.balance;
    }
    if (a.balance !== b.balance) return a.balance - b.balance;
    return b.effMonthlyRate - a.effMonthlyRate;
  });

  const baseMonthlyPool =
    ordered.reduce((sum, d) => sum + d.minPayment, 0) + Math.max(0, Number(extraMonthlyBudget) || 0);

  const MAX_MONTHS = 180;
  let months = 0;
  let totalInterestPaid = 0;
  let totalPaid = 0;
  const payoffOrder: string[] = [];

  while (ordered.some((d) => d.balance > 0.5) && months < MAX_MONTHS) {
    months += 1;

    // 1. Aylık efektif faiz tahakkuku
    for (const d of ordered) {
      if (d.balance <= 0) continue;
      const interest = d.balance * d.effMonthlyRate;
      d.balance += interest;
      totalInterestPaid += interest;
    }

    // 2. Önce her aktif borcun asgari/sabit taksiti ödenir
    let remainingPool = baseMonthlyPool;
    for (const d of ordered) {
      if (d.balance <= 0 || remainingPool <= 0) continue;
      const pay = Math.min(d.balance, d.minPayment, remainingPool);
      d.balance -= pay;
      remainingPool -= pay;
      totalPaid += pay;
      if (d.balance <= 0.5) {
        d.balance = 0;
        if (!payoffOrder.includes(d.name)) payoffOrder.push(d.name);
      }
    }

    // 3. Kalan ekstra nakit (ve kapanan borçlardan devreden taksitler) öncelikli borca aktarılır
    for (const d of ordered) {
      if (d.balance <= 0 || remainingPool <= 0) continue;
      const extraPay = Math.min(d.balance, remainingPool);
      d.balance -= extraPay;
      remainingPool -= extraPay;
      totalPaid += extraPay;
      if (d.balance <= 0.5) {
        d.balance = 0;
        if (!payoffOrder.includes(d.name)) payoffOrder.push(d.name);
      }
    }
  }

  const cappedAtMax = ordered.some((d) => d.balance > 0.5);

  return {
    months,
    totalInterestPaid: Math.round(totalInterestPaid),
    totalPaid: Math.round(totalPaid),
    payoffOrder,
    cappedAtMax,
  };
}

export function detectDebtExpensesFromBudget(expenses: AcademyCashItem[]): AcademyCashItem[] {
  return expenses.filter((e) =>
    /kredi|borç|taksit|kmh|kartı|mortgage|konut kredisi|taşıt kredisi/i.test(e.name || '')
  );
}

function sanitizeActiveDebts(raw: unknown): ActiveDebtItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 15)
    .map((item: any, idx: number) => ({
      id: String(item?.id || `debt-${idx}`),
      name: String(item?.name || 'Kredi / Borç').slice(0, 80),
      balance: Math.max(0, Math.round(Number(item?.balance) || 0)),
      monthlyPayment: Math.max(0, Math.round(Number(item?.monthlyPayment) || 0)),
      monthlyNominalRate: Math.max(0, Math.min(25, Number(item?.monthlyNominalRate) || 0)),
      includedInWeek3Budget: Boolean(item?.includedInWeek3Budget),
      sourceExpenseId: item?.sourceExpenseId ? String(item.sourceExpenseId) : undefined,
    }))
    .filter((d) => d.balance > 0 || d.monthlyPayment > 0 || d.name.trim().length > 0);
}

export function loadSavedWeek4DebtProfile(
  userId?: string | null,
  userMeta?: Record<string, any> | null
): SavedWeek4DebtProfile | null {
  if (typeof window === 'undefined') return null;

  const normalize = (parsed: any): SavedWeek4DebtProfile | null => {
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.hasActiveDebt !== 'boolean' && !parsed.cardChoices) return null;
    const activeDebts = sanitizeActiveDebts(parsed.activeDebts);
    const hasActiveDebt = Boolean(parsed.hasActiveDebt);
    const rawStrategy = parsed.preferredPayoffStrategy;
    const preferredPayoffStrategy: PayoffStrategy =
      rawStrategy === 'avalanche' || rawStrategy === 'snowball' || rawStrategy === 'debt_free'
        ? rawStrategy
        : hasActiveDebt
        ? 'avalanche'
        : 'debt_free';

    return {
      version: 1,
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      upstreamFingerprint: String(parsed.upstreamFingerprint || ''),
      cardChoices:
        parsed.cardChoices && typeof parsed.cardChoices === 'object' ? parsed.cardChoices : {},
      xrayScore: Math.max(0, Math.min(100, Math.round(Number(parsed.xrayScore) || 0))),
      inflationRefPct: Math.max(5, Math.min(120, Math.round(Number(parsed.inflationRefPct) || 38))),
      hasActiveDebt,
      activeDebts,
      safeDebtCeilingPct: Math.max(
        10,
        Math.min(45, Math.round(Number(parsed.safeDebtCeilingPct) || 30))
      ),
      preferredPayoffStrategy,
      acceptedRedLines: Boolean(parsed.acceptedRedLines),
      visitedStations: Array.isArray(parsed.visitedStations)
        ? parsed.visitedStations
            .map((n: unknown) => Math.round(Number(n)))
            .filter((n: number) => n >= 1 && n <= 3)
        : undefined,
      completedStations: Array.isArray(parsed.completedStations)
        ? Array.from(
            new Set<number>(
              parsed.completedStations
                .map((n: unknown) => Math.round(Number(n)))
                .filter((n: number) => n >= 1 && n <= 3)
            )
          ).sort((a, b) => a - b)
        : undefined,
      isCompleted: Boolean(parsed.isCompleted),
    };
  };

  try {
    const raw = readScopedStorage(LESSON_4_DEBT_KEY, userId);
    if (raw) {
      const normalized = normalize(JSON.parse(raw));
      if (normalized) return normalized;
    }
  } catch {
    // ignore malformed storage
  }

  if (userMeta?.academy_lesson_4_debt_profile) {
    return normalize(userMeta.academy_lesson_4_debt_profile);
  }

  return null;
}

export function persistWeek4DebtProfile(
  profile: SavedWeek4DebtProfile,
  userId?: string | null
): void {
  if (typeof window === 'undefined') return;

  const cleanProfile: SavedWeek4DebtProfile = {
    ...profile,
    version: 1,
    updatedAt: new Date().toISOString(),
    activeDebts: sanitizeActiveDebts(profile.activeDebts),
    visitedStations: Array.isArray(profile.visitedStations)
      ? Array.from(new Set(profile.visitedStations.filter((n) => n >= 1 && n <= 3))).sort()
      : undefined,
    completedStations: Array.isArray(profile.completedStations)
      ? Array.from(new Set(profile.completedStations.filter((n) => n >= 1 && n <= 3))).sort()
      : undefined,
    preferredPayoffStrategy: profile.hasActiveDebt
      ? profile.preferredPayoffStrategy === 'debt_free'
        ? 'avalanche'
        : profile.preferredPayoffStrategy
      : 'debt_free',
  };

  try {
    writeScopedStorage(LESSON_4_DEBT_KEY, JSON.stringify(cleanProfile), userId);
    if (cleanProfile.isCompleted) {
      writeScopedStorage(LESSON_4_DONE_KEY, 'true', userId);
      writeScopedStorage(LESSON_4_ALT_DONE_KEY, 'true', userId);
    } else {
      removeScopedStorage(LESSON_4_DONE_KEY, userId);
      removeScopedStorage(LESSON_4_ALT_DONE_KEY, userId);
    }
  } catch (err) {
    console.warn('Week 4 localStorage save error:', err);
  }

  if (userId) {
    syncAcademyWeekToDb('1-4', cleanProfile, cleanProfile.isCompleted, userId);
  }

  notifyAcademyProfileUpdated('week4');
}

/**
 * Hafta 4–12 arasındaki tüm haftaların tekil doğruluk kaynağı (Single Source of Truth).
 * Hafta 1–3 gelir/gider verisi ile Hafta 4+ canlı borç profilini birleştirir,
 * çift sayımı engeller ve upstream değişikliklerini (drift) otomatik yakalar.
 */
export function computeEffectiveFinancialProfile(
  userId?: string | null,
  userMeta?: Record<string, any> | null
): EffectiveFinancialProfile {
  const upstream = loadUpstreamBudgetSnapshot(userId, userMeta);
  const savedW3 = loadSavedWeek3Budget(userId, userMeta);
  const savedW4 = loadSavedWeek4DebtProfile(userId, userMeta);

  // En güncel gelir/gider kaynağı
  const useW3 = Boolean(savedW3 && Array.isArray(savedW3.incomes) && savedW3.incomes.length > 0);
  const activeIncomes = useW3 ? savedW3!.incomes : upstream.incomes;
  const activeExpenses = useW3 ? savedW3!.expenses : upstream.expenses;
  const currentFingerprint = buildBudgetFingerprint(activeIncomes, activeExpenses);
  const source: 'week3' | 'week2' | 'week1' | 'default' = useW3 ? 'week3' : upstream.source;

  const totalIncome = activeIncomes.reduce((s, i) => s + Math.max(0, Number(i.amount) || 0), 0);

  let baseMandatoryFloor = 0;
  let targetInvestMonthly = 0;
  let targetWantsAmount = 0;

  if (useW3 && savedW3) {
    baseMandatoryFloor = Math.max(0, Number(savedW3.mandatoryFloorAmount) || 0);
    targetInvestMonthly = Math.max(0, Number(savedW3.targetInvestMonthly) || 0);
    targetWantsAmount = Math.max(0, Number(savedW3.targetWantsAmount) || 0);
  } else {
    for (const exp of activeExpenses) {
      if (detectDefaultBucket(exp.name) === 'needs') {
        baseMandatoryFloor += Math.max(0, Number(exp.amount) || 0);
      } else {
        targetWantsAmount += Math.max(0, Number(exp.amount) || 0);
      }
    }
    targetInvestMonthly = Math.max(0, totalIncome - baseMandatoryFloor - targetWantsAmount);
  }

  const detectedBudgetDebtExpenses = detectDebtExpensesFromBudget(activeExpenses);

  const hasActiveDebt = savedW4 ? savedW4.hasActiveDebt : detectedBudgetDebtExpenses.length > 0;
  const activeDebts: ActiveDebtItem[] = savedW4
    ? savedW4.hasActiveDebt
      ? savedW4.activeDebts
      : []
    : detectedBudgetDebtExpenses.map((exp, idx) => ({
        id: `auto-debt-${idx}`,
        name: exp.name,
        balance: Math.round(exp.amount * 12),
        monthlyPayment: exp.amount,
        monthlyNominalRate: 4.25,
        includedInWeek3Budget: true,
        sourceExpenseId: exp.id,
      }));

  // Çift sayım koruması: sadece Hafta 3 bütçesinde OLMAYAN yeni borç taksitleri zorunlu tabana eklenir
  const extraMonthlyDebtNotInBudget = activeDebts
    .filter((d) => !d.includedInWeek3Budget)
    .reduce((s, d) => s + Math.max(0, Number(d.monthlyPayment) || 0), 0);

  const totalMonthlyDebtBurden = activeDebts.reduce(
    (s, d) => s + Math.max(0, Number(d.monthlyPayment) || 0),
    0
  );
  const totalDebtBalance = activeDebts.reduce(
    (s, d) => s + Math.max(0, Number(d.balance) || 0),
    0
  );

  const effectiveMandatoryFloor = baseMandatoryFloor + extraMonthlyDebtNotInBudget;
  const effectiveInvestCapacity = Math.max(0, targetInvestMonthly - extraMonthlyDebtNotInBudget);
  const debtToIncomePct =
    totalIncome > 0 ? Math.round((totalMonthlyDebtBurden / totalIncome) * 100) : 0;

  const hasHighInterestDebt =
    hasActiveDebt &&
    activeDebts.some(
      (d) =>
        d.balance > 0 &&
        calculateEffectiveMonthlyRate(d.monthlyNominalRate, true) >= 3.0
    );

  const safeDebtCeilingPct = savedW4?.safeDebtCeilingPct ?? 30;
  const safeDebtCeilingAmount = Math.round((totalIncome * safeDebtCeilingPct) / 100);
  const preferredPayoffStrategy: PayoffStrategy = savedW4
    ? savedW4.preferredPayoffStrategy
    : hasActiveDebt
    ? 'avalanche'
    : 'debt_free';

  const hasUpstreamDrift = Boolean(
    savedW4 &&
      savedW4.upstreamFingerprint &&
      savedW4.upstreamFingerprint !== currentFingerprint
  );

  const hasRentExpense = activeExpenses.some((e) =>
    /kira|barınma|konut|yurt|aidat/i.test(e.name || '')
  );
  const hasVehicleExpense = activeExpenses.some((e) =>
    /araç|araba|yakıt|benzin|akaryakıt|ulaşım|otomobil|kasko|taşıt/i.test(e.name || '')
  );

  return {
    source,
    totalIncome,
    baseMandatoryFloor,
    extraMonthlyDebtNotInBudget,
    effectiveMandatoryFloor,
    targetInvestMonthly,
    targetWantsAmount,
    effectiveInvestCapacity,
    hasActiveDebt,
    activeDebts,
    totalMonthlyDebtBurden,
    totalDebtBalance,
    debtToIncomePct,
    hasHighInterestDebt,
    safeDebtCeilingPct,
    safeDebtCeilingAmount,
    preferredPayoffStrategy,
    upstreamFingerprint: currentFingerprint,
    hasUpstreamDrift,
    detectedBudgetDebtExpenses,
    hasRentExpense,
    hasVehicleExpense,
    activeExpenses,
    debtProfile: savedW4,
  };
}

export const EMERGENCY_PARK_OPTIONS: Array<{
  id: EmergencyParkType;
  title: string;
  shortNote: string;
  monthlyRate: number;
  breakPenalty: boolean;
  waitDays: number;
  dropPct: number;
  recommended?: boolean;
}> = [
  {
    id: 'vadesiz',
    title: 'Vadesiz Hesap',
    shortNote: '7/24 anında · %0 getiri',
    monthlyRate: 0,
    breakPenalty: false,
    waitDays: 0,
    dropPct: 0,
  },
  {
    id: 'vadeli',
    title: '32 Günlük Vadeli Hesap',
    shortNote: 'Erken bozunca faiz yanar',
    monthlyRate: 0.032,
    breakPenalty: true,
    waitDays: 0,
    dropPct: 0,
  },
  {
    id: 'ppf',
    title: 'Günlük Kazandıran Fon',
    shortNote: 'Aynı gün çekilir · Faiz yanmaz',
    monthlyRate: 0.034,
    breakPenalty: false,
    waitDays: 0,
    dropPct: 0,
    recommended: true,
  },
  {
    id: 'hisse',
    title: 'Altın / Hisse Fonu',
    shortNote: '2–3 iş günü bekleme · Düşüş riski',
    monthlyRate: 0.038,
    breakPenalty: false,
    waitDays: 2,
    dropPct: 0.25,
  },
];

export function getRecommendedEmergencyMonths(params: {
  role: EmergencyProfileRole;
  regularIncome: boolean;
  singleEarner: boolean;
  highDependents: boolean;
}): number {
  let m = 3;
  if (params.role === 'business') m += 2;
  else if (params.role === 'employee') m += 1;
  if (!params.regularIncome) m += 2;
  if (params.singleEarner) m += 1;
  if (params.highDependents) m += 1;
  return Math.min(9, Math.max(3, m));
}

/**
 * "Eğer" Kişiye Özel Kriz Motoru:
 * Kullanıcının 1. adımda seçtiği yaşam profili + Hafta 1–3'teki gerçek gider kalemleri (kira/araç/tutar)
 * esas alınarak o kişi için gerçekçi kriz senaryolarını üretir.
 */
export function buildPersonalizedCrisisScenarios(params: {
  role: EmergencyProfileRole;
  regularIncome: boolean;
  monthlyMandatoryExpense: number;
  hasRentExpense: boolean;
  hasVehicleExpense: boolean;
}): { badge: string; scenarios: PersonalizedCrisisScenario[] } {
  const n = Math.max(5000, Math.round(Number(params.monthlyMandatoryExpense) || 20000));
  const roundK = (v: number) => Math.max(5000, Math.round(v / 1000) * 1000);

  if (params.role === 'student' || n <= 12000) {
    return {
      badge: 'Profiline Özel: Öğrenci / Yeni Başlayan',
      scenarios: [
        {
          id: 'stu-tech',
          title: 'Cuma Akşamı Bilgisayar / Telefon Arızası',
          subtitle:
            'Ders veya iş için kullandığın cihaz bozuldu, hafta sonu anında yenilemen gerekiyor.',
          cost: roundK(Math.max(15000, n * 1.4)),
          evening: true,
          midBreak: true,
          marketDrop: false,
        },
        {
          id: 'stu-income',
          title: 'Burs / Yarı Zamanlı Gelirde 2 Ay Kesinti',
          subtitle: '2 ay boyunca gelir gelmiyor; temel yaşam giderlerin devam ediyor.',
          cost: roundK(n * 2),
          evening: false,
          midBreak: false,
          marketDrop: true,
        },
        {
          id: 'stu-move',
          title: params.hasRentExpense
            ? '28. Günde Ev / Yurt Depozito & Taşınma'
            : '28. Günde Ani Sağlık / Diş Masrafı',
          subtitle: 'Vade bitimine günler kala beklenmedik tek seferlik ödeme çıktı.',
          cost: roundK(n * 1.6),
          evening: false,
          midBreak: true,
          marketDrop: false,
        },
      ],
    };
  }

  if (params.role === 'business' || !params.regularIncome) {
    return {
      badge: 'Profiline Özel: Serbest Çalışan / İş Sahibi',
      scenarios: [
        {
          id: 'biz-delay',
          title: '28. Günde Büyük Müşteri Ödemesi Gecikti',
          subtitle: 'Tahsilat 2 ay ertelendi ama kira, fatura ve temel giderlerin gününde ödenmeli.',
          cost: roundK(n * 2.2),
          evening: false,
          midBreak: true,
          marketDrop: false,
        },
        {
          id: 'biz-slow',
          title: '3 Ay Sektörel Durgunluk + Piyasa -%25',
          subtitle: 'İşler 3 ay durgunlaştı, aynı dönemde borsa ve altın da %25 geriledi.',
          cost: roundK(n * 3.2),
          evening: false,
          midBreak: false,
          marketDrop: true,
        },
        {
          id: 'biz-equip',
          title: 'Cuma 19:00 Acil İş Ekipmanı / Vergi Ödemesi',
          subtitle: 'İşini aksatmamak için hafta sonu acil nakit çıkışı gerekti.',
          cost: roundK(n * 1.5),
          evening: true,
          midBreak: true,
          marketDrop: false,
        },
      ],
    };
  }

  const tags = [
    params.hasVehicleExpense ? 'Araçlı' : null,
    params.hasRentExpense ? 'Kiracı' : null,
  ].filter(Boolean);

  return {
    badge: `Profiline Özel: Maaşlı Çalışan${tags.length ? ' · ' + tags.join(' · ') : ''}`,
    scenarios: [
      {
        id: 'emp-car',
        title: params.hasVehicleExpense
          ? '28. Günde Büyük Araç / Motor Arızası'
          : '28. Günde Ev / Kombi / Sağlık Masrafı',
        subtitle: 'Vade dolmasına 4 gün kala beklenmedik tek seferlik fatura çıktı.',
        cost: roundK(n * 1.8),
        evening: false,
        midBreak: true,
        marketDrop: false,
      },
      {
        id: 'emp-job',
        title: 'İşten Çıkış & 3 Ay İş Arama + Piyasa -%25',
        subtitle: 'Maaş 3 ay kesildi ve aynı dönemde piyasa %25 düştü.',
        cost: roundK(n * 3),
        evening: false,
        midBreak: false,
        marketDrop: true,
      },
      {
        id: 'emp-rent',
        title: params.hasRentExpense
          ? 'Cuma 19:00 Evden Çıkış / Depozito + Sağlık'
          : 'Cuma 19:00 Acil Sağlık / Aile Desteği',
        subtitle: 'Hafta sonu girerken acil nakit ödeme gerekti.',
        cost: roundK(n * 1.5),
        evening: true,
        midBreak: true,
        marketDrop: false,
      },
    ],
  };
}

export function simulateEmergencyTimeline(params: {
  crisis: PersonalizedCrisisScenario;
  targetAmount: number;
  monthlySaveCapacity: number;
  monthlyToFund: number;
  startCash: number;
  parkType: EmergencyParkType;
  shockMonth?: number;
}): EmergencyTimelineResult {
  const park =
    EMERGENCY_PARK_OPTIONS.find((p) => p.id === params.parkType) || EMERGENCY_PARK_OPTIONS[2];
  const shockMonth = params.shockMonth ?? 8;
  const ccR = 0.045 * TR_DEBT_TAX_MULTIPLIER;
  const invR = 0.036;

  let fund = Math.max(0, Number(params.startCash) || 0);
  let inv = 0;
  let debt = 0;
  let preCrisisFund = 0;
  let preCrisisInv = 0;
  let usedFromInv = 0;
  let burnedInterest = 0;
  let marketDropLossOnFund = 0;
  let crisisDebtAdded = 0;

  const history: EmergencyTimelineMonthRow[] = [];

  for (let m = 1; m <= 24; m++) {
    if (debt > 0) debt *= 1 + ccR;
    const fYield = fund * park.monthlyRate;
    fund += fYield;
    inv *= 1 + invR;

    let avail = Math.max(0, Number(params.monthlySaveCapacity) || 0);
    if (debt > 0) {
      const pd = Math.min(debt, avail);
      debt -= pd;
      avail -= pd;
    }

    if (fund < params.targetAmount) {
      const toF = Math.min(
        params.targetAmount - fund,
        Math.min(Math.max(0, params.monthlyToFund), avail)
      );
      fund += toF;
      inv += Math.max(0, avail - toF);
    } else {
      inv += avail;
    }

    if (m === shockMonth) {
      if (params.crisis.marketDrop) {
        inv *= 0.75;
        if (park.dropPct > 0) {
          marketDropLossOnFund = Math.round(fund * park.dropPct);
          fund -= marketDropLossOnFund;
        }
      }
      if (park.breakPenalty && params.crisis.midBreak && fYield > 0) {
        burnedInterest = Math.round(fYield);
        fund -= burnedInterest;
      }

      preCrisisFund = Math.round(fund);
      preCrisisInv = Math.round(inv);

      let req = params.crisis.cost;
      const fromF = Math.min(fund, req);
      fund -= fromF;
      req -= fromF;

      if (req > 0 && inv > 0) {
        usedFromInv = Math.round(Math.min(inv, req));
        inv -= usedFromInv;
        req -= usedFromInv;
      }
      if (req > 0) {
        crisisDebtAdded = Math.round(req);
        debt += crisisDebtAdded;
      }
    }

    if (m === shockMonth + 3 && params.crisis.marketDrop) {
      inv *= 1.25;
    }

    history.push({
      month: m,
      fund: Math.round(fund),
      investment: Math.round(inv),
      debt: Math.round(debt),
    });
  }

  return {
    crisis: params.crisis,
    targetAmount: Math.round(params.targetAmount),
    preCrisisFund,
    preCrisisInv,
    usedFromInv,
    burnedInterest,
    marketDropLossOnFund,
    crisisDebtAdded,
    history,
  };
}

export function loadSavedWeek5EmergencyPlan(
  userId?: string | null,
  userMeta?: Record<string, any> | null
): SavedWeek5EmergencyPlan | null {
  if (typeof window === 'undefined') return null;

  const normalize = (parsed: any): SavedWeek5EmergencyPlan | null => {
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.targetMonths !== 'number' && !parsed.role) return null;
    const role: EmergencyProfileRole =
      parsed.role === 'student' || parsed.role === 'business' || parsed.role === 'employee'
        ? parsed.role
        : 'employee';
    const selectedPark: EmergencyParkType =
      parsed.selectedPark === 'vadesiz' ||
      parsed.selectedPark === 'vadeli' ||
      parsed.selectedPark === 'ppf' ||
      parsed.selectedPark === 'hisse'
        ? parsed.selectedPark
        : 'ppf';

    return {
      version: 1,
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
      upstreamFingerprint: String(parsed.upstreamFingerprint || ''),
      role,
      regularIncome: parsed.regularIncome !== false,
      singleEarner: Boolean(parsed.singleEarner),
      highDependents: Boolean(parsed.highDependents),
      targetMonths: Math.max(2, Math.min(12, Math.round(Number(parsed.targetMonths) || 5))),
      targetAmount: Math.max(0, Math.round(Number(parsed.targetAmount) || 0)),
      monthlyContribution: Math.max(0, Math.round(Number(parsed.monthlyContribution) || 0)),
      currentEmergencyCash: Math.max(0, Math.round(Number(parsed.currentEmergencyCash) || 0)),
      selectedPark,
      visitedSteps: Array.isArray(parsed.visitedSteps)
        ? parsed.visitedSteps
            .map((n: unknown) => Math.round(Number(n)))
            .filter((n: number) => n >= 1 && n <= 3)
        : [1],
      isCompleted: Boolean(parsed.isCompleted),
    };
  };

  try {
    const raw = readScopedStorage(LESSON_5_EMERGENCY_KEY, userId);
    if (raw) {
      const normalized = normalize(JSON.parse(raw));
      if (normalized) return normalized;
    }
  } catch {
    // ignore malformed storage
  }

  if (userMeta?.academy_lesson_5_emergency_plan) {
    return normalize(userMeta.academy_lesson_5_emergency_plan);
  }

  return null;
}

export function persistWeek5EmergencyPlan(
  plan: SavedWeek5EmergencyPlan,
  userId?: string | null
): void {
  if (typeof window === 'undefined') return;

  const cleanPlan: SavedWeek5EmergencyPlan = {
    ...plan,
    version: 1,
    updatedAt: new Date().toISOString(),
    visitedSteps: Array.from(new Set((plan.visitedSteps || [1]).filter((n) => n >= 1 && n <= 3))).sort(),
  };

  try {
    writeScopedStorage(LESSON_5_EMERGENCY_KEY, JSON.stringify(cleanPlan), userId);
    if (cleanPlan.isCompleted) {
      writeScopedStorage(LESSON_5_DONE_KEY, 'true', userId);
      writeScopedStorage(LESSON_5_ALT_DONE_KEY, 'true', userId);
    } else {
      removeScopedStorage(LESSON_5_DONE_KEY, userId);
      removeScopedStorage(LESSON_5_ALT_DONE_KEY, userId);
    }
  } catch (err) {
    console.warn('Week 5 localStorage save error:', err);
  }

  if (userId) {
    syncAcademyWeekToDb('1-5', cleanPlan, cleanPlan.isCompleted, userId);
  }

  notifyAcademyProfileUpdated('week5');
}

// =========================================================================
// SUPABASE POSTGRES VERİTABANI SENKRONİZASYON MOTORU (user_academy_state)
// JWT/user_metadata şişmesini bitirir, tüm haftaları (1-12+) ve gelecek üniteleri
// RLS korumalı JSONB tablosunda atomik RPC ile saklar ve cihazlar arası eşitler.
// =========================================================================

let academyDbUnavailable = false;
const hydratedAcademyUsers = new Set<string>();
const inflightAcademyHydrations = new Map<string, Promise<boolean>>();

function isMissingDbRelationError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || '');
  const status = Number(err.status || 0);
  return (
    code === '42P01' ||
    code === '42883' ||
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    status === 404 ||
    /does not exist|could not find the (table|function)/i.test(msg)
  );
}

function parseIsoMs(value: unknown): number {
  if (typeof value !== 'string' || !value) return 0;
  const ts = Date.parse(value);
  return Number.isFinite(ts) ? ts : 0;
}

export const DEFAULT_GROUP_INFLATION_RATES: Record<InflationExpenseGroupId, number> = {
  housing: 55,
  food: 42,
  transport: 34,
  social: 38,
};

export function classifyExpenseToInflationGroup(name: string): InflationExpenseGroupId {
  const lower = (name || '').toLowerCase();
  if (/kira|barınma|konut|yurt|aidat|mortgage|ev taksiti|emlak/i.test(lower)) {
    return 'housing';
  }
  if (/market|mutfak|gıda|pazar|bakkal|manav|yemek|kahve|restoran|kafe/i.test(lower)) {
    return 'food';
  }
  if (
    /ulaşım|araç|araba|yakıt|benzin|akaryakıt|otobüs|metro|fatura|elektrik|su|doğalgaz|gaz|internet|telefon|kasko|sigorta|sağlık|eğitim|okul/i.test(
      lower
    )
  ) {
    return 'transport';
  }
  return 'social';
}

/**
 * Hafta 1–3 gider kalemlerini 4 sade enflasyon grubuna otomatik eşler.
 * Az kalemli (ör. 1–2 giderli) kullanıcılarda boş gruplar 0 ₺ (%0 ağırlık) olarak kalır ve
 * aktif gruplar otomatik %100'e oranlanır.
 */
export function buildPersonalInflationGroups(
  expenses: AcademyCashItem[],
  ratesOverride?: Partial<Record<InflationExpenseGroupId, number>> | null
): InflationExpenseGroup[] {
  const totals: Record<InflationExpenseGroupId, number> = {
    housing: 0,
    food: 0,
    transport: 0,
    social: 0,
  };

  for (const exp of expenses || []) {
    const amt = Math.max(0, Number(exp?.amount) || 0);
    if (amt <= 0) continue;
    const grp = classifyExpenseToInflationGroup(exp.name);
    totals[grp] += amt;
  }

  // Tüm giderler sıfırsa güvenli varsayılan dağılım
  const grandTotal = totals.housing + totals.food + totals.transport + totals.social;
  if (grandTotal <= 0) {
    totals.housing = 12000;
    totals.food = 6000;
    totals.transport = 4500;
    totals.social = 3500;
  }

  const rates: Record<InflationExpenseGroupId, number> = {
    housing: Math.max(5, Math.min(120, Math.round(Number(ratesOverride?.housing ?? DEFAULT_GROUP_INFLATION_RATES.housing)))),
    food: Math.max(5, Math.min(120, Math.round(Number(ratesOverride?.food ?? DEFAULT_GROUP_INFLATION_RATES.food)))),
    transport: Math.max(5, Math.min(120, Math.round(Number(ratesOverride?.transport ?? DEFAULT_GROUP_INFLATION_RATES.transport)))),
    social: Math.max(5, Math.min(120, Math.round(Number(ratesOverride?.social ?? DEFAULT_GROUP_INFLATION_RATES.social)))),
  };

  return [
    { id: 'housing', name: 'Barınma / Kira & Aidat', amount: Math.round(totals.housing), inflationPct: rates.housing },
    { id: 'food', name: 'Gıda & Market', amount: Math.round(totals.food), inflationPct: rates.food },
    { id: 'transport', name: 'Ulaşım & Faturalar', amount: Math.round(totals.transport), inflationPct: rates.transport },
    { id: 'social', name: 'Sosyal Yaşam & Diğer', amount: Math.round(totals.social), inflationPct: rates.social },
  ];
}

export function calculatePersonalInflation(groups: InflationExpenseGroup[]): {
  totalExpense: number;
  personalInflationPct: number;
  activeGroupCount: number;
} {
  const active = groups.filter((g) => g.amount > 0);
  const totalExpense = active.reduce((s, g) => s + g.amount, 0);
  if (totalExpense <= 0) {
    return { totalExpense: 0, personalInflationPct: 38, activeGroupCount: 0 };
  }
  const weighted = active.reduce((s, g) => s + (g.amount / totalExpense) * g.inflationPct, 0);
  return {
    totalExpense: Math.round(totalExpense),
    personalInflationPct: Math.round(weighted * 10) / 10,
    activeGroupCount: active.length,
  };
}

export function getDisinflationPath(baseInflationPct: number, years: number): number[] {
  const drops = [0, 10, 18, 24, 28];
  const n = Math.max(1, Math.min(5, Math.round(years)));
  return Array.from({ length: n }, (_, i) =>
    Math.max(12, Math.round(baseInflationPct - (drops[i] ?? 28)))
  );
}

/**
 * Kesin Fisher Denklemi + Ayarlanabilir Vergi (Stopaj) + Dezenflasyon Simülasyonu
 * Kaynak: Bolatoğlu (2006), TCMB Herkes İçin Ekonomi, ABD SEC, Lusardi & Mitchell (2014).
 */
export function simulateInflationOutcome(params: {
  principal: number;
  monthlyExpenseBasis: number;
  personalInflationPct: number;
  grossReturnPct: number;
  taxPct: number;
  taxable: boolean;
  years: number;
  isDisinflation: boolean;
}): InflationSimulationResult {
  const P = Math.max(1000, Math.round(Number(params.principal) || 100000));
  const monthlyBasis = Math.max(5000, Math.round(Number(params.monthlyExpenseBasis) || 20000));
  const inf = Math.max(5, Math.min(120, Number(params.personalInflationPct) || 40));
  const gross = Math.max(0, Math.min(120, Number(params.grossReturnPct) || 0));
  const effTax = params.taxable ? Math.max(0, Math.min(40, Number(params.taxPct) || 0)) / 100 : 0;
  const years = Math.max(1, Math.min(5, Math.round(Number(params.years) || 1)));

  const netAnnual = (gross / 100) * (1 - effTax);
  const netAnnualPct = Math.round(netAnnual * 1000) / 10;
  const nominalEnd = P * Math.pow(1 + netAnnual, years);

  const inflationPath = params.isDisinflation
    ? getDisinflationPath(inf, years)
    : Array.from({ length: years }, () => inf);

  let cumInflationFactor = 1;
  for (const p of inflationPath) {
    cumInflationFactor *= 1 + p / 100;
  }

  const realEnd = nominalEnd / cumInflationFactor;
  const realDiff = realEnd - P;
  const realPct = Math.round(((realEnd / P) - 1) * 1000) / 10;
  const breakevenGrossPct =
    params.taxable && effTax < 1 ? Math.round((inf / (1 - effTax)) * 10) / 10 : inf;

  return {
    principal: P,
    nominalEnd: Math.round(nominalEnd),
    realEnd: Math.round(realEnd),
    realDiff: Math.round(realDiff),
    realPct,
    netAnnualPct,
    cumInflationFactor,
    inflationPath,
    breakevenGrossPct,
    startMonthsCovered: Math.round((P / monthlyBasis) * 10) / 10,
    endMonthsCovered: Math.round((realEnd / monthlyBasis) * 10) / 10,
  };
}

export function loadSavedWeek6InflationPlan(
  userId?: string | null
): SavedWeek6InflationPlan | null {
  const raw = loadGenericAcademyWeekState<any>(LESSON_6_INFLATION_KEY, userId);
  if (!raw || typeof raw !== 'object') return null;
  if (typeof raw.personalInflationPct !== 'number' && !raw.groupInflationRates) return null;

  const rates = raw.groupInflationRates || {};
  const selectedScenario: InflationScenarioId =
    raw.selectedScenario === 'cash' ||
    raw.selectedScenario === 'tax_trap' ||
    raw.selectedScenario === 'dezenf' ||
    raw.selectedScenario === 'beat'
      ? raw.selectedScenario
      : 'tax_trap';

  return {
    version: 1,
    updatedAt: String(raw.updatedAt || new Date().toISOString()),
    upstreamFingerprint: String(raw.upstreamFingerprint || ''),
    groupInflationRates: {
      housing: Math.max(5, Math.min(120, Math.round(Number(rates.housing ?? DEFAULT_GROUP_INFLATION_RATES.housing)))),
      food: Math.max(5, Math.min(120, Math.round(Number(rates.food ?? DEFAULT_GROUP_INFLATION_RATES.food)))),
      transport: Math.max(5, Math.min(120, Math.round(Number(rates.transport ?? DEFAULT_GROUP_INFLATION_RATES.transport)))),
      social: Math.max(5, Math.min(120, Math.round(Number(rates.social ?? DEFAULT_GROUP_INFLATION_RATES.social)))),
    },
    personalInflationPct: Math.max(5, Math.min(120, Math.round(Number(raw.personalInflationPct || 40) * 10) / 10)),
    taxPct: Math.max(0, Math.min(30, Math.round(Number(raw.taxPct ?? 15)))),
    selectedScenario,
    grossReturnPct: Math.max(0, Math.min(85, Math.round(Number(raw.grossReturnPct ?? 46)))),
    years: Math.max(1, Math.min(5, Math.round(Number(raw.years ?? 1)))),
    useRoundSample: Boolean(raw.useRoundSample),
    visitedCurtains: Array.isArray(raw.visitedCurtains)
      ? raw.visitedCurtains.map((n: unknown) => Math.round(Number(n))).filter((n: number) => n === 1 || n === 2)
      : [1],
    isCompleted: Boolean(raw.isCompleted),
  };
}

export function persistWeek6InflationPlan(
  plan: SavedWeek6InflationPlan,
  userId?: string | null
): void {
  const cleanPlan: SavedWeek6InflationPlan = {
    ...plan,
    version: 1,
    updatedAt: new Date().toISOString(),
    visitedCurtains: Array.from(
      new Set((plan.visitedCurtains || [1]).filter((n) => n === 1 || n === 2))
    ).sort(),
  };
  persistAcademyWeekState('1-6', LESSON_6_INFLATION_KEY, cleanPlan, cleanPlan.isCompleted, userId);
}

export function buildLivingProfileSnapshot(userId?: string | null): Record<string, any> {
  const eff = computeEffectiveFinancialProfile(userId);
  const w5 = loadSavedWeek5EmergencyPlan(userId);
  const w6 = loadSavedWeek6InflationPlan(userId);
  return {
    updatedAt: new Date().toISOString(),
    source: eff.source,
    totalIncome: eff.totalIncome,
    effectiveMandatoryFloor: eff.effectiveMandatoryFloor,
    effectiveInvestCapacity: eff.effectiveInvestCapacity,
    hasActiveDebt: eff.hasActiveDebt,
    hasHighInterestDebt: eff.hasHighInterestDebt,
    totalDebtBalance: eff.totalDebtBalance,
    totalMonthlyDebtBurden: eff.totalMonthlyDebtBurden,
    debtToIncomePct: eff.debtToIncomePct,
    preferredPayoffStrategy: eff.preferredPayoffStrategy,
    hasRentExpense: eff.hasRentExpense,
    hasVehicleExpense: eff.hasVehicleExpense,
    emergencyRole: w5?.role ?? null,
    emergencyTargetMonths: w5?.targetMonths ?? null,
    emergencyTargetAmount: w5?.targetAmount ?? null,
    emergencySelectedPark: w5?.selectedPark ?? null,
    personalInflationPct: w6?.personalInflationPct ?? null,
    upstreamFingerprint: eff.upstreamFingerprint,
  };
}

export function syncAcademyWeekToDb(
  topicId: string,
  payload: Record<string, any>,
  isCompleted: boolean,
  userId?: string | null
): void {
  if (typeof window === 'undefined' || !userId || academyDbUnavailable) return;

  try {
    const livingProfile = buildLivingProfileSnapshot(userId);
    void (async () => {
      try {
        const { error } = await supabase.rpc('upsert_academy_week_state', {
          p_topic_id: topicId,
          p_payload: payload,
          p_is_completed: Boolean(isCompleted),
          p_living_profile: livingProfile,
        });
        if (error && isMissingDbRelationError(error)) {
          academyDbUnavailable = true;
        }
      } catch {
        // Ağ hatasında localStorage güvende kalır
      }
    })();
  } catch {
    // ignore
  }
}

/**
 * Hafta 6–12 ve gelecek üniteler için genel amaçlı kalıcı kayıt fonksiyonu.
 * Hem kullanıcıya özel localStorage'a hem atomik Postgres RPC'sine yazar.
 */
export function persistAcademyWeekState<T extends Record<string, any>>(
  topicId: string,
  storageKey: string,
  payload: T,
  isCompleted: boolean,
  userId?: string | null
): void {
  if (typeof window === 'undefined') return;

  const cleanPayload = {
    ...payload,
    updatedAt: new Date().toISOString(),
    isCompleted: Boolean(isCompleted),
  };

  try {
    writeScopedStorage(storageKey, JSON.stringify(cleanPayload), userId);
    const weekNum = Number(topicId.split('-')[1] || 0);
    const idSlug = topicId.replace('-', '_');
    if (weekNum > 0) {
      if (isCompleted) {
        writeScopedStorage(`finai_lesson_${weekNum}_completed`, 'true', userId);
        writeScopedStorage(`finai_academy_${idSlug}_completed`, 'true', userId);
      } else {
        removeScopedStorage(`finai_lesson_${weekNum}_completed`, userId);
        removeScopedStorage(`finai_academy_${idSlug}_completed`, userId);
      }
    }
  } catch (err) {
    console.warn(`Academy ${topicId} localStorage save error:`, err);
  }

  if (userId) {
    syncAcademyWeekToDb(topicId, cleanPayload, isCompleted, userId);
  }

  notifyAcademyProfileUpdated(topicId);
}

export function loadGenericAcademyWeekState<T>(
  storageKey: string,
  userId?: string | null
): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = readScopedStorage(storageKey, userId);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function syncLesson1ToSupabase(
  incomes: AcademyCashItem[],
  expenses: AcademyCashItem[],
  isCompleted: boolean,
  userId?: string | null
): void {
  notifyAcademyProfileUpdated('week1');
  if (!userId) return;
  try {
    const compactIncomes = incomes.slice(0, 25).map((i) => ({
      id: i.id,
      name: i.name.slice(0, 80),
      amount: Math.max(0, Math.round(Number(i.amount) || 0)),
    }));
    const compactExpenses = expenses.slice(0, 40).map((e) => ({
      id: e.id,
      name: e.name.slice(0, 80),
      amount: Math.max(0, Math.round(Number(e.amount) || 0)),
    }));
    syncAcademyWeekToDb(
      '1-1',
      {
        version: 1,
        updatedAt: new Date().toISOString(),
        incomes: compactIncomes,
        expenses: compactExpenses,
        isCompleted: Boolean(isCompleted),
      },
      isCompleted,
      userId
    );
  } catch {
    // ignore
  }
}

export function syncLesson2ToSupabase(
  items: Array<Record<string, any>>,
  isCompleted: boolean,
  userId?: string | null,
  incomesOverride?: AcademyCashItem[] | null
): void {
  notifyAcademyProfileUpdated('week2');
  if (!userId) return;
  try {
    const compactItems = items.slice(0, 40).map((it, idx) => ({
      id: String(it?.id || `w2-${idx}`),
      name: String(it?.name || 'Harcama Kalemi').slice(0, 80),
      originalAmount: Math.max(0, Math.round(Number(it?.originalAmount) || 0)),
      currentAmount: Math.max(
        0,
        Math.round(Number(it?.currentAmount ?? it?.originalAmount ?? 0) || 0)
      ),
      status: it?.status === 'settled' ? 'settled' : 'pending',
      turns: Math.max(0, Math.round(Number(it?.turns) || 0)),
    }));

    let incomesToSync: AcademyCashItem[] | undefined;
    if (Array.isArray(incomesOverride) && incomesOverride.length > 0) {
      incomesToSync = incomesOverride.slice(0, 25).map((inc, idx) => ({
        id: String(inc?.id || `w2-inc-${idx}`),
        name: String(inc?.name || 'Gelir').slice(0, 80),
        amount: Math.max(0, Math.round(Number(inc?.amount) || 0)),
      }));
    } else {
      try {
        const rawW2Inc = readScopedStorage('finai_week2_incomes_v2', userId);
        if (rawW2Inc) {
          const parsed = JSON.parse(rawW2Inc);
          if (Array.isArray(parsed) && parsed.length > 0) {
            incomesToSync = parsed.slice(0, 25).map((inc: any, idx: number) => ({
              id: String(inc?.id || `w2-inc-${idx}`),
              name: String(inc?.name || 'Gelir').slice(0, 80),
              amount: Math.max(0, Math.round(Number(inc?.amount) || 0)),
            }));
          }
        }
      } catch {
        // ignore
      }
    }

    syncAcademyWeekToDb(
      '1-2',
      {
        version: 1,
        updatedAt: new Date().toISOString(),
        items: compactItems,
        ...(incomesToSync ? { incomes: incomesToSync } : {}),
        isCompleted: Boolean(isCompleted),
      },
      isCompleted,
      userId
    );
  } catch {
    // ignore
  }
}

/**
 * Kullanıcı giriş yaptığında veya /akademi açıldığında:
 * 1) Postgres `user_academy_state` tablosundan tüm haftaları tek sorguda çeker.
 * 2) Yeni cihazda/önbelleği temizlenmiş tarayıcıda localStorage'ı bulut verisiyle doldurur.
 * 3) Eski `localStorage` veya `user_metadata` verisi olup Postgres tablosu henüz boş olan
 *    mevcut kullanıcıların 1–5. hafta verilerini otomatik olarak `user_academy_state` tablosuna aktarır.
 */
export async function hydrateAcademyStateFromCloud(
  userId?: string | null,
  userMeta?: Record<string, any> | null,
  force = false
): Promise<boolean> {
  if (typeof window === 'undefined' || !userId || academyDbUnavailable) {
    return false;
  }

  if (!force && hydratedAcademyUsers.has(userId)) {
    return false;
  }

  const existingPromise = inflightAcademyHydrations.get(userId);
  if (existingPromise) {
    return existingPromise;
  }

  const task = (async (): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('user_academy_state')
        .select('unit1_weeks, completed_topics, updated_at')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        if (isMissingDbRelationError(error)) {
          academyDbUnavailable = true;
        }
        return false;
      }

      const cloudWeeks: Record<string, any> =
        data?.unit1_weeks && typeof data.unit1_weeks === 'object' ? data.unit1_weeks : {};
      const cloudCompleted: Record<string, boolean> =
        data?.completed_topics && typeof data.completed_topics === 'object'
          ? data.completed_topics
          : {};

      let didHydrateAny = false;

      // --- HAFTA 1 (1-1) ---
      const c1 = cloudWeeks['1-1'];
      if (c1 && (Array.isArray(c1.incomes) || Array.isArray(c1.expenses))) {
        const hasLocal1 = CASHFLOW_KEYS.some((k) => Boolean(readScopedStorage(k, userId)));
        if (!hasLocal1) {
          writeScopedStorage(
            CASHFLOW_KEYS[0],
            JSON.stringify({ incomes: c1.incomes || [], expenses: c1.expenses || [] }),
            userId
          );
          didHydrateAny = true;
        }
        if (cloudCompleted['1-1'] || c1.isCompleted) {
          if (readScopedStorage(LESSON_1_DONE_KEY, userId) !== 'true') {
            writeScopedStorage(LESSON_1_DONE_KEY, 'true', userId);
            didHydrateAny = true;
          }
        }
      } else {
        // Backfill: Yerel veya eski user_metadata'da Hafta 1 varsa Postgres'e sessizce aktar
        const hasLocalOrMeta1 =
          CASHFLOW_KEYS.some((k) => Boolean(readScopedStorage(k, userId))) ||
          Boolean(userMeta?.academy_cashflow_data);
        if (hasLocalOrMeta1) {
          const w1 = loadLesson1Cashflow(userId, userMeta);
          const done1 =
            readScopedStorage(LESSON_1_DONE_KEY, userId) === 'true' ||
            userMeta?.academy_lesson_1_completed === true;
          syncAcademyWeekToDb(
            '1-1',
            {
              version: 1,
              updatedAt: new Date().toISOString(),
              incomes: w1.incomes.slice(0, 25),
              expenses: w1.expenses.slice(0, 40),
              isCompleted: done1,
            },
            done1,
            userId
          );
        }
      }

      // --- HAFTA 2 (1-2) ---
      const c2 = cloudWeeks['1-2'];
      if (c2 && Array.isArray(c2.items)) {
        const hasLocal2 = Boolean(
          localStorage.getItem(`finai_negotiated_${userId}`) ||
            readScopedStorage(NEGOTIATED_KEY, userId)
        );
        if (!hasLocal2) {
          const payload2 = JSON.stringify(c2.items);
          writeScopedStorage(NEGOTIATED_KEY, payload2, userId);
          localStorage.setItem(`finai_negotiated_${userId}`, payload2);
          didHydrateAny = true;
        }
        if (
          Array.isArray(c2.incomes) &&
          c2.incomes.length > 0 &&
          !readScopedStorage('finai_week2_incomes_v2', userId)
        ) {
          writeScopedStorage('finai_week2_incomes_v2', JSON.stringify(c2.incomes), userId);
          didHydrateAny = true;
        }
        if (cloudCompleted['1-2'] || c2.isCompleted) {
          if (readScopedStorage(LESSON_2_DONE_KEY, userId) !== 'true') {
            writeScopedStorage(LESSON_2_DONE_KEY, 'true', userId);
            writeScopedStorage(LESSON_2_ALT_DONE_KEY, 'true', userId);
            didHydrateAny = true;
          }
        }
      } else {
        try {
          const raw2 =
            localStorage.getItem(`finai_negotiated_${userId}`) ||
            readScopedStorage(NEGOTIATED_KEY, userId);
          let items2: any[] | null = null;
          if (raw2) {
            const p = JSON.parse(raw2);
            items2 = Array.isArray(p) ? p : Array.isArray(p?.items) ? p.items : null;
          } else if (Array.isArray(userMeta?.academy_negotiated_items)) {
            items2 = userMeta.academy_negotiated_items;
          }
          if (items2 && items2.length > 0) {
            const done2 =
              readScopedStorage(LESSON_2_DONE_KEY, userId) === 'true' ||
              readScopedStorage(LESSON_2_ALT_DONE_KEY, userId) === 'true' ||
              userMeta?.academy_lesson_2_completed === true;
            let w2Incomes: AcademyCashItem[] | undefined;
            const rawW2Inc = readScopedStorage('finai_week2_incomes_v2', userId);
            if (rawW2Inc) {
              const pInc = JSON.parse(rawW2Inc);
              if (Array.isArray(pInc) && pInc.length > 0) w2Incomes = pInc.slice(0, 25);
            }
            syncAcademyWeekToDb(
              '1-2',
              {
                version: 1,
                updatedAt: new Date().toISOString(),
                items: items2.slice(0, 40),
                ...(w2Incomes ? { incomes: w2Incomes } : {}),
                isCompleted: done2,
              },
              done2,
              userId
            );
          }
        } catch {
          // ignore
        }
      }

      // --- HAFTA 3 (1-3) ---
      const c3 = cloudWeeks['1-3'];
      const local3 = loadSavedWeek3Budget(userId, null);
      if (c3 && typeof c3.targetNeedsPct === 'number') {
        const cloudTs = parseIsoMs(c3.updatedAt);
        const localTs = parseIsoMs(local3?.updatedAt);
        if (!local3 || cloudTs > localTs) {
          writeScopedStorage(LESSON_3_BUDGET_KEY, JSON.stringify(c3), userId);
          if (cloudCompleted['1-3'] || c3.isCompleted) {
            writeScopedStorage(LESSON_3_DONE_KEY, 'true', userId);
            writeScopedStorage(LESSON_3_ALT_DONE_KEY, 'true', userId);
          } else {
            removeScopedStorage(LESSON_3_DONE_KEY, userId);
            removeScopedStorage(LESSON_3_ALT_DONE_KEY, userId);
          }
          didHydrateAny = true;
        }
      } else {
        const legacy3 = local3 || loadSavedWeek3Budget(userId, userMeta);
        if (legacy3) {
          syncAcademyWeekToDb('1-3', legacy3, Boolean(legacy3.isCompleted), userId);
        }
      }

      // --- HAFTA 4 (1-4) ---
      const c4 = cloudWeeks['1-4'];
      const local4 = loadSavedWeek4DebtProfile(userId, null);
      if (c4 && typeof c4.hasActiveDebt === 'boolean') {
        const cloudTs = parseIsoMs(c4.updatedAt);
        const localTs = parseIsoMs(local4?.updatedAt);
        if (!local4 || cloudTs > localTs) {
          writeScopedStorage(LESSON_4_DEBT_KEY, JSON.stringify(c4), userId);
          if (cloudCompleted['1-4'] || c4.isCompleted) {
            writeScopedStorage(LESSON_4_DONE_KEY, 'true', userId);
            writeScopedStorage(LESSON_4_ALT_DONE_KEY, 'true', userId);
          } else {
            removeScopedStorage(LESSON_4_DONE_KEY, userId);
            removeScopedStorage(LESSON_4_ALT_DONE_KEY, userId);
          }
          didHydrateAny = true;
        }
      } else {
        const legacy4 = local4 || loadSavedWeek4DebtProfile(userId, userMeta);
        if (legacy4) {
          syncAcademyWeekToDb('1-4', legacy4, Boolean(legacy4.isCompleted), userId);
        }
      }

      // --- HAFTA 5 (1-5) ---
      const c5 = cloudWeeks['1-5'];
      const local5 = loadSavedWeek5EmergencyPlan(userId, null);
      if (c5 && typeof c5.targetMonths === 'number') {
        const cloudTs = parseIsoMs(c5.updatedAt);
        const localTs = parseIsoMs(local5?.updatedAt);
        if (!local5 || cloudTs > localTs) {
          writeScopedStorage(LESSON_5_EMERGENCY_KEY, JSON.stringify(c5), userId);
          if (cloudCompleted['1-5'] || c5.isCompleted) {
            writeScopedStorage(LESSON_5_DONE_KEY, 'true', userId);
            writeScopedStorage(LESSON_5_ALT_DONE_KEY, 'true', userId);
          } else {
            removeScopedStorage(LESSON_5_DONE_KEY, userId);
            removeScopedStorage(LESSON_5_ALT_DONE_KEY, userId);
          }
          didHydrateAny = true;
        }
      } else {
        const legacy5 = local5 || loadSavedWeek5EmergencyPlan(userId, userMeta);
        if (legacy5) {
          syncAcademyWeekToDb('1-5', legacy5, Boolean(legacy5.isCompleted), userId);
        }
      }

      // --- HAFTA 6–12 (Gelecek haftalar için genel otomatik eşitleme) ---
      for (const topic of UNIT_1_CONFIG.topics) {
        if (topic.weekNumber <= 5) continue;
        const cWeek = cloudWeeks[topic.id];
        if (!cWeek || typeof cWeek !== 'object') continue;
        const storageKey = `finai_academy_${topic.id.replace('-', '_')}_state_v1`;
        const localGeneric = loadGenericAcademyWeekState<Record<string, any>>(storageKey, userId);
        const cloudTs = parseIsoMs(cWeek.updatedAt);
        const localTs = parseIsoMs(localGeneric?.updatedAt);
        if (!localGeneric || cloudTs > localTs) {
          writeScopedStorage(storageKey, JSON.stringify(cWeek), userId);
          if (cloudCompleted[topic.id] || cWeek.isCompleted) {
            writeScopedStorage(`finai_lesson_${topic.weekNumber}_completed`, 'true', userId);
            writeScopedStorage(
              `finai_academy_${topic.id.replace('-', '_')}_completed`,
              'true',
              userId
            );
          } else {
            removeScopedStorage(`finai_lesson_${topic.weekNumber}_completed`, userId);
            removeScopedStorage(`finai_academy_${topic.id.replace('-', '_')}_completed`, userId);
          }
          didHydrateAny = true;
        }
      }

      hydratedAcademyUsers.add(userId);
      if (didHydrateAny) {
        notifyAcademyProfileUpdated('cloud_hydrate');
      }
      return didHydrateAny;
    } catch {
      return false;
    } finally {
      inflightAcademyHydrations.delete(userId);
    }
  })();

  inflightAcademyHydrations.set(userId, task);
  return task;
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

  // Hafta 4 (1-4) — 3 İstasyonlu Borç Stüdyosu İlerlemesi
  const savedW4 = loadSavedWeek4DebtProfile(userId, meta);
  const l4Done =
    readScopedStorage(LESSON_4_DONE_KEY, userId) === 'true' ||
    readScopedStorage(LESSON_4_ALT_DONE_KEY, userId) === 'true' ||
    meta.academy_lesson_4_completed === true ||
    savedW4?.isCompleted === true;
  let p4 = l4Done ? 100 : 0;
  if (!l4Done && savedW4) {
    const completedCount = Array.isArray(savedW4.completedStations)
      ? savedW4.completedStations.length
      : 0;
    const answeredCount = Object.keys(savedW4.cardChoices || {}).length;
    if (completedCount > 0) {
      p4 = completedCount >= 3 ? 90 : Math.round((completedCount / 3) * 90);
    } else if (answeredCount > 0) {
      p4 = Math.min(90, Math.max(15, Math.round((answeredCount / 6) * 85)));
    }
  }

  // Hafta 5 (1-5) — Kişiye Özel Güvenlik Yastığı İlerlemesi
  const savedW5 = loadSavedWeek5EmergencyPlan(userId, meta);
  const l5Done =
    readScopedStorage(LESSON_5_DONE_KEY, userId) === 'true' ||
    readScopedStorage(LESSON_5_ALT_DONE_KEY, userId) === 'true' ||
    meta.academy_lesson_5_completed === true ||
    savedW5?.isCompleted === true;
  let p5 = l5Done ? 100 : 0;
  if (!l5Done && savedW5) {
    const visitedCount = Array.isArray(savedW5.visitedSteps) ? savedW5.visitedSteps.length : 0;
    if (visitedCount > 0) {
      p5 = visitedCount >= 3 ? 90 : Math.round((visitedCount / 3) * 90);
    }
  }

  // Hafta 6 (1-6) — Kişisel Enflasyon & Gerçek Alım Gücü İlerlemesi
  const savedW6 = loadSavedWeek6InflationPlan(userId);
  const l6Done =
    readScopedStorage(LESSON_6_DONE_KEY, userId) === 'true' ||
    readScopedStorage(LESSON_6_ALT_DONE_KEY, userId) === 'true' ||
    meta.academy_lesson_6_completed === true ||
    savedW6?.isCompleted === true;
  let p6 = l6Done ? 100 : 0;
  if (!l6Done && savedW6) {
    const visitedCount = Array.isArray(savedW6.visitedCurtains) ? savedW6.visitedCurtains.length : 0;
    if (visitedCount > 0) {
      p6 = visitedCount >= 2 ? 90 : 50;
    }
  }

  const completedTopics: Record<string, boolean> = {
    '1-1': l1Done,
    '1-2': l2Done,
    '1-3': l3Done,
    '1-4': l4Done,
    '1-5': l5Done,
    '1-6': l6Done,
  };

  const topicProgress: Record<string, number> = {
    '1-1': p1,
    '1-2': p2,
    '1-3': p3,
    '1-4': p4,
    '1-5': p5,
    '1-6': p6,
  };

  // Gelecek haftalar (1-7 .. 1-12) için kendi kendini yenileyen genel anahtar taraması
  for (const topic of UNIT_1_CONFIG.topics) {
    if (topic.weekNumber <= 6) continue;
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

/**
 * Sıralı haftalık kilit kuralı:
 * - Zaman / "gelecek hafta" kilidi yoktur; tüm haftalar yalnızca sıralı tamamlama kilidine tabidir.
 * - 1. Hafta (`1-1`) her kullanıcıya her zaman açıktır.
 * - 2. Hafta ve sonrası, kendinden önceki TÜM haftalar %100 tamamlanmadan açılmaz.
 */
export function isAcademyTopicUnlocked(
  topicId: string,
  completedTopics: Record<string, boolean>,
  topicProgress?: Record<string, number>
): boolean {
  const idx = UNIT_1_CONFIG.topics.findIndex((t) => t.id === topicId);
  if (idx === -1) return false;
  if (idx === 0) return true;

  for (let i = 0; i < idx; i++) {
    const prev = UNIT_1_CONFIG.topics[i];
    const prevDone =
      completedTopics[prev.id] === true || (topicProgress?.[prev.id] ?? 0) >= 100;
    if (!prevDone) return false;
  }
  return true;
}

/**
 * Kilitli bir derse erişmeye çalışan kullanıcı için tamamlaması gereken ilk eksik önceki haftayı döndürür.
 */
export function getFirstIncompletePrerequisite(
  topicId: string,
  completedTopics: Record<string, boolean>,
  topicProgress?: Record<string, number>
): AcademyTopic | null {
  const idx = UNIT_1_CONFIG.topics.findIndex((t) => t.id === topicId);
  if (idx <= 0) return null;

  for (let i = 0; i < idx; i++) {
    const prev = UNIT_1_CONFIG.topics[i];
    const prevDone =
      completedTopics[prev.id] === true || (topicProgress?.[prev.id] ?? 0) >= 100;
    if (!prevDone) return prev;
  }
  return null;
}

export function getNextActiveTopic(currentTopicId: string): AcademyTopic | null {
  const idx = UNIT_1_CONFIG.topics.findIndex((t) => t.id === currentTopicId);
  if (idx === -1) return null;
  return UNIT_1_CONFIG.topics[idx + 1] || null;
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

  const nextUpcoming = UNIT_1_CONFIG.topics[activeTopics.length] || lastActive;

  return {
    targetTopicId: nextUpcoming.id,
    title: `İlk ${activeTopics.length} Haftayı Başarıyla Tamamladın!`,
    description:
      `Yayındaki tüm dersleri %100 tamamladın. ${nextUpcoming.weekNumber}. Hafta (${nextUpcoming.shortTitle}) çok yakında eklenecek; o zamana kadar önceki haftalardaki planlarını dilediğin zaman güncelleyebilirsin.`,
    buttonLabel: `${nextUpcoming.weekNumber}. Haftaya Bak`,
    allActiveCompleted: true,
  };
}
