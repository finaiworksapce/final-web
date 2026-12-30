'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  CheckCircle2,
  GraduationCap,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import { LivingDebtStatusBar } from '@/components/academy/LivingDebtStatusBar';
import {
  ACADEMY_PROFILE_UPDATED_EVENT,
  EMERGENCY_PARK_OPTIONS,
  EffectiveFinancialProfile,
  EmergencyParkType,
  EmergencyProfileRole,
  SavedWeek5EmergencyPlan,
  buildPersonalizedCrisisScenarios,
  computeEffectiveFinancialProfile,
  getNextActiveTopic,
  getRecommendedEmergencyMonths,
  loadSavedWeek5EmergencyPlan,
  persistWeek5EmergencyPlan,
  simulateEmergencyTimeline,
} from '@/data/academy/academy-sync';

type StudioStep = 1 | 2 | 3;

const SHOCK_MONTH = 8;

const STEP_META: Array<{ id: StudioStep; badge: string; title: string }> = [
  { id: 1, badge: '1. Adım', title: 'Kendi Durumun' },
  { id: 2, badge: '2. Adım', title: 'Hedef & Aylık Katkı' },
  { id: 3, badge: '3. Adım', title: 'Park Yeri & Kriz Testi' },
];

const ROLE_OPTIONS: Array<{
  id: EmergencyProfileRole;
  title: string;
  desc: string;
}> = [
  {
    id: 'student',
    title: 'Öğrenci / Yeni Başlayan',
    desc: 'Burs, aile desteği veya yarı zamanlı gelir',
  },
  {
    id: 'employee',
    title: 'Maaşlı Çalışan',
    desc: 'Düzenli bordro ve sabit aylık giderler',
  },
  {
    id: 'business',
    title: 'Serbest Çalışan / İş Sahibi',
    desc: 'Dönemsel tahsilat ve değişken gelir',
  },
];

const fmtTL = (n: number) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;

export function EmergencyFundStudio() {
  const router = useRouter();
  const userCtx = useUser();
  const userId = userCtx?.user?.id || null;
  const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || null;
  const userName = userCtx?.userName ? userCtx.userName.split(' ')[0] : 'Öğrencimiz';

  // Genel Durum & Önceki Haftalarla Senkronizasyon
  const [isInitialized, setIsInitialized] = useState(false);
  const [activeStep, setActiveStep] = useState<StudioStep>(1);
  const [visitedSteps, setVisitedSteps] = useState<number[]>([1]);
  const [isLessonCompleted, setIsLessonCompleted] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const [effectiveProfile, setEffectiveProfile] = useState<EffectiveFinancialProfile | null>(null);
  const [savedUpstreamFingerprint, setSavedUpstreamFingerprint] = useState<string>('');
  const [hasUpstreamDrift, setHasUpstreamDrift] = useState<boolean>(false);

  // Adım 1: Kişisel Durum Profili
  const [role, setRole] = useState<EmergencyProfileRole>('employee');
  const [regularIncome, setRegularIncome] = useState<boolean>(true);
  const [singleEarner, setSingleEarner] = useState<boolean>(true);
  const [highDependents, setHighDependents] = useState<boolean>(false);

  // Adım 2: Hedef & Aylık Katkı
  const [targetMonths, setTargetMonths] = useState<number>(5);
  const [monthlyToFund, setMonthlyToFund] = useState<number>(5000);
  const [currentEmergencyCash, setCurrentEmergencyCash] = useState<number>(0);

  // Adım 3: Park Yeri, Kriz & Zaman Çizelgesi
  const [selectedPark, setSelectedPark] = useState<EmergencyParkType>('ppf');
  const [selectedCrisisIdx, setSelectedCrisisIdx] = useState<number>(0);
  const [timelineMonth, setTimelineMonth] = useState<number>(SHOCK_MONTH);

  // İlk Yükleme
  const hydrateFromStorage = useCallback(() => {
    const effective = computeEffectiveFinancialProfile(userId, userMeta);
    const saved = loadSavedWeek5EmergencyPlan(userId, userMeta);

    setEffectiveProfile(effective);

    if (saved) {
      setRole(saved.role);
      setRegularIncome(saved.regularIncome);
      setSingleEarner(saved.singleEarner);
      setHighDependents(saved.highDependents);
      setTargetMonths(saved.targetMonths);
      setMonthlyToFund(Math.min(saved.monthlyContribution, effective.effectiveInvestCapacity));
      setCurrentEmergencyCash(saved.currentEmergencyCash);
      setSelectedPark(saved.selectedPark);
      setVisitedSteps(
        Array.isArray(saved.visitedSteps) && saved.visitedSteps.length > 0
          ? saved.visitedSteps
          : [1]
      );
      setIsLessonCompleted(saved.isCompleted);
      setSavedUpstreamFingerprint(saved.upstreamFingerprint || '');
      setHasUpstreamDrift(
        Boolean(saved.upstreamFingerprint && saved.upstreamFingerprint !== effective.upstreamFingerprint)
      );
    } else {
      const inferredRole: EmergencyProfileRole =
        effective.effectiveMandatoryFloor <= 12000 ? 'student' : 'employee';
      const inferredRegular = inferredRole !== 'student';
      const inferredSingle = inferredRole !== 'student';
      const recMo = getRecommendedEmergencyMonths({
        role: inferredRole,
        regularIncome: inferredRegular,
        singleEarner: inferredSingle,
        highDependents: false,
      });
      const defaultMonthly =
        effective.effectiveInvestCapacity >= 500
          ? Math.min(
              effective.effectiveInvestCapacity,
              Math.max(500, Math.round((effective.effectiveInvestCapacity * 0.7) / 500) * 500)
            )
          : effective.effectiveInvestCapacity;

      setRole(inferredRole);
      setRegularIncome(inferredRegular);
      setSingleEarner(inferredSingle);
      setHighDependents(false);
      setTargetMonths(recMo);
      setMonthlyToFund(defaultMonthly);
      setCurrentEmergencyCash(0);
      setSelectedPark('ppf');
      setVisitedSteps([1]);
      setIsLessonCompleted(false);
      setSavedUpstreamFingerprint(effective.upstreamFingerprint);
      setHasUpstreamDrift(false);
    }

    setIsInitialized(true);
  }, [userId, userMeta]);

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  // LivingDebtStatusBar veya diğer haftalardan canlı güncelleme geldiğinde tepki ver
  const handleLiveProfileChange = useCallback(
    (nextEffective: EffectiveFinancialProfile) => {
      setEffectiveProfile(nextEffective);
      setMonthlyToFund((prev) => Math.min(prev, nextEffective.effectiveInvestCapacity));
      if (savedUpstreamFingerprint && savedUpstreamFingerprint !== nextEffective.upstreamFingerprint) {
        setHasUpstreamDrift(true);
      }
    },
    [savedUpstreamFingerprint]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onSync = (ev: Event) => {
      const scope = (ev as CustomEvent<{ scope?: string }>)?.detail?.scope;
      if (scope === 'cloud_hydrate') {
        hydrateFromStorage();
        return;
      }
      const nextEff = computeEffectiveFinancialProfile(userId, userMeta);
      handleLiveProfileChange(nextEff);
    };
    window.addEventListener(ACADEMY_PROFILE_UPDATED_EVENT, onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener(ACADEMY_PROFILE_UPDATED_EVENT, onSync);
      window.removeEventListener('storage', onSync);
    };
  }, [userId, userMeta, handleLiveProfileChange, hydrateFromStorage]);

  // Temel sayılar (önceki haftalardan canlı)
  const monthlyMandatoryExpense = Math.max(
    5000,
    effectiveProfile?.effectiveMandatoryFloor ?? 20000
  );
  const monthlySaveCapacity = Math.max(0, effectiveProfile?.effectiveInvestCapacity ?? 8000);
  const hasHighInterestDebt = Boolean(effectiveProfile?.hasHighInterestDebt);
  const hasRentExpense = Boolean(effectiveProfile?.hasRentExpense);
  const hasVehicleExpense = Boolean(effectiveProfile?.hasVehicleExpense);
  const upstreamFingerprint = effectiveProfile?.upstreamFingerprint || '';

  const safeMonthlyToFund = Math.min(monthlyToFund, monthlySaveCapacity);
  const remainingToInvest = Math.max(0, monthlySaveCapacity - safeMonthlyToFund);

  const recommendedMonths = useMemo(
    () =>
      getRecommendedEmergencyMonths({
        role,
        regularIncome,
        singleEarner,
        highDependents,
      }),
    [role, regularIncome, singleEarner, highDependents]
  );

  const targetAmount = targetMonths * monthlyMandatoryExpense;

  // "Eğer" Kişiye Özel Kriz Motoru
  const personalizedCrises = useMemo(
    () =>
      buildPersonalizedCrisisScenarios({
        role,
        regularIncome,
        monthlyMandatoryExpense,
        hasRentExpense,
        hasVehicleExpense,
      }),
    [role, regularIncome, monthlyMandatoryExpense, hasRentExpense, hasVehicleExpense]
  );

  const safeCrisisIdx = Math.min(
    selectedCrisisIdx,
    Math.max(0, personalizedCrises.scenarios.length - 1)
  );
  const activeCrisis = personalizedCrises.scenarios[safeCrisisIdx] || personalizedCrises.scenarios[0];

  const activeParkMeta = useMemo(
    () => EMERGENCY_PARK_OPTIONS.find((p) => p.id === selectedPark) || EMERGENCY_PARK_OPTIONS[2],
    [selectedPark]
  );

  // Adım 2: Tahmini Hedefe Ulaşma Süresi (Günlük Kazandıran Fon hızıyla)
  const etaInfo = useMemo(() => {
    if (currentEmergencyCash >= targetAmount) {
      return { reached: true, months: 0, noContribution: false };
    }
    if (safeMonthlyToFund <= 0 && currentEmergencyCash <= 0) {
      return { reached: false, months: 60, noContribution: true };
    }
    let bal = currentEmergencyCash;
    let months = 0;
    while (bal < targetAmount && months < 60) {
      months += 1;
      bal = bal * 1.034 + safeMonthlyToFund;
    }
    return { reached: false, months, noContribution: safeMonthlyToFund <= 0 };
  }, [currentEmergencyCash, targetAmount, safeMonthlyToFund]);

  const overCashLimit = (recommendedMonths + 3) * monthlyMandatoryExpense;
  const hasExcessCash = currentEmergencyCash > overCashLimit;

  // Adım 3: 24 Aylık Simülasyon
  const simulation = useMemo(
    () =>
      simulateEmergencyTimeline({
        crisis: activeCrisis,
        targetAmount,
        monthlySaveCapacity,
        monthlyToFund: safeMonthlyToFund,
        startCash: currentEmergencyCash,
        parkType: selectedPark,
        shockMonth: SHOCK_MONTH,
      }),
    [
      activeCrisis,
      targetAmount,
      monthlySaveCapacity,
      safeMonthlyToFund,
      currentEmergencyCash,
      selectedPark,
    ]
  );

  // Matematiksel Doğrulama (Karşı-Olgusal Kontrol):
  // Kırmızı uyarıda önerilen her çözümün sonucu GERÇEKTEN yeşile döndürdüğünü test eder.
  const resultEvaluation = useMemo(() => {
    const row = simulation.history[timelineMonth - 1] || simulation.history[0];
    if (timelineMonth < SHOCK_MONTH) {
      return {
        tone: 'info' as const,
        tag: '8. Aya Sürükle',
        title: `${timelineMonth}. Ay Durumu: Kriz Henüz Gelmedi`,
        reasons: [] as string[],
        fixMessage: '',
        extraNote: '',
        row,
      };
    }

    const failedFund = simulation.usedFromInv > 0 || simulation.crisisDebtAdded > 0;
    const parkProblem =
      simulation.burnedInterest > 0 ||
      simulation.marketDropLossOnFund > 0 ||
      activeParkMeta.waitDays > 0;
    const isNegative = failedFund || parkProblem;

    if (!isNegative) {
      let extraNote = '';
      if (selectedPark === 'vadesiz') {
        extraNote =
          'Ancak tüm parayı vadesizde tuttuğun için beklerken %0 getiri aldın; Günlük Kazandıran Fon ile aynı güvenliği günlük getiriyle sağlayabilirsin.';
      } else if (activeCrisis.evening && selectedPark === 'ppf') {
        extraNote =
          'Cuma akşamı anında ödeme için acil fonunun yaklaşık %20 kadarını vadesiz hesapta el altında tutman yeterli.';
      }
      return {
        tone: 'success' as const,
        tag: 'Güvende',
        title: 'Başarılı · Kriz Borçsuz ve Yatırım Bozmadan Atlatıldı',
        reasons: [] as string[],
        fixMessage: '',
        extraNote,
        row,
      };
    }

    const reasons: string[] = [];
    if (simulation.burnedInterest > 0) {
      reasons.push(
        `32 Günlük Vadeli hesabı 28. günde bozduğun için ${fmtTL(simulation.burnedInterest)} faizin yandı.`
      );
    }
    if (simulation.marketDropLossOnFund > 0) {
      reasons.push(
        `Acil paranı dalgalı ${activeParkMeta.title} içinde tuttuğun için kriz anında ${fmtTL(simulation.marketDropLossOnFund)} değer kaybetti.`
      );
    }
    if (activeParkMeta.waitDays > 0) {
      reasons.push(
        `${activeParkMeta.title} sattıktan sonra paranın hesaba geçmesi için ${activeParkMeta.waitDays} iş günü beklemek zorunda kaldın.`
      );
    }
    if (simulation.usedFromInv > 0) {
      reasons.push(
        `Acil fonun (${fmtTL(simulation.preCrisisFund)}) yetmediği için Yatırım Barından ${fmtTL(simulation.usedFromInv)} bozmak zorunda kaldın.`
      );
    }
    if (simulation.crisisDebtAdded > 0) {
      reasons.push(
        `Kalan ${fmtTL(simulation.crisisDebtAdded)} açık için aylık %5,85 vergili kredi kartı borcuna girdin.`
      );
    }

    // Karşı-olgusal testler
    const ppfCheck = simulateEmergencyTimeline({
      crisis: activeCrisis,
      targetAmount,
      monthlySaveCapacity,
      monthlyToFund: safeMonthlyToFund,
      startCash: currentEmergencyCash,
      parkType: 'ppf',
      shockMonth: SHOCK_MONTH,
    });
    const ppfAloneTurnsGreen = ppfCheck.usedFromInv === 0 && ppfCheck.crisisDebtAdded === 0;

    const ppfMaxCheck = simulateEmergencyTimeline({
      crisis: activeCrisis,
      targetAmount,
      monthlySaveCapacity,
      monthlyToFund: monthlySaveCapacity,
      startCash: currentEmergencyCash,
      parkType: 'ppf',
      shockMonth: SHOCK_MONTH,
    });
    const ppfMaxTurnsGreen = ppfMaxCheck.usedFromInv === 0 && ppfMaxCheck.crisisDebtAdded === 0;

    const ppfRaisedTargetCheck = simulateEmergencyTimeline({
      crisis: activeCrisis,
      targetAmount: Math.max(targetAmount, activeCrisis.cost),
      monthlySaveCapacity,
      monthlyToFund: monthlySaveCapacity,
      startCash: currentEmergencyCash,
      parkType: 'ppf',
      shockMonth: SHOCK_MONTH,
    });
    const ppfRaisedTargetTurnsGreen =
      ppfRaisedTargetCheck.usedFromInv === 0 && ppfRaisedTargetCheck.crisisDebtAdded === 0;

    const gapEvenWithPpf = Math.max(0, activeCrisis.cost - ppfCheck.preCrisisFund);
    const targetBelowCrisis = targetAmount < activeCrisis.cost;

    let fixMessage = '';
    if (selectedPark !== 'ppf' && ppfAloneTurnsGreen) {
      fixMessage =
        'Çözüm: Park yerini Günlük Kazandıran Fon yap; hem kayıp/gecikme ortadan kalkar hem de sonucun anında yeşile döner.';
    } else if (parkProblem && !ppfAloneTurnsGreen) {
      if (ppfMaxTurnsGreen) {
        fixMessage = `Çözüm: Hem park yerini Günlük Kazandıran Fon yap (kayıp ve gecikmeyi önlemek için) hem de 2. adımda aylık acil fon katkını artır; tek başına park yerini değiştirmek yetmez çünkü 8. ayda hâlâ ${fmtTL(gapEvenWithPpf)} açık kalıyor.`;
      } else if (targetBelowCrisis && ppfRaisedTargetTurnsGreen) {
        fixMessage = `Çözüm: Park yerini Günlük Kazandıran Fon yap ve 2. adımda hedef süreni kriz tutarının (${fmtTL(activeCrisis.cost)}) üzerine çıkarıp aylık katkını artır; tek başına park yerini değiştirmek 8. aydaki ${fmtTL(gapEvenWithPpf)} açığı kapatmaz.`;
      } else {
        fixMessage = `Çözüm: Park yerini Günlük Kazandıran Fon yap ve 2. adımda aylık katkını tam güce çekip başlangıç kenar paranı artır; mevcut bütçe hızıyla 8. ayda ${fmtTL(gapEvenWithPpf)} açık kalıyor.`;
      }
    } else {
      const maxSamePark = simulateEmergencyTimeline({
        crisis: activeCrisis,
        targetAmount,
        monthlySaveCapacity,
        monthlyToFund: monthlySaveCapacity,
        startCash: currentEmergencyCash,
        parkType: selectedPark,
        shockMonth: SHOCK_MONTH,
      });
      const canFixWithMonthly =
        maxSamePark.usedFromInv === 0 && maxSamePark.crisisDebtAdded === 0;

      const raisedTargetSamePark = simulateEmergencyTimeline({
        crisis: activeCrisis,
        targetAmount: Math.max(targetAmount, activeCrisis.cost),
        monthlySaveCapacity,
        monthlyToFund: monthlySaveCapacity,
        startCash: currentEmergencyCash,
        parkType: selectedPark,
        shockMonth: SHOCK_MONTH,
      });
      const canFixWithTargetAndMonthly =
        raisedTargetSamePark.usedFromInv === 0 && raisedTargetSamePark.crisisDebtAdded === 0;

      const currentGap = Math.max(0, activeCrisis.cost - simulation.preCrisisFund);
      if (canFixWithMonthly) {
        fixMessage = `Çözüm: 2. adımda aylık acil fon katkını artırarak 8. aydaki ${fmtTL(currentGap)} açığı kapatıp sonucu yeşile döndürebilirsin.`;
      } else if (targetBelowCrisis && canFixWithTargetAndMonthly) {
        fixMessage = `Çözüm: 2. adımdaki hedefin (${fmtTL(targetAmount)}) bu krizin (${fmtTL(activeCrisis.cost)}) altında kalıyor; hedef süreni ve aylık katkını yükselterek sonucu yeşile döndürebilirsin.`;
      } else {
        fixMessage = `Çözüm: Aylık katkın en yüksekte olsa bile 8. ayda ${fmtTL(currentGap)} açık kalıyor; bu krizden tam korunmak için başlangıç kenar paranı artırman veya Hafta 2–3'te aylık birikim payını büyütmen gerekir.`;
      }
    }

    return {
      tone: 'error' as const,
      tag: 'Riskli Plan',
      title: 'Olumsuz Sonuç · Krizde Kayıp veya Gecikme Yaşandı',
      reasons,
      fixMessage,
      extraNote: '',
      row,
    };
  }, [
    simulation,
    timelineMonth,
    activeParkMeta,
    selectedPark,
    activeCrisis,
    targetAmount,
    monthlySaveCapacity,
    safeMonthlyToFund,
    currentEmergencyCash,
  ]);

  // Taslak veya Tamamlanmış Planı Kaydet
  const persistCurrentState = useCallback(
    (overrides?: {
      nextStep?: StudioStep;
      nextVisited?: number[];
      nextCompleted?: boolean;
      nextRole?: EmergencyProfileRole;
      nextRegular?: boolean;
      nextSingle?: boolean;
      nextDependents?: boolean;
      nextTargetMonths?: number;
      nextMonthly?: number;
      nextStartCash?: number;
      nextPark?: EmergencyParkType;
    }) => {
      const finalRole = overrides?.nextRole ?? role;
      const finalRegular = overrides?.nextRegular ?? regularIncome;
      const finalSingle = overrides?.nextSingle ?? singleEarner;
      const finalDep = overrides?.nextDependents ?? highDependents;
      const finalMonths = overrides?.nextTargetMonths ?? targetMonths;
      const finalMonthly = Math.min(
        overrides?.nextMonthly ?? safeMonthlyToFund,
        monthlySaveCapacity
      );
      const finalCash = overrides?.nextStartCash ?? currentEmergencyCash;
      const finalPark = overrides?.nextPark ?? selectedPark;
      const finalVisited = overrides?.nextVisited ?? visitedSteps;
      const finalCompleted = overrides?.nextCompleted ?? isLessonCompleted;

      const payload: SavedWeek5EmergencyPlan = {
        version: 1,
        updatedAt: new Date().toISOString(),
        upstreamFingerprint,
        role: finalRole,
        regularIncome: finalRegular,
        singleEarner: finalSingle,
        highDependents: finalDep,
        targetMonths: finalMonths,
        targetAmount: finalMonths * monthlyMandatoryExpense,
        monthlyContribution: finalMonthly,
        currentEmergencyCash: finalCash,
        selectedPark: finalPark,
        visitedSteps: finalVisited,
        isCompleted: finalCompleted,
      };

      persistWeek5EmergencyPlan(payload, userId);
      setSavedUpstreamFingerprint(upstreamFingerprint);
      setHasUpstreamDrift(false);
    },
    [
      role,
      regularIncome,
      singleEarner,
      highDependents,
      targetMonths,
      safeMonthlyToFund,
      monthlySaveCapacity,
      currentEmergencyCash,
      selectedPark,
      visitedSteps,
      isLessonCompleted,
      upstreamFingerprint,
      monthlyMandatoryExpense,
      userId,
    ]
  );

  const goToStep = (step: StudioStep) => {
    const nextVisited = Array.from(new Set([...visitedSteps, step])).sort();
    setActiveStep(step);
    setVisitedSteps(nextVisited);
    persistCurrentState({ nextStep: step, nextVisited });
  };

  const handleProfileFieldChange = (patch: {
    role?: EmergencyProfileRole;
    regularIncome?: boolean;
    singleEarner?: boolean;
    highDependents?: boolean;
  }) => {
    const nextRole = patch.role ?? role;
    const nextRegular = patch.regularIncome ?? regularIncome;
    const nextSingle = patch.singleEarner ?? singleEarner;
    const nextDep = patch.highDependents ?? highDependents;
    const nextRecMo = getRecommendedEmergencyMonths({
      role: nextRole,
      regularIncome: nextRegular,
      singleEarner: nextSingle,
      highDependents: nextDep,
    });

    setRole(nextRole);
    setRegularIncome(nextRegular);
    setSingleEarner(nextSingle);
    setHighDependents(nextDep);
    setTargetMonths(nextRecMo);
    setSelectedCrisisIdx(0);
  };

  const handleSyncDrift = () => {
    const clampedMonthly = Math.min(monthlyToFund, monthlySaveCapacity);
    setMonthlyToFund(clampedMonthly);
    persistCurrentState({ nextMonthly: clampedMonthly });
    setSaveToast('Önceki haftalardaki güncel bütçe ve borç verilerinle eşitlendi.');
    setTimeout(() => setSaveToast(null), 3500);
  };

  const handleCompleteLesson = () => {
    const allVisited = [1, 2, 3];
    setVisitedSteps(allVisited);
    setIsLessonCompleted(true);
    persistCurrentState({ nextVisited: allVisited, nextCompleted: true });
    setSaveToast('5. Hafta Acil Durum Fonu planın kaydedildi.');
    setTimeout(() => setSaveToast(null), 4000);
  };

  const nextActiveTopic = useMemo(() => getNextActiveTopic('1-5'), []);

  // 3 Yatay Bar hesaplaması (ortak TL ölçeği)
  const currentRow = resultEvaluation.row || {
    month: timelineMonth,
    fund: currentEmergencyCash,
    investment: 0,
    debt: 0,
  };
  const displayFund =
    timelineMonth === SHOCK_MONTH ? simulation.preCrisisFund : currentRow.fund;
  const displayInv = currentRow.investment;
  const commonBarMax = Math.max(
    activeCrisis.cost,
    displayFund,
    displayInv,
    targetAmount,
    25000
  );

  const bar1Width = Math.max(4, Math.round((activeCrisis.cost / commonBarMax) * 100));
  const bar2Width =
    displayFund > 0 ? Math.max(4, Math.round((displayFund / commonBarMax) * 100)) : 0;
  const bar3Width =
    displayInv > 0 ? Math.max(4, Math.round((displayInv / commonBarMax) * 100)) : 0;

  const detectedExpenseTags = [
    hasRentExpense ? 'Kira / Barınma' : null,
    hasVehicleExpense ? 'Araç / Ulaşım' : null,
  ].filter(Boolean) as string[];

  if (!isInitialized) {
    return (
      <div className="w-full p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">
        5. Hafta kişisel güvenlik yastığı verilerin hazırlanıyor...
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 font-clash text-[#0E1E38]">
      {/* =========================================================================
          ÜST İMZA BAŞLIK KARTI + ÖNCEKİ HAFTA BAĞLAMI
          ========================================================================= */}
      <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white border border-white/10 shadow-xl shadow-[#0E1E38]/15 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#004BFA]/30 border border-[#5B80FF]/40 text-[11px] font-semibold uppercase tracking-wider text-[#78B8F5]">
              <span>Hafta 5 · Kişiye Özel Güvenlik Yastığı</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight clash-title">
              Acil Durum Fonu Planlayıcı &amp; Kriz Testi
            </h2>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-2xl">
              {userName}, önceki haftalardaki gerçek gelir, gider ve borç verilerin buraya otomatik
              taşındı. 3 kısa adımda kendi yaşam düzenine uygun acil fonunu kur ve kriz anında
              yatırımının korunup korunmadığını canlı test et.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <span className="text-[10px] uppercase tracking-wider text-white/65 block">
                1 Aylık Zorunlu Gider
              </span>
              <strong className="text-sm sm:text-base font-numbers text-white">
                {fmtTL(monthlyMandatoryExpense)}
              </strong>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <span className="text-[10px] uppercase tracking-wider text-white/65 block">
                Aylık Birikim Gücü
              </span>
              <strong className="text-sm sm:text-base font-numbers text-[#78B8F5]">
                {fmtTL(monthlySaveCapacity)}
              </strong>
            </div>
          </div>
        </div>

        {detectedExpenseTags.length > 0 && (
          <div className="relative z-10 mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px] text-white/75">
            <Sparkles className="w-3.5 h-3.5 text-[#78B8F5] shrink-0" />
            <span>
              Hafta 1–3 giderlerinden otomatik algılandı:{' '}
              <strong className="text-white">{detectedExpenseTags.join(', ')}</strong> (3. adımdaki
              kriz senaryoları buna göre şekillenir).
            </span>
          </div>
        )}
      </div>

      {/* HAFTA 4 CANLI BORÇ DURUMU ŞERİDİ */}
      <LivingDebtStatusBar
        contextLabel="Hafta 5 · Acil Durum Fonu"
        onProfileChange={handleLiveProfileChange}
      />

      {/* UPSTREAM DEĞİŞİKLİK (DRIFT) UYARISI */}
      {hasUpstreamDrift && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
            <RefreshCw className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong className="block">Önceki haftalarda bütçen güncellendi.</strong>
              <span>
                1 aylık zorunlu giderin ({fmtTL(monthlyMandatoryExpense)}) veya birikim gücün (
                {fmtTL(monthlySaveCapacity)}) değişti. 5. Hafta hedefini güncel rakamlarla
                eşitleyebilirsin.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSyncDrift}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
          >
            Güncel Bütçeyle Eşitle
          </button>
        </div>
      )}

      {/* KAYIT BİLDİRİMİ */}
      {saveToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* 3 ADIM NAVİGASYON BAR */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {STEP_META.map((step) => {
          const isActive = activeStep === step.id;
          const isVisited = visitedSteps.includes(step.id);
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => goToStep(step.id)}
              className={`min-h-[56px] p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                isActive
                  ? 'bg-[#004BFA] text-white border-[#004BFA] shadow-md shadow-[#004BFA]/20'
                  : isVisited
                  ? 'bg-white border-emerald-300 text-[#0E1E38] hover:border-[#004BFA]/50'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'
              }`}
            >
              <div>
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider block ${
                    isActive ? 'text-white/80' : isVisited ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {step.badge}
                </span>
                <span className="text-xs sm:text-sm font-semibold block">{step.title}</span>
              </div>
              {isVisited && !isActive && (
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          ADIM 1: KENDİ DURUMUNU BELİRLE
          ========================================================================= */}
      {activeStep === 1 && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 animate-in fade-in duration-200">
          {/* Adım 1 Kısa Rehberi */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                Bu Adımda Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                Çalışma şeklini, gelir düzenini ve hane sorumluluğunu işaretleyeceksin.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Neden herkesin 6 aylık sabit bir fona ihtiyacı olmadığını ve 3. adımda karşına
                çıkacak krizlerin kendi hayatına göre nasıl değiştiğini.
              </p>
            </div>
          </div>

          {/* 1. Çalışma / Yaşam Profili */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              1. Çalışma / Yaşam Profilin Hangisi?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ROLE_OPTIONS.map((opt) => {
                const selected = role === opt.id;
                const Icon =
                  opt.id === 'student'
                    ? GraduationCap
                    : opt.id === 'business'
                    ? Briefcase
                    : UserCheck;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      handleProfileFieldChange({
                        role: opt.id,
                        regularIncome: opt.id === 'employee',
                      })
                    }
                    className={`min-h-[76px] p-4 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                      selected
                        ? 'border-[#004BFA] bg-blue-50/50 ring-2 ring-[#004BFA]/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          selected ? 'text-[#004BFA]' : 'text-slate-400'
                        }`}
                      />
                      <strong className="text-xs sm:text-sm text-[#0E1E38]">{opt.title}</strong>
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Gelir Düzeni & 3. Hane Geliri */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                2. Gelir Düzenin Nasıl?
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleProfileFieldChange({ regularIncome: true })}
                  className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    regularIncome
                      ? 'border-[#004BFA] bg-blue-50/50 ring-2 ring-[#004BFA]/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <strong className="text-xs sm:text-sm block text-[#0E1E38]">Düzenli Gelir</strong>
                  <span className="text-[11px] text-slate-500">Her ay belirli günde yatar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleProfileFieldChange({ regularIncome: false })}
                  className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    !regularIncome
                      ? 'border-[#004BFA] bg-blue-50/50 ring-2 ring-[#004BFA]/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <strong className="text-xs sm:text-sm block text-[#0E1E38]">
                    Düzensiz / Değişken
                  </strong>
                  <span className="text-[11px] text-slate-500">Aydan aya farklı gelir</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                3. Hane Geliri Kaç Kişiden Geliyor?
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleProfileFieldChange({ singleEarner: true })}
                  className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    singleEarner
                      ? 'border-[#004BFA] bg-blue-50/50 ring-2 ring-[#004BFA]/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <strong className="text-xs sm:text-sm block text-[#0E1E38]">Tek Maaş / Tek Gelir</strong>
                  <span className="text-[11px] text-slate-500">Ana gelir sana bağlı</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleProfileFieldChange({ singleEarner: false })}
                  className={`min-h-[60px] p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    !singleEarner
                      ? 'border-[#004BFA] bg-blue-50/50 ring-2 ring-[#004BFA]/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <strong className="text-xs sm:text-sm block text-[#0E1E38]">
                    Çift Gelir / Aile Desteği
                  </strong>
                  <span className="text-[11px] text-slate-500">Yedek hane desteği var</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4. Sorumluluk / Sabit Yük */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              4. Bakmakla Yükümlü Olduğun Kişi veya Yüksek Sabit Giderin Var mı?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleProfileFieldChange({ highDependents: false })}
                className={`min-h-[58px] p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  !highDependents
                    ? 'border-[#004BFA] bg-blue-50/50 ring-2 ring-[#004BFA]/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <strong className="text-xs sm:text-sm block text-[#0E1E38]">
                  Hayır · Yalnız / Düşük Sabit Yük
                </strong>
                <span className="text-[11px] text-slate-500">
                  Zorunlu masrafları gerektiğinde hızlıca kısabilirsin
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleProfileFieldChange({ highDependents: true })}
                className={`min-h-[58px] p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  highDependents
                    ? 'border-[#004BFA] bg-blue-50/50 ring-2 ring-[#004BFA]/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <strong className="text-xs sm:text-sm block text-[#0E1E38]">
                  Evet · Aile / Çocuk / Yüksek Sabit Yük
                </strong>
                <span className="text-[11px] text-slate-500">
                  Kira, okul, bakım gibi ertelenemez ödemeler ağırlıkta
                </span>
              </button>
            </div>
          </div>

          {/* Adım 1 Canlı Öneri + İleri Geçiş */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                Seçtiğin Profile Göre Kişisel Çıktın
              </span>
              <p className="text-sm sm:text-base font-bold text-[#0E1E38] font-numbers">
                Önerilen Hedef: {recommendedMonths} Ay ({fmtTL(recommendedMonths * monthlyMandatoryExpense)})
              </p>
              <span className="text-xs text-[#004BFA] font-medium block">
                {personalizedCrises.badge}
              </span>
            </div>
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer shrink-0"
            >
              <span>2. Adıma Geç: Hedefini Belirle</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* =========================================================================
          ADIM 2: HEDEFİNİ VE AYLIK KATKINI BELİRLE
          ========================================================================= */}
      {activeStep === 2 && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 animate-in fade-in duration-200">
          {/* Adım 2 Kısa Rehberi */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                Bu Adımda Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                Kendini kaç ay idare edecek bir acil durum fonu kurmak istediğini ve her ay ne
                kadarını bu fona ayıracağını seçeceksin.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Acil durum fonuna ayırdığın tutarın hedefe ulaşma hızını ve önceki haftadaki yatırım
                payınla nasıl dengelendiğini.
              </p>
            </div>
          </div>

          {/* Hafta 4 Yüksek Faizli Borç Öncelik Uyarısı (SEC İlkesi) */}
          {hasHighInterestDebt && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs leading-relaxed text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <strong className="block text-sm">
                  Önemli Sıra Uyarısı (Hafta 4 Bağlantısı)
                </strong>
                <p>
                  Hafta 4 profilinde yüksek faizli borcun görünüyor. Önce{' '}
                  <strong>1 aylık küçük bir acil fon</strong> ({fmtTL(monthlyMandatoryExpense)})
                  ayırıp ardından yüksek faizli borcunu kapatmak, büyük bir fonu bekletip borç
                  faizi ödemekten çok daha kârlıdır. Borcun bittiğinde fonunu{' '}
                  <strong>{recommendedMonths} aya</strong> tamamlarsın.
                </p>
              </div>
            </div>
          )}

          {/* 3 Net Kaydırıcı */}
          <div className="space-y-4">
            {/* 1. Hedef Süre */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <strong className="text-sm text-[#0E1E38] block">
                    Kendini Kaç Ay İdare Edecek Fon Kurmak İstiyorsun?
                  </strong>
                  <span className="text-xs text-slate-600">
                    1 aylık zorunlu giderin:{' '}
                    <strong className="font-numbers text-[#0E1E38]">
                      {fmtTL(monthlyMandatoryExpense)}
                    </strong>{' '}
                    · 1. adımdaki profiline göre önerilen süre:{' '}
                    <strong className="text-[#004BFA]">{recommendedMonths} ay</strong>
                  </span>
                </div>
                <strong className="text-base sm:text-lg font-numbers text-[#004BFA]">
                  {targetMonths} Ay · {fmtTL(targetAmount)}
                </strong>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                step={1}
                value={targetMonths}
                onChange={(e) => setTargetMonths(Number(e.target.value))}
                aria-label="Acil durum fonu hedef süresi"
                className="w-full accent-[#004BFA] cursor-pointer"
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>2 Ay (Başlangıç)</span>
                <span>{recommendedMonths} Ay (Profiline Önerilen)</span>
                <span>12 Ay (Çok Temkinli)</span>
              </div>
            </div>

            {/* 2. Aylık Katkı */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <strong className="text-sm text-[#0E1E38] block">
                    Acil Durum Fonuna Aylık Kaç TL Ayırabilirsin?
                  </strong>
                  <span className="text-xs text-slate-600">
                    Hafta 3 ve 4 verilerine göre aylık toplam birikim kapasiten:{' '}
                    <strong className="font-numbers text-[#0E1E38]">
                      {fmtTL(monthlySaveCapacity)}
                    </strong>
                  </span>
                </div>
                <strong className="text-base sm:text-lg font-numbers text-[#004BFA]">
                  {fmtTL(safeMonthlyToFund)} / ay
                </strong>
              </div>

              {monthlySaveCapacity > 0 ? (
                <>
                  <input
                    type="range"
                    min={0}
                    max={monthlySaveCapacity}
                    step={monthlySaveCapacity >= 500 ? 500 : 100}
                    value={safeMonthlyToFund}
                    onChange={(e) => setMonthlyToFund(Number(e.target.value))}
                    aria-label="Aylık acil durum fonu katkısı"
                    className="w-full accent-[#004BFA] cursor-pointer"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs">
                    <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-600">Acil Fona Giden:</span>
                      <strong className="font-numbers text-[#004BFA]">
                        {fmtTL(safeMonthlyToFund)} / ay
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                      <span className="text-slate-600">Yatırıma Devam Eden:</span>
                      <strong className="font-numbers text-emerald-700">
                        {fmtTL(remainingToInvest)} / ay
                      </strong>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                  Şu anki bütçe ve borç verilerine göre aylık ek birikim kapasiten 0 ₺ görünüyor.
                  Yukarıdaki borç şeridini veya Hafta 2–3 bütçeni güncellediğinde bu alan otomatik
                  açılır; şimdilik elindeki hazır nakit ile kriz testini yapabilirsin.
                </div>
              )}
            </div>

            {/* 3. Şu An Elde Hazır Nakit */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <strong className="text-sm text-[#0E1E38] block">
                    Şu An Acil Durum İçin Kenarda Hazır Paran Var mı?
                  </strong>
                  <span className="text-xs text-slate-600">
                    Yoksa 0 ₺ bırak; varsa mevcut tutarını seçerek gerçek başlangıç noktanı gör.
                  </span>
                </div>
                <strong className="text-base sm:text-lg font-numbers text-[#0E1E38]">
                  {fmtTL(currentEmergencyCash)}
                </strong>
              </div>
              <input
                type="range"
                min={0}
                max={250000}
                step={2500}
                value={currentEmergencyCash}
                onChange={(e) => setCurrentEmergencyCash(Number(e.target.value))}
                aria-label="Mevcut hazır acil durum parası"
                className="w-full accent-[#004BFA] cursor-pointer"
              />
            </div>
          </div>

          {/* Hedefe Ulaşma Özeti + Fazla Nakit Uyarısı */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm leading-relaxed space-y-1.5">
            {etaInfo.reached ? (
              <p className="text-emerald-800 font-medium">
                <strong>Hedefin şimdiden hazır!</strong> Aylık birikiminin tamamı ({fmtTL(monthlySaveCapacity)})
                doğrudan yatırıma akabilir.
              </p>
            ) : etaInfo.noContribution ? (
              <p className="text-amber-800 font-medium">
                Aylık katkı 0 ₺ olduğu için fonun büyümez. Hedefe ulaşmak için aylık katkı tutarını
                artırabilirsin.
              </p>
            ) : (
              <p className="text-slate-700">
                Ayda <strong className="font-numbers text-[#0E1E38]">{fmtTL(safeMonthlyToFund)}</strong>{' '}
                aktarımla <strong className="font-numbers text-[#004BFA]">{fmtTL(targetAmount)}</strong>{' '}
                hedefine yaklaşık{' '}
                <strong className="font-numbers text-[#0E1E38]">
                  {etaInfo.months >= 60 ? '60+ ayda' : `${etaInfo.months} ayda`}
                </strong>{' '}
                ulaşırsın.
              </p>
            )}

            {hasExcessCash && (
              <p className="text-xs text-amber-800">
                <strong>Fazla Nakit Notu:</strong> Profiline önerilen güvenli sınırın (
                {fmtTL(overCashLimit)}) üzerinde nakit tutuyorsun; acil durum sınırını aşan kısmı
                uzun vadeli yatırıma aktarmak enflasyon karşısında alım gücünü daha iyi korur.
              </p>
            )}
          </div>

          {/* Adım 2 Alt Navigasyon */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => goToStep(1)}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>1. Adıma Dön</span>
            </button>
            <button
              type="button"
              onClick={() => goToStep(3)}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
            >
              <span>3. Adıma Geç: Park Yeri &amp; Kriz Testi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* =========================================================================
          ADIM 3: PARK YERİ + PROFİLE ÖZEL KRİZ + ZAMAN ÇİZELGESİ + 3 YATAY BAR + SONUÇ
          ========================================================================= */}
      {activeStep === 3 && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 animate-in fade-in duration-200">
          {/* Adım 3 Kısa Rehberi */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                Bu Adımda Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                Acil fonunu tutacağın yeri ve profiline özel hazırlanan krizlerden birini seçip
                zaman çubuğunu sürükleyeceksin.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Kriz geldiğinde fonunun yetip yetmediğini, yanlış park yerinin nasıl kayıp veya
                gecikme yarattığını ve yatırımının korunup korunmadığını.
              </p>
            </div>
          </div>

          {/* 1. Park Yeri Seçimi */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              1. Acil Durum Fonunu Nerede Tutacaksın?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {EMERGENCY_PARK_OPTIONS.map((park) => {
                const selected = selectedPark === park.id;
                return (
                  <button
                    key={park.id}
                    type="button"
                    onClick={() => setSelectedPark(park.id)}
                    className={`min-h-[70px] p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                      selected
                        ? 'border-[#004BFA] bg-blue-50/60 ring-2 ring-[#004BFA]/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <strong className="text-xs sm:text-sm text-[#0E1E38]">{park.title}</strong>
                      {park.recommended && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#004BFA] text-white shrink-0">
                          Önerilen
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-600 block leading-snug">
                      {park.shortNote}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Profiline Özel Kriz Senaryosu ("Eğer" Motoru) */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Test Edeceğin Kriz Senaryosunu Seç
              </label>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#004BFA] text-[11px] font-semibold">
                {personalizedCrises.badge}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {personalizedCrises.scenarios.map((sc, idx) => {
                const selected = safeCrisisIdx === idx;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setSelectedCrisisIdx(idx);
                      if (timelineMonth < SHOCK_MONTH) setTimelineMonth(SHOCK_MONTH);
                    }}
                    className={`min-h-[82px] p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                      selected
                        ? 'border-rose-500 bg-rose-50/50 ring-2 ring-rose-500/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-[#0E1E38] leading-snug">
                        {sc.title}
                      </span>
                      <strong className="text-xs font-numbers text-rose-600 shrink-0">
                        {fmtTL(sc.cost)}
                      </strong>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{sc.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Zaman Kaydırma Çizelgesi + 3 Yatay Bar (Ortak Ölçek) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-5">
            {/* Zaman Çubuğu */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#0E1E38]">
                  Zaman Çizelgesi (1 → 24 Ay)
                </span>
                <span
                  className={`px-3 py-1 rounded-full font-numbers text-xs font-bold ${
                    timelineMonth === SHOCK_MONTH
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#004BFA] text-white'
                  }`}
                >
                  {timelineMonth === SHOCK_MONTH
                    ? `${timelineMonth}. Ay (KRİZ ANI)`
                    : `${timelineMonth}. Ay`}
                </span>
              </div>

              <input
                type="range"
                min={1}
                max={24}
                step={1}
                value={timelineMonth}
                onChange={(e) => setTimelineMonth(Number(e.target.value))}
                aria-label="Zaman çizelgesi ayı"
                className="w-full accent-[#004BFA] cursor-pointer"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setTimelineMonth(1)}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 bg-white hover:border-[#004BFA] text-slate-700 font-medium cursor-pointer"
                >
                  1. Ay (Başlangıç)
                </button>
                <button
                  type="button"
                  onClick={() => setTimelineMonth(SHOCK_MONTH)}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold cursor-pointer"
                >
                  8. Ay · Kriz Anına Git
                </button>
                <button
                  type="button"
                  onClick={() => setTimelineMonth(24)}
                  className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 bg-white hover:border-[#004BFA] text-slate-700 font-medium cursor-pointer"
                >
                  24. Ay (2 Yıl Sonu)
                </button>
              </div>
            </div>

            {/* 3 Bar Açıklaması */}
            <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
              <Info className="w-4 h-4 text-[#004BFA] shrink-0 mt-0.5" />
              <p>
                <strong>Bu 3 bar neyi gösteriyor?</strong> Üç çubuk aynı TL ölçeğinde çizilir.{' '}
                <strong className="text-rose-700">1. Bar</strong> krizin faturasını,{' '}
                <strong className="text-[#004BFA]">2. Bar</strong> ay ilerledikçe biriken acil
                fonunu, <strong className="text-emerald-700">3. Bar</strong> ise yatırım birikimini
                gösterir. 8. ayda 2. Bar 1. Bardan kısaysa açık 3. Bardan (yatırımından) veya
                borçtan kapatılır.
              </p>
            </div>

            {/* 3 YATAY BAR */}
            <div className="space-y-4">
              {/* Bar 1: İhtiyaç Barı */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-bold text-rose-700">
                    1. İhtiyaç Barı{' '}
                    <span className="font-normal text-slate-500 text-xs">
                      (Krizi atlatmak için gereken tutar)
                    </span>
                  </span>
                  <strong className="font-numbers text-rose-700">
                    {fmtTL(activeCrisis.cost)}
                  </strong>
                </div>
                <div className="h-5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    style={{ width: `${bar1Width}%` }}
                    className="h-full rounded-full bg-rose-500 transition-all duration-300"
                  />
                </div>
              </div>

              {/* Bar 2: Acil Durum Fonu Barı */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-bold text-[#004BFA]">
                    2. Acil Durum Fonu Barı{' '}
                    <span className="font-normal text-slate-500 text-xs">
                      {timelineMonth === SHOCK_MONTH
                        ? `(Kriz anında hazır: ${fmtTL(simulation.preCrisisFund)} → Ödeme sonrası kalan: ${fmtTL(currentRow.fund)})`
                        : `(Hedef: ${fmtTL(targetAmount)} · ${activeParkMeta.title})`}
                    </span>
                  </span>
                  <strong className="font-numbers text-[#004BFA]">
                    {timelineMonth === SHOCK_MONTH
                      ? `${fmtTL(simulation.preCrisisFund)} → ${fmtTL(currentRow.fund)}`
                      : fmtTL(currentRow.fund)}
                  </strong>
                </div>
                <div className="h-5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    style={{ width: `${bar2Width}%` }}
                    className="h-full rounded-full bg-[#004BFA] transition-all duration-300"
                  />
                </div>
              </div>

              {/* Bar 3: Yatırım Barı */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-bold text-emerald-700">
                    3. Yatırım Barı{' '}
                    <span className="font-normal text-slate-500 text-xs">
                      {timelineMonth >= SHOCK_MONTH && simulation.usedFromInv > 0
                        ? `(Acil fon yetmediği için ${fmtTL(simulation.usedFromInv)} bozuldu!)`
                        : '(Hafta 3 yatırım payın + fon dolunca eklenenler)'}
                    </span>
                  </span>
                  <strong className="font-numbers text-emerald-700">
                    {fmtTL(displayInv)}
                  </strong>
                </div>
                <div className="h-5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    style={{ width: `${bar3Width}%` }}
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4. EN ALTTA SONUÇ KARTI (Olumsuz → Kırmızı · Başarılı → Yeşil) */}
          <div
            className={`p-4 sm:p-5 rounded-2xl border-2 space-y-2.5 text-xs sm:text-sm leading-relaxed ${
              resultEvaluation.tone === 'error'
                ? 'border-rose-500 bg-rose-50/60 text-slate-800'
                : resultEvaluation.tone === 'success'
                ? 'border-emerald-500 bg-emerald-50/60 text-slate-800'
                : 'border-[#004BFA] bg-blue-50/50 text-slate-800'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {resultEvaluation.tone === 'error' ? (
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                ) : resultEvaluation.tone === 'success' ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Info className="w-5 h-5 text-[#004BFA] shrink-0" />
                )}
                <strong
                  className={`text-sm sm:text-base ${
                    resultEvaluation.tone === 'error'
                      ? 'text-rose-700'
                      : resultEvaluation.tone === 'success'
                      ? 'text-emerald-800'
                      : 'text-[#004BFA]'
                  }`}
                >
                  {resultEvaluation.title}
                </strong>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  resultEvaluation.tone === 'error'
                    ? 'border-rose-400 text-rose-700 bg-white'
                    : resultEvaluation.tone === 'success'
                    ? 'border-emerald-400 text-emerald-700 bg-white'
                    : 'border-blue-300 text-[#004BFA] bg-white'
                }`}
              >
                {resultEvaluation.tag}
              </span>
            </div>

            {resultEvaluation.tone === 'info' && (
              <p>
                Şu an acil durum fonun{' '}
                <strong className="font-numbers text-[#0E1E38]">{fmtTL(currentRow.fund)}</strong>{' '}
                seviyesinde birikiyor. Zaman çizelgesini <strong>8. aya</strong> çekerek{' '}
                <strong>{activeCrisis.title}</strong> ({fmtTL(activeCrisis.cost)}) krizinde neler
                yaşandığını canlı gör.
              </p>
            )}

            {resultEvaluation.tone === 'error' && (
              <div className="space-y-2">
                <p>{resultEvaluation.reasons.join(' ')}</p>
                <p className="font-semibold text-[#0E1E38] pt-1 border-t border-rose-200/80">
                  {resultEvaluation.fixMessage}
                </p>
              </div>
            )}

            {resultEvaluation.tone === 'success' && (
              <p>
                <strong>{activeCrisis.title}</strong> ({fmtTL(activeCrisis.cost)}) krizi geldiğinde
                2. Bardaki acil durum fonun ({fmtTL(simulation.preCrisisFund)}) tüm faturayı tek
                seferde karşıladı.{' '}
                <strong>3. Bardaki {fmtTL(displayInv)} yatırımına hiç dokunulmadı</strong> ve kredi
                borcuna düşmedin.{' '}
                {resultEvaluation.extraNote && (
                  <span className="text-slate-700">{resultEvaluation.extraNote}</span>
                )}
              </p>
            )}
          </div>

          {/* Adım 3 Alt Aksiyon ve Haftayı Tamamla */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => goToStep(2)}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>2. Adıma Dön</span>
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={handleCompleteLesson}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isLessonCompleted
                    ? 'Acil Durum Planımı Güncelle'
                    : 'Acil Durum Planımı Kaydet ve 5. Haftayı Tamamla'}
                </span>
              </button>

              {isLessonCompleted && nextActiveTopic ? (
                <button
                  type="button"
                  onClick={() => router.push(`/akademi/${nextActiveTopic.slug}`)}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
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
