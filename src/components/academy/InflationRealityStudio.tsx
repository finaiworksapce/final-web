'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import { LivingDebtStatusBar } from '@/components/academy/LivingDebtStatusBar';
import {
  ACADEMY_PROFILE_UPDATED_EVENT,
  DEFAULT_GROUP_INFLATION_RATES,
  EffectiveFinancialProfile,
  InflationExpenseGroupId,
  InflationScenarioId,
  SavedWeek6InflationPlan,
  buildPersonalInflationGroups,
  calculatePersonalInflation,
  computeEffectiveFinancialProfile,
  getNextActiveTopic,
  loadSavedWeek5EmergencyPlan,
  loadSavedWeek6InflationPlan,
  persistWeek6InflationPlan,
  simulateInflationOutcome,
} from '@/data/academy/academy-sync';

type StudioCurtain = 1 | 2;

const REFERENCE_HEADLINE_INFLATION = 35;

const SCENARIO_OPTIONS: Array<{
  id: InflationScenarioId;
  title: string;
  subtitle: string;
  defaultGross: number;
  taxable: boolean;
  isDisinflation: boolean;
}> = [
  {
    id: 'cash',
    title: 'Vadesiz Nakit',
    subtitle: '%0 getiri · Boşta bekleyen para',
    defaultGross: 0,
    taxable: false,
    isDisinflation: false,
  },
  {
    id: 'tax_trap',
    title: 'Vergili Mevduat',
    subtitle: 'Brüt yüksek görünür, vergi kesilir',
    defaultGross: 46,
    taxable: true,
    isDisinflation: false,
  },
  {
    id: 'dezenf',
    title: 'Enflasyon Düşerken',
    subtitle: 'Oran düşer ama fiyatlar artar',
    defaultGross: 0,
    taxable: false,
    isDisinflation: true,
  },
  {
    id: 'beat',
    title: 'Enflasyonu Yenen Getiri',
    subtitle: 'Net getiri kişisel enflasyonu aşar',
    defaultGross: 64,
    taxable: true,
    isDisinflation: false,
  },
];

const fmtTL = (n: number) => `${Math.round(n).toLocaleString('tr-TR')} ₺`;
const fmtDec = (n: number, digits = 1) => n.toFixed(digits).replace('.', ',');

export function InflationRealityStudio() {
  const router = useRouter();
  const userCtx = useUser();
  const userId = userCtx?.user?.id || null;
  const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || null;
  const userName = userCtx?.userName ? userCtx.userName.split(' ')[0] : 'Öğrencimiz';

  const [isInitialized, setIsInitialized] = useState(false);
  const [activeCurtain, setActiveCurtain] = useState<StudioCurtain>(1);
  const [visitedCurtains, setVisitedCurtains] = useState<number[]>([1]);
  const [isLessonCompleted, setIsLessonCompleted] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const [effectiveProfile, setEffectiveProfile] = useState<EffectiveFinancialProfile | null>(null);
  const [week5EmergencyTarget, setWeek5EmergencyTarget] = useState<number>(0);
  const [savedUpstreamFingerprint, setSavedUpstreamFingerprint] = useState<string>('');
  const [hasUpstreamDrift, setHasUpstreamDrift] = useState<boolean>(false);

  // Perde 1: Kişisel Enflasyon Oranları
  const [groupRates, setGroupRates] = useState<Record<InflationExpenseGroupId, number>>({
    ...DEFAULT_GROUP_INFLATION_RATES,
  });

  // Perde 2: Senaryo, Süre, Vergi, Oranlar ve Detay Çekmeceleri
  const [selectedScenario, setSelectedScenario] = useState<InflationScenarioId>('tax_trap');
  const [grossReturnPct, setGrossReturnPct] = useState<number>(46);
  const [taxPct, setTaxPct] = useState<number>(15);
  const [years, setYears] = useState<number>(1);
  const [useRoundSample, setUseRoundSample] = useState<boolean>(false);
  const [isRatesOpen, setIsRatesOpen] = useState<boolean>(false);
  const [isMathOpen, setIsMathOpen] = useState<boolean>(false);

  const hydrateFromStorage = useCallback(() => {
    const effective = computeEffectiveFinancialProfile(userId, userMeta);
    const savedW5 = loadSavedWeek5EmergencyPlan(userId, userMeta);
    const savedW6 = loadSavedWeek6InflationPlan(userId);

    setEffectiveProfile(effective);
    setWeek5EmergencyTarget(savedW5?.targetAmount ?? 0);

    if (savedW6) {
      setGroupRates(savedW6.groupInflationRates);
      setSelectedScenario(savedW6.selectedScenario);
      setGrossReturnPct(savedW6.grossReturnPct);
      setTaxPct(savedW6.taxPct);
      setYears(savedW6.years);
      setUseRoundSample(savedW6.useRoundSample);
      setVisitedCurtains(
        Array.isArray(savedW6.visitedCurtains) && savedW6.visitedCurtains.length > 0
          ? savedW6.visitedCurtains
          : [1]
      );
      setIsLessonCompleted(savedW6.isCompleted);
      setSavedUpstreamFingerprint(savedW6.upstreamFingerprint || '');
      setHasUpstreamDrift(
        Boolean(
          savedW6.upstreamFingerprint && savedW6.upstreamFingerprint !== effective.upstreamFingerprint
        )
      );
    } else {
      const initialGroups = buildPersonalInflationGroups(
        effective.activeExpenses,
        DEFAULT_GROUP_INFLATION_RATES
      );
      const { personalInflationPct } = calculatePersonalInflation(initialGroups);
      setGroupRates({ ...DEFAULT_GROUP_INFLATION_RATES });
      setSelectedScenario('tax_trap');
      setGrossReturnPct(Math.min(85, Math.round(personalInflationPct + 2)));
      setTaxPct(15);
      setYears(1);
      setUseRoundSample(false);
      setVisitedCurtains([1]);
      setIsLessonCompleted(false);
      setSavedUpstreamFingerprint(effective.upstreamFingerprint);
      setHasUpstreamDrift(false);
    }

    setIsInitialized(true);
  }, [userId, userMeta]);

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  const handleLiveProfileChange = useCallback(
    (nextEffective: EffectiveFinancialProfile) => {
      setEffectiveProfile(nextEffective);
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

  // Perde 1 Hesaplamaları (Hafta 1–3 giderlerinden otomatik)
  const expenseGroups = useMemo(
    () => buildPersonalInflationGroups(effectiveProfile?.activeExpenses || [], groupRates),
    [effectiveProfile?.activeExpenses, groupRates]
  );

  const personalStats = useMemo(
    () => calculatePersonalInflation(expenseGroups),
    [expenseGroups]
  );

  const personalInf = personalStats.personalInflationPct;
  const reqGrossForCurrentTax =
    taxPct < 100 ? Math.round((personalInf / (1 - taxPct / 100)) * 10) / 10 : personalInf;

  // Kullanıcının 1 yıllık birikim tutarı (Hafta 3–4 canlı yatırım kapasitesi × 12)
  const yearlyInvestSavings = useMemo(() => {
    const monthlyCap = effectiveProfile?.effectiveInvestCapacity ?? 8000;
    return monthlyCap > 0 ? Math.round(monthlyCap * 12) : 100000;
  }, [effectiveProfile?.effectiveInvestCapacity]);

  const activePrincipal = useRoundSample ? 100000 : yearlyInvestSavings;
  const monthlyExpenseBasis = useRoundSample
    ? 20000
    : Math.max(5000, effectiveProfile?.effectiveMandatoryFloor ?? personalStats.totalExpense);

  const activeScenarioMeta = useMemo(
    () => SCENARIO_OPTIONS.find((s) => s.id === selectedScenario) || SCENARIO_OPTIONS[0],
    [selectedScenario]
  );

  // Perde 2 Kesin Fisher + Vergi + Dezenflasyon Simülasyonu
  const sim = useMemo(
    () =>
      simulateInflationOutcome({
        principal: activePrincipal,
        monthlyExpenseBasis,
        personalInflationPct: personalInf,
        grossReturnPct,
        taxPct,
        taxable: activeScenarioMeta.taxable,
        years,
        isDisinflation: activeScenarioMeta.isDisinflation,
      }),
    [
      activePrincipal,
      monthlyExpenseBasis,
      personalInf,
      grossReturnPct,
      taxPct,
      activeScenarioMeta,
      years,
    ]
  );

  const upstreamFingerprint = effectiveProfile?.upstreamFingerprint || '';

  const persistCurrentState = useCallback(
    (overrides?: {
      nextVisited?: number[];
      nextCompleted?: boolean;
      nextScenario?: InflationScenarioId;
      nextGross?: number;
      nextTax?: number;
      nextYears?: number;
      nextRoundSample?: boolean;
    }) => {
      const payload: SavedWeek6InflationPlan = {
        version: 1,
        updatedAt: new Date().toISOString(),
        upstreamFingerprint,
        groupInflationRates: groupRates,
        personalInflationPct: personalInf,
        taxPct: overrides?.nextTax ?? taxPct,
        selectedScenario: overrides?.nextScenario ?? selectedScenario,
        grossReturnPct: overrides?.nextGross ?? grossReturnPct,
        years: overrides?.nextYears ?? years,
        useRoundSample: overrides?.nextRoundSample ?? useRoundSample,
        visitedCurtains: overrides?.nextVisited ?? visitedCurtains,
        isCompleted: overrides?.nextCompleted ?? isLessonCompleted,
      };
      persistWeek6InflationPlan(payload, userId);
      setSavedUpstreamFingerprint(upstreamFingerprint);
      setHasUpstreamDrift(false);
    },
    [
      upstreamFingerprint,
      groupRates,
      personalInf,
      taxPct,
      selectedScenario,
      grossReturnPct,
      years,
      useRoundSample,
      visitedCurtains,
      isLessonCompleted,
      userId,
    ]
  );

  const goToCurtain = (next: StudioCurtain) => {
    const nextVisited = Array.from(new Set([...visitedCurtains, next])).sort();
    setActiveCurtain(next);
    setVisitedCurtains(nextVisited);
    persistCurrentState({ nextVisited });
  };

  const handlePickScenario = (id: InflationScenarioId) => {
    setSelectedScenario(id);
    let nextGross = 0;
    if (id === 'tax_trap') {
      nextGross = Math.min(85, Math.round(personalInf + 2));
    } else if (id === 'beat') {
      const denom = Math.max(0.5, 1 - taxPct / 100);
      nextGross = Math.min(85, Math.round((personalInf + 8) / denom));
    }
    setGrossReturnPct(nextGross);
    if (id === 'dezenf' && years < 3) {
      setYears(3);
    }
  };

  const handleSyncDrift = () => {
    persistCurrentState();
    setSaveToast('Hafta 1–4 güncel harcama ve birikim verilerinle eşitlendi.');
    setTimeout(() => setSaveToast(null), 3500);
  };

  const handleCompleteLesson = () => {
    const allVisited = [1, 2];
    setVisitedCurtains(allVisited);
    setIsLessonCompleted(true);
    persistCurrentState({ nextVisited: allVisited, nextCompleted: true });
    setSaveToast('6. Hafta kişisel enflasyon eşiğin kaydedildi.');
    setTimeout(() => setSaveToast(null), 4000);
  };

  const nextActiveTopic = useMemo(() => getNextActiveTopic('1-6'), []);

  // Sonuç kartı ve formülsüz hesap dökümü (hesap makinesiyle birebir uyumlu)
  const nomDiff = sim.nominalEnd - sim.principal;
  const isLoss = sim.realDiff < -100;
  const isGain = sim.realDiff > 100;

  const factorDigits = years === 1 ? 3 : 2;
  const factorStr = fmtDec(sim.cumInflationFactor, factorDigits);
  const basket100 = Math.round(100 * sim.cumInflationFactor);
  const naiveSub = sim.netAnnualPct - personalInf;
  const oneYrExact =
    ((1 + sim.netAnnualPct / 100) / (1 + personalInf / 100) - 1) * 100;

  const maxInfBar = Math.max(80, personalInf + 10);
  const refBarWidth = Math.round((REFERENCE_HEADLINE_INFLATION / maxInfBar) * 100);
  const personalBarWidth = Math.min(100, Math.round((personalInf / maxInfBar) * 100));
  const diffFromRef = personalInf - REFERENCE_HEADLINE_INFLATION;

  if (!isInitialized) {
    return (
      <div className="w-full p-8 rounded-2xl border border-slate-200 bg-white text-center text-sm text-slate-500">
        6. Hafta kişisel enflasyon verilerin hazırlanıyor...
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
              <span>Hafta 6 · Kişisel Enflasyon &amp; Alım Gücü</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight clash-title">
              2 Perdeli Sade Gerçeklik Testi
            </h2>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-2xl">
              {userName}, Hafta 1–3’teki gerçek harcama ağırlıkların buraya otomatik taşındı. Önce
              kendi yaşam sepetindeki enflasyonu çıkar, ardından ekranda gördüğün TL ile gerçek alım
              gücü arasındaki farkı canlı test et.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <span className="text-[10px] uppercase tracking-wider text-white/65 block">
                Kişisel Enflasyonun
              </span>
              <strong className="text-sm sm:text-base font-numbers text-[#78B8F5]">
                %{fmtDec(personalInf, 1)}
              </strong>
            </div>
            <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <span className="text-[10px] uppercase tracking-wider text-white/65 block">
                Test Edilen Birikim
              </span>
              <strong className="text-sm sm:text-base font-numbers text-white">
                {fmtTL(activePrincipal)}
              </strong>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-[11px] text-white/80">
          <Sparkles className="w-3.5 h-3.5 text-[#78B8F5] shrink-0" />
          <span>
            <strong>5. Hafta Ayrımı:</strong>{' '}
            {week5EmergencyTarget > 0
              ? `Geçen hafta belirlediğin ${fmtTL(week5EmergencyTarget)} Acil Durum Fonun güvence içindir; burada acil fonun üstündeki uzun vadeli birikimini test ediyorsun.`
              : 'Acil durum fonun güvence içindir; burada acil fon hedefinin üstündeki uzun vadeli birikimini test ediyorsun.'}
          </span>
        </div>
      </div>

      {/* CANLI BORÇ DURUMU ŞERİDİ */}
      <LivingDebtStatusBar
        contextLabel="Hafta 6 · Enflasyon & Alım Gücü"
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
                Harcama ağırlıkların ve yıllık birikim tutarın güncel verilerinle otomatik yenilendi;
                istersen 6. Hafta kaydını yeni rakamlarla eşitleyebilirsin.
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

      {saveToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* 2 PERDE NAVİGASYONU */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {([
          { id: 1 as StudioCurtain, badge: '1. Perde', title: 'Senin Kişisel Enflasyonun Kaç?' },
          { id: 2 as StudioCurtain, badge: '2. Perde', title: 'Banka Ekranı vs. Gerçek Alım Gücü' },
        ]).map((tab) => {
          const isActive = activeCurtain === tab.id;
          const isVisited = visitedCurtains.includes(tab.id);
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => goToCurtain(tab.id)}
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
                  {tab.badge}
                </span>
                <span className="text-xs sm:text-sm font-semibold block">{tab.title}</span>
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
          1. PERDE: SENİN KİŞİSEL ENFLASYONUN KAÇ? (TCMB)
          ========================================================================= */}
      {activeCurtain === 1 && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 animate-in fade-in duration-200">
          {/* Kısa Rehber */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                1. Perdede Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                Hafta 1–3’teki harcama ağırlıkların 4 sade grupta hazır geldi. Her grupta son 1
                yılda kendi hissettiğin fiyat artış oranını kaydıracaksın.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Genel ortalama enflasyon ile kendi harcama sepetindeki enflasyonun neden farklı
                çıktığını ve paranı korumak için aşman gereken kişisel eşiği.
              </p>
            </div>
          </div>

          {/* 4 Harcama Grubu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {expenseGroups.map((g) => {
              const share =
                g.amount > 0 && personalStats.totalExpense > 0
                  ? Math.round((g.amount / personalStats.totalExpense) * 100)
                  : 0;

              if (g.amount <= 0) {
                return (
                  <div
                    key={g.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 opacity-70 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <strong className="block text-[#0E1E38]">{g.name}</strong>
                      <span className="text-slate-500">
                        Hafta 1–3’te bu grupta giderin yok (Ağırlık: %0)
                      </span>
                    </div>
                    <span className="font-numbers text-slate-400 shrink-0">0 ₺</span>
                  </div>
                );
              }

              return (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="text-sm text-[#0E1E38] block">{g.name}</strong>
                      <span className="text-slate-600">
                        <strong className="font-numbers text-[#0E1E38]">{fmtTL(g.amount)}</strong> ·
                        Sepet ağırlığın: <strong className="text-[#004BFA]">%{share}</strong>
                      </span>
                    </div>
                    <strong className="text-base font-numbers text-[#004BFA] shrink-0">
                      %{g.inflationPct}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    step={1}
                    value={g.inflationPct}
                    onChange={(e) =>
                      setGroupRates((prev) => ({ ...prev, [g.id]: Number(e.target.value) }))
                    }
                    aria-label={`${g.name} yıllık artış oranı`}
                    className="w-full accent-[#004BFA] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          {/* 2 Barlı Kıyaslama */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="space-y-1">
              <strong className="text-sm text-[#0E1E38] block">
                Örnek Genel Ortalama vs. Senin Kişisel Sepet Enflasyonun
              </strong>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Bu iki çubuk neyi gösterir?</strong> Üstteki çubuk örnek genel ortalamayı
                (%35,0), alttaki ise senin kendi harcama ağırlıklarına göre hesaplanan kişisel
                enflasyonunu gösterir.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">Örnek Genel Ortalama (TÜFE Sepeti)</span>
                  <strong className="font-numbers text-slate-700">%35,0</strong>
                </div>
                <div className="h-4 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    style={{ width: `${refBarWidth}%` }}
                    className="h-full bg-slate-400 rounded-full"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <strong className="text-[#004BFA]">Senin Kişisel Enflasyonun</strong>
                  <strong className="font-numbers text-sm text-[#004BFA]">
                    %{fmtDec(personalInf, 1)} ({personalStats.activeGroupCount} harcama grubundan)
                  </strong>
                </div>
                <div className="h-4 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    style={{ width: `${personalBarWidth}%` }}
                    className="h-full bg-[#004BFA] rounded-full transition-all duration-300"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Kendi harcama ağırlıklarına göre yaşam enflasyonun{' '}
                <strong className="font-numbers text-[#0E1E38]">%{fmtDec(personalInf, 1)}</strong> (
                {diffFromRef >= 0
                  ? `örnek ortalamanın +${fmtDec(diffFromRef, 1)} puan üstünde`
                  : `örnek ortalamanın ${fmtDec(diffFromRef, 1)} puan altında`}
                ). Paranı korumak için vergiden sonra en az{' '}
                <strong className="font-numbers text-[#004BFA]">%{fmtDec(personalInf, 1)}</strong>{' '}
                (%{taxPct} vergi varsa brüt{' '}
                <strong className="font-numbers text-[#0E1E38]">
                  %{fmtDec(reqGrossForCurrentTax, 1)}
                </strong>
                ) getiri gerekir.
              </p>
              <button
                type="button"
                onClick={() => goToCurtain(2)}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer shrink-0"
              >
                <span>2. Perdeye Geç: Paranı Test Et</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* =========================================================================
          2. PERDE: BANKA EKRANI vs. GERÇEK ALIM GÜCÜ (FISHER + VERGİ + DEZENFLASYON)
          ========================================================================= */}
      {activeCurtain === 2 && (
        <section className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-6 animate-in fade-in duration-200">
          {/* Kısa Rehber */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs leading-relaxed">
            <div>
              <span className="font-bold text-[#004BFA] uppercase tracking-wider text-[11px] block mb-0.5">
                2. Perdede Ne Yapacaksın?
              </span>
              <p className="text-slate-700">
                1. perdede çıkan kişisel enflasyonun (%{fmtDec(personalInf, 1)}) buraya otomatik
                taşındı. Bir senaryo seçip yıl çubuğunu sürükleyeceksin.
              </p>
            </div>
            <div>
              <span className="font-bold text-[#0E1E38] uppercase tracking-wider text-[11px] block mb-0.5">
                Ne Öğreneceksin?
              </span>
              <p className="text-slate-700">
                Ekrandaki TL büyürken gerçek alım gücünün nasıl eriyebildiğini, verginin (stopaj)
                gizli etkisini ve enflasyon düşerken nakitte beklemenin sonucunu.
              </p>
            </div>
          </div>

          {/* 100.000 TL Sade Örnek Geçiş Satırı */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <span className="text-slate-600 leading-relaxed">
              Şu an{' '}
              <strong className="font-numbers text-[#0E1E38]">{fmtTL(activePrincipal)}</strong>{' '}
              ({useRoundSample ? 'yuvarlak sade örnek' : 'Hafta 3–4 verilerine göre 1 yıllık birikimin'})
              üzerinden <strong className="text-[#004BFA]">%{fmtDec(personalInf, 1)}</strong>{' '}
              kişisel enflasyonunla test yapıyorsun.
            </span>
            <button
              type="button"
              onClick={() => setUseRoundSample((v) => !v)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#004BFA] text-xs font-semibold text-[#0E1E38] transition-colors cursor-pointer shrink-0"
            >
              {useRoundSample
                ? `Kendi Birikimine Dön (${fmtTL(yearlyInvestSavings)})`
                : '100.000 ₺ Sade Örnek ile Dene'}
            </button>
          </div>

          {/* ANA KONTROL 1: 4 SENARYO */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              1. Hangi Durumu Test Ediyorsun?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {SCENARIO_OPTIONS.map((item) => {
                const selected = selectedScenario === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePickScenario(item.id)}
                    className={`min-h-[70px] p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                      selected
                        ? 'border-[#004BFA] bg-blue-50/60 ring-2 ring-[#004BFA]/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <strong className="text-xs sm:text-sm text-[#0E1E38] block">
                      {item.title}
                    </strong>
                    <span className="text-[11px] text-slate-600 block leading-snug">
                      {item.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ANA KONTROL 2: 1-5 YIL ÇUBUĞU */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#0E1E38]">
                2. Kaç Yıl Sonra Bakalım?{' '}
                <strong className="font-numbers text-[#004BFA]">{years}. Yıl Sonu</strong>
              </span>
              <span className="text-slate-600">
                {activeScenarioMeta.isDisinflation
                  ? `Yıllık enflasyon yolu: ${sim.inflationPath.map((p) => `%${p}`).join(' → ')}`
                  : `Kişisel enflasyonun: %${fmtDec(personalInf, 1)} · Net getiri: %${fmtDec(sim.netAnnualPct, 1)}`}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              aria-label="Simülasyon süresi yıl"
              className="w-full accent-[#004BFA] cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 font-numbers">
              <span>1. Yıl</span>
              <span>2. Yıl</span>
              <span>3. Yıl</span>
              <span>4. Yıl</span>
              <span>5. Yıl</span>
            </div>
          </div>

          {/* ÇİFT GERÇEKLİK AYNASI */}
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
              <Info className="w-4 h-4 text-[#004BFA] shrink-0 mt-0.5" />
              <p>
                <strong>Bu iki ekran neyi anlatır?</strong> Soldaki kart banka/uygulama ekranında
                gördüğün rakamdır. Sağdaki kart ise o parayla{' '}
                <strong>bugünkü fiyatlarla gerçekte ne kadar harcama</strong> yapabileceğini
                gösterir.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-xs font-semibold text-slate-500 block">
                  Banka Ekranında Yazan Rakam
                </span>
                <div className="text-2xl sm:text-3xl font-bold font-numbers text-[#0E1E38]">
                  {fmtTL(sim.nominalEnd)}
                </div>
                <p className="text-xs text-slate-600">
                  {nomDiff > 0 ? (
                    <>
                      Başlangıç {fmtTL(sim.principal)} idi →{' '}
                      <strong className="text-[#0E1E38]">+{fmtTL(nomDiff)}</strong> büyümüş
                      görünüyor
                    </>
                  ) : (
                    <>Başlangıç {fmtTL(sim.principal)} idi → Ekrandaki sayı aynı kaldı</>
                  )}
                </p>
              </div>

              <div
                className={`p-5 rounded-2xl border-2 space-y-2 ${
                  isLoss
                    ? 'border-rose-500 bg-rose-50/40'
                    : isGain
                    ? 'border-emerald-500 bg-emerald-50/40'
                    : 'border-[#004BFA] bg-blue-50/40'
                }`}
              >
                <span className="text-xs font-semibold text-slate-600 block">
                  Bugünkü Parayla Gerçek Alım Gücü
                </span>
                <div
                  className={`text-2xl sm:text-3xl font-bold font-numbers ${
                    isLoss
                      ? 'text-rose-700'
                      : isGain
                      ? 'text-emerald-700'
                      : 'text-[#004BFA]'
                  }`}
                >
                  {fmtTL(sim.realEnd)}
                </div>
                <p
                  className={`text-xs font-semibold ${
                    isLoss
                      ? 'text-rose-700'
                      : isGain
                      ? 'text-emerald-700'
                      : 'text-[#004BFA]'
                  }`}
                >
                  {isLoss
                    ? `${fmtTL(sim.realDiff)} gerçek alım gücü kaybı (%${fmtDec(sim.realPct, 1)})`
                    : isGain
                    ? `+${fmtTL(sim.realDiff)} gerçek alım gücü artışı (+%${fmtDec(sim.realPct, 1)})`
                    : 'Alım gücün tam korundu (%0)'}
                </p>
                <div className="pt-2 border-t border-slate-200/80 text-xs text-slate-600">
                  Bugün <strong>{fmtDec(sim.startMonthsCovered, 1)} aylık</strong> giderini alan bu
                  para, {years}. yıl sonunda{' '}
                  <strong className="text-[#0E1E38]">
                    {fmtDec(sim.endMonthsCovered, 1)} aylık
                  </strong>{' '}
                  giderini karşılar.
                </div>
              </div>
            </div>
          </div>

          {/* İKİ KAPALI DETAY ÇEKMECESİ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {/* 1. Oranları & Vergiyi Değiştir */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setIsRatesOpen((v) => !v)}
                className="w-full min-h-[44px] px-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 font-semibold text-[#0E1E38] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span>Oranları &amp; Vergiyi Kendin Değiştir</span>
                {isRatesOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                )}
              </button>
              {isRatesOpen && (
                <div className="p-4 border-t border-slate-200 space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Yıllık Brüt Getiri</span>
                      <strong className="font-numbers text-[#004BFA]">%{grossReturnPct}</strong>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      step={1}
                      value={grossReturnPct}
                      onChange={(e) => setGrossReturnPct(Number(e.target.value))}
                      aria-label="Yıllık brüt getiri oranı"
                      className="w-full accent-[#004BFA] cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Örnek Vergi (Stopaj) Kesintisi</span>
                      <strong className="font-numbers text-amber-700">%{taxPct}</strong>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={1}
                      value={taxPct}
                      onChange={(e) => setTaxPct(Number(e.target.value))}
                      aria-label="Örnek vergi kesintisi oranı"
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                    <p className="text-[11px] text-slate-500">
                      Vergi oranları zamanla değişebilir; %0’dan %30’a kadar kendi oranını test
                      edebilirsin.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Bu Rakam Nasıl Çıktı? (Formülsüz & Her Sayının Kaynağı Açık) */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
              <button
                type="button"
                onClick={() => setIsMathOpen((v) => !v)}
                className="w-full min-h-[44px] px-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 font-semibold text-[#0E1E38] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span>Bu Rakam Nasıl Çıktı? (Formülsüz)</span>
                {isMathOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                )}
              </button>
              {isMathOpen && (
                <div className="p-4 border-t border-slate-200 space-y-2 leading-relaxed text-slate-600">
                  <div>
                    <strong className="text-[#0E1E38]">1. Başlangıç paran:</strong>{' '}
                    {fmtTL(sim.principal)}
                  </div>

                  {activeScenarioMeta.taxable && grossReturnPct > 0 ? (
                    <div>
                      <strong className="text-[#0E1E38]">2. Vergi sonrası net tutar:</strong> Brüt{' '}
                      <strong>%{grossReturnPct}</strong> getirinin <strong>%{taxPct}</strong>’i
                      vergi olarak kesilir, sana <strong>%{100 - taxPct}</strong>’i kalır (
                      {grossReturnPct} × {fmtDec(1 - taxPct / 100, 2)} = yıllık net{' '}
                      <strong>%{fmtDec(sim.netAnnualPct, 1)}</strong>).{' '}
                      {years === 1 ? '1 yıl sonunda' : `${years} yılda bileşik büyüyerek`} ekranda{' '}
                      <strong className="text-[#0E1E38]">{fmtTL(sim.nominalEnd)}</strong> yazar.
                    </div>
                  ) : (
                    <div>
                      <strong className="text-[#0E1E38]">2. Ekrandaki tutar:</strong> %0 getiriyle
                      paran hiç artmaz; {years} yıl sonunda hesapta hâlâ{' '}
                      <strong className="text-[#0E1E38]">{fmtTL(sim.nominalEnd)}</strong> yazar.
                    </div>
                  )}

                  {activeScenarioMeta.isDisinflation ? (
                    <div>
                      <strong className="text-[#0E1E38]">
                        3. Fiyat artışı çarpanı ({factorStr} nereden geldi?):
                      </strong>{' '}
                      Enflasyon düşse de fiyatlar her yıl artmaya devam eder (
                      {sim.inflationPath.map((p) => `%${p}`).join(' → ')}). Yıllık artışlar üst üste
                      çarpıldığında (
                      {sim.inflationPath.map((p) => fmtDec(1 + p / 100, 2)).join(' × ')} ={' '}
                      <strong className="text-[#0E1E38]">{factorStr}</strong>) bugün{' '}
                      <strong>100 ₺</strong> olan sepetin {years} yıl sonra{' '}
                      <strong>{basket100} ₺</strong> olur.
                    </div>
                  ) : years === 1 ? (
                    <div>
                      <strong className="text-[#0E1E38]">
                        3. Fiyat artışı çarpanı ({factorStr} nereden geldi?):
                      </strong>{' '}
                      1. Perdede çıkan kişisel enflasyonun{' '}
                      <strong>%{fmtDec(personalInf, 1)}</strong> olduğu için bugün{' '}
                      <strong>100 ₺</strong> olan sepet 1 yıl sonra{' '}
                      <strong>{fmtDec(100 + personalInf, 1)} ₺</strong> olur — yani fiyatlar{' '}
                      <code className="px-1 py-0.5 rounded bg-slate-100 text-[#0E1E38]">
                        1 + {fmtDec(personalInf / 100, 3)} = {factorStr}
                      </code>{' '}
                      katına çıkar.
                    </div>
                  ) : (
                    <div>
                      <strong className="text-[#0E1E38]">
                        3. Fiyat artışı çarpanı ({factorStr} nereden geldi?):
                      </strong>{' '}
                      1. Perdedeki <strong>%{fmtDec(personalInf, 1)}</strong> yıllık artış {years}{' '}
                      yıl boyunca üst üste eklenir (
                      {Array(years)
                        .fill(fmtDec(1 + personalInf / 100, 2))
                        .join(' × ')}{' '}
                      = <strong className="text-[#0E1E38]">{factorStr}</strong>). Bugün{' '}
                      <strong>100 ₺</strong> olan sepet {years} yıl sonra{' '}
                      <strong>{basket100} ₺</strong> olur.
                    </div>
                  )}

                  <div>
                    <strong className="text-[#0E1E38]">4. Bugünkü parayla gerçek değer:</strong>{' '}
                    Ekrandaki <strong>{fmtTL(sim.nominalEnd)}</strong> tutarını fiyat artış çarpanı
                    olan <strong>{factorStr}</strong> sayısına böleriz ({fmtTL(sim.nominalEnd)} ÷{' '}
                    {factorStr} = <strong className="text-[#0E1E38]">{fmtTL(sim.realEnd)}</strong>).
                  </div>

                  {!activeScenarioMeta.isDisinflation && years === 1 && grossReturnPct > 0 && (
                    <div className="pt-1.5 border-t border-slate-200">
                      <strong className="text-[#0E1E38]">Neden düz çıkarma yanlış?</strong> Net %
                      {fmtDec(sim.netAnnualPct, 1)} − %{fmtDec(personalInf, 1)} basitçe{' '}
                      <strong>%{fmtDec(naiveSub, 1)}</strong> gibi görünür; ama fiyatlar {factorStr}{' '}
                      katına büyüdüğü için gerçek alım gücü farkı{' '}
                      <strong>%{fmtDec(oneYrExact, 1)}</strong> olur (Kesin Fisher hesabı).
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* EN ALTTA RENKLİ SONUÇ KARTI */}
          <div
            className={`p-4 sm:p-5 rounded-2xl border-2 space-y-2 text-xs sm:text-sm leading-relaxed ${
              isLoss
                ? 'border-rose-500 bg-rose-50/60 text-slate-800'
                : isGain
                ? 'border-emerald-500 bg-emerald-50/60 text-slate-800'
                : 'border-[#004BFA] bg-blue-50/50 text-slate-800'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isLoss ? (
                  <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                ) : isGain ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                ) : (
                  <Info className="w-5 h-5 text-[#004BFA] shrink-0" />
                )}
                <strong
                  className={`text-sm sm:text-base ${
                    isLoss
                      ? 'text-rose-700'
                      : isGain
                      ? 'text-emerald-800'
                      : 'text-[#004BFA]'
                  }`}
                >
                  {isLoss
                    ? activeScenarioMeta.isDisinflation
                      ? 'Enflasyon Düşse Bile Nakitteki Para Erimeye Devam Etti'
                      : nomDiff > 0
                      ? 'Para Yanılsaması: Rakam Büyüdü, Alım Gücü Küçüldü'
                      : 'Alım Gücü Kaybı: Nakitte Bekleyen Para Eridi'
                    : isGain
                    ? 'Başarılı · Kişisel Enflasyonunu ve Vergiyi Geride Bıraktın'
                    : 'Başabaş · Kişisel Alım Gücün Korundu'}
                </strong>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-numbers border bg-white ${
                  isLoss
                    ? 'border-rose-400 text-rose-700'
                    : isGain
                    ? 'border-emerald-400 text-emerald-700'
                    : 'border-blue-300 text-[#004BFA]'
                }`}
              >
                {isLoss
                  ? `${fmtTL(sim.realDiff)} Kayıp`
                  : isGain
                  ? `+${fmtTL(sim.realDiff)} Reel`
                  : 'Başabaş'}
              </span>
            </div>

            {isLoss ? (
              <p>
                {activeScenarioMeta.isDisinflation ? (
                  <>
                    Enflasyonun {sim.inflationPath.map((p) => `%${p}`).join(' → ')} şeklinde
                    gerilemesi etiketlerin ucuzlaması değil, artışın yavaşlamasıdır. Nakitte kalan{' '}
                    {fmtTL(sim.principal)} tutarın {years} yıl sonunda bugünkü parayla{' '}
                    <strong>{fmtTL(sim.realEnd)}</strong> değerine indi.
                  </>
                ) : activeScenarioMeta.taxable &&
                  grossReturnPct >= personalInf &&
                  sim.netAnnualPct < personalInf ? (
                  <>
                    Brüt faiz (%{grossReturnPct}) kişisel enflasyonundan (%
                    {fmtDec(personalInf, 1)}) yüksek görünüyordu; ancak %{taxPct} vergi toplam
                    getiriden kesildiği için eline net{' '}
                    <strong>%{fmtDec(sim.netAnnualPct, 1)}</strong> geçti. Bu vergiyle alım gücünü
                    korumak için brüt en az{' '}
                    <strong>%{fmtDec(sim.breakevenGrossPct, 1)}</strong> getiri gerekir.
                  </>
                ) : (
                  <>
                    Kişisel enflasyonun <strong>%{fmtDec(personalInf, 1)}</strong> iken net{' '}
                    <strong>%{fmtDec(sim.netAnnualPct, 1)}</strong> getiriyle {years} yılda{' '}
                    <strong>{fmtTL(Math.abs(sim.realDiff))}</strong> alım gücü kaybettin. Korumak
                    için vergiden sonra en az <strong>%{fmtDec(personalInf, 1)}</strong>
                    {activeScenarioMeta.taxable
                      ? ` (brüt %${fmtDec(sim.breakevenGrossPct, 1)})`
                      : ''}{' '}
                    yıllık getiri gerekir.
                  </>
                )}
              </p>
            ) : isGain ? (
              <p>
                Vergi sonrası yıllık <strong>%{fmtDec(sim.netAnnualPct, 1)}</strong> net getiri,{' '}
                <strong>%{fmtDec(personalInf, 1)}</strong> kişisel enflasyonunun üzerinde kaldı.{' '}
                {years} yıl sonunda bugünkü parayla <strong>+{fmtTL(sim.realDiff)}</strong> gerçek
                alım gücü kazandın.
              </p>
            ) : (
              <p>
                Net getirin kişisel enflasyonunla neredeyse eşit; paran değer kaybetmedi ama gerçek
                anlamda büyümedi de.
              </p>
            )}
          </div>

          {/* ALT AKSİYON VE 6. HAFTAYI TAMAMLA */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => goToCurtain(1)}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>1. Perdeye Dön</span>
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
                    ? 'Enflasyon Planımı Güncelle'
                    : 'Enflasyon Planımı Kaydet ve 6. Haftayı Tamamla'}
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
                  1. Ünite dersini tamamladın.
                </span>
              ) : null}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
