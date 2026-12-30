"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, RotateCcw, CheckCircle2, ArrowRight, ChevronDown } from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import {
  LESSON_1_DONE_KEY,
  getNextActiveTopic,
  loadLesson1Cashflow,
  readScopedStorage,
  removeScopedStorage,
  syncLesson1ToSupabase,
  writeScopedStorage,
} from '@/data/academy/academy-sync';

interface CashItem {
  id: string;
  name: string;
  amount: number;
}

const DEFAULT_INCOMES: CashItem[] = [
  { id: 'inc-1', name: 'Aylık Maaş / Ana Gelir', amount: 35000 },
];

const DEFAULT_EXPENSES: CashItem[] = [
  { id: 'exp-1', name: 'Kira / Barınma', amount: 12000 },
  { id: 'exp-2', name: 'Mutfak ve Market Gideri', amount: 6500 },
  { id: 'exp-3', name: 'Faturalar (Elektrik, Su, İnternet)', amount: 2200 },
  { id: 'exp-4', name: 'Ulaşım ve Seyahat', amount: 2500 },
];

const STORAGE_KEY = 'finai_cashflow_data_v2';
const MAX_AMOUNT = 100_000_000;

function sanitizeAmount(value: string | number): number {
  const num = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(MAX_AMOUNT, Math.round(num));
}

const PRESET_EXPENSE_CATEGORIES = [
  { label: 'Kira / Barınma', icon: '🏠', defaultVal: 12000 },
  { label: 'Mutfak ve Market Gideri', icon: '🛒', defaultVal: 6500 },
  { label: 'Faturalar (Elektrik, Su, İnternet)', icon: '⚡', defaultVal: 2200 },
  { label: 'Ulaşım ve Seyahat', icon: '🚗', defaultVal: 2500 },
  { label: 'Dışarıda Yeme / Sosyal Yaşam', icon: '☕', defaultVal: 2000 },
  { label: 'Abonelikler ve Eğlence', icon: '📱', defaultVal: 600 },
  { label: 'Kredi / Borç Taksiti', icon: '💳', defaultVal: 4000 },
  { label: 'Giyim ve Kişisel Bakım', icon: '👕', defaultVal: 1500 },
  { label: 'Diğer (Özel Kalem Adı Yaz)', icon: '✏️', defaultVal: 1000, isCustom: true },
];

export function CashFlowSimulator() {
  const router = useRouter();
  const nextActiveTopic = getNextActiveTopic('1-1');
  const userCtx = useUser();
  const userId = userCtx?.user?.id || null;
  const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || null;

  const [incomes, setIncomes] = useState<CashItem[]>(DEFAULT_INCOMES);
  const [expenses, setExpenses] = useState<CashItem[]>(DEFAULT_EXPENSES);
  const [newIncomeName, setNewIncomeName] = useState('');
  const [newIncomeAmount, setNewIncomeAmount] = useState('');
  const [incomeError, setIncomeError] = useState<string | null>(null);
  const [newExpenseName, setNewExpenseName] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [expenseError, setExpenseError] = useState<string | null>(null);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isLessonCompleted, setIsLessonCompleted] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const idCounterRef = useRef(0);

  // Kategori dropdown dışına tıklandığında kapat
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Kullanıcıya özel LocalStorage & Supabase senkronizasyonu
  useEffect(() => {
    const loadLocal = () => {
      try {
        const loaded = loadLesson1Cashflow(userId, userMeta);
        setIncomes(loaded.incomes);
        setExpenses(loaded.expenses);

        const completed =
          readScopedStorage(LESSON_1_DONE_KEY, userId) === 'true' ||
          userMeta?.academy_lesson_1_completed === true;
        setIsLessonCompleted(Boolean(completed));
      } catch {
        // ignore
      }
    };

    loadLocal();

    if (typeof window !== 'undefined') {
      const onHydrate = (ev: Event) => {
        const scope = (ev as CustomEvent<{ scope?: string }>)?.detail?.scope;
        if (scope === 'cloud_hydrate') {
          loadLocal();
        }
      };
      window.addEventListener('finai:academy-profile-updated', onHydrate);
      return () => window.removeEventListener('finai:academy-profile-updated', onHydrate);
    }
  }, [userId]);

  const handleCompleteLesson = () => {
    setIsLessonCompleted(true);
    try {
      writeScopedStorage(LESSON_1_DONE_KEY, 'true', userId);
      writeScopedStorage(STORAGE_KEY, JSON.stringify({ incomes, expenses }), userId);
      syncLesson1ToSupabase(incomes, expenses, true, userId);
    } catch {
      // ignore
    }
  };

  const handleReopenEdit = () => {
    setIsLessonCompleted(false);
    try {
      removeScopedStorage(LESSON_1_DONE_KEY, userId);
      syncLesson1ToSupabase(incomes, expenses, false, userId);
    } catch {
      // ignore
    }
  };

  const saveToStorage = (updatedIncomes: CashItem[], updatedExpenses: CashItem[], completedOverride?: boolean) => {
    try {
      writeScopedStorage(STORAGE_KEY, JSON.stringify({ incomes: updatedIncomes, expenses: updatedExpenses }), userId);
      syncLesson1ToSupabase(updatedIncomes, updatedExpenses, completedOverride ?? isLessonCompleted, userId);
    } catch {
      // ignore
    }
  };

  const handleReset = () => {
    setIncomes(DEFAULT_INCOMES);
    setExpenses(DEFAULT_EXPENSES);
    setIncomeError(null);
    setExpenseError(null);
    saveToStorage(DEFAULT_INCOMES, DEFAULT_EXPENSES);
  };

  const totalIncome = useMemo(() => incomes.reduce((acc, item) => acc + Math.max(0, Number(item.amount) || 0), 0), [incomes]);
  const totalExpense = useMemo(() => expenses.reduce((acc, item) => acc + Math.max(0, Number(item.amount) || 0), 0), [expenses]);
  const netCashFlow = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.round((netCashFlow / totalIncome) * 100)) : 0;
  const deficitRate =
    netCashFlow < 0
      ? totalIncome > 0
        ? Math.round((Math.abs(netCashFlow) / totalIncome) * 100)
        : 100
      : 0;
  const expenseRate =
    totalIncome > 0
      ? Math.min(999, Math.round((totalExpense / totalIncome) * 100))
      : totalExpense > 0
      ? 100
      : 0;

  // En çok harcanılan kalem analizi
  const sortedExpenses = useMemo(() => {
    return [...expenses].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
  }, [expenses]);

  const topExpense = sortedExpenses.length > 0 && (sortedExpenses[0].amount || 0) > 0 ? sortedExpenses[0] : null;
  const isHousing = topExpense ? /kira|barınma|ev|konut|mortgage|aidat/i.test(topExpense.name) : false;
  const secondTopExpense = sortedExpenses.length > 1 && (sortedExpenses[1].amount || 0) > 0 ? sortedExpenses[1] : null;
  const topExpenseRatio = totalExpense > 0 && topExpense ? Math.round((topExpense.amount / totalExpense) * 100) : 0;

  const handleAddIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newIncomeName.trim();
    const amount = sanitizeAmount(newIncomeAmount);
    if (!name) {
      setIncomeError('Lütfen gelir kalemi adını yazın.');
      return;
    }
    if (amount <= 0) {
      setIncomeError('Lütfen 0’dan büyük geçerli bir tutar girin.');
      return;
    }
    setIncomeError(null);
    idCounterRef.current += 1;
    const updated = [
      ...incomes,
      { id: `inc-${Date.now()}-${idCounterRef.current}`, name: name.slice(0, 60), amount },
    ];
    setIncomes(updated);
    saveToStorage(updated, expenses);
    setNewIncomeName('');
    setNewIncomeAmount('');
  };

  const handleDeleteIncome = (id: string) => {
    const updated = incomes.filter((item) => item.id !== id);
    setIncomes(updated);
    saveToStorage(updated, expenses);
  };

  const handleUpdateIncomeAmount = (id: string, value: string) => {
    const sanitized = value === '' ? 0 : sanitizeAmount(value);
    const updated = incomes.map((item) => (item.id === id ? { ...item, amount: sanitized } : item));
    setIncomes(updated);
    saveToStorage(updated, expenses);
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newExpenseName.trim();
    const amount = sanitizeAmount(newExpenseAmount);
    if (!name) {
      setExpenseError('Lütfen gider kalemi adını seçin veya yazın.');
      return;
    }
    if (amount <= 0) {
      setExpenseError('Lütfen 0’dan büyük geçerli bir tutar girin.');
      return;
    }
    setExpenseError(null);
    idCounterRef.current += 1;
    const updated = [
      ...expenses,
      { id: `exp-${Date.now()}-${idCounterRef.current}`, name: name.slice(0, 60), amount },
    ];
    setExpenses(updated);
    saveToStorage(incomes, updated);
    setNewExpenseName('');
    setNewExpenseAmount('');
    setIsCategoryDropdownOpen(false);
  };

  const handleDeleteExpense = (id: string) => {
    const updated = expenses.filter((item) => item.id !== id);
    setExpenses(updated);
    saveToStorage(incomes, updated);
  };

  const handleUpdateExpenseAmount = (id: string, value: string) => {
    const sanitized = value === '' ? 0 : sanitizeAmount(value);
    const updated = expenses.map((item) => (item.id === id ? { ...item, amount: sanitized } : item));
    setExpenses(updated);
    saveToStorage(incomes, updated);
  };

  return (
    <div className="w-full space-y-8 font-clash overflow-x-clip">
      
      {/* Özel CSS Animasyonları */}
      <style jsx>{`
        @keyframes streamFlowLight {
          0% { stroke-dashoffset: 70; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes pulseNodeLight {
          0%, 100% { transform: scale(1); opacity: 0.85; }
          50% { transform: scale(1.05); opacity: 1; }
        }
        .stream-light-active {
          stroke-dasharray: 8 6;
          animation: streamFlowLight 2.2s linear infinite;
        }
      `}</style>

      {/* =========================================================================
          ÜST BÖLÜM: %60 CANLI AKIŞ ŞEMASI | %40 DEĞERLENDİRMEMİZ (BEYAZ ZEMİN)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-stretch">
        
        {/* SOL TARAF (%60): PROFESYONEL BEYAZ SANKEY / AKIM ŞEMASI */}
        <div className="lg:col-span-7 xl:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-xs flex flex-col justify-between space-y-4">
          
          {/* Üst Reset Butonu */}
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-500 hover:text-[#0E1E38] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Varsayılan Verileri Geri Yükle</span>
            </button>
          </div>

          {/* Vektör Akım Şeması (Masaüstü/Tablet 700px+) */}
          <div className="hidden sm:block w-full">
            <svg viewBox="0 0 1000 160" className="w-full h-auto max-h-[190px] overflow-visible">
              
              <defs>
                <linearGradient id="lightInflow" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#004BFA" />
                </linearGradient>
                <linearGradient id="lightExpense" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#004BFA" />
                  <stop offset="50%" stopColor="#FB7185" />
                  <stop offset="100%" stopColor="#E11D48" />
                </linearGradient>
                <linearGradient id="lightSurplus" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#004BFA" />
                  <stop offset="50%" stopColor="#34D399" />
                  <stop offset="100%" stopColor="#059669" />
                </linearGradient>
              </defs>

              {/* Kılavuz Kanallar */}
              <path d="M 120 80 C 260 80, 320 80, 480 80" fill="none" stroke="#F1F5F9" strokeWidth="8" strokeLinecap="round" />
              <path d="M 520 75 C 660 75, 720 40, 860 40" fill="none" stroke="#F1F5F9" strokeWidth="7" strokeLinecap="round" />
              <path d="M 520 85 C 660 85, 720 120, 860 120" fill="none" stroke="#F1F5F9" strokeWidth="7" strokeLinecap="round" />

              {/* Akış Çizgileri */}
              <path
                d="M 120 80 C 260 80, 320 80, 480 80"
                fill="none"
                stroke="url(#lightInflow)"
                strokeWidth="4"
                strokeLinecap="round"
                className="stream-light-active"
              />
              <path
                d="M 520 75 C 660 75, 720 40, 860 40"
                fill="none"
                stroke="url(#lightExpense)"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="stream-light-active"
              />
              <path
                d="M 520 85 C 660 85, 720 120, 860 120"
                fill="none"
                stroke={netCashFlow >= 0 ? "url(#lightSurplus)" : "url(#lightExpense)"}
                strokeWidth="3.5"
                strokeLinecap="round"
                className="stream-light-active"
              />

              {/* DÜĞÜM 1: GELİR PORTU (SOL) */}
              <g transform="translate(60, 80)">
                <rect x="-45" y="-22" width="90" height="44" rx="12" fill="#F8FAFC" stroke="#004BFA" strokeWidth="1.5" />
                <circle cx="-25" cy="0" r="4" fill="#004BFA" style={{ animation: 'pulseNodeLight 2.5s infinite ease-in-out' }} />
                <text x="2" y="-3" fill="#64748B" fontSize="9" fontWeight="bold" letterSpacing="0.5">GELİR</text>
                <text x="2" y="11" fill="#0E1E38" fontSize="11" fontWeight="bold">%{totalIncome > 0 ? 100 : 0}</text>
              </g>

              {/* DÜĞÜM 2: REZERV KASA (ORTA) */}
              <g transform="translate(500, 80)">
                <circle cx="0" cy="0" r="32" fill="#F8FAFC" stroke="#004BFA" strokeWidth="2" />
                <circle cx="0" cy="0" r="22" fill="#004BFA" fillOpacity="0.1" style={{ animation: 'pulseNodeLight 2s infinite ease-in-out' }} />
                <circle cx="0" cy="0" r="8" fill="#004BFA" />
              </g>

              {/* DÜĞÜM 3: GİDER PORTU (SAĞ ÜST) */}
              <g transform="translate(915, 40)">
                <rect x="-45" y="-20" width="90" height="40" rx="12" fill="#FFF1F2" stroke="#F43F5E" strokeWidth="1.5" />
                <circle cx="-25" cy="0" r="4" fill="#F43F5E" style={{ animation: 'pulseNodeLight 2.2s infinite ease-in-out' }} />
                <text x="2" y="-2" fill="#E11D48" fontSize="9" fontWeight="bold" letterSpacing="0.5">GİDER</text>
                <text x="2" y="11" fill="#9F1239" fontSize="11" fontWeight="bold">%{expenseRate}</text>
              </g>

              {/* DÜĞÜM 4: SERBEST PORTU (SAĞ ALT) */}
              <g transform="translate(915, 120)">
                <rect
                  x="-45"
                  y="-20"
                  width="90"
                  height="40"
                  rx="12"
                  fill={netCashFlow >= 0 ? "#ECFDF5" : "#FFF1F2"}
                  stroke={netCashFlow >= 0 ? "#10B981" : "#F43F5E"}
                  strokeWidth="1.5"
                />
                <circle
                  cx="-25"
                  cy="0"
                  r="4"
                  fill={netCashFlow >= 0 ? "#10B981" : "#F43F5E"}
                  style={{ animation: 'pulseNodeLight 2s infinite ease-in-out' }}
                />
                <text
                  x="2"
                  y="-2"
                  fill={netCashFlow >= 0 ? "#047857" : "#E11D48"}
                  fontSize="9"
                  fontWeight="bold"
                  letterSpacing="0.5"
                >
                  {netCashFlow >= 0 ? 'SERBEST' : 'AÇIK'}
                </text>
                <text x="2" y="11" fill="#0E1E38" fontSize="11" fontWeight="bold">
                  %{netCashFlow >= 0 ? savingsRate : deficitRate}
                </text>
              </g>

            </svg>
          </div>

          {/* Mobil Akış Özeti (700px altı net okunabilirlik) */}
          <div className="grid grid-cols-3 gap-2 sm:hidden">
            <div className="rounded-xl bg-slate-50 border border-[#004BFA]/30 p-3 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Gelir</span>
              <span className="block text-sm font-bold text-[#0E1E38] mt-0.5">%{totalIncome > 0 ? 100 : 0}</span>
            </div>
            <div className="rounded-xl bg-rose-50/70 border border-rose-300/70 p-3 text-center">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-rose-600">Gider</span>
              <span className="block text-sm font-bold text-rose-700 mt-0.5">%{expenseRate}</span>
            </div>
            <div
              className={`rounded-xl border p-3 text-center ${
                netCashFlow >= 0
                  ? 'bg-emerald-50/70 border-emerald-300/70'
                  : 'bg-rose-50/70 border-rose-300/70'
              }`}
            >
              <span
                className={`block text-[10px] font-bold uppercase tracking-wider ${
                  netCashFlow >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {netCashFlow >= 0 ? 'Serbest' : 'Açık'}
              </span>
              <span className="block text-sm font-bold text-[#0E1E38] mt-0.5">
                %{netCashFlow >= 0 ? savingsRate : deficitRate}
              </span>
            </div>
          </div>

          {/* Alt Sayısal Özet Çubuğu */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center text-xs">
            <div>
              <span className="text-slate-400 block text-[11px] font-medium uppercase">Toplam Giriş</span>
              <span className="text-sm sm:text-base font-semibold text-[#004BFA] clash-title">+{totalIncome.toLocaleString('tr-TR')} ₺</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px] font-medium uppercase">Aylık Çıkış</span>
              <span className="text-sm sm:text-base font-semibold text-rose-600 clash-title">-{totalExpense.toLocaleString('tr-TR')} ₺</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px] font-medium uppercase">Masada Kalan</span>
              <span className={`text-sm sm:text-base font-semibold clash-title ${netCashFlow >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {netCashFlow >= 0 ? '+' : '-'}{Math.abs(netCashFlow).toLocaleString('tr-TR')} ₺
              </span>
            </div>
          </div>

        </div>

        {/* SAĞ TARAF (%40): DEĞERLENDİRMEMİZ (LACİVERT GEÇİŞLİ WIDGET) */}
        <div className="lg:col-span-5 xl:col-span-5 bg-gradient-to-br from-[#0E1E38] via-[#122444] to-[#0A1628] text-white border border-white/10 rounded-3xl p-6 sm:p-7 shadow-xl flex flex-col justify-between relative overflow-hidden">
          
          {/* İnce Ortam Işığı */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#004BFA]/10 rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-4 relative z-10">
            
            {/* Sade Başlık (Emoji / Sembol Yok) */}
            <div className="pb-3 border-b border-white/10">
              <h4 className="text-base sm:text-lg font-semibold text-white clash-title">
                Değerlendirmemiz
              </h4>
            </div>

            {/* Salt Akıcı Metin (Kutu / Widget Yok, Paragraflar Birbiriyle Bağlantılı) */}
            <div className="space-y-3.5 text-xs sm:text-sm text-white/85 leading-relaxed font-normal">
              
              {/* 1. Paragraf: Genel Durum Değerlendirmesi */}
              <p>
                {totalIncome === 0 && totalExpense > 0 ? (
                  <>
                    Biz FinAi Workspace ekibi olarak tablonu incelediğimizde; şu an tanımlı bir aylık gelir görünmediğini ancak <strong className="text-rose-300">{totalExpense.toLocaleString('tr-TR')} ₺</strong> aylık giderin bulunduğunu görüyoruz. Gerçekçi bir nakit akışı röntgeni için önce aylık gelir kalemlerini eklemeni öneririz.
                  </>
                ) : netCashFlow > 0 ? (
                  <>
                    Biz FinAi Workspace ekibi olarak tablonu incelediğimizde; her ay eline geçen toplam gelirin <strong>%{savingsRate}</strong>&apos;sini masada bırakabildiğini, yani <strong className="text-emerald-300">+{netCashFlow.toLocaleString('tr-TR')} ₺</strong> pozitif serbest nakit ürettiğini görüyoruz. Bu rakam senin finansal bağımsızlık yolculuğundaki temel sıfır noktandır; sonraki haftalarda bu sermayeyi enflasyona ezdirmeyip üreten ortaklıklara dönüştürmenin temellerini atacağız.
                  </>
                ) : netCashFlow < 0 ? (
                  <>
                    Biz FinAi Workspace ekibi olarak tablonu incelediğimizde; mevcut gelirinin aylık harcamalarını karşılamaya yetmediğini ve her ay <strong className="text-rose-300">{Math.abs(netCashFlow).toLocaleString('tr-TR')} ₺</strong> açık verdiğini görüyoruz. Bu açık, farkında olmadan borçlanarak ya da mevcut birikimlerini eriterek finanse ediliyor demektir. Yatırıma adım atmadan önceki ilk ve en kritik görevimiz, bu kanamayı durdurmaktır.
                  </>
                ) : (
                  <>
                    Biz FinAi Workspace ekibi olarak tablonu incelediğimizde; gelir ve giderlerinin tam başa baş noktasında olduğunu görüyoruz. Masada hiç nakit bırakamamak, beklenmedik ilk acil harcamada seni borçlanmaya itebilir. Önceliğimiz bu dengeyi hızla artıya çevirmektir.
                  </>
                )}
              </p>

              {/* 2. Paragraf: Doğrudan Bağlanan En Çok Harcanan Kalem Analizi */}
              {topExpense && (
                <p>
                  {isHousing ? (
                    <>
                      Giderlerinin en büyük payını <strong>{topExpense.amount.toLocaleString('tr-TR')} ₺</strong> ile <strong>&quot;{topExpense.name}&quot;</strong> oluşturuyor (tüm harcamalarının %{topExpenseRatio}&apos;i). Kira ve barınma gibi temel sabit giderleri kısa vadede kısmak her zaman mümkün olmayabilir; ancak listendeki ikinci en büyük harcama kalemin olan <strong>&quot;{secondTopExpense ? secondTopExpense.name : 'diğer giderlerin'}&quot;</strong> ({secondTopExpense ? secondTopExpense.amount.toLocaleString('tr-TR') + ' ₺' : ''}) sence hayat standardını düşürmeden optimize edilebilir mi? Bir sonraki hafta tam olarak bu görünmeyen kaçakları nasıl budayabileceğimizi konuşacağız.
                    </>
                  ) : (
                    <>
                      Gider kalemlerinin içinde en yüksek payı <strong>{topExpense.amount.toLocaleString('tr-TR')} ₺</strong> ile <strong>&quot;{topExpense.name}&quot;</strong> alıyor (tüm harcamalarının %{topExpenseRatio}&apos;i). Biz FinAi Workspace ekibi olarak sana şu soruyu sormak istiyoruz: Sence bu harcama kalemini hayat kalitenden ödün vermeden kısmanın veya daha verimli bir alternatife dönüştürmenin bir yolu var mıdır? İkinci haftadaki tasarruf kalkanı dersimizde doğrudan bu tür harcamaları yönetme refleksini kazanacağız.
                    </>
                  )}
                </p>
              )}

            </div>

          </div>
        </div>

      </div>

      {/* =========================================================================
          ALT BÖLÜM: 2 SÜTUNLU VERİMLİ FİNANSAL TABLO (TAM SAYFA GENİŞLİĞİ)
          ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 xl:gap-10 w-full items-start">
        
        {/* GELİR KALEMLERİ TABLOSU (Hafif Yeşil Efektli Arka Plan) */}
        <div className="space-y-4 bg-gradient-to-b from-emerald-50/35 via-white to-white p-4 sm:p-7 rounded-3xl border border-emerald-200/60 shadow-xs hover:border-emerald-300 transition-all duration-300">
          <div className="flex items-center justify-between pb-3 border-b-2 border-emerald-500">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-xs font-bold text-[#0E1E38] uppercase tracking-wide">
                Aylık Gelir Kalemleri
              </span>
            </div>
            <span className="text-sm sm:text-base font-bold text-emerald-600 clash-title">
              +{totalIncome.toLocaleString('tr-TR')} ₺
            </span>
          </div>

          {/* Satırlar */}
          <div className="divide-y divide-slate-100 border border-emerald-100 rounded-2xl overflow-hidden bg-white shadow-2xs">
            {incomes.length === 0 ? (
              <div className="p-6 text-xs text-slate-400 italic text-center">Henüz gelir kalemi eklenmedi.</div>
            ) : (
              incomes.map((inc) => (
                <div
                  key={inc.id}
                  className="flex items-center justify-between gap-2 sm:gap-4 p-3 sm:p-3.5 text-xs bg-emerald-50/20 hover:bg-emerald-50/50 transition-all duration-200 group min-w-0"
                >
                  <span className="font-semibold text-[#0E1E38] truncate flex-1 min-w-0">{inc.name}</span>
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <input
                      type="number"
                      min="0"
                      max={MAX_AMOUNT}
                      inputMode="numeric"
                      aria-label={`${inc.name} tutarı`}
                      value={inc.amount === 0 ? '' : inc.amount}
                      placeholder="0"
                      onChange={(e) => handleUpdateIncomeAmount(inc.id, e.target.value)}
                      className="w-24 sm:w-32 min-h-[44px] text-right font-bold text-[#0E1E38] bg-white border border-emerald-200/70 rounded-lg px-2.5 py-2 focus:outline-none focus:border-[#004BFA] transition-colors"
                    />
                    <span className="text-slate-400 font-semibold">₺</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteIncome(inc.id)}
                      className="min-w-[40px] min-h-[44px] inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                      title="Kalemi Sil"
                      aria-label={`${inc.name} kalemini sil`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Yeni Gelir Ekleme Formu (700px altında dikey, üstünde yatay) */}
          <form onSubmit={handleAddIncome} className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                maxLength={60}
                placeholder="Yeni gelir kalemi (örn. Freelance, Ek Gelir)"
                value={newIncomeName}
                onChange={(e) => {
                  setNewIncomeName(e.target.value);
                  if (incomeError) setIncomeError(null);
                }}
                className="w-full sm:flex-1 min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-[#0E1E38] placeholder:text-slate-400 focus:outline-none focus:border-[#004BFA] focus:bg-white transition-colors"
              />
              <div className="flex gap-2.5">
                <input
                  type="number"
                  min="0"
                  max={MAX_AMOUNT}
                  inputMode="numeric"
                  placeholder="Tutar (₺)"
                  value={newIncomeAmount}
                  onChange={(e) => {
                    setNewIncomeAmount(e.target.value);
                    if (incomeError) setIncomeError(null);
                  }}
                  className="flex-1 sm:w-32 sm:flex-none min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-[#0E1E38] placeholder:text-slate-400 focus:outline-none focus:border-[#004BFA] focus:bg-white transition-colors font-semibold"
                />
                <button
                  type="submit"
                  className="min-h-[44px] min-w-[44px] bg-[#0E1E38] hover:bg-[#004BFA] text-white px-4 py-2.5 rounded-xl transition-all duration-200 cursor-pointer shrink-0 shadow-sm hover:shadow inline-flex items-center justify-center gap-1.5"
                  title="Gelir Ekle"
                  aria-label="Gelir Ekle"
                >
                  <Plus className="w-4 h-4" />
                  <span className="sm:hidden text-xs font-semibold">Ekle</span>
                </button>
              </div>
            </div>
            {incomeError && (
              <p className="text-xs text-rose-600 font-medium px-1">{incomeError}</p>
            )}
          </form>
        </div>

        {/* GİDER KALEMLERİ TABLOSU (Çıtırdan Kırmızı Efektli Arka Plan) */}
        <div className="space-y-4 bg-gradient-to-b from-rose-50/35 via-white to-white p-4 sm:p-7 rounded-3xl border border-rose-200/60 shadow-xs hover:border-rose-300 transition-all duration-300">
          <div className="flex items-center justify-between pb-3 border-b-2 border-rose-500">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="text-xs font-bold text-[#0E1E38] uppercase tracking-wide">
                Aylık Gider Kalemleri
              </span>
            </div>
            <span className="text-sm sm:text-base font-bold text-rose-600 clash-title">
              -{totalExpense.toLocaleString('tr-TR')} ₺
            </span>
          </div>

          {/* Satırlar (Çıtırdan Kırmızı Zemin Efektli) */}
          <div className="divide-y divide-rose-100/60 border border-rose-100 rounded-2xl overflow-hidden bg-white shadow-2xs">
            {expenses.length === 0 ? (
              <div className="p-6 text-xs text-slate-400 italic text-center">Henüz gider kalemi eklenmedi.</div>
            ) : (
              expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-2 sm:gap-4 p-3 sm:p-3.5 text-xs bg-rose-50/25 hover:bg-rose-50/50 transition-all duration-200 group min-w-0"
                >
                  <span className="font-semibold text-[#0E1E38] truncate flex-1 min-w-0">{exp.name}</span>
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <input
                      type="number"
                      min="0"
                      max={MAX_AMOUNT}
                      inputMode="numeric"
                      aria-label={`${exp.name} tutarı`}
                      value={exp.amount === 0 ? '' : exp.amount}
                      placeholder="0"
                      onChange={(e) => handleUpdateExpenseAmount(exp.id, e.target.value)}
                      className="w-24 sm:w-32 min-h-[44px] text-right font-bold text-[#0E1E38] bg-white border border-rose-200 rounded-lg px-2.5 py-2 focus:outline-none focus:border-rose-500 transition-colors"
                    />
                    <span className="text-slate-400 font-semibold">₺</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp.id)}
                      className="min-w-[40px] min-h-[44px] inline-flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                      title="Kalemi Sil"
                      aria-label={`${exp.name} kalemini sil`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Yeni Gider Ekleme Formu (700px altında dikey, üstünde yatay) */}
          <form onSubmit={handleAddExpense} className="space-y-2 pt-1">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div ref={dropdownRef} className="relative w-full sm:flex-1">
                <div className="relative flex items-center">
                  <input
                    ref={inputRef}
                    type="text"
                    maxLength={60}
                    placeholder="Gider kalemi adı (Kategori seç veya yaz)"
                    value={newExpenseName}
                    onFocus={() => setIsCategoryDropdownOpen(true)}
                    onClick={() => setIsCategoryDropdownOpen(true)}
                    onChange={(e) => {
                      setNewExpenseName(e.target.value);
                      if (expenseError) setExpenseError(null);
                    }}
                    className="w-full min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-9 py-2.5 text-[#0E1E38] placeholder:text-slate-400 focus:outline-none focus:border-rose-500 focus:bg-white transition-colors"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
                    className="absolute right-2 min-w-[32px] min-h-[32px] inline-flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
                    title="Kategori Listesi"
                  >
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isCategoryDropdownOpen ? 'rotate-180' : ''}`} />
                  </button>
                </div>

                {/* Açılır Kategori Menüsü */}
                {isCategoryDropdownOpen && (
                  <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden py-1 divide-y divide-slate-100 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50">
                      Önerilen Kalemler
                    </div>
                    <div className="py-1">
                      {PRESET_EXPENSE_CATEGORIES.map((cat) => (
                        <button
                          key={cat.label}
                          type="button"
                          onClick={() => {
                            if (cat.isCustom) {
                              setNewExpenseName('');
                              setIsCategoryDropdownOpen(false);
                              setTimeout(() => inputRef.current?.focus(), 50);
                            } else {
                              setNewExpenseName(cat.label);
                              if (!newExpenseAmount) setNewExpenseAmount(String(cat.defaultVal));
                              setExpenseError(null);
                              setIsCategoryDropdownOpen(false);
                            }
                          }}
                          className="w-full min-h-[40px] flex items-center justify-between px-3 py-2 text-xs text-left hover:bg-rose-50/70 text-[#0E1E38] transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm shrink-0">{cat.icon}</span>
                            <span className={`truncate ${cat.isCustom ? 'font-semibold text-rose-600' : 'font-medium group-hover:text-rose-600'}`}>
                              {cat.label}
                            </span>
                          </div>
                          {!cat.isCustom && (
                            <span className="text-[11px] text-slate-400 font-mono shrink-0 ml-2">
                              ~{cat.defaultVal.toLocaleString('tr-TR')} ₺
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2.5">
                <input
                  type="number"
                  min="0"
                  max={MAX_AMOUNT}
                  inputMode="numeric"
                  placeholder="Tutar (₺)"
                  value={newExpenseAmount}
                  onChange={(e) => {
                    setNewExpenseAmount(e.target.value);
                    if (expenseError) setExpenseError(null);
                  }}
                  className="flex-1 sm:w-32 sm:flex-none min-h-[44px] text-xs bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-[#0E1E38] placeholder:text-slate-400 focus:outline-none focus:border-rose-500 focus:bg-white transition-colors font-semibold"
                />
                <button
                  type="submit"
                  className="min-h-[44px] min-w-[44px] bg-rose-600 hover:bg-rose-700 text-white px-4 py-2.5 rounded-xl transition-all duration-200 cursor-pointer shrink-0 shadow-sm hover:shadow inline-flex items-center justify-center gap-1.5"
                  title="Gider Ekle"
                  aria-label="Gider Ekle"
                >
                  <Plus className="w-4 h-4" />
                  <span className="sm:hidden text-xs font-semibold">Ekle</span>
                </button>
              </div>
            </div>
            {expenseError && (
              <p className="text-xs text-rose-600 font-medium px-1">{expenseError}</p>
            )}
          </form>
        </div>

      </div>

      {/* =========================================================================
          DERSİ BİTİR AKSİYONU VEYA TEBRİKLER & BİLGİLENDİRME KARTI
          ========================================================================= */}
      {!isLessonCompleted ? (
        <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
          <div className="space-y-0.5 text-center sm:text-left">
            <h5 className="text-sm font-semibold text-[#0E1E38]">1. Haftanın Çalışmasını Tamamla</h5>
            <p className="text-xs text-slate-500">
              {totalIncome <= 0
                ? 'Dersi tamamlamak için en az bir gelir kalemi eklemeni öneririz.'
                : 'Nakit akışı verilerini doldurduysan ilk dersi bitirip haftalık kaydını oluşturabilirsin.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCompleteLesson}
            disabled={totalIncome <= 0}
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer disabled:cursor-not-allowed group shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Dersi Bitir</span>
          </button>
        </div>
      ) : (
        <div className="p-6 sm:p-10 bg-gradient-to-br from-[#0E1E38] via-[#122444] to-[#0A1628] text-white rounded-3xl border border-white/10 shadow-2xl relative overflow-hidden animate-in fade-in zoom-in-95 duration-500 w-full">
          {/* Arka plan ışıltıları */}
          <div className="absolute top-0 right-1/4 w-72 h-72 bg-emerald-500/15 rounded-full blur-[90px] pointer-events-none" />
          <div className="absolute bottom-0 left-1/4 w-72 h-72 bg-[#004BFA]/20 rounded-full blur-[90px] pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-6">
            
            <div className="space-y-3 text-center sm:text-left">
              <h3 className="text-3xl sm:text-4xl font-normal clash-title text-white tracking-tight">
                Tebrikler!
              </h3>

              <p className="text-sm sm:text-base text-white/80 max-w-xl leading-relaxed font-normal">
                Kişisel nakit akışı masasını başarıyla tamamladın. İlk adım olan cüzdanındaki kaçakları ve sıfır noktanı tespit ettin.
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
                  onClick={() => {
                    router.push(`/akademi/${nextActiveTopic.slug}`, { scroll: true });
                  }}
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer"
                >
                  <span>{nextActiveTopic.weekNumber}. Haftanın Dersine Geç</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    router.push('/akademi', { scroll: true });
                  }}
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer"
                >
                  <span>Akademi Haritasına Dön</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleReopenEdit}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-3 text-xs text-white/70 hover:text-white transition-colors cursor-pointer"
              >
                <span>Tablomu Düzenle</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
