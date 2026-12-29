'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Flame,
  Info,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Snowflake,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import {
  ACADEMY_PROFILE_UPDATED_EVENT,
  ActiveDebtItem,
  DebtClassification,
  PayoffStrategy,
  SavedWeek4DebtProfile,
  calculateAnnualCompoundRate,
  calculateEffectiveMonthlyRate,
  calculateRealAnnualRate,
  computeEffectiveFinancialProfile,
  getNextActiveTopic,
  persistWeek4DebtProfile,
  simulateDebtPayoff,
} from '@/data/academy/academy-sync';

interface DebtScenarioCard {
  id: string;
  order: number;
  title: string;
  tag: string;
  summary: string;
  /** Örnek kredi / harcama tutarı (TL) */
  principalAmount: number;
  /** Varsayılan aylık taksit / ödeme yükü (TL) — gelire göre ölçeklenebilir */
  defaultMonthlyInstallment: number;
  /** Taksit kaydırıcısı aktif mi (Kırılma Noktası Deneyi)? */
  hasInstallmentSlider?: boolean;
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  /** Aylık akdi faiz (%) */
  monthlyNominalRate: number;
  /** TR KKDF + BSMV (×1,30) uygulanıyor mu? */
  appliesTrTax: boolean;
  /** Varlık / gelir üretimi sınıfı */
  assetProduction: 'productive' | 'neutral' | 'depreciating';
  assetLabel: string;
  /** Bütçe dışı teorik temel sınıflandırma */
  baseClassification: DebtClassification;
  /** Akademik / resmi kaynak referansı */
  sourceRef: string;
  /** Röntgen açıklaması */
  baseInsight: string;
  /** DTI eşiği aşıldığında (aşırı yük) gösterilecek özel uyarı */
  overloadWarning: string;
}

const SCENARIO_CARDS: DebtScenarioCard[] = [
  {
    id: 'cc-min-holiday',
    order: 1,
    title: 'Kredi Kartı Asgari Ödeme / Nakit Avansla Tatil',
    tag: 'Tüketim · Bileşik Faiz Tuzağı',
    summary:
      '40.000 ₺ tatil harcamasını nakit avansla çekip her ay sadece asgari tutarı ödeyerek borcu ileriye atmak.',
    principalAmount: 40000,
    defaultMonthlyInstallment: 4800,
    monthlyNominalRate: 4.75,
    appliesTrTax: true,
    assetProduction: 'depreciating',
    assetLabel: 'Varlık Üretmez (Tüketim)',
    baseClassification: 'bad',
    sourceRef: 'TBB / Dr. Ferudun Kaya & Lusardi-Tufano',
    baseInsight:
      'Tatil biter ama borç kalır. Türkiye’de aylık akdi faize %15 KKDF + %15 BSMV (×1,30) eklendiğinde efektif yıllık bileşik maliyet enflasyonu katlayarak serbest nakdini eritir.',
    overloadWarning:
      'Bu borç zaten yapısından dolayı Kötü Borçtur; üstelik bütçendeki nefes alanını doğrudan boğuyor.',
  },
  {
    id: 'loan-for-stocks',
    order: 2,
    title: 'Kredi Çekip Borsa / Hisse Almak (Kaldıraç)',
    tag: 'Yüksek Risk · Çifte Sıkışma',
    summary:
      '“Borsa zaten krediden çok kazandırır” düşüncesiyle 100.000 ₺ tüketici kredisi çekip tek seferde hisse almak.',
    principalAmount: 100000,
    defaultMonthlyInstallment: 11800,
    monthlyNominalRate: 4.15,
    appliesTrTax: true,
    assetProduction: 'neutral',
    assetLabel: 'Volatil Varlık · Sabit Borç',
    baseClassification: 'bad',
    sourceRef: 'ABD SEC (Margin / Borrowing to Invest) & SPK İlkesi',
    baseInsight:
      'SEC’nin en sert uyardığı tuzak: Piyasa %30 düştüğünde portföyün erirken bankanın sabit taksiti ve vergili faizi kuruşu kuruşuna devam eder. Dipten zararına satışa zorlanırsın.',
    overloadWarning:
      'Borçla piyasaya girmek her gelir seviyesinde Kötü Borçtur; taksit yükün bütçeni daha ilk dalgada kilitler.',
  },
  {
    id: 'zero-rate-phone',
    order: 3,
    title: 'Vade Farksız 6 Taksitle Telefon / Elektronik',
    tag: 'Koşullu · Taksit Birikimi Riski',
    summary:
      'İhtiyacın olan bir cihazı peşin yerine vade farksız 6 taksite bölmek — ancak bütçendeki diğer taksitlerle birlikte.',
    principalAmount: 30000,
    defaultMonthlyInstallment: 5000,
    monthlyNominalRate: 0,
    appliesTrTax: false,
    assetProduction: 'depreciating',
    assetLabel: 'Değer Kaybeden Tüketim',
    baseClassification: 'gray',
    sourceRef: 'TBB / Kaya (Faizsiz Kısa Vadeli Kredi İşlevi)',
    baseInsight:
      'Enflasyon ortamında %0 faiz kağıt üstünde avantajlıdır; ancak ürün değer kaybeder. Eğer bu taksit Hafta 3 istek bütçenin içinde kalıyorsa yönetilebilir Gri Alan, yatırım payını yiyorsa Kötü Borçtur.',
    overloadWarning:
      'Vade farksız bile olsa bu taksit senin bütçende güvenli eşiği aşıyor — üst üste binen küçük taksitler serbest nakdi sıfırlar!',
  },
  {
    id: 'high-rate-car',
    order: 4,
    title: 'Yüksek Faizli Bireysel Taşıt Kredisi',
    tag: 'Çift Gider · Değer + Bakım Yükü',
    summary:
      'Gelir üretmeyen (iş aracı olmayan) bir otomobil için yüksek faizli 24 ay vadeli taşıt kredisine girmek.',
    principalAmount: 350000,
    defaultMonthlyInstallment: 24500,
    monthlyNominalRate: 3.85,
    appliesTrTax: true,
    assetProduction: 'depreciating',
    assetLabel: 'Nakit Çıkışı Yaratan Varlık',
    baseClassification: 'bad',
    sourceRef: 'SEC Roadmap & OECD/INFE Bütçe Kapasitesi',
    baseInsight:
      'Otomobil kredi taksitinin yanında yakıt, kasko, MTV ve bakım gideri de doğurur. Gelir üretmiyorsa ve aylık gelirin büyük dilimini yutuyorsa birikim ve yatırım kapasiteni yıllarca durdurur.',
    overloadWarning:
      'Bu taksit tek başına aylık gelirinin çok büyük bir kısmını yutuyor; yakıt ve sigorta eklendiğinde bütçe açığı kaçınılmaz olur.',
  },
  {
    id: 'sub-inflation-mortgage',
    order: 5,
    title: 'Enflasyon Altı Sabit Faizli Konut Kredisi',
    tag: 'Kırılma Noktası Deneyi · DTI Testli',
    summary:
      'Oturacağın veya kira üretecek bir ev için enflasyonun altında sabit faizli uzun vadeli konut kredisi kullanmak.',
    principalAmount: 1500000,
    defaultMonthlyInstallment: 12000,
    hasInstallmentSlider: true,
    sliderMin: 6000,
    sliderMax: 45000,
    sliderStep: 1000,
    monthlyNominalRate: 1.95,
    appliesTrTax: false, // Konut kredisi KKDF/BSMV muaftır (TR mevzuatı)
    assetProduction: 'productive',
    assetLabel: 'Kalıcı Varlık / Kira Kalkanı',
    baseClassification: 'good',
    sourceRef: 'OECD/INFE & SEC Net Servet Yaklaşımı',
    baseInsight:
      'Konut kredisi Türkiye’de KKDF/BSMV’den muaftır ve enflasyon altı sabit faizle reel borç yükü zamanla erir. ANCAK iyi borç olmasının tek şartı aylık taksitin bütçeni boğmamasıdır!',
    overloadWarning:
      'DİKKAT — Kırılma Noktası Aşıldı! Teoride "İyi Borç" olan konut kredisi bile senin Hafta 3 gelirinin %40’ını aştığında seni nakit krizine sokan Kötü Borca (Aşırı Yük) dönüşür.',
  },
  {
    id: 'skill-equipment-loan',
    order: 6,
    title: 'Gelir Artıran Ekipman / Mesleki Sertifika Kredisi',
    tag: 'Üreten Kaldıraç · İnsan Sermayesi',
    summary:
      'Gelirini doğrudan artıracak bir iş ekipmanı (bilgisayar, kamera, atölye aracı) veya mesleki yetkinlik için kontrollü kredi.',
    principalAmount: 45000,
    defaultMonthlyInstallment: 4500,
    hasInstallmentSlider: true,
    sliderMin: 2000,
    sliderMax: 25000,
    sliderStep: 500,
    monthlyNominalRate: 2.4,
    appliesTrTax: true,
    assetProduction: 'productive',
    assetLabel: 'Gelir Musluğunu Büyüten Kaldıraç',
    baseClassification: 'good',
    sourceRef: 'Lusardi & Mitchell (2014) İnsan Sermayesi',
    baseInsight:
      'Borç bittiğinde geriye aylık gelirini artıran bir beceri veya üretim aracı kalıyorsa ve taksit bütçeni sarsmıyorsa bu gerçek bir "Üreten Borç" kaldıracıdır.',
    overloadWarning:
      'DİKKAT — Geri dönüşü olan bir yatırım bile taksiti senin gelir kapasiteni boğuyorsa nakit akışını kırar; daha küçük tutar veya birikimle başlamak gerekir.',
  },
];

const CLASSIFICATION_META: Record<
  DebtClassification,
  {
    label: string;
    shortLabel: string;
    badgeBg: string;
    badgeText: string;
    borderActive: string;
    btnActive: string;
  }
> = {
  good: {
    label: 'İyi Borç (Üreten)',
    shortLabel: 'İyi Borç',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-800',
    borderActive: 'border-emerald-500 ring-2 ring-emerald-500/15',
    btnActive: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
  },
  gray: {
    label: 'Gri Alan (Koşullu)',
    shortLabel: 'Gri Alan',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-900',
    borderActive: 'border-amber-500 ring-2 ring-amber-500/15',
    btnActive: 'bg-amber-500 text-white border-amber-500 shadow-sm',
  },
  bad: {
    label: 'Kötü Borç (Tüketen / Aşırı Yük)',
    shortLabel: 'Kötü Borç',
    badgeBg: 'bg-rose-50 border-rose-200',
    badgeText: 'text-rose-800',
    borderActive: 'border-rose-500 ring-2 ring-rose-500/15',
    btnActive: 'bg-rose-600 text-white border-rose-600 shadow-sm',
  },
};

function evaluateCardForUser(
  card: DebtScenarioCard,
  installment: number,
  totalIncome: number,
  inflationRefPct: number
): {
  dtiPct: number;
  effMonthlyRate: number;
  annualEffectivePct: number;
  realAnnualPct: number;
  verdict: DebtClassification;
  isOverloaded: boolean;
} {
  const safeIncome = Math.max(1, totalIncome);
  const dtiPct = Math.round((installment / safeIncome) * 100);
  const effMonthlyRate = calculateEffectiveMonthlyRate(card.monthlyNominalRate, card.appliesTrTax);
  const annualEffectivePct = calculateAnnualCompoundRate(effMonthlyRate);
  const realAnnualPct = calculateRealAnnualRate(annualEffectivePct, inflationRefPct);

  let verdict: DebtClassification = card.baseClassification;
  let isOverloaded = false;

  // KÖR NOKTA ÇÖZÜMÜ: Kullanıcının Hafta 3 gelirine göre dinamik DTI kırılma testi!
  if (card.baseClassification === 'good') {
    if (dtiPct >= 40) {
      verdict = 'bad';
      isOverloaded = true;
    } else if (dtiPct >= 30) {
      verdict = 'gray';
      isOverloaded = true;
    }
  } else if (card.baseClassification === 'gray') {
    if (dtiPct >= 25) {
      verdict = 'bad';
      isOverloaded = true;
    }
  } else {
    if (dtiPct >= 30) {
      isOverloaded = true;
    }
  }

  return {
    dtiPct,
    effMonthlyRate,
    annualEffectivePct,
    realAnnualPct,
    verdict,
    isOverloaded,
  };
}

export function DebtXRayTable() {
  const router = useRouter();
  const userCtx = useUser();
  const userId = userCtx?.user?.id || null;
  const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || null;
  const userName = userCtx?.userName ? userCtx.userName.split(' ')[0] : 'Öğrencimiz';

  const [isInitialized, setIsInitialized] = useState(false);
  const [totalIncome, setTotalIncome] = useState<number>(35000);
  const [mandatoryFloor, setMandatoryFloor] = useState<number>(20000);
  const [targetInvestMonthly, setTargetInvestMonthly] = useState<number>(7000);
  const [dataSource, setDataSource] = useState<'week3' | 'week2' | 'week1' | 'default'>('default');
  const [upstreamFingerprint, setUpstreamFingerprint] = useState<string>('');
  const [hasUpstreamDrift, setHasUpstreamDrift] = useState<boolean>(false);

  // Kalibrasyon & enflasyon referansı
  const [inflationRefPct, setInflationRefPct] = useState<number>(38);

  // Aşama 2: 6 kart seçimleri + canlı taksit kaydırıcıları (Kırılma Noktası Deneyi)
  const [cardChoices, setCardChoices] = useState<Record<string, DebtClassification>>({});
  const [cardInstallments, setCardInstallments] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const c of SCENARIO_CARDS) {
      map[c.id] = c.defaultMonthlyInstallment;
    }
    return map;
  });

  // Aşama 3: Çift modlu canlı borç profili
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
      setCardChoices(saved.cardChoices || {});
      setInflationRefPct(saved.inflationRefPct || 38);
      setHasActiveDebt(saved.hasActiveDebt);
      setActiveDebts(saved.activeDebts || []);
      setSafeDebtCeilingPct(saved.safeDebtCeilingPct || 30);
      setPreferredStrategy(saved.preferredPayoffStrategy || (saved.hasActiveDebt ? 'avalanche' : 'debt_free'));
      setAcceptedRedLines(Boolean(saved.acceptedRedLines));
      setIsLessonCompleted(Boolean(saved.isCompleted));
    } else {
      setHasActiveDebt(effective.hasActiveDebt);
      setActiveDebts(effective.activeDebts);
      setPreferredStrategy(effective.hasActiveDebt ? 'avalanche' : 'debt_free');
    }

    // Gelire göre Konut Kredisi (Kart 5) varsayılan taksitini anlamlı bir başlangıç oranına (~%32) ayarla
    const inc = effective.totalIncome > 0 ? effective.totalIncome : 35000;
    setCardInstallments((prev) => ({
      ...prev,
      'sub-inflation-mortgage': Math.min(45000, Math.max(6000, Math.round((inc * 0.32) / 1000) * 1000)),
      'skill-equipment-loan': Math.min(25000, Math.max(2000, Math.round((inc * 0.12) / 500) * 500)),
    }));

    setExtraPayoffBudget(Math.max(1000, Math.round(effective.targetInvestMonthly * 0.5 / 500) * 500));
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

  // Tüm 6 kartın canlı değerlendirmesi (gelir + enflasyon + kaydırıcılar değiştikçe anında güncellenir)
  const cardEvaluations = useMemo(() => {
    const map: Record<string, ReturnType<typeof evaluateCardForUser>> = {};
    for (const card of SCENARIO_CARDS) {
      const inst = cardInstallments[card.id] ?? card.defaultMonthlyInstallment;
      map[card.id] = evaluateCardForUser(card, inst, totalIncome, inflationRefPct);
    }
    return map;
  }, [cardInstallments, totalIncome, inflationRefPct]);

  const answeredCount = Object.keys(cardChoices).length;
  const allCardsAnswered = answeredCount >= SCENARIO_CARDS.length;

  const xrayScore = useMemo(() => {
    if (answeredCount === 0) return 0;
    let matches = 0;
    for (const card of SCENARIO_CARDS) {
      const chosen = cardChoices[card.id];
      if (!chosen) continue;
      const evalRes = cardEvaluations[card.id];
      if (chosen === evalRes.verdict) {
        matches += 1;
      } else if (chosen === 'gray' && evalRes.verdict !== 'bad') {
        matches += 0.5;
      }
    }
    return Math.round((matches / SCENARIO_CARDS.length) * 100);
  }, [cardChoices, cardEvaluations, answeredCount]);

  // Kalıcı kayıt yardımcısı
  const saveProgress = useCallback(
    (
      overrides: Partial<{
        nextCardChoices: Record<string, DebtClassification>;
        nextInflationRef: number;
        nextHasActiveDebt: boolean;
        nextActiveDebts: ActiveDebtItem[];
        nextSafeCeilingPct: number;
        nextStrategy: PayoffStrategy;
        nextAcceptedRedLines: boolean;
        nextCompleted: boolean;
        nextFingerprint: string;
      }> = {}
    ) => {
      const choices = overrides.nextCardChoices ?? cardChoices;
      const inf = overrides.nextInflationRef ?? inflationRefPct;
      const hasDebt = overrides.nextHasActiveDebt ?? hasActiveDebt;
      const debts = overrides.nextActiveDebts ?? activeDebts;
      const ceiling = overrides.nextSafeCeilingPct ?? safeDebtCeilingPct;
      const strat = overrides.nextStrategy ?? preferredStrategy;
      const redLines = overrides.nextAcceptedRedLines ?? acceptedRedLines;
      const done = overrides.nextCompleted ?? isLessonCompleted;
      const fp = overrides.nextFingerprint ?? upstreamFingerprint;

      let matches = 0;
      for (const card of SCENARIO_CARDS) {
        const chosen = choices[card.id];
        if (!chosen) continue;
        const evalRes = evaluateCardForUser(
          card,
          cardInstallments[card.id] ?? card.defaultMonthlyInstallment,
          totalIncome,
          inf
        );
        if (chosen === evalRes.verdict) matches += 1;
        else if (chosen === 'gray' && evalRes.verdict !== 'bad') matches += 0.5;
      }
      const computedScore = Math.round((matches / SCENARIO_CARDS.length) * 100);

      const payload: SavedWeek4DebtProfile = {
        version: 1,
        updatedAt: new Date().toISOString(),
        upstreamFingerprint: fp,
        cardChoices: choices,
        xrayScore: computedScore,
        inflationRefPct: inf,
        hasActiveDebt: hasDebt,
        activeDebts: hasDebt ? debts : [],
        safeDebtCeilingPct: ceiling,
        preferredPayoffStrategy: hasDebt ? (strat === 'debt_free' ? 'avalanche' : strat) : 'debt_free',
        acceptedRedLines: redLines,
        isCompleted: done,
      };

      persistWeek4DebtProfile(payload, userId);
    },
    [
      cardChoices,
      inflationRefPct,
      hasActiveDebt,
      activeDebts,
      safeDebtCeilingPct,
      preferredStrategy,
      acceptedRedLines,
      isLessonCompleted,
      upstreamFingerprint,
      cardInstallments,
      totalIncome,
      userId,
    ]
  );

  const handleSelectClassification = (cardId: string, choice: DebtClassification) => {
    const next = { ...cardChoices, [cardId]: choice };
    setCardChoices(next);
    saveProgress({ nextCardChoices: next });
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

  // Aktif borç düzenleme işleyicileri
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

  // Çığ (Avalanche) vs. Kartopu (Snowball) canlı simülasyonları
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

  const canComplete =
    allCardsAnswered &&
    (hasActiveDebt ? activeDebts.some((d) => d.balance > 0) : acceptedRedLines);

  const handleCompleteLesson = () => {
    setIsLessonCompleted(true);
    saveProgress({ nextCompleted: true });
  };

  // FinAi Workspace Ekibi Dinamik Karar Diyaloğu
  const partnerDialogue = useMemo(() => {
    if (answeredCount === 0) {
      return `Hafta 3’ten gelen ${totalIncome.toLocaleString('tr-TR')} ₺ aylık gelirinle masadayız ${userName}. Şimdi 6 gerçek hayat kararını tek tek sınıflandır; özellikle 5. ve 6. karttaki taksit kaydırıcılarıyla "iyi" bir borcun kendi bütçende hangi noktada "aşırı yüke" dönüştüğünü canlı test et.`;
    }
    if (!allCardsAnswered) {
      return `${answeredCount}/6 karar kartının röntgenini çektin ortak (mevcut röntgen isabetin: %${xrayScore}). Kalan ${SCENARIO_CARDS.length - answeredCount} senaryoyu da tamamladığında aşağıda kendi Kişisel Borç Kalkanını ve çıkış pusulanı kilitleyeceğiz.`;
    }
    if (hasActiveDebt) {
      return `6 senaryonun tamamını bitirdin ${userName}! Aktif borçlarında aylık taksit yükün gelirinin %${currentActiveDtiPct} seviyesinde. Aşağıda Çığ (en düşük faiz) ile Kartopu (en hızlı psikolojik ivme) arasındaki net farkı görüp sürdürülebilir çıkış stratejini kilitleyebilirsin.`;
    }
    return `Harika refleks ${userName}, 6 senaryonun tamamını röntgenden geçirdin (%${xrayScore} isabet)! Aktif borcun olmaması büyük bir avantaj — şimdi güvenli taksit tavanını (${safeCeilingAmount.toLocaleString('tr-TR')} ₺/ay) ve 3 kırmızı çizgini kilitleyip 5. Haftaya tertemiz geçelim.`;
  }, [
    answeredCount,
    allCardsAnswered,
    xrayScore,
    hasActiveDebt,
    currentActiveDtiPct,
    totalIncome,
    safeCeilingAmount,
    userName,
  ]);

  const nextActiveTopic = getNextActiveTopic('1-4');

  if (!isInitialized) {
    return (
      <div className="w-full py-16 flex items-center justify-center text-slate-500 text-sm">
        Borç röntgen masası hazırlanıyor...
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 font-clash text-[#0E1E38] overflow-x-clip">
      {/* UPSTREAM BÜTÇE DEĞİŞİKLİĞİ ALGILANDIĞINDA CANLI EŞİTLEME ŞERİDİ */}
      {hasUpstreamDrift && (
        <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#0E1E38] leading-relaxed">
            Hafta 1–3’teki gelir veya gider tutarlarını güncellediğini fark ettik ortak. Borç röntgenindeki{' '}
            <strong className="font-semibold text-[#004BFA]">Taksit / Gelir (DTI)</strong> eşiklerini
            güncel bütçenle tek tıkla eşitleyebilirsin.
          </p>
          <button
            type="button"
            onClick={handleSyncUpstream}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 min-h-[44px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Güncel Bütçeyle Eşitle</span>
          </button>
        </div>
      )}

      {/* ÜST DİNAMİK FİNAİ ORTAK DİYALOG KARTI */}
      <div className="w-full p-5 sm:p-6 bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white rounded-2xl border border-white/10 shadow-xl shadow-[#0E1E38]/15 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#004BFA]/30 border border-[#5B80FF]/40 text-[11px] font-semibold uppercase tracking-wider text-[#78B8F5]">
              <Scale className="w-3.5 h-3.5" />
              <span>Hafta 4 · İyi Borç / Kötü Borç Röntgen Masası</span>
            </span>
            <span className="text-xs font-numbers text-white/75">
              İlerleme: <strong className="text-white">{answeredCount}/{SCENARIO_CARDS.length}</strong> Karar
            </span>
          </div>
          <p className="text-sm sm:text-base text-white/90 leading-relaxed">{partnerDialogue}</p>
        </div>
      </div>

      {/* AŞAMA 1: KİŞİSEL BÜTÇE KALİBRASYON ŞERİDİ */}
      <section className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#004BFA]" />
            <h3 className="text-sm sm:text-base font-semibold text-[#0E1E38]">
              1. Kişisel Bütçe Kalibrasyonu
            </h3>
          </div>
          <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-600">
            Kaynak:{' '}
            {dataSource === 'week3'
              ? 'Hafta 3 Kilitli Bütçe'
              : dataSource === 'week2'
              ? 'Hafta 2 Tasarruf Masası'
              : dataSource === 'week1'
              ? 'Hafta 1 Nakit Akışı'
              : 'Örnek Başlangıç Profili'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200">
            <span className="text-[11px] text-slate-500 block">Aylık Net Gelirin</span>
            <span className="text-lg font-bold font-numbers text-[#0E1E38]">
              {totalIncome.toLocaleString('tr-TR')} ₺
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200">
            <span className="text-[11px] text-slate-500 block">Zorunlu Gider Tabanı</span>
            <span className="text-lg font-bold font-numbers text-[#0E1E38]">
              {mandatoryFloor.toLocaleString('tr-TR')} ₺
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-slate-200">
            <span className="text-[11px] text-slate-500 block">Hafta 3 Yatırım Payın</span>
            <span className="text-lg font-bold font-numbers text-emerald-700">
              {targetInvestMonthly.toLocaleString('tr-TR')} ₺
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-blue-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-600 font-medium">Referans Yıllık Enflasyon</span>
              <strong className="font-numbers text-[#004BFA]">%{inflationRefPct}</strong>
            </div>
            <input
              type="range"
              min={20}
              max={70}
              step={1}
              value={inflationRefPct}
              onChange={(e) => {
                const v = Number(e.target.value);
                setInflationRefPct(v);
                saveProgress({ nextInflationRef: v });
              }}
              aria-label="Referans Yıllık Enflasyon"
              className="w-full accent-[#004BFA] cursor-pointer"
            />
          </div>
        </div>
      </section>

      {/* AŞAMA 2: 6 GERÇEKÇİ HAYAT KARARI — DİNAMİK RÖNTGEN & KALDIRAÇ MASASI */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-lg sm:text-xl font-semibold text-[#0E1E38] tracking-tight">
            2. Altı Gerçek Hayat Kararı: Senin Bütçende Hangisi İyi, Hangisi Tuzak?
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Her kartı kendi bütçeni düşünerek <strong>İyi Borç</strong>, <strong>Gri Alan</strong> veya{' '}
            <strong>Kötü Borç</strong> olarak işaretle. Karar verdiğin anda 3’lü röntgen raporu açılır.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {SCENARIO_CARDS.map((card) => {
            const chosen = cardChoices[card.id];
            const evalRes = cardEvaluations[card.id];
            const installment = cardInstallments[card.id] ?? card.defaultMonthlyInstallment;
            const verdictMeta = CLASSIFICATION_META[evalRes.verdict];
            const isMatch = chosen === evalRes.verdict;

            return (
              <div
                key={card.id}
                className={`p-4 sm:p-5 rounded-2xl bg-white border transition-all flex flex-col justify-between gap-4 ${
                  chosen ? verdictMeta.borderActive : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Kart Başlığı & Etiket */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#004BFA]">
                        <span>Karar 0{card.order}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500 normal-case font-medium">{card.tag}</span>
                      </span>
                      <h4 className="text-base sm:text-lg font-semibold text-[#0E1E38] leading-snug">
                        {card.title}
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{card.summary}</p>

                  {/* Temel Finansal Veriler Şeridi */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-center">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Aylık Taksit</span>
                      <strong className="text-xs sm:text-sm font-numbers text-[#0E1E38]">
                        {installment.toLocaleString('tr-TR')} ₺
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Gelirine Oranı</span>
                      <strong
                        className={`text-xs sm:text-sm font-numbers ${
                          evalRes.dtiPct >= 40
                            ? 'text-rose-600'
                            : evalRes.dtiPct >= 30
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        %{evalRes.dtiPct}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">
                        Aylık {card.appliesTrTax ? 'Efektif*' : 'Faiz'}
                      </span>
                      <strong className="text-xs sm:text-sm font-numbers text-[#0E1E38]">
                        %{evalRes.effMonthlyRate.toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  {/* KIRILMA NOKTASI DENEYİ: Dinamik Taksit Kaydırıcısı (Kart 5 ve 6) */}
                  {card.hasInstallmentSlider && (
                    <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#0E1E38]">
                          Bütçe Kırılma Testi (Aylık Taksiti Oynat)
                        </span>
                        <span className="font-numbers font-semibold text-[#004BFA]">
                          {installment.toLocaleString('tr-TR')} ₺ (Gelirin %{evalRes.dtiPct}’i)
                        </span>
                      </div>
                      <input
                        type="range"
                        min={card.sliderMin ?? 2000}
                        max={card.sliderMax ?? 45000}
                        step={card.sliderStep ?? 500}
                        value={installment}
                        onChange={(e) => {
                          const nextVal = Number(e.target.value);
                          setCardInstallments((prev) => ({ ...prev, [card.id]: nextVal }));
                        }}
                        aria-label={`${card.title} aylık taksit kırılma testi`}
                        className="w-full accent-[#004BFA] cursor-pointer"
                      />
                      <p className="text-[11px] text-slate-600">
                        Taksiti artırdıkça gelirinin <strong>%30</strong> ve <strong>%40</strong> eşiklerinde
                        borcun sınıfının nasıl değiştiğini izle.
                      </p>
                    </div>
                  )}

                  {/* DOKUNMATİK 3 KARAR BUTONU (≤700px Mobil Uyumlu) */}
                  <div className="grid grid-cols-3 gap-2">
                    {(['good', 'gray', 'bad'] as DebtClassification[]).map((opt) => {
                      const meta = CLASSIFICATION_META[opt];
                      const active = chosen === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => handleSelectClassification(card.id, opt)}
                          className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? meta.btnActive
                              : 'bg-white border-slate-200 text-slate-700 hover:border-[#004BFA]/60'
                          }`}
                        >
                          {meta.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3'LÜ RÖNTGEN SONUÇ PANELİ (Karar Verildikten Sonra Açılır) */}
                {chosen && (
                  <div className={`p-3.5 rounded-xl border space-y-2.5 ${verdictMeta.badgeBg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`text-xs font-bold ${verdictMeta.badgeText}`}>
                        Röntgen Kararı: {verdictMeta.label}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          isMatch
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white/80 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {isMatch ? 'İsabetli Teşhis' : 'Farklı Açıdan Bakalım'}
                      </span>
                    </div>

                    {/* 3 Röntgen Metriği */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-white/80 border border-white">
                        <span className="text-slate-500 block">1. Nakit Akışı (DTI)</span>
                        <strong className="font-numbers text-[#0E1E38]">
                          Gelirin %{evalRes.dtiPct}’i
                        </strong>
                      </div>
                      <div className="p-2 rounded-lg bg-white/80 border border-white">
                        <span className="text-slate-500 block">2. Varlık Üretimi</span>
                        <strong className="text-[#0E1E38]">{card.assetLabel}</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-white/80 border border-white">
                        <span className="text-slate-500 block">3. Yıllık Reel Faiz</span>
                        <strong
                          className={`font-numbers inline-flex items-center gap-0.5 ${
                            evalRes.realAnnualPct > 0 ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                        >
                          {evalRes.realAnnualPct > 0 ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {evalRes.realAnnualPct > 0 ? '+' : ''}%{evalRes.realAnnualPct}
                        </strong>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed">
                      {evalRes.isOverloaded ? card.overloadWarning : card.baseInsight}
                    </p>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-black/5">
                      <span>Kaynak: {card.sourceRef}</span>
                      {card.appliesTrTax && (
                        <span>*×1,30 KKDF+BSMV dahil (Yıllık %{evalRes.annualEffectivePct})</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* AŞAMA 3: KİŞİSEL BORÇ KALKANI & ÇIKIŞ PUSULASI (ÇİFT MODLU & CANLI) */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg sm:text-xl font-semibold text-[#0E1E38] tracking-tight">
              3. Kişisel Borç Kalkanın & Çıkış Pusulan
            </h3>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#004BFA] bg-blue-50 px-2.5 py-1 rounded-full">
              <Info className="w-3.5 h-3.5" />
              <span>İleriki Haftalarda Tek Tıkla Değiştirilebilir</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Şu anki durumunu seç. İleride borç durumun değişirse hem buradan hem de 5–12. haftaların üst
            şeridinden tek tıkla güncelleyebilirsin; tüm akademi algoritması anında yeni durumuna adapte olur.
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
                Güvenli taksit tavanımı ve borç kırmızı çizgilerimi kilitle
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
                Aktif Kredi / Kart Borcum Var (Çıkış Pusulası)
              </span>
              <span className="text-[11px] text-slate-500">
                Çığ vs. Kartopu simülasyonuyla en sağlıklı çıkış planını seç
              </span>
            </div>
          </button>
        </div>

        {/* MOD A: BORÇSUZ KULLANICI (BAĞIŞIKLIK & TAVAN KALKANI) */}
        {!hasActiveDebt ? (
          <div className="space-y-5 pt-2">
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
                İleride konut, eğitim veya ekipman gibi üreten bir borca girmen gerekirse dahi toplam aylık
                taksitlerin <strong>{safeCeilingAmount.toLocaleString('tr-TR')} ₺</strong> sınırını
                aşmamalıdır.
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-3">
              <h4 className="text-sm font-semibold text-[#0E1E38]">
                3 Kişisel Borç Kırmızı Çizgim
              </h4>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                  <span>Kredi kartı ekstresini her ay tam öderim; asgari ödeme döngüsüne girmem.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                  <span>Kredi çekerek veya kaldıraçla hisse/yatırım almam (SEC & SPK risk ilkesi).</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-2 shrink-0" />
                  <span>
                    Vade farksız taksitler dahil toplam taksit yükümü gelirimin{' '}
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
                <span>Bu 3 borç kuralını kendi finansal anayasama ekliyorum.</span>
              </label>
            </div>
          </div>
        ) : (
          /* MOD B: AKTİF BORCU OLAN KULLANICI (ÇIĞ VS. KARTOPU ÇIKIŞ PUSULASI) */
          <div className="space-y-5 pt-2">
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

            {/* Aylık Ekstra Borç Kapatma Yakıtı */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0E1E38]">
                  Aylık Ekstra Borç Kapatma Yakıtı (Taksitlere Ek)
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

            {/* ÇIĞ (AVALANCHE) VS. KARTOPU (SNOWBALL) KARŞILAŞTIRMASI */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Çığ */}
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
                    Matematiksel Optimum
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Önce <strong>en yüksek efektif faizli</strong> borcu kapatır. Toplam ödenen faizi en aza
                  indirir (SEC & McAllister 2018).
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Tahmini Bitiş</span>
                    <strong className="text-base font-numbers text-[#0E1E38]">
                      {avalancheSim.cappedAtMax ? '180+ Ay' : `${avalancheSim.months} Ay`}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Toplam Faiz Yükü</span>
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

              {/* Kartopu */}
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
                    Psikolojik İvme
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Önce <strong>en küçük bakiyeli</strong> borcu sıfırlar; hızlı kapanan ilk borç motivasyon
                  ve alışkanlık kazandırır (Gal & McShane 2012).
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Tahmini Bitiş</span>
                    <strong className="text-base font-numbers text-[#0E1E38]">
                      {snowballSim.cappedAtMax ? '180+ Ay' : `${snowballSim.months} Ay`}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-100">
                    <span className="text-[10px] text-slate-500 block">Toplam Faiz Yükü</span>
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

        {/* TAMAMLA VE KİLİTLE AKSİYONU */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-600">
            {!allCardsAnswered ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Tamamlamak için yukarıdaki 6 karar kartının tamamını sınıflandır ({answeredCount}/6).</span>
              </span>
            ) : !hasActiveDebt && !acceptedRedLines ? (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Devam etmek için 3 borç kırmızı çizgini onayla.</span>
              </span>
            ) : isLessonCompleted ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  4. Hafta tamamlandı ve borç profilin 5. Haftaya aktarıldı. Dilediğin zaman güncelleyebilirsin.
                </span>
              </span>
            ) : (
              <span>Hazırsan borç profilini kilitleyip 4. Haftayı tamamlayalım.</span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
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
              <span>{isLessonCompleted ? 'Güncellemeyi Kaydet' : 'Borç Profilimi Kilitle ve Tamamla'}</span>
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
    </div>
  );
}
