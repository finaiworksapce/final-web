'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Coins,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import {
  AcademyCashItem,
  BudgetBucketType,
  CASHFLOW_KEYS,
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

  // Kalemleri Düzenle Modalı
  const [isEditingModal, setIsEditingModal] = useState<boolean>(false);
  const [editIncomes, setEditIncomes] = useState<AcademyCashItem[]>([]);
  const [editExpenses, setEditExpenses] = useState<AcademyCashItem[]>([]);

  // İlk yükleme: Kayıtlı 3. hafta verisi + Hafta 2 / Hafta 1 canlı veri kontrolü
  useEffect(() => {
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
  }, [userId]);

  // Kalem bazlı sınıflandırılmış liste
  const classifiedExpenses = useMemo(() => {
    return expenses.map((exp) => {
      const key = exp.name.trim().toLowerCase();
      const autoBucket = detectDefaultBucket(exp.name);
      const bucket = bucketOverrides[key] || autoBucket;
      return {
        ...exp,
        overrideKey: key,
        autoBucket,
        bucket,
      };
    });
  }, [expenses, bucketOverrides]);

  // Mevcut gerçek toplamlar ve yüzdeler
  const totalIncome = useMemo(
    () => incomes.reduce((sum, i) => sum + (Number(i.amount) || 0), 0),
    [incomes]
  );

  const currentNeedsAmount = useMemo(
    () =>
      classifiedExpenses
        .filter((e) => e.bucket === 'needs')
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
    [classifiedExpenses]
  );

  const currentWantsAmount = useMemo(
    () =>
      classifiedExpenses
        .filter((e) => e.bucket === 'wants')
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0),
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
          barNeedsWidth: 50,
          barWantsWidth: 30,
          barInvestWidth: 20,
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

    const incTotal = inc.reduce((s, x) => s + (Number(x.amount) || 0), 0);
    const floorAmt = exp
      .filter((e) => (bOverrides[e.name.trim().toLowerCase()] || detectDefaultBucket(e.name)) === 'needs')
      .reduce((s, x) => s + (Number(x.amount) || 0), 0);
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

  // Bir kalemi İhtiyaç ⇄ İstek havuzu arasında taşıma
  const handleToggleBucket = (itemName: string, currentBucket: BudgetBucketType) => {
    const key = itemName.trim().toLowerCase();
    const nextBucket: BudgetBucketType = currentBucket === 'needs' ? 'wants' : 'needs';
    const updatedOverrides: Record<string, BudgetBucketType> = {
      ...bucketOverrides,
      [key]: nextBucket,
    };

    setBucketOverrides(updatedOverrides);
    setLastTrigger('bucket_move');
    setLastMovedInfo({
      name: itemName,
      newBucketLabel: nextBucket === 'needs' ? 'Zorunlu İhtiyaçlar' : 'Kişisel İstekler',
    });

    saveCurrentState({ nextOverrides: updatedOverrides });
  };

  // 3 Sürgülü Akıllı Terazi (%100 Toplam Kilidi)
  const handleNeedsSlider = (val: number) => {
    const clampedNeeds = Math.min(90, Math.max(10, Math.round(val)));
    const remaining = 100 - clampedNeeds;

    // Yatırımı korumaya öncelik ver, esnekliği önce İstek havuzundan karşıla
    let nextInvest = Math.min(targetInvestPct, remaining);
    let nextWants = remaining - nextInvest;
    if (nextWants < 0) {
      nextWants = 0;
      nextInvest = remaining;
    }

    setTargetNeedsPct(clampedNeeds);
    setTargetWantsPct(nextWants);
    setTargetInvestPct(nextInvest);
    setLastTrigger('slider');

    saveCurrentState({
      nextNeedsPct: clampedNeeds,
      nextWantsPct: nextWants,
      nextInvestPct: nextInvest,
    });
  };

  const handleWantsSlider = (val: number) => {
    const clampedWants = Math.min(80, Math.max(0, Math.round(val)));
    const remaining = 100 - clampedWants;

    // Zorunlu ihtiyacı sabit tutmaya öncelik ver, İstek ile Yatırım arasındaki teraziyi göster
    let nextNeeds = Math.min(targetNeedsPct, remaining);
    let nextInvest = remaining - nextNeeds;
    if (nextInvest < 0) {
      nextInvest = 0;
      nextNeeds = remaining;
    }

    setTargetNeedsPct(nextNeeds);
    setTargetWantsPct(clampedWants);
    setTargetInvestPct(nextInvest);
    setLastTrigger('slider');

    saveCurrentState({
      nextNeedsPct: nextNeeds,
      nextWantsPct: clampedWants,
      nextInvestPct: nextInvest,
    });
  };

  const handleInvestSlider = (val: number) => {
    const clampedInvest = Math.min(80, Math.max(0, Math.round(val)));
    const remaining = 100 - clampedInvest;

    // Zorunlu ihtiyacı koru, ek yatırım payını önce İstek havuzundan aktar
    let nextNeeds = Math.min(targetNeedsPct, remaining);
    let nextWants = remaining - nextNeeds;
    if (nextWants < 0) {
      nextWants = 0;
      nextNeeds = remaining;
    }

    setTargetNeedsPct(nextNeeds);
    setTargetWantsPct(nextWants);
    setTargetInvestPct(clampedInvest);
    setLastTrigger('slider');

    saveCurrentState({
      nextNeedsPct: nextNeeds,
      nextWantsPct: nextWants,
      nextInvestPct: clampedInvest,
    });
  };

  // Hazır Hızlı Şablon Uygulayıcı
  const applyPreset = (n: number, w: number, i: number) => {
    setTargetNeedsPct(n);
    setTargetWantsPct(w);
    setTargetInvestPct(i);
    setLastTrigger('slider');

    saveCurrentState({
      nextNeedsPct: n,
      nextWantsPct: w,
      nextInvestPct: i,
    });
  };

  const applyCurrentAsTarget = () => {
    if (totalIncome <= 0) return;
    const cappedNeeds = Math.min(85, Math.max(10, currentNeedsPct));
    const cappedWants = Math.min(100 - cappedNeeds, Math.max(0, currentWantsPct));
    const cappedInvest = Math.max(0, 100 - cappedNeeds - cappedWants);
    applyPreset(cappedNeeds, cappedWants, cappedInvest);
  };

  // FinAi Workspace Ekibi Dinamik Karar Diyaloğu (Onaylı C.3 Metinleri — 1-3 Cümle)
  const partnerDialogue = useMemo(() => {
    if (lastTrigger === 'bucket_move' && lastMovedInfo) {
      return `${lastMovedInfo.name} kalemini ${lastMovedInfo.newBucketLabel} havuzuna taşıdık ortak; zorunlu ihtiyaç tabanın anında %${currentNeedsPct} olarak güncellendi. Kendi yaşam önceliklerini en doğru sen bilirsin, şimdi bu yeni tabloya göre hedef oranını netleştirelim.`;
    }

    if (lastTrigger === 'initial') {
      if (currentInvestPct >= 20 && currentNeedsPct <= 55) {
        return `Geçen haftaki pazarlığın meyvesi masada net görünüyor ${userName}; şu an gelirinin %${currentInvestPct} kadarını (${Math.max(0, currentFreeCash).toLocaleString('tr-TR')} ₺) doğrudan yatırıma ayırabiliyorsun. İstersen bu güçlü oranı aynen kendi kuralın olarak kilitleyebilir veya sürgülerle ince ayar yapabilirsin ortak.`;
      }
      if (currentNeedsPct > 55) {
        return `Röntgene baktığımızda zorunlu giderlerinin şu an gelirinin %${currentNeedsPct} dilimini kapladığını görüyoruz ${userName}; günümüz kira ve mutfak şartlarında bu çok doğal bir tablo. Kitaptaki 50'ye takılmadan istek havuzunu biraz dengeleyip yatırım payını koruyacak gerçekçi bir oran seçelim ortak.`;
      }
      return `Şu an harcamalar sonrası masada kalan yatırım payın %${currentInvestPct} seviyesinde kalıyor ${userName}. Gel aşağıdaki sürgülerle istek kalemlerinden küçük bir alanı geleceğine aktaralım ve her ay düzenli çalışacak tohum sermayeni güvenceye alalım.`;
    }

    // Sürgü Durumu Kontrolleri
    if (targetNeedsPct < currentNeedsPct - 3) {
      const diffAmt = Math.max(0, currentNeedsAmount - targetNeedsAmount);
      return `Dikkat ortak; şu anki gerçek zorunlu giderlerin gelirinin %${currentNeedsPct} kadarken hedefi %${targetNeedsPct} seviyesine çektin. Bu hedefe gerçekten inebilmek için aylık ${diffAmt.toLocaleString('tr-TR')} ₺ sabit gider azaltman veya gelir musluğunu büyütmen gerekecek; uygulanabilir olduğundan eminsen el sıkışalım.`;
    }

    if (targetInvestPct < 10) {
      return `Yatırım payını %${targetInvestPct} seviyesine indirmek geleceğe göndereceğin tohum sermayeyi neredeyse durdurur ${userName}. İstek havuzundan ufak bir payı buraya kaydırıp en azından %15–%20 bandında bir yatırım kalkanı tutmanı öneririm ortak.`;
    }

    if (targetWantsPct <= 5) {
      return `Yatırım heyecanını çok iyi anlıyorum ${userName} ama kendine hiç nefes alanı bırakmayan (%${targetWantsPct} istek) bir bütçe birkaç ay sonra yorgunluk yaratır. Uzun vadeli yatırımcılık maratondur ortak; sosyal yaşamına sürdürülebilir bir pay bırakmak disiplini korumanı sağlar.`;
    }

    if (targetNeedsPct > 50 && targetInvestPct >= 15) {
      return `İşte ayakları yere basan gerçek bir iş ortağı planı ${userName}! Sabit yaşam giderlerini sıkıştırmadan %${targetNeedsPct} / %${targetWantsPct} / %${targetInvestPct} dengesini kurdun ve her ay ${targetInvestMonthly.toLocaleString('tr-TR')} ₺ sermayeyi geleceğine ayırdın; hazırsan bu kuralı kilitleyelim.`;
    }

    if (targetNeedsPct <= 50 && targetInvestPct >= 20) {
      return `Kusursuz bir terazi kurdun ortak; %${targetNeedsPct} / %${targetWantsPct} / %${targetInvestPct} kuralıyla hem bugünkü konforunu koruyor hem de yılda ${targetInvestYearly.toLocaleString('tr-TR')} ₺ yeni yatırım sermayesi üretiyorsun. El sıkışıp bu kuralı sistemine kaydedebiliriz.`;
    }

    return `Sabit yaşam giderlerini sıkıştırmadan %${targetNeedsPct} / %${targetWantsPct} / %${targetInvestPct} dengesini kurdun ve her ay ${targetInvestMonthly.toLocaleString('tr-TR')} ₺ sermayeyi geleceğine ayırdın ${userName}; hazırsan bu kuralı kilitleyelim.`;
  }, [
    lastTrigger,
    lastMovedInfo,
    currentNeedsPct,
    currentInvestPct,
    currentFreeCash,
    currentNeedsAmount,
    targetNeedsPct,
    targetWantsPct,
    targetInvestPct,
    targetNeedsAmount,
    targetInvestMonthly,
    targetInvestYearly,
    userName,
  ]);

  // Veri kaynağı açıklama satırı (Onaylı C.1 Metinleri)
  const sourceBannerText = useMemo(() => {
    if (dataSource === 'week2') {
      return '2. haftadaki harcama pazarlığında el sıkıştığımız güncel gelir ve gider kalemlerin masaya otomatik aktarıldı.';
    }
    if (dataSource === 'week1') {
      return '1. haftada girdiğin nakit akışı tablon masaya aktarıldı. Dilersen kalemleri buradan da düzenleyebilirsin.';
    }
    return 'Henüz önceki haftaların tablosunu doldurmadığın için örnek başlangıç bütçesi yüklendi; sağ üstteki "Kalemleri Düzenle" butonuyla kendi gerçek rakamlarını girebilirsin.';
  }, [dataSource]);

  // Dersi Tamamla & Kuralı Kilitle
  const handleCompleteLesson = () => {
    setIsLessonCompleted(true);
    saveCurrentState({ completed: true });
  };

  // Kalemleri Düzenle Modalı İşlemleri
  const handleOpenEditModal = () => {
    setEditIncomes(JSON.parse(JSON.stringify(incomes)));
    setEditExpenses(JSON.parse(JSON.stringify(expenses)));
    setIsEditingModal(true);
  };

  const handleSaveEditedModal = () => {
    const validIncomes = editIncomes.filter((i) => i.name.trim() && Number(i.amount) > 0);
    const validExpenses = editExpenses.filter((e) => e.name.trim() && Number(e.amount) > 0);
    if (validIncomes.length === 0 || validExpenses.length === 0) return;

    const newFp = buildBudgetFingerprint(validIncomes, validExpenses);
    setIncomes(validIncomes);
    setExpenses(validExpenses);
    setSavedFingerprint(newFp);
    setLatestUpstreamFingerprint(newFp);

    // Ana nakit akışı deposunu da senkronize tut
    try {
      const cashPayload = JSON.stringify({
        incomes: validIncomes,
        expenses: validExpenses,
      });
      for (const key of CASHFLOW_KEYS) {
        localStorage.setItem(key, cashPayload);
      }
    } catch {
      // ignore
    }

    saveCurrentState({
      nextIncomes: validIncomes,
      nextExpenses: validExpenses,
      nextFingerprint: newFp,
    });
    setIsEditingModal(false);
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
    <div className="w-full space-y-8 font-clash text-[#0E1E38] select-none overflow-x-hidden">
      {/* =========================================================================
          ÜST DURUM & SENKRONİZASYON ÇUBUĞU
          ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#004BFA] uppercase tracking-wider">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>3. Hafta Karar İstasyonu · 50 / 30 / 20 Bütçe Sistemi</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {sourceBannerText}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleOpenEditModal}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:border-[#004BFA]/50 hover:text-[#004BFA] text-xs font-semibold text-[#0E1E38] transition-colors cursor-pointer min-h-[40px]"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Kalemleri Düzenle</span>
          </button>

          <button
            type="button"
            onClick={() => applyPreset(50, 30, 20)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition-colors cursor-pointer min-h-[40px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>50/30/20 Sıfırla</span>
          </button>
        </div>
      </div>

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
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 min-h-[42px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Güncel Veriyle Eşitle</span>
          </button>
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
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#78B8F5]">
                FinAi Workspace Ekibi
              </span>
              <span className="text-xs font-numbers text-emerald-400">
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
          BÖLÜM 2: KENDİ BÜTÇE KURALINI AYARLA (DİNAMİK TERAZİ SÜRGÜLERİ)
          ========================================================================= */}
      <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#004BFA] shrink-0" />
              <h3 className="text-lg sm:text-xl font-medium text-[#0E1E38] clash-title tracking-tight">
                Kendi Bütçe Kuralını Ayarla
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              Mevcut Zorunlu Tabanın:{' '}
              <strong className="font-numbers text-[#0E1E38]">
                %{currentNeedsPct} ({currentNeedsAmount.toLocaleString('tr-TR')} ₺)
              </strong>
            </p>
          </div>

          {/* Hazır Hızlı Şablon Butonları */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={applyCurrentAsTarget}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:border-[#004BFA] text-xs font-medium text-[#0E1E38] bg-slate-50 hover:bg-white transition-colors cursor-pointer min-h-[38px]"
            >
              Mevcut Durumum
            </button>
            <button
              type="button"
              onClick={() => applyPreset(50, 30, 20)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                targetNeedsPct === 50 && targetWantsPct === 30 && targetInvestPct === 20
                  ? 'bg-[#004BFA] border-[#004BFA] text-white'
                  : 'border-slate-200 hover:border-[#004BFA] text-[#0E1E38] bg-slate-50 hover:bg-white'
              }`}
            >
              Klasik 50 / 30 / 20
            </button>
            <button
              type="button"
              onClick={() => applyPreset(60, 20, 20)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                targetNeedsPct === 60 && targetWantsPct === 20 && targetInvestPct === 20
                  ? 'bg-[#004BFA] border-[#004BFA] text-white'
                  : 'border-slate-200 hover:border-[#004BFA] text-[#0E1E38] bg-slate-50 hover:bg-white'
              }`}
            >
              Türkiye Dengesi (60 / 20 / 20)
            </button>
            <button
              type="button"
              onClick={() => applyPreset(50, 20, 30)}
              className={`px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer min-h-[38px] ${
                targetNeedsPct === 50 && targetWantsPct === 20 && targetInvestPct === 30
                  ? 'bg-[#004BFA] border-[#004BFA] text-white'
                  : 'border-slate-200 hover:border-[#004BFA] text-[#0E1E38] bg-slate-50 hover:bg-white'
              }`}
            >
              Hücum Modu (50 / 20 / 30)
            </button>
          </div>
        </div>

        {/* 3 Dinamik Sürgü — Eşit Yükseklikte 3 Sütun (700px Altında Tek Sütun) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Sürgü 1: Zorunlu İhtiyaçlar */}
          <div className="flex flex-col justify-between space-y-3 pb-4 lg:pb-0 lg:pr-6 border-b lg:border-b-0 lg:border-r border-slate-100">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-[#0E1E38]">Zorunlu İhtiyaçlar</span>
              <div className="text-right">
                <span className="text-xl font-numbers text-[#0E1E38]">%{targetNeedsPct}</span>
                <span className="block text-xs font-numbers text-slate-500">
                  {targetNeedsAmount.toLocaleString('tr-TR')} ₺ / ay
                </span>
              </div>
            </div>

            <div className="relative pt-2 pb-1">
              {/* Öneri 4: Mevcut Zorunlu Taban İşareti (10..90 ölçeğinde) */}
              {currentNeedsPct >= 10 && currentNeedsPct <= 90 && (
                <div
                  style={{ left: `${((currentNeedsPct - 10) / 80) * 100}%` }}
                  className="absolute top-0 -translate-x-1/2 pointer-events-none flex flex-col items-center"
                  title={`Mevcut Zorunlu Tabanın: %${currentNeedsPct}`}
                >
                  <span className="w-0.5 h-3 bg-amber-500 rounded-full" />
                </div>
              )}
              <input
                type="range"
                min={10}
                max={90}
                step={1}
                value={targetNeedsPct}
                onChange={(e) => handleNeedsSlider(Number(e.target.value))}
                aria-label="Zorunlu İhtiyaçlar Yüzdesi"
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#0E1E38]"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Mevcut: %{currentNeedsPct}</span>
              <span>Taban çizgisi: {currentNeedsAmount.toLocaleString('tr-TR')} ₺</span>
            </div>
          </div>

          {/* Sürgü 2: Kişisel İstekler */}
          <div className="flex flex-col justify-between space-y-3 pb-4 lg:pb-0 lg:px-3 border-b lg:border-b-0 lg:border-r border-slate-100">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-[#004BFA]">Kişisel İstekler</span>
              <div className="text-right">
                <span className="text-xl font-numbers text-[#004BFA]">%{targetWantsPct}</span>
                <span className="block text-xs font-numbers text-slate-500">
                  {targetWantsAmount.toLocaleString('tr-TR')} ₺ / ay
                </span>
              </div>
            </div>

            <div className="pt-2 pb-1">
              <input
                type="range"
                min={0}
                max={80}
                step={1}
                value={targetWantsPct}
                onChange={(e) => handleWantsSlider(Number(e.target.value))}
                aria-label="Kişisel İstekler Yüzdesi"
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#004BFA]"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Mevcut: %{currentWantsPct}</span>
              <span>Şu anki tutar: {currentWantsAmount.toLocaleString('tr-TR')} ₺</span>
            </div>
          </div>

          {/* Sürgü 3: Yatırım & Gelecek Sermayesi */}
          <div className="flex flex-col justify-between space-y-3 lg:pl-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-emerald-600">
                Yatırım & Gelecek Sermayesi
              </span>
              <div className="text-right">
                <span className="text-xl font-numbers text-emerald-600">%{targetInvestPct}</span>
                <span className="block text-xs font-numbers text-emerald-700">
                  {targetInvestMonthly.toLocaleString('tr-TR')} ₺ / ay
                </span>
              </div>
            </div>

            <div className="pt-2 pb-1">
              <input
                type="range"
                min={0}
                max={80}
                step={1}
                value={targetInvestPct}
                onChange={(e) => handleInvestSlider(Number(e.target.value))}
                aria-label="Yatırım ve Gelecek Sermayesi Yüzdesi"
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#10B981]"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Mevcut: %{currentInvestPct}</span>
              <span>Yıllık karşılık: {targetInvestYearly.toLocaleString('tr-TR')} ₺</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          BÖLÜM 3: HARCAMA HAVUZLARIN (KALEM SINIFLANDIRMA & TEK TIK TRANSFER)
          ========================================================================= */}
      <div className="space-y-4">
        <div className="space-y-1">
          <h3 className="text-lg sm:text-xl font-medium text-[#0E1E38] clash-title tracking-tight">
            Harcama Havuzların
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Kalemlerin geçen haftaki yapısına göre otomatik yerleştirildi. Hayat düzenine göre farklı
            bir havuza ait olduğunu düşündüğün kalemi tek tıkla İhtiyaç veya İstek havuzuna
            taşıyabilirsin.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* KOVA 1: Zorunlu İhtiyaçlar */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="pb-3 border-b border-slate-100 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-[#0E1E38]">Zorunlu İhtiyaçlar</h4>
                  <span className="text-sm font-numbers text-[#0E1E38]">
                    {currentNeedsAmount.toLocaleString('tr-TR')} ₺
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Temel barınma, mutfak, fatura, ulaşım ve sabit yükümlülükler
                </p>
              </div>

              <div className="divide-y divide-slate-100">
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
                        onClick={() => handleToggleBucket(item.name, 'needs')}
                        title="Kişisel İstekler havuzuna taşı"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#004BFA] text-[11px] font-medium text-slate-600 hover:text-[#004BFA] transition-colors cursor-pointer shrink-0 min-h-[34px]"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>İsteklere Taşı</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Gelirdeki Mevcut Payı</span>
              <span className="font-numbers font-semibold text-[#0E1E38]">%{currentNeedsPct}</span>
            </div>
          </div>

          {/* KOVA 2: Kişisel İstekler */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="pb-3 border-b border-slate-100 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-[#004BFA]">Kişisel İstekler</h4>
                  <span className="text-sm font-numbers text-[#004BFA]">
                    {currentWantsAmount.toLocaleString('tr-TR')} ₺
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Sosyal yaşam, dışarıda yeme, abonelikler ve esnek harcamalar
                </p>
              </div>

              <div className="divide-y divide-slate-100">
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
                        onClick={() => handleToggleBucket(item.name, 'wants')}
                        title="Zorunlu İhtiyaçlar havuzuna taşı"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#0E1E38] text-[11px] font-medium text-slate-600 hover:text-[#0E1E38] transition-colors cursor-pointer shrink-0 min-h-[34px]"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>İhtiyaca Taşı</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Gelirdeki Mevcut Payı</span>
              <span className="font-numbers font-semibold text-[#004BFA]">%{currentWantsPct}</span>
            </div>
          </div>

          {/* KOVA 3: Yatırım & Gelecek Sermayesi */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div className="pb-3 border-b border-slate-100 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-emerald-600">
                    Yatırım & Gelecek Sermayesi
                  </h4>
                  <span className="text-sm font-numbers text-emerald-600">
                    {Math.max(0, currentFreeCash).toLocaleString('tr-TR')} ₺
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Gelirden harcamalar çıktıktan sonra masada kalan net güç
                </p>
              </div>

              <div className="space-y-3 pt-1 text-xs sm:text-sm text-slate-600">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span>Şu Anki Serbest Nakit</span>
                  <span
                    className={`font-numbers font-semibold ${
                      currentFreeCash >= 0 ? 'text-[#0E1E38]' : 'text-rose-600'
                    }`}
                  >
                    {currentFreeCash.toLocaleString('tr-TR')} ₺ / ay
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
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

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Hedeflenen Yatırım Oranı</span>
              <span className="font-numbers font-semibold text-emerald-600">%{targetInvestPct}</span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          BÖLÜM 4: 4'LÜ ÖZET METRİK KARTLARI (ONAYLI C.4 METİNLERİ)
          ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 items-stretch">
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[#004BFA]" />
            <span>Kişisel Bütçe Kuralın</span>
          </span>
          <div className="text-2xl sm:text-3xl font-numbers text-[#0E1E38] mt-2">
            %{targetNeedsPct} / %{targetWantsPct} / %{targetInvestPct}
          </div>
          <span className="text-xs text-slate-500 mt-1">İhtiyaç · İstek · Yatırım Oranın</span>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0E1E38]" />
            <span>Zorunlu İhtiyaç Tabanın</span>
          </span>
          <div className="text-2xl sm:text-3xl font-numbers text-[#0E1E38] mt-2">
            {targetNeedsAmount.toLocaleString('tr-TR')} ₺ / ay
          </div>
          <span className="text-xs text-slate-500 mt-1">5. Hafta Acil Fon Hesabının Temeli</span>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Aylık Yatırım Bütçen</span>
          </span>
          <div className="text-2xl sm:text-3xl font-numbers text-emerald-600 mt-2">
            {targetInvestMonthly.toLocaleString('tr-TR')} ₺ / ay
          </div>
          <span className="text-xs text-slate-500 mt-1">Her Ay Başı Ayrılacak Tohum Sermaye</span>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200 flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-[#0E1E38] uppercase tracking-wider flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5 text-[#004BFA]" />
            <span>Yıllık Sermaye Gücün</span>
          </span>
          <div className="text-2xl sm:text-3xl font-numbers text-[#0E1E38] mt-2">
            {targetInvestYearly.toLocaleString('tr-TR')} ₺ / yıl
          </div>
          <span className="text-xs text-slate-500 mt-1">12 Aylık Düzenli Yatırım Kapasitesi</span>
        </div>
      </div>

      {/* =========================================================================
          BÖLÜM 5: DERSİ BİTİRME ONAYI VEYA TEBRİKLER EKRANI (ONAYLI C.4 METİNLERİ)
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
                    router.push(`/dashboard/akademi?ders=${nextActiveTopic.id}`, { scroll: true })
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer min-h-[44px]"
                >
                  <span>{nextActiveTopic.weekNumber}. Haftanın Dersine Geç</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push('/dashboard/akademi', { scroll: true })}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer min-h-[44px]"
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

      {/* =========================================================================
          GELİR & HARCAMA KALEMLERİNİ DÜZENLEME MODALI
          ========================================================================= */}
      {isEditingModal && (
        <div className="fixed inset-0 z-50 bg-[#0E1E38]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h4 className="text-lg font-semibold text-[#0E1E38] clash-title">
                  Gelir ve Harcama Kalemlerini Düzenle
                </h4>
                <p className="text-xs text-slate-500">
                  Rakamlarını güncellediğinde 50/30/20 bütçe terazin anında yeniden hesaplanır.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* GELİRLER */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0E1E38] uppercase tracking-wider">
                  Gelir Kalemleri
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEditIncomes((prev) => [
                      ...prev,
                      { id: `inc-${Date.now()}`, name: 'Ek Gelir', amount: 5000 },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#004BFA] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Gelir Ekle</span>
                </button>
              </div>

              <div className="space-y-2">
                {editIncomes.map((inc, idx) => (
                  <div key={inc.id || idx} className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="text"
                      value={inc.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditIncomes((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, name: val } : it))
                        );
                      }}
                      placeholder="Gelir Adı"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#0E1E38]"
                    />
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 sm:w-36">
                        <input
                          type="number"
                          min={0}
                          value={inc.amount}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setEditIncomes((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, amount: val } : it))
                            );
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-numbers text-[#0E1E38]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                          ₺
                        </span>
                      </div>
                      {editIncomes.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditIncomes((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* GİDERLER */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0E1E38] uppercase tracking-wider">
                  Harcama Kalemleri
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEditExpenses((prev) => [
                      ...prev,
                      { id: `exp-${Date.now()}`, name: 'Yeni Harcama', amount: 2000 },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#004BFA] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Gider Ekle</span>
                </button>
              </div>

              <div className="space-y-2">
                {editExpenses.map((exp, idx) => (
                  <div key={exp.id || idx} className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <input
                      type="text"
                      value={exp.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditExpenses((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, name: val } : it))
                        );
                      }}
                      placeholder="Harcama Adı"
                      className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-[#0E1E38]"
                    />
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 sm:w-36">
                        <input
                          type="number"
                          min={0}
                          value={exp.amount}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setEditExpenses((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, amount: val } : it))
                            );
                          }}
                          className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-numbers text-[#0E1E38]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                          ₺
                        </span>
                      </div>
                      {editExpenses.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditExpenses((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsEditingModal(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer min-h-[40px]"
              >
                İptal
              </button>
              <button
                type="button"
                onClick={handleSaveEditedModal}
                className="px-6 py-2.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs font-semibold transition-colors cursor-pointer min-h-[40px]"
              >
                Kaydet ve Masaya Dön
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
