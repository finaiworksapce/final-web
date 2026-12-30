'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import {
  AcademyCashItem,
  BudgetBucketType,
  SavedWeek3Budget,
  buildBudgetFingerprint,
  detectDefaultBucket,
  getNextActiveTopic,
  loadSavedWeek3Budget,
  loadUpstreamBudgetSnapshot,
  persistWeek3Budget,
} from '@/data/academy/academy-sync';

type InteractionTrigger = 'initial' | 'bucket_move' | 'slider';

export function BudgetRuleBalancer() {
  const router = useRouter();
  const userCtx = useUser();
  const userId = userCtx?.user?.id || null;
  const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || null;
  const userName = userCtx?.userName ? userCtx.userName.split(' ')[0] : 'Öğrencimiz';

  const [isInitialized, setIsInitialized] = useState(false);
  const [dataSource, setDataSource] = useState<'week2' | 'week1' | 'default'>('default');
  const [incomes, setIncomes] = useState<AcademyCashItem[]>([]);
  const [expenses, setExpenses] = useState<AcademyCashItem[]>([]);
  const [bucketOverrides, setBucketOverrides] = useState<Record<string, BudgetBucketType>>({});
  const [savedFingerprint, setSavedFingerprint] = useState<string>('');
  const [latestUpstreamFingerprint, setLatestUpstreamFingerprint] = useState<string>('');

  // Hedef yüzdeler (toplamı her zaman 100)
  const [targetNeedsPct, setTargetNeedsPct] = useState<number>(50);
  const [targetWantsPct, setTargetWantsPct] = useState<number>(30);
  const [targetInvestPct, setTargetInvestPct] = useState<number>(20);

  // Etkileşim & diyalog durumu
  const [lastTrigger, setLastTrigger] = useState<InteractionTrigger>('initial');
  const [lastMovedInfo, setLastMovedInfo] = useState<{
    name: string;
    newBucketLabel: string;
  } | null>(null);
  const [isLessonCompleted, setIsLessonCompleted] = useState<boolean>(false);

  // İlk yükleme + bulut eşitlemesi (cloud_hydrate) + Hafta 1–2 canlı değişiklik yakalama
  useEffect(() => {
    const loadBudgetState = () => {
      const upstream = loadUpstreamBudgetSnapshot(userId, userMeta);
      const saved = loadSavedWeek3Budget(userId, userMeta);

      setLatestUpstreamFingerprint(upstream.fingerprint);

      if (saved && Array.isArray(saved.incomes) && saved.incomes.length > 0) {
        setDataSource(saved.source || upstream.source);
        setIncomes(saved.incomes);
        setExpenses(saved.expenses);
        setBucketOverrides(saved.bucketOverrides || {});
        setTargetNeedsPct(saved.targetNeedsPct);
        setTargetWantsPct(saved.targetWantsPct);
        setTargetInvestPct(saved.targetInvestPct);
        setSavedFingerprint(saved.upstreamFingerprint || buildBudgetFingerprint(saved.incomes, saved.expenses));
        setIsLessonCompleted(Boolean(saved.isCompleted));
        setLastTrigger('initial');
        setIsInitialized(true);
        return;
      }

      // İlk kez 3. haftaya giriliyorsa: Mevcut gerçek dağılımdan başlangıç yüzdelerini türet
      setDataSource(upstream.source);
      setIncomes(upstream.incomes);
      setExpenses(upstream.expenses);
      setSavedFingerprint(upstream.fingerprint);

      const totalInc = upstream.totalIncome > 0 ? upstream.totalIncome : 35000;
      let initNeedsAmt = 0;
      let initWantsAmt = 0;
      for (const exp of upstream.expenses) {
        const b = detectDefaultBucket(exp.name);
        if (b === 'needs') initNeedsAmt += exp.amount;
        else initWantsAmt += exp.amount;
      }

      const rawNeedsPct = Math.min(85, Math.max(20, Math.round((initNeedsAmt / totalInc) * 100)));
      // Başlangıçta kullanıcıya gerçekçi bir hedef kural öner (en az %20 yatırım hedefini koruyacak şekilde)
      let initTargetNeeds = rawNeedsPct <= 50 ? 50 : Math.min(70, rawNeedsPct);
      let initTargetInvest = 20;
      let initTargetWants = 100 - initTargetNeeds - initTargetInvest;
      if (initTargetWants < 10) {
        initTargetWants = 10;
        initTargetInvest = Math.max(10, 100 - initTargetNeeds - initTargetWants);
        initTargetNeeds = 100 - initTargetWants - initTargetInvest;
      }

      setTargetNeedsPct(initTargetNeeds);
      setTargetWantsPct(initTargetWants);
      setTargetInvestPct(initTargetInvest);
      setIsLessonCompleted(false);
      setLastTrigger('initial');
      setIsInitialized(true);
    };

    loadBudgetState();

    if (typeof window !== 'undefined') {
      const onProfileUpdate = (ev: Event) => {
        const scope = (ev as CustomEvent<{ scope?: string }>)?.detail?.scope;
        if (scope === 'cloud_hydrate') {
          loadBudgetState();
        } else if (scope === 'week1' || scope === 'week2') {
          const upstream = loadUpstreamBudgetSnapshot(userId, userMeta);
          setLatestUpstreamFingerprint(upstream.fingerprint);
        }
      };
      window.addEventListener('finai:academy-profile-updated', onProfileUpdate);
      return () => window.removeEventListener('finai:academy-profile-updated', onProfileUpdate);
    }
  }, [userId]);

  // Kalem bazlı sınıflandırılmış liste (ID bazlı override + eski isim anahtarı uyumluluğu)
  const classifiedExpenses = useMemo(() => {
    return expenses.map((exp) => {
      const idKey = exp.id;
      const legacyNameKey = exp.name.trim().toLowerCase();
      const autoBucket = detectDefaultBucket(exp.name);
      const bucket = bucketOverrides[idKey] || bucketOverrides[legacyNameKey] || autoBucket;
      return {
        ...exp,
        overrideKey: idKey,
        autoBucket,
        bucket,
      };
    });
  }, [expenses, bucketOverrides]);

  // Mevcut gerçek toplamlar ve yüzdeler
  const totalIncome = useMemo(
    () => incomes.reduce((sum, i) => sum + Math.max(0, Number(i.amount) || 0), 0),
    [incomes]
  );

  const currentNeedsAmount = useMemo(
    () =>
      classifiedExpenses
        .filter((e) => e.bucket === 'needs')
        .reduce((sum, e) => sum + Math.max(0, Number(e.amount) || 0), 0),
    [classifiedExpenses]
  );

  const currentWantsAmount = useMemo(
    () =>
      classifiedExpenses
        .filter((e) => e.bucket === 'wants')
        .reduce((sum, e) => sum + Math.max(0, Number(e.amount) || 0), 0),
    [classifiedExpenses]
  );

  const totalExpense = currentNeedsAmount + currentWantsAmount;
  const currentFreeCash = totalIncome - totalExpense;

  // Matematiksel olarak doğru mevcut dağılım yüzdeleri
  const { currentNeedsPct, currentWantsPct, currentInvestPct, barNeedsWidth, barWantsWidth, barInvestWidth } =
    useMemo(() => {
      if (totalIncome <= 0) {
        return {
          currentNeedsPct: 0,
          currentWantsPct: 0,
          currentInvestPct: 0,
          barNeedsWidth: 0,
          barWantsWidth: 0,
          barInvestWidth: 0,
        };
      }

      const rawNeeds = Math.round((currentNeedsAmount / totalIncome) * 100);
      const rawWants = Math.round((currentWantsAmount / totalIncome) * 100);
      const rawInvest = currentFreeCash > 0 ? Math.max(0, 100 - rawNeeds - rawWants) : 0;

      // Görsel çubuk genişlikleri (harcamalar geliri aşsa bile çubuk %100'ü taşmaz, oranları birebir korur)
      const denom = Math.max(totalIncome, totalExpense, 1);
      const wNeeds = Math.max(0, (currentNeedsAmount / denom) * 100);
      const wWants = Math.max(0, (currentWantsAmount / denom) * 100);
      const wInvest = currentFreeCash > 0 ? Math.max(0, 100 - wNeeds - wWants) : 0;

      return {
        currentNeedsPct: rawNeeds,
        currentWantsPct: rawWants,
        currentInvestPct: rawInvest,
        barNeedsWidth: wNeeds,
        barWantsWidth: wWants,
        barInvestWidth: wInvest,
      };
    }, [totalIncome, currentNeedsAmount, currentWantsAmount, totalExpense, currentFreeCash]);

  // Hedef TL tutarları
  const targetNeedsAmount = useMemo(
    () => Math.round((totalIncome * targetNeedsPct) / 100),
    [totalIncome, targetNeedsPct]
  );
  const targetWantsAmount = useMemo(
    () => Math.round((totalIncome * targetWantsPct) / 100),
    [totalIncome, targetWantsPct]
  );
  const targetInvestMonthly = useMemo(
    () => Math.max(0, totalIncome - targetNeedsAmount - targetWantsAmount),
    [totalIncome, targetNeedsAmount, targetWantsAmount]
  );
  const targetInvestYearly = targetInvestMonthly * 12;

  // Önceki haftalarda sonradan güncelleme yapıldı mı? (Öneri 3)
  const hasUpstreamDrift = useMemo(() => {
    if (!isInitialized || !savedFingerprint || !latestUpstreamFingerprint) return false;
    return savedFingerprint !== latestUpstreamFingerprint;
  }, [isInitialized, savedFingerprint, latestUpstreamFingerprint]);

  // Kalıcı kayıt yardımcı fonksiyonu
  const saveCurrentState = (
    overrides: Partial<{
      nextIncomes: AcademyCashItem[];
      nextExpenses: AcademyCashItem[];
      nextOverrides: Record<string, BudgetBucketType>;
      nextNeedsPct: number;
      nextWantsPct: number;
      nextInvestPct: number;
      nextSource: 'week2' | 'week1' | 'default';
      nextFingerprint: string;
      completed: boolean;
    }> = {}
  ) => {
    const inc = overrides.nextIncomes ?? incomes;
    const exp = overrides.nextExpenses ?? expenses;
    const bOverrides = overrides.nextOverrides ?? bucketOverrides;
    const nPct = overrides.nextNeedsPct ?? targetNeedsPct;
    const wPct = overrides.nextWantsPct ?? targetWantsPct;
    const iPct = overrides.nextInvestPct ?? targetInvestPct;
    const src = overrides.nextSource ?? dataSource;
    const fp = overrides.nextFingerprint ?? (savedFingerprint || buildBudgetFingerprint(inc, exp));
    const done = overrides.completed ?? isLessonCompleted;

    const incTotal = inc.reduce((s, x) => s + Math.max(0, Number(x.amount) || 0), 0);
    const floorAmt = exp
      .filter(
        (e) =>
          (bOverrides[e.id] || bOverrides[e.name.trim().toLowerCase()] || detectDefaultBucket(e.name)) ===
          'needs'
      )
      .reduce((s, x) => s + Math.max(0, Number(x.amount) || 0), 0);
    const floorPct = incTotal > 0 ? Math.round((floorAmt / incTotal) * 100) : 0;

    const tNeedsAmt = Math.round((incTotal * nPct) / 100);
    const tWantsAmt = Math.round((incTotal * wPct) / 100);
    const tInvMonthly = Math.max(0, incTotal - tNeedsAmt - tWantsAmt);

    const payload: SavedWeek3Budget = {
      version: 1,
      updatedAt: new Date().toISOString(),
      upstreamFingerprint: fp,
      source: src,
      incomes: inc,
      expenses: exp,
      bucketOverrides: bOverrides,
      targetNeedsPct: nPct,
      targetWantsPct: wPct,
      targetInvestPct: iPct,
      mandatoryFloorAmount: floorAmt,
      mandatoryFloorPct: floorPct,
      targetNeedsAmount: tNeedsAmt,
      targetWantsAmount: tWantsAmt,
      targetInvestMonthly: tInvMonthly,
      targetInvestYearly: tInvMonthly * 12,
      isCompleted: done,
    };

    persistWeek3Budget(payload, userId);
  };

  // Hedef yüzdeleri toplamı her zaman 100 olacak şekilde güncelle
  const applyTargetRatios = (nextNeeds: number, nextWants: number, nextInvest: number) => {
    setTargetNeedsPct(nextNeeds);
    setTargetWantsPct(nextWants);
    setTargetInvestPct(nextInvest);
    setLastTrigger('slider');
    saveCurrentState({
      nextNeedsPct: nextNeeds,
      nextWantsPct: nextWants,
      nextInvestPct: nextInvest,
    });
  };

  const handleNeedsPctChange = (rawNeeds: number) => {
    const clampedNeeds = Math.min(80, Math.max(20, Math.round(rawNeeds)));
    let nextInvest = targetInvestPct;
    let nextWants = 100 - clampedNeeds - nextInvest;
    if (nextWants < 5) {
      nextWants = 5;
      nextInvest = Math.max(5, 100 - clampedNeeds - nextWants);
    }
    const finalNeeds = 100 - nextWants - nextInvest;
    applyTargetRatios(finalNeeds, nextWants, nextInvest);
  };

  const handleInvestPctChange = (rawInvest: number) => {
    const clampedInvest = Math.min(60, Math.max(5, Math.round(rawInvest)));
    let nextNeeds = targetNeedsPct;
    let nextWants = 100 - nextNeeds - clampedInvest;
    if (nextWants < 5) {
      nextWants = 5;
      nextNeeds = Math.max(20, 100 - clampedInvest - nextWants);
    }
    const finalInvest = 100 - nextNeeds - nextWants;
    applyTargetRatios(nextNeeds, nextWants, finalInvest);
  };

  const handleFitToCurrentNeeds = () => {
    const needsBase = Math.min(75, Math.max(30, currentNeedsPct || 50));
    const investTarget = needsBase <= 65 ? 20 : Math.max(10, 100 - needsBase - 10);
    const wantsTarget = Math.max(5, 100 - needsBase - investTarget);
    const finalNeeds = 100 - wantsTarget - investTarget;
    applyTargetRatios(finalNeeds, wantsTarget, investTarget);
  };

  // Önceki haftaların güncel verisiyle tek tık senkronizasyon (Öneri 3)
  const handleSyncWithUpstream = () => {
    const upstream = loadUpstreamBudgetSnapshot(userId, userMeta);
    setDataSource(upstream.source);
    setIncomes(upstream.incomes);
    setExpenses(upstream.expenses);
    setSavedFingerprint(upstream.fingerprint);
    setLatestUpstreamFingerprint(upstream.fingerprint);

    saveCurrentState({
      nextIncomes: upstream.incomes,
      nextExpenses: upstream.expenses,
      nextSource: upstream.source,
      nextFingerprint: upstream.fingerprint,
    });
  };

  // Bir kalemi İhtiyaç ⇄ İstek havuzu arasında taşıma (ID bazlı — aynı isimli kalemler çakışmaz)
  const handleToggleBucket = (itemId: string, itemName: string, currentBucket: BudgetBucketType) => {
    const nextBucket: BudgetBucketType = currentBucket === 'needs' ? 'wants' : 'needs';
    const updatedOverrides: Record<string, BudgetBucketType> = {
      ...bucketOverrides,
      [itemId]: nextBucket,
    };

    setBucketOverrides(updatedOverrides);
    setLastTrigger('bucket_move');
    setLastMovedInfo({
      name: itemName,
      newBucketLabel: nextBucket === 'needs' ? 'Zorunlu İhtiyaçlar' : 'Kişisel İstekler',
    });

    saveCurrentState({ nextOverrides: updatedOverrides });
  };

  // FinAi Workspace Ekibi Dinamik Karar Diyaloğu (1-3 Cümle)
  const partnerDialogue = useMemo(() => {
    if (currentFreeCash < 0) {
      return `Şu an harcamaların gelirini ${Math.abs(currentFreeCash).toLocaleString('tr-TR')} ₺ aşıyor ${userName}. Hedef bütçe kuralını kurarken önce zorunlu ihtiyaç ve istek dengesini gözden geçirip bütçe açığını kapatmayı ilk öncelik haline getirelim ortak.`;
    }

    if (lastTrigger === 'bucket_move' && lastMovedInfo) {
      return `${lastMovedInfo.name} kalemini ${lastMovedInfo.newBucketLabel} havuzuna taşıdık ortak; zorunlu ihtiyaç tabanın anında %${currentNeedsPct} olarak güncellendi. Kendi yaşam önceliklerini en doğru sen bilirsin, şimdi aşağıdaki denge çubuklarıyla hedef kuralını netleştirelim.`;
    }

    if (lastTrigger === 'initial') {
      if (currentInvestPct >= 20 && currentNeedsPct <= 55) {
        return `Geçen haftaki pazarlığın meyvesi masada net görünüyor ${userName}; şu an gelirinin %${currentInvestPct} kadarını (${Math.max(0, currentFreeCash).toLocaleString('tr-TR')} ₺) doğrudan yatırıma ayırabiliyorsun. İstersen kalemlerini havuzlar arasında düzenleyip hedef kuralını kilitleyebilirsin ortak.`;
      }
      if (currentNeedsPct > 55) {
        return `Röntgene baktığımızda zorunlu giderlerinin şu an gelirinin %${currentNeedsPct} dilimini kapladığını görüyoruz ${userName}; günümüz kira ve mutfak şartlarında bu çok doğal bir tablo. Kitaptaki 50'ye takılmadan aşağıdaki hedef kuralı çubuklarıyla yatırım payını koruyacak gerçekçi bir denge kuralım ortak.`;
      }
      return `Şu an harcamalar sonrası masada kalan yatırım payın %${currentInvestPct} seviyesinde kalıyor ${userName}. Aşağıdaki hedef kuralı çubuklarını ve harcama havuzlarını ayarlayıp her ay düzenli çalışacak tohum sermayeni güvenceye alalım.`;
    }

    return `Sabit yaşam giderlerini sıkıştırmadan %${targetNeedsPct} / %${targetWantsPct} / %${targetInvestPct} dengesini kurdun ve her ay ${targetInvestMonthly.toLocaleString('tr-TR')} ₺ sermayeyi geleceğine ayırdın ${userName}; hazırsan bu kuralı kilitleyelim.`;
  }, [
    lastTrigger,
    lastMovedInfo,
    currentNeedsPct,
    currentInvestPct,
    currentFreeCash,
    targetNeedsPct,
    targetWantsPct,
    targetInvestPct,
    targetInvestMonthly,
    userName,
  ]);

  // Dersi Tamamla & Kuralı Kilitle
  const handleCompleteLesson = () => {
    setIsLessonCompleted(true);
    saveCurrentState({ completed: true });
  };

  const nextActiveTopic = getNextActiveTopic('1-3');
  const needsItems = classifiedExpenses.filter((e) => e.bucket === 'needs');
  const wantsItems = classifiedExpenses.filter((e) => e.bucket === 'wants');

  if (!isInitialized) {
    return (
      <div className="w-full py-16 flex items-center justify-center text-slate-500 text-sm">
        Bütçe verilerin yükleniyor...
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 font-clash text-[#0E1E38] overflow-x-clip">
      {/* ÖNERİ 3: ÖNCEKİ HAFTALARDA DEĞİŞİKLİK ALGILANDIĞINDA CANLI SENKRONİZASYON UYARISI */}
      {hasUpstreamDrift && (
        <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-[#0E1E38] leading-relaxed">
            Önceki haftalardaki gelir veya gider tutarlarını güncellediğini fark ettik ortak. Seçtiğin{' '}
            <strong className="font-numbers font-semibold text-[#004BFA]">
              %{targetNeedsPct}/%{targetWantsPct}/%{targetInvestPct}
            </strong>{' '}
            kuralını yeni bütçene uyarlamak için tek tıkla senkronize edebilirsin.
          </p>
          <button
            type="button"
            onClick={handleSyncWithUpstream}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 min-h-[44px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Güncel Veriyle Eşitle</span>
          </button>
        </div>
      )}

      {/* AÇIK VEREN BÜTÇE UYARISI */}
      {currentFreeCash < 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/80 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-rose-900 leading-relaxed">
            <strong>Bütçe Açığı Uyarısı:</strong> Mevcut harcamaların aylık gelirini{' '}
            <strong className="font-numbers">{Math.abs(currentFreeCash).toLocaleString('tr-TR')} ₺</strong>{' '}
            aşıyor. Aşağıda hedef kuralını kurarken öncelikle açık veren kalemleri 1. veya 2. haftada dengelemeni öneririz.
          </p>
        </div>
      )}

      {/* =========================================================================
          BÖLÜM 1: BÜTÇE RÖNTGENİ (GERÇEK DAĞILIM vs. HEDEF KURAL) + FİNAİ ORTAK MESAJI
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-stretch">
        {/* Sol 7 Sütun: Bütçe Röntgeni Karşılaştırma Çubukları */}
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-lg sm:text-xl font-medium text-[#0E1E38] clash-title tracking-tight">
              Bütçe Röntgeni: Mevcut Dağılımın ve Hedef Kuralın
            </h3>
            <span className="text-xs text-slate-500">
              Aylık Toplam Gelir:{' '}
              <strong className="font-numbers text-[#0E1E38]">
                {totalIncome.toLocaleString('tr-TR')} ₺
              </strong>
            </span>
          </div>

          <div className="space-y-5">
            {/* BAR 1: Senin Mevcut Dağılımın */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-[#0E1E38]">Senin Mevcut Dağılımın</span>
                <span className="text-slate-600 font-numbers">
                  %{currentNeedsPct} İhtiyaç · %{currentWantsPct} İstek · %{currentInvestPct} Serbest Nakit
                </span>
              </div>

              <div className="w-full h-9 rounded-xl overflow-hidden flex bg-slate-100 border border-slate-200/80">
                {totalIncome <= 0 ? (
                  <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-400">
                    Mevcut dağılım için gelir tanımlanmadı
                  </div>
                ) : (
                  <>
                    {barNeedsWidth > 0 && (
                      <div
                        style={{ width: `${barNeedsWidth}%` }}
                        className="h-full bg-[#0E1E38] text-white flex items-center justify-center text-[11px] font-numbers transition-all duration-300"
                        title={`Zorunlu İhtiyaçlar: %${currentNeedsPct} (${currentNeedsAmount.toLocaleString('tr-TR')} ₺)`}
                      >
                        {barNeedsWidth >= 11 ? `%${currentNeedsPct}` : ''}
                      </div>
                    )}
                    {barWantsWidth > 0 && (
                      <div
                        style={{ width: `${barWantsWidth}%` }}
                        className="h-full bg-[#5B80FF] text-white flex items-center justify-center text-[11px] font-numbers transition-all duration-300"
                        title={`Kişisel İstekler: %${currentWantsPct} (${currentWantsAmount.toLocaleString('tr-TR')} ₺)`}
                      >
                        {barWantsWidth >= 11 ? `%${currentWantsPct}` : ''}
                      </div>
                    )}
                    {barInvestWidth > 0 && (
                      <div
                        style={{ width: `${barInvestWidth}%` }}
                        className="h-full bg-[#10B981] text-white flex items-center justify-center text-[11px] font-numbers transition-all duration-300"
                        title={`Serbest Nakit: %${currentInvestPct} (${Math.max(0, currentFreeCash).toLocaleString('tr-TR')} ₺)`}
                      >
                        {barInvestWidth >= 11 ? `%${currentInvestPct}` : ''}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* BAR 2: Hedeflediğin Bütçe Kuralı */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-[#004BFA]">Hedeflediğin Bütçe Kuralı</span>
                <span className="text-[#0E1E38] font-numbers">
                  %{targetNeedsPct} İhtiyaç · %{targetWantsPct} İstek · %{targetInvestPct} Yatırım
                </span>
              </div>

              <div className="w-full h-9 rounded-xl overflow-hidden flex bg-slate-100 border border-[#004BFA]/30">
                {targetNeedsPct > 0 && (
                  <div
                    style={{ width: `${targetNeedsPct}%` }}
                    className="h-full bg-[#0E1E38] text-white flex items-center justify-center text-[11px] font-numbers transition-all duration-200"
                    title={`Hedef İhtiyaç: %${targetNeedsPct} (${targetNeedsAmount.toLocaleString('tr-TR')} ₺)`}
                  >
                    {targetNeedsPct >= 11 ? `%${targetNeedsPct}` : ''}
                  </div>
                )}
                {targetWantsPct > 0 && (
                  <div
                    style={{ width: `${targetWantsPct}%` }}
                    className="h-full bg-[#004BFA] text-white flex items-center justify-center text-[11px] font-numbers transition-all duration-200"
                    title={`Hedef İstek: %${targetWantsPct} (${targetWantsAmount.toLocaleString('tr-TR')} ₺)`}
                  >
                    {targetWantsPct >= 11 ? `%${targetWantsPct}` : ''}
                  </div>
                )}
                {targetInvestPct > 0 && (
                  <div
                    style={{ width: `${targetInvestPct}%` }}
                    className="h-full bg-[#10B981] text-white flex items-center justify-center text-[11px] font-numbers transition-all duration-200"
                    title={`Hedef Yatırım: %${targetInvestPct} (${targetInvestMonthly.toLocaleString('tr-TR')} ₺)`}
                  >
                    {targetInvestPct >= 11 ? `%${targetInvestPct}` : ''}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Renk Açıklama Satırı (Kutusuz Saf Gösterge) */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0E1E38]" />
              <span>Zorunlu İhtiyaçlar</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#004BFA]" />
              <span>Kişisel İstekler</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981]" />
              <span>Yatırım & Gelecek Sermayesi</span>
            </span>
          </div>
        </div>

        {/* Sağ 5 Sütun: FinAi Workspace Ekibi Canlı Ortaklık Değerlendirmesi */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-[#0E1E38] text-white flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <img src="/icon.png" alt="FinAi" className="w-8 h-8 object-contain shrink-0" />
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-semibold text-white tracking-wide clash-title truncate">
                    FinAi Workspace Ekibi
                  </h4>
                  <span className="text-[11px] text-white/55 block truncate">
                    Bütçe ve Sermaye Akıl Hocası • Şimdi
                  </span>
                </div>
              </div>
              <span className="text-xs font-numbers text-emerald-400 shrink-0 whitespace-nowrap">
                %{targetNeedsPct} / %{targetWantsPct} / %{targetInvestPct}
              </span>
            </div>

            <p className="text-sm sm:text-base text-white leading-relaxed font-normal">
              {partnerDialogue}
            </p>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-white/70">Hedef Yatırım Sermayen:</span>
            <span className="font-numbers text-emerald-400 text-sm">
              Aylık {targetInvestMonthly.toLocaleString('tr-TR')} ₺ · Yıllık{' '}
              {targetInvestYearly.toLocaleString('tr-TR')} ₺
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================================
          BÖLÜM 2: KENDİ HEDEF BÜTÇE KURALINI KUR (HAZIR MODELLER & CANLI SLIDERLAR)
          ========================================================================= */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <h3 className="text-lg sm:text-xl font-medium text-[#0E1E38] clash-title tracking-tight">
              Hedef Bütçe Kuralını Ayarla
            </h3>
            <p className="text-xs sm:text-sm text-slate-500">
              Hazır modellerden birini seç veya çubukları kaydırarak kendi yaşam gerçeklerine uygun oranı kur. Toplam her zaman %100 olarak dengelenir.
            </p>
          </div>
        </div>

        {/* Hızlı Hazır Modeller */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            { label: 'Klasik 50 / 30 / 20', sub: 'Dengeli standart', n: 50, w: 30, i: 20 },
            { label: 'Büyükşehir 60 / 20 / 20', sub: 'Yüksek kira uyumlu', n: 60, w: 20, i: 20 },
            { label: 'Agresif 50 / 20 / 30', sub: 'Hızlı sermaye inşası', n: 50, w: 20, i: 30 },
          ].map((preset) => {
            const isActive =
              targetNeedsPct === preset.n &&
              targetWantsPct === preset.w &&
              targetInvestPct === preset.i;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyTargetRatios(preset.n, preset.w, preset.i)}
                className={`min-h-[54px] p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#004BFA]/10 border-[#004BFA] text-[#0E1E38] shadow-2xs'
                    : 'bg-slate-50/70 border-slate-200 hover:border-[#004BFA]/50 text-[#0E1E38]'
                }`}
              >
                <span className="block text-xs sm:text-sm font-semibold">{preset.label}</span>
                <span className="block text-[11px] text-slate-500 mt-0.5">{preset.sub}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleFitToCurrentNeeds}
            className="min-h-[54px] p-3 rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50 hover:border-emerald-400 text-left transition-all cursor-pointer"
          >
            <span className="block text-xs sm:text-sm font-semibold text-emerald-900">
              Mevcut Tabanıma Uyarla
            </span>
            <span className="block text-[11px] text-emerald-700 mt-0.5">
              İhtiyaç %{currentNeedsPct} tabanına göre
            </span>
          </button>
        </div>

        {/* İnteraktif Sliderlar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. Zorunlu İhtiyaçlar Slider */}
          <div className="p-4 rounded-xl bg-[#0E1E38]/[0.03] border border-[#0E1E38]/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="slider-needs" className="text-xs sm:text-sm font-semibold text-[#0E1E38]">
                Zorunlu İhtiyaçlar
              </label>
              <span className="text-sm font-bold font-numbers text-[#0E1E38]">
                %{targetNeedsPct} ({targetNeedsAmount.toLocaleString('tr-TR')} ₺)
              </span>
            </div>
            <input
              id="slider-needs"
              type="range"
              min={20}
              max={80}
              step={1}
              value={targetNeedsPct}
              onChange={(e) => handleNeedsPctChange(Number(e.target.value))}
              className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#0E1E38]"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>%20</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleNeedsPctChange(targetNeedsPct - 5)}
                  className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
                  aria-label="Zorunlu ihtiyaç hedefini %5 azalt"
                >
                  -5
                </button>
                <button
                  type="button"
                  onClick={() => handleNeedsPctChange(targetNeedsPct + 5)}
                  className="min-w-[36px] min-h-[36px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-700 cursor-pointer"
                  aria-label="Zorunlu ihtiyaç hedefini %5 artır"
                >
                  +5
                </button>
              </div>
              <span>%80</span>
            </div>
          </div>

          {/* 2. Yatırım & Gelecek Sermayesi Slider */}
          <div className="p-4 rounded-xl bg-[#10B981]/[0.05] border border-[#10B981]/25 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="slider-invest" className="text-xs sm:text-sm font-semibold text-emerald-700">
                Yatırım & Sermaye
              </label>
              <span className="text-sm font-bold font-numbers text-emerald-700">
                %{targetInvestPct} ({targetInvestMonthly.toLocaleString('tr-TR')} ₺)
              </span>
            </div>
            <input
              id="slider-invest"
              type="range"
              min={5}
              max={60}
              step={1}
              value={targetInvestPct}
              onChange={(e) => handleInvestPctChange(Number(e.target.value))}
              className="w-full h-2.5 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-[#10B981]"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>%5</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleInvestPctChange(targetInvestPct - 5)}
                  className="min-w-[36px] min-h-[36px] rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 font-bold text-emerald-700 cursor-pointer"
                  aria-label="Yatırım hedefini %5 azalt"
                >
                  -5
                </button>
                <button
                  type="button"
                  onClick={() => handleInvestPctChange(targetInvestPct + 5)}
                  className="min-w-[36px] min-h-[36px] rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 font-bold text-emerald-700 cursor-pointer"
                  aria-label="Yatırım hedefini %5 artır"
                >
                  +5
                </button>
              </div>
              <span>%60</span>
            </div>
          </div>

          {/* 3. Kişisel İstekler (Otomatik Dengelenen Kalan Pay) */}
          <div className="p-4 rounded-xl bg-[#004BFA]/[0.04] border border-[#004BFA]/20 flex flex-col justify-between space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[#004BFA]">
                Kişisel İstekler (Kalan Pay)
              </span>
              <span className="text-sm font-bold font-numbers text-[#004BFA]">
                %{targetWantsPct} ({targetWantsAmount.toLocaleString('tr-TR')} ₺)
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Zorunlu ihtiyaçlarını ve yatırım payını belirlediğinde, sosyal yaşam ve kişisel isteklerin için kalan esnek bütçe otomatik olarak <strong>%{targetWantsPct}</strong> olarak dengelenir.
            </p>
            <div className="text-[11px] font-semibold text-[#004BFA]">
              Toplam Denge: %{targetNeedsPct + targetWantsPct + targetInvestPct}
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          BÖLÜM 3: HARCAMA HAVUZLARIN (KALEM SINIFLANDIRMA & TEK TIK TRANSFER)
          ========================================================================= */}
      <div className="space-y-4">
        <h3 className="text-lg sm:text-xl font-medium text-[#0E1E38] clash-title tracking-tight">
          Harcama Havuzların
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* KOVA 1: Zorunlu İhtiyaçlar (#0E1E38 çok hafif arka plan rengi) */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[#0E1E38]/15 bg-[#0E1E38]/[0.03] flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#0E1E38]/10">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-[#0E1E38]">Zorunlu İhtiyaçlar</h4>
                  <span className="text-sm font-numbers text-[#0E1E38]">
                    {currentNeedsAmount.toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>

              <div className="divide-y divide-[#0E1E38]/10">
                {needsItems.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">Bu havuzda henüz kalem bulunmuyor.</p>
                ) : (
                  needsItems.map((item) => (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-3 min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs sm:text-sm font-medium text-[#0E1E38] break-words">
                          {item.name}
                        </span>
                        <span className="text-xs font-numbers text-slate-500">
                          {item.amount.toLocaleString('tr-TR')} ₺
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleBucket(item.id, item.name, 'needs')}
                        title="Kişisel İstekler havuzuna taşı"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white/80 hover:border-[#004BFA] text-[11px] font-medium text-slate-600 hover:text-[#004BFA] transition-colors cursor-pointer shrink-0 min-h-[44px]"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>İsteklere Taşı</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#0E1E38]/10 flex items-center justify-between text-xs text-slate-500">
              <span>Gelirdeki Mevcut Payı</span>
              <span className="font-numbers font-semibold text-[#0E1E38]">%{currentNeedsPct}</span>
            </div>
          </div>

          {/* KOVA 2: Kişisel İstekler (#004BFA çok hafif arka plan rengi) */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[#004BFA]/15 bg-[#004BFA]/[0.03] flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#004BFA]/10">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-[#004BFA]">Kişisel İstekler</h4>
                  <span className="text-sm font-numbers text-[#004BFA]">
                    {currentWantsAmount.toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>

              <div className="divide-y divide-[#004BFA]/10">
                {wantsItems.length === 0 ? (
                  <p className="py-4 text-xs text-slate-400">
                    Tüm giderlerin şu an Zorunlu İhtiyaçlar havuzunda yer alıyor.
                  </p>
                ) : (
                  wantsItems.map((item) => (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-3 min-w-0"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs sm:text-sm font-medium text-[#0E1E38] break-words">
                          {item.name}
                        </span>
                        <span className="text-xs font-numbers text-slate-500">
                          {item.amount.toLocaleString('tr-TR')} ₺
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleBucket(item.id, item.name, 'wants')}
                        title="Zorunlu İhtiyaçlar havuzuna taşı"
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white/80 hover:border-[#0E1E38] text-[11px] font-medium text-slate-600 hover:text-[#0E1E38] transition-colors cursor-pointer shrink-0 min-h-[44px]"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>İhtiyaca Taşı</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#004BFA]/10 flex items-center justify-between text-xs text-slate-500">
              <span>Gelirdeki Mevcut Payı</span>
              <span className="font-numbers font-semibold text-[#004BFA]">%{currentWantsPct}</span>
            </div>
          </div>

          {/* KOVA 3: Yatırım & Gelecek Sermayesi (#10B981 çok hafif arka plan rengi) */}
          <div className="p-5 sm:p-6 rounded-2xl border border-[#10B981]/20 bg-[#10B981]/[0.04] flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#10B981]/15">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-emerald-600">
                    Yatırım & Gelecek Sermayesi
                  </h4>
                  <span className={`text-sm font-numbers ${currentFreeCash >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {currentFreeCash >= 0 ? '' : '-'}{Math.abs(currentFreeCash).toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>

              <div className="space-y-3 pt-1 text-xs sm:text-sm text-slate-600">
                <div className="flex items-center justify-between py-1.5 border-b border-[#10B981]/10">
                  <span>Şu Anki Serbest Nakit</span>
                  <span
                    className={`font-numbers font-semibold ${
                      currentFreeCash >= 0 ? 'text-[#0E1E38]' : 'text-rose-600'
                    }`}
                  >
                    {currentFreeCash.toLocaleString('tr-TR')} ₺ / ay
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-[#10B981]/10">
                  <span>Yeni Hedef Yatırımın (%{targetInvestPct})</span>
                  <span className="font-numbers font-semibold text-emerald-600">
                    {targetInvestMonthly.toLocaleString('tr-TR')} ₺ / ay
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span>12 Aylık Yeni Sermaye</span>
                  <span className="font-numbers font-semibold text-[#0E1E38]">
                    {targetInvestYearly.toLocaleString('tr-TR')} ₺ / yıl
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#10B981]/15 flex items-center justify-between text-xs text-slate-500">
              <span>Hedeflenen Yatırım Oranı</span>
              <span className="font-numbers font-semibold text-emerald-600">%{targetInvestPct}</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          BÖLÜM 4: DERSİ BİTİRME ONAYI VEYA TEBRİKLER EKRANI
          ========================================================================= */}
      {!isLessonCompleted ? (
        <div className="p-6 sm:p-8 rounded-2xl bg-blue-50/60 border border-blue-200/80 flex flex-col sm:flex-row items-center justify-between gap-5 w-full">
          <div className="space-y-1.5 text-center sm:text-left">
            <h5 className="text-base sm:text-lg font-semibold text-[#0E1E38]">
              3. Haftanın Bütçe Sistemini Kilitle
            </h5>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
              Gelirini{' '}
              <strong className="font-numbers text-[#0E1E38]">%{targetNeedsPct}</strong> İhtiyaç,{' '}
              <strong className="font-numbers text-[#004BFA]">%{targetWantsPct}</strong> İstek ve{' '}
              <strong className="font-numbers text-emerald-600">%{targetInvestPct}</strong> Yatırım
              kuralına bağladın. Onayladığında aylık{' '}
              <strong className="font-numbers text-emerald-700">
                {targetInvestMonthly.toLocaleString('tr-TR')} ₺
              </strong>{' '}
              yatırım hedefin ve zorunlu gider tabanın sonraki haftalarda kullanılmak üzere
              kaydedilecek.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCompleteLesson}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer shrink-0 min-h-[46px]"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>3. Haftayı Bitir ve Kuralımı Kilitle</span>
          </button>
        </div>
      ) : (
        <div className="p-6 sm:p-10 bg-gradient-to-br from-[#0E1E38] via-[#122444] to-[#0A1628] text-white rounded-2xl border border-white/10 shadow-xl relative overflow-hidden animate-in fade-in duration-300 w-full">
          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-3 text-center sm:text-left">
              <h3 className="text-3xl sm:text-4xl font-normal clash-title text-white tracking-tight">
                Tebrikler!
              </h3>

              <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed font-normal">
                Kendi gerçeklerine uyan{' '}
                <strong className="font-numbers text-emerald-400">
                  %{targetNeedsPct} / %{targetWantsPct} / %{targetInvestPct}
                </strong>{' '}
                bütçe sistemini başarıyla kurdun {userName}. Artık her ay başında{' '}
                <strong className="font-numbers text-emerald-400">
                  {targetInvestMonthly.toLocaleString('tr-TR')} ₺
                </strong>{' '}
                (yılda{' '}
                <strong className="font-numbers text-emerald-400">
                  {targetInvestYearly.toLocaleString('tr-TR')} ₺
                </strong>
                ) sermayenin görevi belli; üstelik{' '}
                <strong className="font-numbers text-white">
                  {targetNeedsAmount.toLocaleString('tr-TR')} ₺
                </strong>{' '}
                tutarındaki zorunlu gider tabanın ileride kuracağımız Acil Durum Fonu zırhı için kayda
                alındı.
              </p>

              {!nextActiveTopic && (
                <div className="pt-1">
                  <p className="text-emerald-300 font-semibold text-sm sm:text-base">
                    Sıradaki ders haftaya Pazartesi gelecektir.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full sm:w-auto">
              {nextActiveTopic ? (
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/akademi/${nextActiveTopic.slug}`, { scroll: true })
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer min-h-[46px]"
                >
                  <span>{nextActiveTopic.weekNumber}. Haftanın Dersine Geç</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push('/akademi', { scroll: true })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer min-h-[46px]"
                >
                  <span>Akademi Haritasına Dön</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsLessonCompleted(false);
                  saveCurrentState({ completed: false });
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-3.5 text-xs text-white/70 hover:text-white transition-colors cursor-pointer min-h-[44px]"
              >
                <span>Kuralımı Güncelle</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
