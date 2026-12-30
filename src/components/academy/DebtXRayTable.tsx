'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Car,
  Check,
  CheckCircle2,
  CreditCard,
  Flame,
  Info,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import {
  ACADEMY_PROFILE_UPDATED_EVENT,
  ActiveDebtItem,
  PayoffStrategy,
  SavedWeek4DebtProfile,
  calculateCheckoutArbitrage,
  calculateEffectiveMonthlyRate,
  calculateLoanAmortization,
  computeEffectiveFinancialProfile,
  getNextActiveTopic,
  persistWeek4DebtProfile,
  simulateDebtPayoff,
} from '@/data/academy/academy-sync';

type StudioStation = 1 | 2 | 3;
type CheckoutOption = 'cash' | 'installment_invest' | 'cc_min';
type PurchaseIntent = 'unnecessary_upgrade' | 'productive_need';

interface LabPreset {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  intent: PurchaseIntent;
  principal: number;
  months: number;
  monthlyNominalRate: number;
  appliesTrTax: boolean;
  monthlyOngoingCost: number;
  ongoingCostLabel: string;
  endAssetValue: number;
  isLeverageStock?: boolean;
  sourceRef: string;
}

const LAB_PRESETS: LabPreset[] = [
  {
    id: 'car-upgrade',
    label: 'Mevcut Araban Varken Üst Modele Geçmek / 2. Araba',
    shortLabel: 'Araba Yükseltme',
    description:
      'İhtiyacını gören bir aracın varken üst modele geçmek veya gelir üretmeyen 2. bir araba için taşıt kredisi çekmek.',
    intent: 'unnecessary_upgrade',
    principal: 400000,
    months: 24,
    monthlyNominalRate: 3.6,
    appliesTrTax: true,
    monthlyOngoingCost: 9500,
    ongoingCostLabel: 'Yakıt, Bakım, Kasko & MTV',
    endAssetValue: 340000,
    sourceRef: 'ABD SEC Net Servet Tablosu & OECD/INFE Toplam Sahip Olma Maliyeti',
  },
  {
    id: 'cc-cash-advance',
    label: 'Kredi Kartı Nakit Avans / Asgari Ödeme',
    shortLabel: 'Kart / Nakit Avans',
    description:
      'Tüketim veya tatil harcamasını karttan çekip yüksek vergili faizle (×1,30) taksitlendirmek.',
    intent: 'unnecessary_upgrade',
    principal: 60000,
    months: 12,
    monthlyNominalRate: 4.5,
    appliesTrTax: true,
    monthlyOngoingCost: 0,
    ongoingCostLabel: 'Aylık Ek Gider',
    endAssetValue: 0,
    sourceRef: 'TBB / Dr. Ferudun Kaya (KKDF + BSMV) & Lusardi-Tufano',
  },
  {
    id: 'loan-stocks',
    label: 'Kredi Çekip Hisse / Borsa Almak',
    shortLabel: 'Krediyle Yatırım',
    description:
      '“Borsa zaten krediden çok kazandırır” diyerek sabit faizli krediyle dalgalı piyasaya girmek.',
    intent: 'unnecessary_upgrade',
    principal: 150000,
    months: 12,
    monthlyNominalRate: 4.1,
    appliesTrTax: true,
    monthlyOngoingCost: 0,
    ongoingCostLabel: 'Aylık Ek Gider',
    endAssetValue: 150000,
    isLeverageStock: true,
    sourceRef: 'ABD SEC (Margin / Borrowing to Invest Uyarısı) & SPK İlkesi',
  },
  {
    id: 'productive-asset',
    label: 'Gelir Artıran İş Ekipmanı / Enflasyon Altı Konut',
    shortLabel: 'Üreten Varlık / Ekipman',
    description:
      'Gelirini doğrudan artıracak bir üretim aracı veya KKDF/BSMV muafiyetli, enflasyon altı sabit faizli varlık.',
    intent: 'productive_need',
    principal: 120000,
    months: 18,
    monthlyNominalRate: 2.1,
    appliesTrTax: false,
    monthlyOngoingCost: 500,
    ongoingCostLabel: 'Aylık Yazılım / Bakım',
    endAssetValue: 210000,
    sourceRef: 'Lusardi & Mitchell (2014) İnsan Sermayesi & SEC Varlık Mantığı',
  },
];

const STATION_META: Array<{ id: StudioStation; title: string; shortTitle: string }> = [
  { id: 1, title: '1. Niyet & Gerçek Maliyet', shortTitle: '1. Niyet & Maliyet' },
  { id: 2, title: '2. Ödeme Ekranı Arbitrajı', shortTitle: '2. Ödeme Ekranı' },
  { id: 3, title: '3. Kendi Borç Planın', shortTitle: '3. Borç Planın' },
];

export function DebtXRayTable() {
  const router = useRouter();
  const userCtx = useUser();
  const userId = userCtx?.user?.id || null;
  const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || null;
  const userName = userCtx?.userName ? userCtx.userName.split(' ')[0] : 'Öğrencimiz';

  // Genel Stüdyo & Hafta 3 Senkronizasyon Durumu
  const studioTopRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [activeStation, setActiveStation] = useState<StudioStation>(1);
  const [completedStations, setCompletedStations] = useState<number[]>([]);

  const [totalIncome, setTotalIncome] = useState<number>(35000);
  const [mandatoryFloor, setMandatoryFloor] = useState<number>(20000);
  const [targetInvestMonthly, setTargetInvestMonthly] = useState<number>(7000);
  const [dataSource, setDataSource] = useState<'week3' | 'week2' | 'week1' | 'default'>('default');
  const [upstreamFingerprint, setUpstreamFingerprint] = useState<string>('');
  const [hasUpstreamDrift, setHasUpstreamDrift] = useState<boolean>(false);

  // =========================================================================
  // İSTASYON 1: NİYET, SÜREKLİ GİDER VE AMORTİSMAN LABORATUVARI
  // =========================================================================
  const [selectedPresetId, setSelectedPresetId] = useState<string>(LAB_PRESETS[0].id);
  const [principal, setPrincipal] = useState<number>(LAB_PRESETS[0].principal);
  const [loanMonths, setLoanMonths] = useState<number>(LAB_PRESETS[0].months);
  const [monthlyNominalRate, setMonthlyNominalRate] = useState<number>(
    LAB_PRESETS[0].monthlyNominalRate
  );
  const [appliesTrTax, setAppliesTrTax] = useState<boolean>(LAB_PRESETS[0].appliesTrTax);
  const [monthlyOngoingCost, setMonthlyOngoingCost] = useState<number>(
    LAB_PRESETS[0].monthlyOngoingCost
  );
  const [endAssetValue, setEndAssetValue] = useState<number>(LAB_PRESETS[0].endAssetValue);
  const [marketShockPct, setMarketShockPct] = useState<number>(-25);
  const [inspectedMonth, setInspectedMonth] = useState<number>(1);

  // =========================================================================
  // İSTASYON 2: GERÇEK ÖDEME EKRANI (CHECKOUT) ARBİTRAJ SİMÜLASYONU
  // =========================================================================
  const [cartPrice, setCartPrice] = useState<number>(60000);
  const [installmentCount, setInstallmentCount] = useState<number>(6);
  const [cashDiscountPct, setCashDiscountPct] = useState<number>(0);
  const [monthlyLiquidYieldPct, setMonthlyLiquidYieldPct] = useState<number>(3.5);
  const [selectedCheckoutOption, setSelectedCheckoutOption] =
    useState<CheckoutOption>('installment_invest');

  // =========================================================================
  // İSTASYON 3: CANLI BORÇ PLANI (BORÇSUZ PLAN ↔ ÇIKIŞ PUSULASI)
  // =========================================================================
  const [hasActiveDebt, setHasActiveDebt] = useState<boolean>(false);
  const [activeDebts, setActiveDebts] = useState<ActiveDebtItem[]>([]);
  const [safeDebtCeilingPct, setSafeDebtCeilingPct] = useState<number>(30);
  const [preferredStrategy, setPreferredStrategy] = useState<PayoffStrategy>('debt_free');
  const [extraPayoffBudget, setExtraPayoffBudget] = useState<number>(3000);
  const [acceptedRedLines, setAcceptedRedLines] = useState<boolean>(false);
  const [isLessonCompleted, setIsLessonCompleted] = useState<boolean>(false);

  const hydrateFromSync = useCallback(() => {
    const effective = computeEffectiveFinancialProfile(userId, userMeta);
    setTotalIncome(effective.totalIncome > 0 ? effective.totalIncome : 35000);
    setMandatoryFloor(effective.baseMandatoryFloor);
    setTargetInvestMonthly(effective.targetInvestMonthly);
    setDataSource(effective.source);
    setUpstreamFingerprint(effective.upstreamFingerprint);
    setHasUpstreamDrift(effective.hasUpstreamDrift);

    const saved = effective.debtProfile;
    if (saved) {
      setHasActiveDebt(saved.hasActiveDebt);
      setActiveDebts(saved.activeDebts || []);
      setSafeDebtCeilingPct(saved.safeDebtCeilingPct || 30);
      setPreferredStrategy(
        saved.preferredPayoffStrategy || (saved.hasActiveDebt ? 'avalanche' : 'debt_free')
      );
      setAcceptedRedLines(Boolean(saved.acceptedRedLines));
      setIsLessonCompleted(Boolean(saved.isCompleted));
      if (Array.isArray(saved.completedStations)) {
        setCompletedStations(saved.completedStations);
      } else if (saved.isCompleted) {
        setCompletedStations([1, 2, 3]);
      } else {
        setCompletedStations([]);
      }
    } else {
      setHasActiveDebt(effective.hasActiveDebt);
      setActiveDebts(effective.activeDebts);
      setPreferredStrategy(effective.hasActiveDebt ? 'avalanche' : 'debt_free');
      setCompletedStations([]);
    }

    setExtraPayoffBudget(
      Math.max(1000, Math.round((effective.targetInvestMonthly * 0.5) / 500) * 500)
    );
    setIsInitialized(true);
  }, [userId, userMeta]);

  useEffect(() => {
    hydrateFromSync();
  }, [hydrateFromSync]);

  // Başka bir sekmeden veya haftadan güncelleme olursa canlı yakala
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onExternalUpdate = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.scope === 'week4') return;
      hydrateFromSync();
    };
    window.addEventListener(ACADEMY_PROFILE_UPDATED_EVENT, onExternalUpdate);
    window.addEventListener('storage', hydrateFromSync);
    return () => {
      window.removeEventListener(ACADEMY_PROFILE_UPDATED_EVENT, onExternalUpdate);
      window.removeEventListener('storage', hydrateFromSync);
    };
  }, [hydrateFromSync]);

  const saveProgress = useCallback(
    (
      overrides: Partial<{
        nextHasActiveDebt: boolean;
        nextActiveDebts: ActiveDebtItem[];
        nextSafeCeilingPct: number;
        nextStrategy: PayoffStrategy;
        nextAcceptedRedLines: boolean;
        nextCompletedStations: number[];
        nextCompleted: boolean;
        nextFingerprint: string;
      }> = {}
    ) => {
      const hasDebt = overrides.nextHasActiveDebt ?? hasActiveDebt;
      const debts = overrides.nextActiveDebts ?? activeDebts;
      const ceiling = overrides.nextSafeCeilingPct ?? safeDebtCeilingPct;
      const strat = overrides.nextStrategy ?? preferredStrategy;
      const redLines = overrides.nextAcceptedRedLines ?? acceptedRedLines;
      const stations = overrides.nextCompletedStations ?? completedStations;
      const done = overrides.nextCompleted ?? isLessonCompleted;
      const fp = overrides.nextFingerprint ?? upstreamFingerprint;

      const payload: SavedWeek4DebtProfile = {
        version: 1,
        updatedAt: new Date().toISOString(),
        upstreamFingerprint: fp,
        cardChoices: {},
        xrayScore: stations.length >= 3 ? 100 : Math.round((stations.length / 3) * 100),
        inflationRefPct: 38,
        hasActiveDebt: hasDebt,
        activeDebts: hasDebt ? debts : [],
        safeDebtCeilingPct: ceiling,
        preferredPayoffStrategy: hasDebt
          ? strat === 'debt_free'
            ? 'avalanche'
            : strat
          : 'debt_free',
        acceptedRedLines: redLines,
        visitedStations: stations,
        completedStations: stations,
        isCompleted: done,
      };

      persistWeek4DebtProfile(payload, userId);
    },
    [
      hasActiveDebt,
      activeDebts,
      safeDebtCeilingPct,
      preferredStrategy,
      acceptedRedLines,
      completedStations,
      isLessonCompleted,
      upstreamFingerprint,
      userId,
    ]
  );

  // Üst sekmeler veya "x. İstasyona Dön" butonu sadece görünümü değiştirir, tik işareti vermez
  const goToStation = (station: StudioStation) => {
    setActiveStation(station);
  };

  // Sayfanın en altındaki "x. İstasyona Geç" butonuna basıldığında ayrılınan istasyon tamamlanır
  const completeAndGoToStation = (
    leavingStation: StudioStation,
    nextStation: StudioStation
  ) => {
    const nextCompleted = Array.from(new Set([...completedStations, leavingStation])).sort();
    setCompletedStations(nextCompleted);
    setActiveStation(nextStation);
    saveProgress({ nextCompletedStations: nextCompleted });
    studioTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSyncUpstream = () => {
    const effective = computeEffectiveFinancialProfile(userId, userMeta);
    setTotalIncome(effective.totalIncome > 0 ? effective.totalIncome : 35000);
    setMandatoryFloor(effective.baseMandatoryFloor);
    setTargetInvestMonthly(effective.targetInvestMonthly);
    setDataSource(effective.source);
    setUpstreamFingerprint(effective.upstreamFingerprint);
    setHasUpstreamDrift(false);
    saveProgress({ nextFingerprint: effective.upstreamFingerprint });
  };

  // İstasyon 1: Hazır senaryo seçimi
  const activePreset = useMemo(
    () => LAB_PRESETS.find((p) => p.id === selectedPresetId) || LAB_PRESETS[0],
    [selectedPresetId]
  );
  const intent: PurchaseIntent = activePreset.intent;

  const handleSelectPreset = (preset: LabPreset) => {
    setSelectedPresetId(preset.id);
    setPrincipal(preset.principal);
    setLoanMonths(preset.months);
    setMonthlyNominalRate(preset.monthlyNominalRate);
    setAppliesTrTax(preset.appliesTrTax);
    setMonthlyOngoingCost(preset.monthlyOngoingCost);
    setEndAssetValue(preset.endAssetValue);
    setMarketShockPct(-25);
    setInspectedMonth(1);
  };

  // İstasyon 1: Amortisman + Sürekli Gider + Vade Sonu Net Sonuç Hesabı
  const amortization = useMemo(
    () => calculateLoanAmortization(principal, loanMonths, monthlyNominalRate, appliesTrTax),
    [principal, loanMonths, monthlyNominalRate, appliesTrTax]
  );

  const effectiveEndAssetValue = useMemo(() => {
    if (activePreset.isLeverageStock) {
      return Math.max(0, Math.round(principal * (1 + marketShockPct / 100)));
    }
    return endAssetValue;
  }, [activePreset.isLeverageStock, principal, marketShockPct, endAssetValue]);

  const totalOngoingCost = monthlyOngoingCost * loanMonths;
  const totalOutflow = amortization.totalPaid + totalOngoingCost;
  const netOutcome = effectiveEndAssetValue - totalOutflow;
  const totalMonthlyLoad = amortization.monthlyPayment + monthlyOngoingCost;
  const loanDtiPct = totalIncome > 0 ? Math.round((totalMonthlyLoad / totalIncome) * 100) : 0;

  const labVerdict = useMemo(() => {
    if (netOutcome < 0) {
      if (intent === 'unnecessary_upgrade') {
        return {
          tone: 'bad' as const,
          badge: 'Saf Kayıp · Kötü Borç',
          headline:
            'Mevcut ihtiyacın zaten karşılanırken alınan bu borç, faiz ve sürekli giderlerle birlikte vade sonunda doğrudan net zarar bırakıyor.',
        };
      }
      return {
        tone: 'bad' as const,
        badge: 'Saf Kayıp · Kötü Borç',
        headline:
          'Vade sonunda elinde kalan değer, bankaya ödediğin vergili faiz ve sürekli giderleri karşılamıyor.',
      };
    }
    if (loanDtiPct >= 35) {
      return {
        tone: 'warn' as const,
        badge: 'Bütçe Aşırı Yükü (DTI Riski)',
        headline: `Kağıt üstünde net kazanç görünse de aylık ${totalMonthlyLoad.toLocaleString('tr-TR')} ₺ toplam yük, Hafta 3 gelirinin %${loanDtiPct}’ini yutuyor ve bütçeni sıkıştırıyor.`,
      };
    }
    if (intent === 'unnecessary_upgrade') {
      return {
        tone: 'warn' as const,
        badge: 'Gereksiz Borçlanma Riski',
        headline:
          'İhtiyacını zaten karşılıyorken yeni bir taksit yüküne girmek, 3. Haftada kilitlediğin yatırım payını gereksiz yere bağlar.',
      };
    }
    return {
      tone: 'good' as const,
      badge: 'Net Kazanç · İyi Borç',
      headline:
        'Vade sonunda elinde toplam maliyetten daha yüksek bir değer/gelir kalıyor ve aylık taksit yükün bütçenin güvenli sınırında.',
    };
  }, [netOutcome, intent, loanDtiPct, totalMonthlyLoad]);

  const safeInspectedMonth = Math.min(Math.max(1, inspectedMonth), amortization.rows.length || 1);
  const inspectedRow = amortization.rows[safeInspectedMonth - 1] || null;

  // İstasyon 2: Ödeme Ekranı (Checkout) Arbitraj Hesabı
  const checkoutCalc = useMemo(
    () =>
      calculateCheckoutArbitrage(
        cartPrice,
        installmentCount,
        cashDiscountPct,
        monthlyLiquidYieldPct,
        4.5
      ),
    [cartPrice, installmentCount, cashDiscountPct, monthlyLiquidYieldPct]
  );

  // İstasyon 3: Aktif Borç Yönetimi & Çığ vs. Kartopu
  const handleToggleDebtMode = (nextHasDebt: boolean) => {
    setHasActiveDebt(nextHasDebt);
    let nextDebts = activeDebts;
    if (nextHasDebt && activeDebts.length === 0) {
      nextDebts = [
        {
          id: `debt-${Date.now()}-1`,
          name: 'Kredi Kartı Bakiyesi',
          balance: 35000,
          monthlyPayment: 4500,
          monthlyNominalRate: 4.5,
          includedInWeek3Budget: false,
        },
        {
          id: `debt-${Date.now()}-2`,
          name: 'İhtiyaç Kredisi',
          balance: 18000,
          monthlyPayment: 2800,
          monthlyNominalRate: 3.4,
          includedInWeek3Budget: false,
        },
      ];
      setActiveDebts(nextDebts);
    }
    const nextStrat: PayoffStrategy = nextHasDebt
      ? preferredStrategy === 'debt_free'
        ? 'avalanche'
        : preferredStrategy
      : 'debt_free';
    setPreferredStrategy(nextStrat);
    saveProgress({
      nextHasActiveDebt: nextHasDebt,
      nextActiveDebts: nextDebts,
      nextStrategy: nextStrat,
    });
  };

  const handleAddDebt = () => {
    const nextDebts: ActiveDebtItem[] = [
      ...activeDebts,
      {
        id: `debt-${Date.now()}`,
        name: 'Yeni Kredi / Borç',
        balance: 20000,
        monthlyPayment: 2500,
        monthlyNominalRate: 3.9,
        includedInWeek3Budget: false,
      },
    ];
    setActiveDebts(nextDebts);
    saveProgress({ nextActiveDebts: nextDebts });
  };

  const handleUpdateDebt = (id: string, patch: Partial<ActiveDebtItem>) => {
    const nextDebts = activeDebts.map((d) => (d.id === id ? { ...d, ...patch } : d));
    setActiveDebts(nextDebts);
    saveProgress({ nextActiveDebts: nextDebts });
  };

  const handleRemoveDebt = (id: string) => {
    const nextDebts = activeDebts.filter((d) => d.id !== id);
    setActiveDebts(nextDebts);
    saveProgress({ nextActiveDebts: nextDebts });
  };

  const avalancheSim = useMemo(
    () => simulateDebtPayoff(activeDebts, extraPayoffBudget, 'avalanche'),
    [activeDebts, extraPayoffBudget]
  );
  const snowballSim = useMemo(
    () => simulateDebtPayoff(activeDebts, extraPayoffBudget, 'snowball'),
    [activeDebts, extraPayoffBudget]
  );
  const interestSavedByAvalanche = Math.max(
    0,
    snowballSim.totalInterestPaid - avalancheSim.totalInterestPaid
  );

  const safeCeilingAmount = Math.round((totalIncome * safeDebtCeilingPct) / 100);
  const totalActiveMonthlyDebt = activeDebts.reduce(
    (sum, d) => sum + Math.max(0, Number(d.monthlyPayment) || 0),
    0
  );
  const currentActiveDtiPct =
    totalIncome > 0 ? Math.round((totalActiveMonthlyDebt / totalIncome) * 100) : 0;

  const canComplete = hasActiveDebt ? activeDebts.some((d) => d.balance > 0) : acceptedRedLines;

  const handleCompleteLesson = () => {
    const nextCompleted = Array.from(new Set([...completedStations, 3])).sort();
    setCompletedStations(nextCompleted);
    setIsLessonCompleted(true);
    saveProgress({ nextCompletedStations: nextCompleted, nextCompleted: true });
  };

  const nextActiveTopic = getNextActiveTopic('1-4');

  if (!isInitialized) {
    return (
      <div className="w-full py-16 flex items-center justify-center text-slate-500 text-sm">
        FinAi Borç Stüdyosu hazırlanıyor...
      </div>
    );
  }

  return (
    <div ref={studioTopRef} className="w-full space-y-6 font-clash text-[#0E1E38] overflow-x-clip scroll-mt-24">
      {/* UPSTREAM BÜTÇE DEĞİŞİKLİĞİ ALGILANDIĞINDA CANLI EŞİTLEME ŞERİDİ */}
      {hasUpstreamDrift && (
        <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[#0E1E38] leading-relaxed">
            Hafta 1–3 bütçendeki gelir veya giderlerin güncellenmiş. Borç Stüdyosu eşiklerini yeni
            bütçenle tek tıkla eşitleyebilirsin.
          </p>
          <button
            type="button"
            onClick={handleSyncUpstream}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 min-h-[42px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Güncel Bütçeyle Eşitle</span>
          </button>
        </div>
      )}

      {/* SABİT ÜST ŞERİT: 3 İSTASYONLU STEPPER + HAFTA 3 CANLI BÜTÇE ÖZETİ */}
      <div className="w-full p-4 sm:p-6 bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white rounded-2xl border border-white/10 shadow-xl shadow-[#0E1E38]/15 relative overflow-hidden space-y-5">
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />

        {/* Üst Satır: Başlık + Hafta 3 Canlı Bütçe Şeridi */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#004BFA]/30 border border-[#5B80FF]/40 text-[11px] font-semibold uppercase tracking-wider text-[#78B8F5]">
              <Layers className="w-3.5 h-3.5" />
              <span>Hafta 4 · FinAi Borç Stüdyosu</span>
            </span>
            <p className="text-xs sm:text-sm text-white/80">
              {userName}, sınav yok — 3 kısa istasyonda kendi sayılarla gerçek maliyeti, ödeme ekranı
              arbitrajını ve kişisel borç planını canlı test ediyoruz.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15">
              <span className="text-white/60 text-[10px] block">
                Gelir ({dataSource === 'week3' ? 'Hafta 3' : dataSource === 'week2' ? 'Hafta 2' : dataSource === 'week1' ? 'Hafta 1' : 'Örnek'})
              </span>
              <strong className="font-numbers text-white">
                {totalIncome.toLocaleString('tr-TR')} ₺
              </strong>
            </div>
            <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15">
              <span className="text-white/60 text-[10px] block">Zorunlu Taban</span>
              <strong className="font-numbers text-white">
                {mandatoryFloor.toLocaleString('tr-TR')} ₺
              </strong>
            </div>
            <div className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30">
              <span className="text-emerald-200 text-[10px] block">Yatırım Payı</span>
              <strong className="font-numbers text-emerald-300">
                {targetInvestMonthly.toLocaleString('tr-TR')} ₺
              </strong>
            </div>
          </div>
        </div>

        {/* 3 İstasyonlu Adım Çubuğu */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {STATION_META.map((st) => {
            const isCurrent = activeStation === st.id;
            const isCompleted = completedStations.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => goToStation(st.id)}
                className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  isCurrent
                    ? 'bg-white text-[#0E1E38] border-white shadow-md'
                    : isCompleted
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-white hover:bg-emerald-500/25'
                    : 'bg-white/5 border-white/15 text-white/75 hover:bg-white/10'
                }`}
              >
                <span className="text-xs sm:text-sm font-semibold truncate">{st.title}</span>
                {isCompleted ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                ) : isCurrent ? (
                  <span className="w-2 h-2 rounded-full bg-[#004BFA] shrink-0" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          İSTASYON 1: NİYET, SÜREKLİ GİDER VE AMORTİSMAN LABORATUVARI
          ========================================================================= */}
      {activeStation === 1 && (
        <section className="space-y-6 animate-in fade-in duration-200">
          {/* Adım 1 Kısa Rehberi */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                Bu Adımda Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                Bir borç senaryosu seçip aylık sürekli giderleri (yakıt, bakım, sigorta), vadeyi ve
                faiz oranını kendi durumuna göre oynatacaksın.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Bir borcun sadece aylık taksitine değil, vade sonunda elinde bıraktığı net kazanç/kayıba,
                %30 gizli vergi çarpanına ve ilk aylardaki faiz ağırlığına bakarak karar vermeyi.
              </p>
            </div>
          </div>

          {/* Hazır Senaryo Seçici */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-semibold text-[#0E1E38]">
                Bir gerçek hayat senaryosu seç veya rakamları kendi durumuna göre oynat
              </h3>
              <span className="text-[11px] text-slate-500">
                Kaynak: {activePreset.sourceRef}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {LAB_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`min-h-[48px] p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#004BFA] text-white border-[#004BFA] shadow-md'
                        : 'bg-white border-slate-200 text-[#0E1E38] hover:border-[#004BFA]/60'
                    }`}
                  >
                    <span className="text-xs font-semibold block">{preset.shortLabel}</span>
                    <span
                      className={`text-[11px] line-clamp-1 mt-0.5 block ${
                        active ? 'text-white/80' : 'text-slate-500'
                      }`}
                    >
                      {preset.principal.toLocaleString('tr-TR')} ₺ · {preset.months} ay
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Çift Panelli Laboratuvar (Sol Kontroller · Sağ Canlı Bilanço & Amortisman) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* SOL PANEL: KONTROLLER */}
            <div className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-5">
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-[#0E1E38]">{activePreset.label}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{activePreset.description}</p>
              </div>

              {/* Alım Niyeti & İhtiyaç Durumu (Sabit Kutucuklar) */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#0E1E38] block">
                  Alım Niyeti & İhtiyaç Durumu
                </span>
                <div className="grid grid-cols-1 gap-2">
                  <div
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-left text-xs font-medium flex items-center gap-2 ${
                      intent === 'unnecessary_upgrade'
                        ? 'bg-rose-50 border-rose-400 text-rose-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <Car className="w-4 h-4 shrink-0" />
                    <span>Mevcut ihtiyacım zaten karşılanıyor (Üst model / 2. ürün / Tüketim)</span>
                  </div>
                  <div
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-left text-xs font-medium flex items-center gap-2 ${
                      intent === 'productive_need'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-500'
                    }`}
                  >
                    <TrendingUp className="w-4 h-4 shrink-0" />
                    <span>Gelir veya kalıcı varlık üretecek ilk ihtiyaç</span>
                  </div>
                </div>
              </div>

              {/* Sayısal Kaydırıcılar */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Borç / Kredi Tutarı</span>
                    <strong className="font-numbers text-[#0E1E38]">
                      {principal.toLocaleString('tr-TR')} ₺
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={20000}
                    max={1000000}
                    step={10000}
                    value={principal}
                    onChange={(e) => setPrincipal(Number(e.target.value))}
                    aria-label="Borç tutarı"
                    className="w-full accent-[#004BFA] cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Vade</span>
                      <strong className="font-numbers text-[#0E1E38]">{loanMonths} Ay</strong>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={48}
                      step={6}
                      value={loanMonths}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setLoanMonths(v);
                        setInspectedMonth(1);
                      }}
                      aria-label="Vade ay"
                      className="w-full accent-[#004BFA] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Aylık İlan Faizi</span>
                      <strong className="font-numbers text-[#0E1E38]">
                        %{monthlyNominalRate.toFixed(2)}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={6}
                      step={0.1}
                      value={monthlyNominalRate}
                      onChange={(e) => setMonthlyNominalRate(Number(e.target.value))}
                      aria-label="Aylık ilan faizi"
                      className="w-full accent-[#004BFA] cursor-pointer"
                    />
                  </div>
                </div>

                {/* KKDF + BSMV Anahtarı */}
                <label className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-slate-200 text-xs cursor-pointer">
                  <span className="text-slate-700 font-medium">
                    TR Bireysel Vergisi (%15 KKDF + %15 BSMV = ×1,30)
                  </span>
                  <input
                    type="checkbox"
                    checked={appliesTrTax}
                    onChange={(e) => setAppliesTrTax(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#004BFA]"
                  />
                </label>

                {/* Aylık Sürekli Ek Gider (Yakıt, Bakım, Sigorta, MTV) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">
                      Aylık Sürekli Gider ({activePreset.ongoingCostLabel})
                    </span>
                    <strong className="font-numbers text-rose-700">
                      {monthlyOngoingCost.toLocaleString('tr-TR')} ₺/ay
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={25000}
                    step={500}
                    value={monthlyOngoingCost}
                    onChange={(e) => setMonthlyOngoingCost(Number(e.target.value))}
                    aria-label="Aylık sürekli ek gider"
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                </div>

                {/* Vade Sonu Değer veya Piyasa Şoku */}
                {activePreset.isLeverageStock ? (
                  <div className="space-y-1.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-amber-950 font-semibold">
                        Piyasa Hareketi Stres Testi (12 Ay)
                      </span>
                      <strong
                        className={`font-numbers ${
                          marketShockPct < 0 ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {marketShockPct > 0 ? '+' : ''}%{marketShockPct} (
                        {effectiveEndAssetValue.toLocaleString('tr-TR')} ₺)
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={80}
                      step={5}
                      value={marketShockPct}
                      onChange={(e) => setMarketShockPct(Number(e.target.value))}
                      aria-label="Piyasa hareketi stres testi"
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                    <p className="text-[11px] text-amber-900/80">
                      Piyasa düşse bile bankanın aylık{' '}
                      <strong>{amortization.monthlyPayment.toLocaleString('tr-TR')} ₺</strong> taksiti
                      değişmez.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Vade Sonu Varlık / Ek Gelir Değeri</span>
                      <strong className="font-numbers text-emerald-700">
                        {endAssetValue.toLocaleString('tr-TR')} ₺
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(1000000, principal * 2)}
                      step={10000}
                      value={endAssetValue}
                      onChange={(e) => setEndAssetValue(Number(e.target.value))}
                      aria-label="Vade sonu varlık veya ek gelir değeri"
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* SAĞ PANEL: VADE SONU NET SONUÇ + GİZLİ MALİYET + AMORTİSMAN ŞELALESİ */}
            <div className="lg:col-span-7 space-y-4">
              {/* 1. Vade Sonu Net Sonuç Kartı */}
              <div
                className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                  labVerdict.tone === 'bad'
                    ? 'bg-rose-50/70 border-rose-200'
                    : labVerdict.tone === 'warn'
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-emerald-50/70 border-emerald-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                      labVerdict.tone === 'bad'
                        ? 'bg-rose-600 text-white'
                        : labVerdict.tone === 'warn'
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {labVerdict.tone === 'good' ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    <span>{labVerdict.badge}</span>
                  </span>
                  <span className="text-xs font-semibold font-numbers text-slate-700">
                    Aylık Toplam Yük: {totalMonthlyLoad.toLocaleString('tr-TR')} ₺ (Gelirinin %
                    {loanDtiPct}’i)
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <span className="text-xs text-slate-600 block">
                      {loanMonths} Ay Sonunda Net Bilanço (Kazanç / Kayıp)
                    </span>
                    <span
                      className={`text-2xl sm:text-3xl font-bold font-numbers tracking-tight ${
                        netOutcome < 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {netOutcome >= 0 ? '+' : ''}
                      {netOutcome.toLocaleString('tr-TR')} ₺
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-0.5 text-left sm:text-right font-numbers">
                    <div>
                      Toplam Banka Ödemesi: <strong>{amortization.totalPaid.toLocaleString('tr-TR')} ₺</strong>
                    </div>
                    {totalOngoingCost > 0 && (
                      <div>
                        Sürekli Giderler ({loanMonths} ay):{' '}
                        <strong className="text-rose-700">
                          {totalOngoingCost.toLocaleString('tr-TR')} ₺
                        </strong>
                      </div>
                    )}
                    <div>
                      Vade Sonu Eldeki Değer:{' '}
                      <strong className="text-[#0E1E38]">
                        {effectiveEndAssetValue.toLocaleString('tr-TR')} ₺
                      </strong>
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {labVerdict.headline}
                </p>
              </div>

              {/* 2. Gizli Maliyet Dökümü (TR ×1,30 + Bileşik) */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">İlan Aylık Faiz</span>
                  <strong className="text-base sm:text-lg font-numbers text-[#0E1E38]">
                    %{monthlyNominalRate.toFixed(2)}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">
                    {appliesTrTax ? 'Vergili Efektif (×1,30)' : 'Efektif Aylık'}
                  </span>
                  <strong className="text-base sm:text-lg font-numbers text-amber-700">
                    %{amortization.effectiveMonthlyRatePct.toFixed(2)}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-white border border-slate-200">
                  <span className="text-[11px] text-slate-500 block">Yıllık Bileşik Maliyet</span>
                  <strong className="text-base sm:text-lg font-numbers text-rose-700">
                    %{amortization.annualCompoundRatePct.toFixed(1)}
                  </strong>
                </div>
              </div>

              {/* 3. DOKUNMATİK AMORTİSMAN ŞELALESİ (Bilinmeyen Gerçek) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3.5">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-[#0E1E38]">
                    Dokunmatik Amortisman Şelalesi (Taksitin İçindeki Gizli Dağılım)
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong>Bu grafik neyi anlatıyor?</strong> Eşit taksitli bir kredide her ay bankaya aynı
                    tutarı ödersin, ancak banka kendi faizini ve devlet vergisini önce tahsil eder. Her
                    dikey sütun bir ayı gösterir; herhangi bir sütuna dokunarak o ay ödediğin paranın nereye
                    gittiğini görebilirsin.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5 text-[11px]">
                    <div className="p-2 rounded-lg bg-blue-50/70 border border-blue-100 flex items-start gap-2">
                      <span className="w-2.5 h-2.5 rounded-xs bg-[#004BFA] mt-1 shrink-0" />
                      <span>
                        <strong className="text-[#0E1E38]">Mavi (Anapara):</strong> Gerçek borcundan düşen
                        kısım (ilk aylarda dar, sonlara doğru büyür).
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-amber-50/70 border border-amber-100 flex items-start gap-2">
                      <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 mt-1 shrink-0" />
                      <span>
                        <strong className="text-[#0E1E38]">Sarı (Faiz):</strong> Bankaya ödediğin kâr payı
                        (ilk aylarda taksitin en büyük kısmını kaplar).
                      </span>
                    </div>
                    {appliesTrTax && (
                      <div className="p-2 rounded-lg bg-rose-50/70 border border-rose-100 flex items-start gap-2">
                        <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 mt-1 shrink-0" />
                        <span>
                          <strong className="text-[#0E1E38]">Kırmızı (Vergi):</strong> Faizin üzerine binen
                          %15 KKDF + %15 BSMV ek yükü.
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* İnteraktif Aylık Sütunlar */}
                <div className="space-y-1">
                  <div className="w-full overflow-x-auto pb-1">
                    <div className="flex items-end gap-1 h-28 min-w-[280px]">
                      {amortization.rows.map((row) => {
                        const total = Math.max(1, row.principalPart + row.interestPart + row.taxPart);
                        const pPct = (row.principalPart / total) * 100;
                        const iPct = (row.interestPart / total) * 100;
                        const tPct = (row.taxPart / total) * 100;
                        const isSelected = row.month === safeInspectedMonth;
                        return (
                          <button
                            key={row.month}
                            type="button"
                            onClick={() => setInspectedMonth(row.month)}
                            title={`${row.month}. Ay`}
                            className={`flex-1 min-w-[8px] h-full flex flex-col justify-end rounded-t-sm overflow-hidden transition-all cursor-pointer ${
                              isSelected
                                ? 'ring-2 ring-[#0E1E38] scale-y-105 opacity-100'
                                : 'opacity-75 hover:opacity-100'
                            }`}
                          >
                            <div style={{ height: `${tPct}%` }} className="w-full bg-rose-500" />
                            <div style={{ height: `${iPct}%` }} className="w-full bg-amber-400" />
                            <div style={{ height: `${pPct}%` }} className="w-full bg-[#004BFA]" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
                    <span>1. Ay (Faiz &amp; Vergi Ağırlıklı)</span>
                    <span>{loanMonths}. Ay (Anapara Ağırlıklı)</span>
                  </div>
                </div>

                {/* Seçili Ay Dökümü + Erken Kapatma Gerçeği */}
                {inspectedRow && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <span className="font-bold text-[#0E1E38]">
                        {inspectedRow.month}. Ay Taksiti ({inspectedRow.payment.toLocaleString('tr-TR')} ₺):
                      </span>
                      <div className="text-slate-600 font-numbers">
                        Anapara <strong className="text-[#004BFA]">{inspectedRow.principalPart.toLocaleString('tr-TR')} ₺</strong> ·
                        Faiz <strong className="text-amber-700">{inspectedRow.interestPart.toLocaleString('tr-TR')} ₺</strong>
                        {appliesTrTax && (
                          <>
                            {' '}· Vergi <strong className="text-rose-700">{inspectedRow.taxPart.toLocaleString('tr-TR')} ₺</strong>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-[11px] text-slate-500 block">
                        Bu ayda erken kapatırsan kurtaracağın faiz+vergi:
                      </span>
                      <strong className="font-numbers text-emerald-700 text-sm">
                        {inspectedRow.remainingFutureInterestAndTax.toLocaleString('tr-TR')} ₺
                      </strong>
                    </div>
                  </div>
                )}

                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Bilinmeyen Gerçek:</strong> İlk 6 ayda ödediğin taksitlerin{' '}
                  <strong className="font-numbers text-[#0E1E38]">%{amortization.earlyInterestSharePct}</strong>’i
                  anaparaya değil faiz ve vergiye gider. Bu kredide toplam faiz+verginin en az yarısını
                  kurtarmak için erken kapatma penceresi ilk{' '}
                  <strong className="font-numbers text-[#004BFA]">{amortization.bestEarlyCloseMonth} ay</strong>dır;
                  vadenin sonlarına doğru erken kapatmanın faiz kazancı neredeyse sıfırlanır.
                </p>
              </div>
            </div>
          </div>

          {/* İstasyon 1 Alt Geçiş */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => completeAndGoToStation(1, 2)}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
            >
              <span>2. İstasyona Geç: Ödeme Ekranında Test Et</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* =========================================================================
          İSTASYON 2: GERÇEK ÖDEME EKRANI (CHECKOUT) ARBİTRAJ SİMÜLASYONU
          ========================================================================= */}
      {activeStation === 2 && (
        <section className="space-y-6 animate-in fade-in duration-200">
          {/* Adım 2 Kısa Rehberi */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                Bu Adımda Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                Sepet tutarını, satıcının peşin indirimini ve aylık likit getirini (mevduat/PPF)
                ayarlayıp gerçek bir ödeme ekranında 3 farklı ödeme yöntemini karşılaştıracaksın.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Elinde nakit varken hangi indirim eşiğinde peşin ödemenin, hangi noktada vade farksız
                taksit + kalan nakdi değerlendirmenin cebinde daha fazla para bıraktığını.
              </p>
            </div>
          </div>

          {/* Üst Ayar Barı (Sepet Tutarı · Peşin İndirim · Aylık Likit Getiri) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#004BFA]" />
                <h3 className="text-sm sm:text-base font-semibold text-[#0E1E38]">
                  Ödeme Ekranı Ayarları (Elinde Bu Nakit Hazırken Hangisi Kazandırır?)
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">
                Kaynak: TBB / Kaya (s. 120–122) & Lusardi-Tufano (Paranın Zaman Değeri)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Sepet / Ürün Tutarı</span>
                  <strong className="font-numbers text-[#0E1E38]">
                    {cartPrice.toLocaleString('tr-TR')} ₺
                  </strong>
                </div>
                <input
                  type="range"
                  min={10000}
                  max={250000}
                  step={5000}
                  value={cartPrice}
                  onChange={(e) => setCartPrice(Number(e.target.value))}
                  aria-label="Sepet tutarı"
                  className="w-full accent-[#004BFA] cursor-pointer"
                />
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Satıcı Peşin İndirimi</span>
                  <strong className="font-numbers text-[#004BFA]">%{cashDiscountPct}</strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={cashDiscountPct}
                  onChange={(e) => setCashDiscountPct(Number(e.target.value))}
                  aria-label="Peşin indirim oranı"
                  className="w-full accent-[#004BFA] cursor-pointer"
                />
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">Aylık Likit Getiri (Mevduat/PPF)</span>
                  <strong className="font-numbers text-emerald-700">
                    %{monthlyLiquidYieldPct.toFixed(1)}/ay
                  </strong>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={5.5}
                  step={0.1}
                  value={monthlyLiquidYieldPct}
                  onChange={(e) => setMonthlyLiquidYieldPct(Number(e.target.value))}
                  aria-label="Aylık likit getiri oranı"
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* CHECKOUT EKRANI: Sol Ödeme Seçenekleri · Sağ Vade Sonu Cüzdan Farkı */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* SOL: 3 GERÇEK ÖDEME SEÇENEĞİ */}
            <div className="lg:col-span-6 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm font-bold text-[#0E1E38]">Ödeme Yöntemi Seç</span>
                <span className="text-xs font-numbers text-slate-500">
                  Sepet: <strong>{cartPrice.toLocaleString('tr-TR')} ₺</strong>
                </span>
              </div>

              {/* Seçenek 1: Vade Farksız Taksit + Kalan Nakdi Değerlendir */}
              <div
                onClick={() => setSelectedCheckoutOption('installment_invest')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedCheckoutOption('installment_invest');
                }}
                className={`p-4 rounded-xl border transition-all cursor-pointer space-y-3 ${
                  selectedCheckoutOption === 'installment_invest'
                    ? 'bg-emerald-50/60 border-emerald-500 ring-2 ring-emerald-500/15'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-sm font-semibold text-[#0E1E38] block">
                        Vade Farksız Taksit + Kalan Nakdi Değerlendir
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {installmentCount} × {checkoutCalc.monthlyInstallment.toLocaleString('tr-TR')} ₺ ·
                        Kalan nakit her ay %{monthlyLiquidYieldPct.toFixed(1)} getiride
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-bold font-numbers text-emerald-700 shrink-0">
                    +{checkoutCalc.installmentNetGain.toLocaleString('tr-TR')} ₺
                  </span>
                </div>

                {/* Taksit Sayısı Seçici */}
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {[3, 6, 9, 12].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setInstallmentCount(n);
                        setSelectedCheckoutOption('installment_invest');
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        installmentCount === n
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      {n} Taksit
                    </button>
                  ))}
                </div>
              </div>

              {/* Seçenek 2: Peşin Öde */}
              <button
                type="button"
                onClick={() => setSelectedCheckoutOption('cash')}
                className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                  selectedCheckoutOption === 'cash'
                    ? 'bg-blue-50/60 border-[#004BFA] ring-2 ring-[#004BFA]/15'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#004BFA] flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-[#0E1E38] block">
                      Peşin Öde {cashDiscountPct > 0 ? `(%${cashDiscountPct} İndirimli)` : '(İndirimsiz)'}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Bugün kasadan çıkan: {checkoutCalc.cashNetOutflow.toLocaleString('tr-TR')} ₺
                    </span>
                  </div>
                </div>
                <span className="text-xs font-bold font-numbers text-[#004BFA] shrink-0">
                  {cashDiscountPct > 0
                    ? `+${checkoutCalc.cashDiscountFutureValue.toLocaleString('tr-TR')} ₺`
                    : '0 ₺'}
                </span>
              </button>

              {/* Seçenek 3: Kredi Kartı Asgari Ödeme (Tuzak Kıyas) */}
              <button
                type="button"
                onClick={() => setSelectedCheckoutOption('cc_min')}
                className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                  selectedCheckoutOption === 'cc_min'
                    ? 'bg-rose-50/70 border-rose-500 ring-2 ring-rose-500/15'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-[#0E1E38] block">
                      Nakdin Yokken Kartla Al + Asgari Öde (%20)
                    </span>
                    <span className="text-[11px] text-slate-500">
                      %4,50 akdi → %5,85 vergili aylık faizle {checkoutCalc.ccMinMonths} ayda kapanır
                    </span>
                  </div>
                </div>
                <span className="text-xs font-bold font-numbers text-rose-700 shrink-0">
                  -{checkoutCalc.ccMinTotalInterestAndTax.toLocaleString('tr-TR')} ₺
                </span>
              </button>
            </div>

            {/* SAĞ: CANLI VADE SONU CÜZDAN FARKI & BAŞABAŞ KURALI */}
            <div className="lg:col-span-6 space-y-4">
              {/* Ana Karar Özeti */}
              <div
                className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
                  selectedCheckoutOption === 'cc_min'
                    ? 'bg-rose-50/70 border-rose-200'
                    : checkoutCalc.installmentAdvantageOverCash >= 0
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-blue-50/70 border-blue-200'
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                  {installmentCount} Ay Sonunda Cüzdan Bilançosu
                </span>

                {selectedCheckoutOption === 'cc_min' ? (
                  <>
                    <div className="text-2xl sm:text-3xl font-bold font-numbers text-rose-700">
                      -{checkoutCalc.ccMinTotalInterestAndTax.toLocaleString('tr-TR')} ₺ Saf Faiz+Vergi Kaybı
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {cartPrice.toLocaleString('tr-TR')} ₺’lik ürün, sadece asgari ödeme yapıldığında{' '}
                      <strong>{checkoutCalc.ccMinMonths} ay</strong> boyunca seni takip eder ve toplamda{' '}
                      <strong className="font-numbers">
                        {checkoutCalc.ccMinTotalPaid.toLocaleString('tr-TR')} ₺
                      </strong>
                      ’ye mal olur.
                    </p>
                  </>
                ) : checkoutCalc.installmentAdvantageOverCash >= 0 ? (
                  <>
                    <div className="text-2xl sm:text-3xl font-bold font-numbers text-emerald-700">
                      Taksit + Değerlendirme +{checkoutCalc.installmentAdvantageOverCash.toLocaleString('tr-TR')} ₺ Önde
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      Peşin ödemek yerine <strong>{installmentCount} vade farksız taksit</strong> yapıp
                      kalan nakdi aylık <strong>%{monthlyLiquidYieldPct.toFixed(1)}</strong> getiride
                      tuttuğunda, son taksit ödendiği gün cebinde{' '}
                      <strong className="font-numbers text-emerald-800">
                        {checkoutCalc.installmentNetGain.toLocaleString('tr-TR')} ₺
                      </strong>{' '}
                      saf kazanç kalır.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-2xl sm:text-3xl font-bold font-numbers text-[#004BFA]">
                      Peşin İndirim +{Math.abs(checkoutCalc.installmentAdvantageOverCash).toLocaleString('tr-TR')} ₺ Önde
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      Satıcının sunduğu <strong>%{cashDiscountPct}</strong> peşin indirim, başabaş eşiği
                      olan <strong>%{checkoutCalc.breakEvenCashDiscountPct}</strong>’in üzerinde! Bu oranda
                      peşin ödemek taksitle değerlendirmekten daha kârlı.
                    </p>
                  </>
                )}

                {/* Başabaş Kuralı Kutusu */}
                <div className="p-3 rounded-xl bg-white/90 border border-black/5 text-xs text-[#0E1E38] leading-relaxed">
                  <strong>Başabaş Kuralı:</strong> Aylık %{monthlyLiquidYieldPct.toFixed(1)} likit
                  getiride ve {installmentCount} taksitte satıcı sana en az{' '}
                  <strong className="font-numbers text-[#004BFA]">
                    %{checkoutCalc.breakEvenCashDiscountPct}
                  </strong>{' '}
                  peşin indirim yapmıyorsa, vade farksız taksit + kalan nakdi değerlendirmek matematiksel
                  olarak daha kazançlıdır.
                </div>
              </div>

              {/* Ay Ay Nakit Çalışma Tablosu (Vade Farksız Taksit + Likit Getiri) */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                <span className="text-xs font-semibold text-[#0E1E38] block">
                  Kalan Nakit Ay Ay Nasıl Kazanç Üretiyor? ({installmentCount} Taksit)
                </span>
                <div className="w-full overflow-x-auto">
                  <table className="w-full text-xs text-left font-numbers">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] text-slate-500">
                        <th className="py-1.5 pr-2 font-medium">Ay</th>
                        <th className="py-1.5 px-2 font-medium">Dönem Başı</th>
                        <th className="py-1.5 px-2 font-medium text-emerald-700">+Getiri</th>
                        <th className="py-1.5 px-2 font-medium text-slate-600">-Taksit</th>
                        <th className="py-1.5 pl-2 font-medium text-right">Kalan Nakit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {checkoutCalc.monthlyBalances.slice(0, 6).map((row) => (
                        <tr key={row.month}>
                          <td className="py-1.5 pr-2 font-semibold text-[#0E1E38]">{row.month}.</td>
                          <td className="py-1.5 px-2 text-slate-600">
                            {row.startingCash.toLocaleString('tr-TR')} ₺
                          </td>
                          <td className="py-1.5 px-2 text-emerald-700 font-semibold">
                            +{row.yieldEarned.toLocaleString('tr-TR')} ₺
                          </td>
                          <td className="py-1.5 px-2 text-slate-600">
                            -{row.installmentPaid.toLocaleString('tr-TR')} ₺
                          </td>
                          <td className="py-1.5 pl-2 text-right font-semibold text-[#0E1E38]">
                            {row.endingCash.toLocaleString('tr-TR')} ₺
                          </td>
                        </tr>
                      ))}
                      {checkoutCalc.monthlyBalances.length > 6 && (
                        <tr className="bg-emerald-50/50 font-semibold">
                          <td className="py-1.5 pr-2 text-emerald-900">{installmentCount}. (Son)</td>
                          <td className="py-1.5 px-2 text-slate-600">
                            {checkoutCalc.monthlyBalances[
                              checkoutCalc.monthlyBalances.length - 1
                            ].startingCash.toLocaleString('tr-TR')}{' '}
                            ₺
                          </td>
                          <td className="py-1.5 px-2 text-emerald-700">
                            +
                            {checkoutCalc.monthlyBalances[
                              checkoutCalc.monthlyBalances.length - 1
                            ].yieldEarned.toLocaleString('tr-TR')}{' '}
                            ₺
                          </td>
                          <td className="py-1.5 px-2 text-slate-600">
                            -{checkoutCalc.monthlyInstallment.toLocaleString('tr-TR')} ₺
                          </td>
                          <td className="py-1.5 pl-2 text-right text-emerald-700">
                            +{checkoutCalc.installmentNetGain.toLocaleString('tr-TR')} ₺
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                  <strong>Altın Şart:</strong> Bu strateji yalnızca elinde{' '}
                  {cartPrice.toLocaleString('tr-TR')} ₺ nakit gerçekten hazırsa ve taksit dışındaki
                  bakiyeyi harcamadan likit enstrümanda tutabiliyorsan kazandırır.
                </p>
              </div>
            </div>
          </div>

          {/* İstasyon 2 Alt Geçiş */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => goToStation(1)}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>1. İstasyona Dön</span>
            </button>
            <button
              type="button"
              onClick={() => completeAndGoToStation(2, 3)}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
            >
              <span>3. İstasyona Geç: Kendi Borç Planını Oluştur</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* =========================================================================
          İSTASYON 3: KENDİ CANLI BORÇ PLANIN (BORÇSUZ PLAN ↔ ÇIKIŞ PUSULASI)
          ========================================================================= */}
      {activeStation === 3 && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 animate-in fade-in duration-200">
          {/* Adım 3 Kısa Rehberi */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                Bu Adımda Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                Şu anki borç durumunu seçeceksin; borcun yoksa güvenli taksit tavanını ve kurallarını,
                aktif borcun varsa borç kalemlerini girip çıkış yöntemini belirleyeceksin.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Gelirine göre aşmaman gereken aylık borç sınırını ve aktif borç varsa Çığ vs. Kartopu
                yöntemleri arasındaki net faiz ve ay farkını (5–12. haftalara canlı aktarılır).
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg sm:text-xl font-semibold text-[#0E1E38] tracking-tight">
                3. Kendi Canlı Borç Planın
              </h3>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#004BFA] bg-blue-50 px-2.5 py-1 rounded-full">
                <Info className="w-3.5 h-3.5" />
                <span>5–12. Haftalara Canlı Senkronize</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Şu anki durumunu seç. İleride borç durumun değişirse hem buradan hem de 5–12. haftaların
              üst şeridinden tek tıkla güncelleyebilirsin; tüm hesaplar anında yeni durumuna uyarlanır.
            </p>
          </div>

          {/* Çift Mod Geçişi (Asla kilitlenmez) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleToggleDebtMode(false)}
              className={`min-h-[54px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                !hasActiveDebt
                  ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/15'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-[#0E1E38] block">
                  Aktif Borcum Yok (Borçsuz Plan)
                </span>
                <span className="text-[11px] text-slate-500">
                  Güvenli taksit tavanımı ve borç kurallarımı belirle
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleToggleDebtMode(true)}
              className={`min-h-[54px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                hasActiveDebt
                  ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/15'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <span className="text-sm font-semibold text-[#0E1E38] block">
                  Aktif Kredi / Kart Borcum Var (Çıkış Planı)
                </span>
                <span className="text-[11px] text-slate-500">
                  Çığ vs. Kartopu kıyaslamasıyla çıkış yöntemini seç
                </span>
              </div>
            </button>
          </div>

          {!hasActiveDebt ? (
            <div className="space-y-5 pt-1">
              <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0E1E38]">
                    Kişisel Güvenli Taksit Tavanın (Maksimum DTI)
                  </span>
                  <span className="text-sm font-bold font-numbers text-[#004BFA]">
                    Gelirin %{safeDebtCeilingPct}’i · En fazla {safeCeilingAmount.toLocaleString('tr-TR')} ₺/ay
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={35}
                  step={5}
                  value={safeDebtCeilingPct}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setSafeDebtCeilingPct(v);
                    saveProgress({ nextSafeCeilingPct: v });
                  }}
                  aria-label="Güvenli taksit tavan yüzdesi"
                  className="w-full accent-[#004BFA] cursor-pointer"
                />
                <p className="text-xs text-slate-600 leading-relaxed">
                  İleride konut veya gelir artıran ekipman gibi üreten bir borç alsan bile toplam aylık
                  taksitlerin <strong>{safeCeilingAmount.toLocaleString('tr-TR')} ₺</strong> sınırını
                  aşmamalıdır.
                </p>
              </div>

              <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-3">
                <h4 className="text-sm font-semibold text-[#0E1E38]">3 Kişisel Borç Kuralım</h4>
                <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                    <span>
                      Gelir üretmeyen, sürekli yakıt/bakım gideri çıkaran gereksiz yükseltmeler için
                      faizli borca girmem.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                    <span>
                      Vade farksız taksiti yalnızca nakdim halihazırda elimdeyse ve kalanı likit
                      enstrümanda değerlendireceksem kullanırım.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                    <span>
                      Kredi çekerek hisse almam; toplam taksit yükümü gelirimin{' '}
                      <strong>%{safeDebtCeilingPct}</strong> tavanının üstüne çıkarmam.
                    </span>
                  </li>
                </ul>

                <label className="pt-2 flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#0E1E38] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedRedLines}
                    onChange={(e) => {
                      setAcceptedRedLines(e.target.checked);
                      saveProgress({ nextAcceptedRedLines: e.target.checked });
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-[#004BFA]"
                  />
                  <span>Bu 3 borç kuralını kendi finansal planıma ekliyorum.</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-5 pt-1">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-[#0E1E38]">Mevcut Borç Kalemlerin</h4>
                  <span
                    className={`text-xs font-semibold font-numbers px-2.5 py-1 rounded-full ${
                      currentActiveDtiPct > safeDebtCeilingPct
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Toplam Taksit: {totalActiveMonthlyDebt.toLocaleString('tr-TR')} ₺/ay (DTI %
                    {currentActiveDtiPct})
                  </span>
                </div>

                {activeDebts.map((debt) => {
                  const effRate = calculateEffectiveMonthlyRate(debt.monthlyNominalRate, true);
                  return (
                    <div
                      key={debt.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-slate-500">Borç Adı</span>
                          <input
                            type="text"
                            value={debt.name}
                            onChange={(e) => handleUpdateDebt(debt.id, { name: e.target.value })}
                            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs text-[#0E1E38]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-slate-500">Kalan Bakiye (₺)</span>
                          <input
                            type="number"
                            min={0}
                            value={debt.balance}
                            onChange={(e) =>
                              handleUpdateDebt(debt.id, {
                                balance: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-numbers text-[#0E1E38]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-slate-500">Aylık Taksit (₺)</span>
                          <input
                            type="number"
                            min={0}
                            value={debt.monthlyPayment}
                            onChange={(e) =>
                              handleUpdateDebt(debt.id, {
                                monthlyPayment: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-numbers text-[#0E1E38]"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] font-medium text-slate-500">
                            Aylık Faiz % <span className="text-slate-400">(Efektif %{effRate})</span>
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={20}
                            step={0.1}
                            value={debt.monthlyNominalRate}
                            onChange={(e) =>
                              handleUpdateDebt(debt.id, {
                                monthlyNominalRate: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-numbers text-[#0E1E38]"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={debt.includedInWeek3Budget}
                            onChange={(e) =>
                              handleUpdateDebt(debt.id, { includedInWeek3Budget: e.target.checked })
                            }
                            className="rounded border-slate-300 text-[#004BFA]"
                          />
                          <span>Bu taksit Hafta 1–3 giderlerimde zaten var (Hafta 5’te çift sayılmasın)</span>
                        </label>

                        {activeDebts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveDebt(debt.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Sil</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={handleAddDebt}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004BFA] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Yeni Borç Kalemi Ekle</span>
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0E1E38]">
                    Aylık Ekstra Borç Kapatma Tutarı (Taksitlere Ek)
                  </span>
                  <strong className="font-numbers text-[#004BFA]">
                    +{extraPayoffBudget.toLocaleString('tr-TR')} ₺/ay
                  </strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(15000, targetInvestMonthly)}
                  step={500}
                  value={extraPayoffBudget}
                  onChange={(e) => setExtraPayoffBudget(Number(e.target.value))}
                  aria-label="Aylık ekstra borç kapatma tutarı"
                  className="w-full accent-[#004BFA] cursor-pointer"
                />
              </div>

              {/* Çığ vs Kartopu */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setPreferredStrategy('avalanche');
                    saveProgress({ nextStrategy: 'avalanche' });
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-3 ${
                    preferredStrategy === 'avalanche'
                      ? 'bg-blue-50/60 border-[#004BFA] ring-2 ring-[#004BFA]/15'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E1E38]">
                      <Flame className="w-4 h-4 text-[#004BFA]" />
                      <span>Çığ (Avalanche) Yöntemi</span>
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#004BFA] text-white">
                      En Az Faiz
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Önce <strong>en yüksek efektif faizli</strong> borcu kapatır (SEC & McAllister 2018).
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] text-slate-500 block">Tahmini Bitiş</span>
                      <strong className="text-base font-numbers text-[#0E1E38]">
                        {avalancheSim.cappedAtMax ? '180+ Ay' : `${avalancheSim.months} Ay`}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] text-slate-500 block">Toplam Faiz+Vergi</span>
                      <strong className="text-base font-numbers text-[#0E1E38]">
                        {avalancheSim.totalInterestPaid.toLocaleString('tr-TR')} ₺
                      </strong>
                    </div>
                  </div>
                  {interestSavedByAvalanche > 0 && (
                    <p className="text-[11px] font-semibold text-emerald-700">
                      Kartopu’na göre {interestSavedByAvalanche.toLocaleString('tr-TR')} ₺ daha az faiz ödersin.
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPreferredStrategy('snowball');
                    saveProgress({ nextStrategy: 'snowball' });
                  }}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer space-y-3 ${
                    preferredStrategy === 'snowball'
                      ? 'bg-blue-50/60 border-[#004BFA] ring-2 ring-[#004BFA]/15'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E1E38]">
                      <Snowflake className="w-4 h-4 text-sky-600" />
                      <span>Kartopu (Snowball) Yöntemi</span>
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-900">
                      Hızlı Motivasyon
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Önce <strong>en küçük bakiyeli</strong> borcu sıfırlar; hızlı sonuçla devamlılık
                    sağlar (Gal & McShane 2012).
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] text-slate-500 block">Tahmini Bitiş</span>
                      <strong className="text-base font-numbers text-[#0E1E38]">
                        {snowballSim.cappedAtMax ? '180+ Ay' : `${snowballSim.months} Ay`}
                      </strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                      <span className="text-[10px] text-slate-500 block">Toplam Faiz+Vergi</span>
                      <strong className="text-base font-numbers text-[#0E1E38]">
                        {snowballSim.totalInterestPaid.toLocaleString('tr-TR')} ₺
                      </strong>
                    </div>
                  </div>
                  {snowballSim.payoffOrder.length > 0 && (
                    <p className="text-[11px] text-slate-600 truncate">
                      İlk kapanan: <strong>{snowballSim.payoffOrder[0]}</strong>
                    </p>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* İstasyon 3 Alt Aksiyon */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => goToStation(2)}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>2. İstasyona Dön</span>
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {!hasActiveDebt && !acceptedRedLines && (
                <span className="text-xs text-amber-700 font-medium text-center sm:text-right">
                  Tamamlamak için 3 borç kuralını onayla.
                </span>
              )}

              <button
                type="button"
                disabled={!canComplete}
                onClick={handleCompleteLesson}
                className={`min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all ${
                  canComplete
                    ? 'bg-[#004BFA] hover:bg-[#003ad1] text-white shadow-md cursor-pointer'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isLessonCompleted
                    ? 'Plan Güncellemesini Kaydet'
                    : 'Borç Planımı Kaydet ve 4. Haftayı Tamamla'}
                </span>
              </button>

              {isLessonCompleted && nextActiveTopic ? (
                <button
                  type="button"
                  onClick={() => router.push(`/akademi/${nextActiveTopic.slug}`)}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>{nextActiveTopic.weekNumber}. Haftaya Geç</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : isLessonCompleted ? (
                <span className="text-xs font-medium text-slate-500 text-center sm:text-right">
                  Sıradaki ders haftaya Pazartesi gelecektir.
                </span>
              ) : null}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
