'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useUser } from '@/components/providers/UserProvider';
import {
  ACADEMY_PROFILE_UPDATED_EVENT,
  ActiveDebtItem,
  EffectiveFinancialProfile,
  PayoffStrategy,
  SavedWeek4DebtProfile,
  calculateEffectiveMonthlyRate,
  computeEffectiveFinancialProfile,
  persistWeek4DebtProfile,
} from '@/data/academy/academy-sync';

interface LivingDebtStatusBarProps {
  /** İleriki haftalarda (Hafta 5–12) borç durumu anında güncellendiğinde üst bileşeni tetikler */
  onProfileChange?: (profile: EffectiveFinancialProfile) => void;
  /** İsteğe bağlı bağlam etiketi (örn. "Hafta 5 · Acil Durum Fonu") */
  contextLabel?: string;
}

/**
 * Hafta 5–12 karar masalarının üstüne yerleşen canlı borç durumu şeridi.
 * Kullanıcı 4. Haftada "Borcum yok" demiş olsa bile sonraki haftalarda durumu değişirse,
 * bulunduğu haftadan ayrılmadan tek tıkla borç profilini güncelleyebilir; tüm haftalar anında adapte olur.
 */
export function LivingDebtStatusBar({ onProfileChange, contextLabel }: LivingDebtStatusBarProps) {
  const userCtx = useUser();
  const userId = userCtx?.user?.id || null;
  const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || null;

  const [profile, setProfile] = useState<EffectiveFinancialProfile | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Mini çekmece form durumları
  const [draftHasDebt, setDraftHasDebt] = useState(false);
  const [draftDebts, setDraftDebts] = useState<ActiveDebtItem[]>([]);
  const [draftStrategy, setDraftStrategy] = useState<PayoffStrategy>('avalanche');

  const refreshProfile = useCallback(() => {
    const effective = computeEffectiveFinancialProfile(userId, userMeta);
    setProfile(effective);
    setDraftHasDebt(effective.hasActiveDebt);
    setDraftDebts(effective.activeDebts);
    setDraftStrategy(
      effective.preferredPayoffStrategy === 'debt_free'
        ? 'avalanche'
        : effective.preferredPayoffStrategy
    );
    onProfileChange?.(effective);
  }, [userId, userMeta, onProfileChange]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleSync = () => refreshProfile();
    window.addEventListener(ACADEMY_PROFILE_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(ACADEMY_PROFILE_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [refreshProfile]);

  const handleAddDebtRow = () => {
    setDraftHasDebt(true);
    setDraftDebts((prev) => [
      ...prev,
      {
        id: `live-debt-${Date.now()}`,
        name: 'Yeni Kredi / Kart Borcu',
        balance: 25000,
        monthlyPayment: 3500,
        monthlyNominalRate: 4.25,
        includedInWeek3Budget: false,
      },
    ]);
  };

  const handleUpdateDebtRow = (id: string, patch: Partial<ActiveDebtItem>) => {
    setDraftDebts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const handleRemoveDebtRow = (id: string) => {
    setDraftDebts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSaveLiveUpdate = () => {
    if (!profile) return;
    const existing = profile.debtProfile;
    const cleanedDebts = draftHasDebt ? draftDebts.filter((d) => d.balance > 0 || d.monthlyPayment > 0) : [];
    const effectiveHasDebt = draftHasDebt && cleanedDebts.length > 0;

    const nextSaved: SavedWeek4DebtProfile = {
      version: 1,
      updatedAt: new Date().toISOString(),
      upstreamFingerprint: profile.upstreamFingerprint,
      cardChoices: existing?.cardChoices || {},
      xrayScore: existing?.xrayScore || 0,
      inflationRefPct: existing?.inflationRefPct || 38,
      hasActiveDebt: effectiveHasDebt,
      activeDebts: cleanedDebts,
      safeDebtCeilingPct: existing?.safeDebtCeilingPct || 30,
      preferredPayoffStrategy: effectiveHasDebt ? draftStrategy : 'debt_free',
      acceptedRedLines: existing?.acceptedRedLines ?? true,
      visitedStations: existing?.visitedStations,
      completedStations: existing?.completedStations,
      isCompleted: existing?.isCompleted ?? false,
    };

    persistWeek4DebtProfile(nextSaved, userId);
    setIsDrawerOpen(false);
    refreshProfile();
  };

  if (!profile) return null;

  return (
    <div className="w-full rounded-2xl border border-slate-200 bg-slate-50/80 overflow-hidden">
      {/* ÜST ÖZET ŞERİDİ */}
      <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {profile.hasActiveDebt ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                Aktif Borç: <strong className="font-numbers">{profile.totalMonthlyDebtBurden.toLocaleString('tr-TR')} ₺/ay</strong>
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Borç Durumu: Borçsuz</span>
            </span>
          )}

          <span className="text-xs text-slate-600">
            Zorunlu Taban:{' '}
            <strong className="font-numbers text-[#0E1E38]">
              {profile.effectiveMandatoryFloor.toLocaleString('tr-TR')} ₺
            </strong>
            {profile.hasActiveDebt && (
              <>
                {' '}· DTI:{' '}
                <strong
                  className={`font-numbers ${
                    profile.debtToIncomePct > profile.safeDebtCeilingPct
                      ? 'text-rose-600'
                      : 'text-[#0E1E38]'
                  }`}
                >
                  %{profile.debtToIncomePct}
                </strong>
              </>
            )}
          </span>

          {profile.hasHighInterestDebt && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[11px] font-semibold">
              Yüksek Faizli Borç Önceliği Aktif
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsDrawerOpen((o) => !o)}
          className="w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#004BFA] text-xs font-semibold text-[#0E1E38] hover:text-[#004BFA] transition-colors cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Durumum Değişti / Güncelle</span>
          {isDrawerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* UPSTREAM BÜTÇE DEĞİŞİKLİĞİ UYARISI */}
      {profile.hasUpstreamDrift && !isDrawerOpen && (
        <div className="px-4 py-2.5 bg-blue-50/80 border-t border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#0E1E38]">
          <span>
            Hafta 1–3 bütçende gelir veya gider güncellemesi tespit ettik. Borç profilini yeni bütçenle eşitlemek ister misin?
          </span>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="text-[#004BFA] font-semibold hover:underline text-left sm:text-right cursor-pointer shrink-0"
          >
            Hızlıca Gözden Geçir →
          </button>
        </div>
      )}

      {/* AÇILIR CANLI GÜNCELLEME ÇEKMECESİ */}
      {isDrawerOpen && (
        <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#0E1E38]">
                Canlı Borç Profili Güncellemesi {contextLabel ? `· ${contextLabel}` : ''}
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Burada yapacağın değişiklik hem bu haftanın hesaplarını hem de 4–12. haftaları anında günceller.
              </p>
            </div>
          </div>

          {/* İkili Mod Seçici */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDraftHasDebt(false)}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                !draftHasDebt
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              Aktif Borcum Yok (Borçsuzum)
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftHasDebt(true);
                if (draftDebts.length === 0) handleAddDebtRow();
              }}
              className={`min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                draftHasDebt
                  ? 'bg-amber-50 border-amber-500 text-amber-950'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              Aktif Kredi / Kart Borcum Var
            </button>
          </div>

          {/* Aktif Borç Satırları */}
          {draftHasDebt && (
            <div className="space-y-3">
              {draftDebts.map((debt) => {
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
                          onChange={(e) => handleUpdateDebtRow(debt.id, { name: e.target.value })}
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
                            handleUpdateDebtRow(debt.id, { balance: Math.max(0, Number(e.target.value) || 0) })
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
                            handleUpdateDebtRow(debt.id, {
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
                            handleUpdateDebtRow(debt.id, {
                              monthlyNominalRate: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white text-xs font-numbers text-[#0E1E38]"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <label className="inline-flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={debt.includedInWeek3Budget}
                          onChange={(e) =>
                            handleUpdateDebtRow(debt.id, { includedInWeek3Budget: e.target.checked })
                          }
                          className="rounded border-slate-300 text-[#004BFA]"
                        />
                        <span>Bu taksit Hafta 1–3 giderlerimde zaten kayıtlı (çift sayılmasın)</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => handleRemoveDebtRow(debt.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Kaldır</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleAddDebtRow}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004BFA] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Başka Borç Kalemi Ekle</span>
              </button>
            </div>
          )}

          {/* Kaydet & İptal */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(false)}
              className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={handleSaveLiveUpdate}
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Profili Güncelle ve Hesapları Yenile</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
