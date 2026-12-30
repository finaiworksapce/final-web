"use client";

import React, { useMemo, useState } from "react";
import { Briefcase, ChevronDown, ChevronUp, Coins, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useKurumsalDataset } from "@/lib/use-kurumsal-dataset";

interface StockDividendsCapitalSectionProps {
  symbol: string;
}

type CapitalFilter = "all" | "bedelli" | "bedelsiz";

function formatCompactTL(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val === 0) return "₺0";
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000_000) {
    return `₺${(val / 1_000_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Trilyon`;
  }
  if (abs >= 1_000_000_000) {
    return `₺${(val / 1_000_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Milyar`;
  }
  if (abs >= 1_000_000) {
    return `₺${(val / 1_000_000).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Milyon`;
  }
  return `₺${Math.round(val).toLocaleString("tr-TR")}`;
}

function formatPct(val: number | null, digits = 2): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return `%${val.toLocaleString("tr-TR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  })}`;
}

function formatShareTL(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  return `${val.toLocaleString("tr-TR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4
  })} ₺`;
}

export default function StockDividendsCapitalSection({
  symbol: rawSymbol
}: StockDividendsCapitalSectionProps) {
  const symbol = rawSymbol.toUpperCase().replace(/\.IS$/, "").trim();
  const { data, loading } = useKurumsalDataset(symbol);

  const [showAllDividends, setShowAllDividends] = useState(false);
  const [showAllCapital, setShowAllCapital] = useState(false);
  const [capitalFilter, setCapitalFilter] = useState<CapitalFilter>("all");

  const dividends = data?.temettuDagitimlari || [];
  const capitalEvents = data?.sermayeArtirimlari || [];

  const filteredCapitalEvents = useMemo(() => {
    if (capitalFilter === "all") return capitalEvents;
    if (capitalFilter === "bedelli") {
      return capitalEvents.filter(
        (c) => c.bedelliOranPct > 0 || c.ruchhanKisitliOranPct > 0
      );
    }
    return capitalEvents.filter(
      (c) => c.bedelsizIcKaynakOranPct > 0 || c.bedelsizTemettuOranPct > 0
    );
  }, [capitalEvents, capitalFilter]);

  const hasRhkColumn = useMemo(
    () => capitalEvents.some((c) => c.ruchhanKisitliOranPct > 0),
    [capitalEvents]
  );

  const visibleDividends = showAllDividends ? dividends : dividends.slice(0, 10);
  const visibleCapital = showAllCapital
    ? filteredCapitalEvents
    : filteredCapitalEvents.slice(0, 10);

  const latestDividend = dividends[0] || null;
  const latestCapital = capitalEvents[0] || null;

  // Ödenmiş sermaye birim koruması: eski arşivde 1 trilyon üstü değer varsa tamamlanan sermaye artırımından düzelt
  const safePaidInCapital = useMemo(() => {
    const completedCap = capitalEvents.find(
      (c) => c.durum === "tamamlandi" && c.bolunmeSonrasiSermayeTL && c.bolunmeSonrasiSermayeTL > 0
    )?.bolunmeSonrasiSermayeTL;
    const raw = data?.odenmisSermayeTL ?? null;
    if (completedCap && (!raw || raw > 1_000_000_000_000 || raw < completedCap)) {
      return completedCap;
    }
    if (raw && raw > 1_000_000_000_000) return Math.round(raw / 1_000_000);
    return raw;
  }, [data?.odenmisSermayeTL, capitalEvents]);

  if (loading) {
    return (
      <div className="space-y-6 min-h-[840px]">
        <div className="h-44 rounded-3xl bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] opacity-90 animate-pulse" />
        <div className="bg-white border border-slate-200 rounded-3xl p-8 min-h-[300px] flex items-center justify-center gap-2 text-xs text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin text-[#0E1E38]" />
          <span>Temettü ve sermaye artırımı kayıtları yükleniyor...</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-3xl p-8 min-h-[260px] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ÜST LACİVERT ÖZET ŞERİDİ (#0E1E38) */}
      <section className="bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] text-white rounded-3xl p-6 shadow-2xl border border-blue-900/60 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
          <h2 className="text-lg font-medium text-white tracking-tight">
            {symbol} Temettü Dağıtımı & Sermaye Artırımları
          </h2>
          {safePaidInCapital && (
            <span className="text-xs text-blue-100 tabular-nums">
              Ödenmiş Sermaye: <strong className="text-white">{formatCompactTL(safePaidInCapital)}</strong>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 tabular-nums">
          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
            <span className="text-[11px] text-blue-200/80 block">Son Temettü Tarihi</span>
            <p className="text-xl font-semibold text-white">
              {latestDividend ? latestDividend.tarih : "Kayıt Yok"}
            </p>
            <span className="text-[11px] text-slate-300 block">
              {latestDividend?.durum === "planlanan"
                ? "Planlanan Kâr Payı"
                : dividends.length > 0
                ? `Toplam ${dividends.length} temettü ödemesi`
                : "Geçmiş nakit temettü yok"}
            </span>
          </div>

          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
            <span className="text-[11px] text-blue-200/80 block">Son Hisse Başı Brüt</span>
            <p className="text-xl font-semibold text-emerald-300">
              {latestDividend ? formatShareTL(latestDividend.hisseBasiTL) : "—"}
            </p>
            <span className="text-[11px] text-slate-300 block">
              {latestDividend?.dagitmaOraniPct != null
                ? `Kâr Dağıtma Oranı: %${latestDividend.dagitmaOraniPct}`
                : "Pay başına brüt nakit tutar"}
            </span>
          </div>

          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
            <span className="text-[11px] text-blue-200/80 block">Son Temettü Verimi</span>
            <p className="text-xl font-semibold text-white">
              {latestDividend?.verimPct != null ? formatPct(latestDividend.verimPct) : "—"}
            </p>
            <span className="text-[11px] text-slate-300 block">
              {latestDividend?.toplamTemettuTL != null
                ? `Toplam: ${formatCompactTL(latestDividend.toplamTemettuTL)}`
                : "Dağıtım günü fiyatı bazlı"}
            </span>
          </div>

          <div className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 space-y-1">
            <span className="text-[11px] text-blue-200/80 block">Son Sermaye Artırımı</span>
            <p className="text-xl font-semibold text-white">
              {latestCapital ? latestCapital.tarih : "Kayıt Yok"}
            </p>
            <span className="text-[11px] text-slate-300 block truncate">
              {latestCapital
                ? `${latestCapital.tip} (${capitalEvents.length} kayıt)`
                : "Sermaye artırımı kaydı yok"}
            </span>
          </div>
        </div>
      </section>

      {/* BLOK 1: TEMETTÜ DAĞITIM GEÇMİŞİ */}
      <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#0E1E38] dark:text-blue-200 border border-blue-200/80 dark:border-blue-800 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white tracking-tight">
              {symbol} Temettü Dağıtım Geçmişi
            </h3>
          </div>
        </div>

        {dividends.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/70">
              {visibleDividends.map((item, idx) => (
                <div
                  key={`m-${item.tarih}-${idx}`}
                  className={cn(
                    "p-3.5 space-y-2",
                    item.durum === "planlanan" && "bg-amber-50/50 dark:bg-amber-950/20"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0E1E38] dark:text-white font-numbers">
                      {item.tarih}
                    </span>
                    {item.durum === "planlanan" ? (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                        Planlanan
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Ödendi
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-numbers">
                    <div>
                      <span className="block text-[10px] text-slate-400 font-clash">Hisse Başı</span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatShareTL(item.hisseBasiTL)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 font-clash">Verim</span>
                      <span className="text-[#0E1E38] dark:text-slate-200">{formatPct(item.verimPct)}</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] text-slate-400 font-clash">Brüt / Net</span>
                      <span className="text-slate-700 dark:text-slate-300">{formatPct(item.brutOranPct)} / {formatPct(item.netOranPct)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800/70 text-[11px] font-numbers">
                    <div>
                      <span className="text-[10px] text-slate-400 font-clash mr-1">Toplam:</span>
                      <span className="text-[#0E1E38] dark:text-slate-200">{formatCompactTL(item.toplamTemettuTL)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-clash mr-1">Dağıtma:</span>
                      <span className="text-slate-600 dark:text-slate-300">{item.dagitmaOraniPct !== null ? `%${item.dagitmaOraniPct}` : "—"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-[#0F1936] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 whitespace-nowrap">Dağıtım Tarihi</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Hisse Başı (TL)</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Temettü Verimi</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Brüt Oran (%)</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Net Oran (%)</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Toplam Temettü</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Dağıtma Oranı</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {visibleDividends.map((item, idx) => (
                    <tr
                      key={`${item.tarih}-${idx}`}
                      className={cn(
                        "transition-colors",
                        item.durum === "planlanan"
                          ? "bg-amber-50/50 dark:bg-amber-950/20"
                          : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      )}
                    >
                      <td className="py-3 px-4 font-semibold text-[#0E1E38] dark:text-white whitespace-nowrap">
                        {item.tarih}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {formatShareTL(item.hisseBasiTL)}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-[#0E1E38] dark:text-slate-200 whitespace-nowrap">
                        {formatPct(item.verimPct)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatPct(item.brutOranPct)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatPct(item.netOranPct)}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-[#0E1E38] dark:text-slate-200 whitespace-nowrap">
                        {formatCompactTL(item.toplamTemettuTL)}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.dagitmaOraniPct !== null ? `%${item.dagitmaOraniPct}` : "—"}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {item.durum === "planlanan" ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                            Planlanan
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            Ödendi
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {dividends.length > 10 && (
              <div className="p-3 border-t border-slate-100 dark:border-slate-800 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllDividends((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium text-[#0E1E38] dark:text-blue-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {showAllDividends ? (
                    <>
                      <span>Daha Az Göster</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Tüm {dividends.length} Temettü Kaydını Göster</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">
            {symbol} için kayıtlı geçmiş temettü dağıtımı bulunmamaktadır.
          </div>
        )}
      </section>

      {/* BLOK 2: SERMAYE ARTIRIMLARI (BEDELLİ / BEDELSİZ) */}
      <section className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#0E1E38] dark:text-blue-200 border border-blue-200/80 dark:border-blue-800 flex items-center justify-center shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-medium text-[#0E1E38] dark:text-white tracking-tight">
              {symbol} Sermaye Artırımları
            </h3>
          </div>

          <div className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 text-xs">
            {(
              [
                { id: "all", label: `Tümü (${capitalEvents.length})` },
                { id: "bedelli", label: "Bedelli" },
                { id: "bedelsiz", label: "Bedelsiz" }
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setCapitalFilter(f.id);
                  setShowAllCapital(false);
                }}
                className={cn(
                  "px-3 py-2 md:py-1 rounded-lg transition-colors cursor-pointer",
                  capitalFilter === f.id
                    ? "bg-[#0E1E38] text-white font-medium"
                    : "text-slate-600 dark:text-slate-300 hover:text-[#0E1E38]"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredCapitalEvents.length > 0 ? (
          <>
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800/70">
              {visibleCapital.map((item, idx) => (
                <div
                  key={`mc-${item.tarih}-${item.tip}-${idx}`}
                  className={cn(
                    "p-3.5 space-y-2",
                    item.durum === "planlanan" && "bg-amber-50/50 dark:bg-amber-950/20"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-[#0E1E38] dark:text-white font-numbers block">
                        {item.tarih}
                      </span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300 block truncate">
                        {item.tip}
                      </span>
                    </div>
                    {item.durum === "planlanan" ? (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200 shrink-0">
                        Planlanan
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#040989] dark:text-blue-300 shrink-0">
                        Tamamlandı
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-numbers">
                    <div>
                      <span className="block text-[10px] text-slate-400 font-clash">Bedelli</span>
                      <span className={item.bedelliOranPct > 0 ? "font-semibold text-amber-700 dark:text-amber-400" : "text-slate-400"}>
                        {item.bedelliOranPct > 0 ? formatPct(item.bedelliOranPct) : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 font-clash">Bedelsiz İK</span>
                      <span className={item.bedelsizIcKaynakOranPct > 0 ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-slate-400"}>
                        {item.bedelsizIcKaynakOranPct > 0 ? formatPct(item.bedelsizIcKaynakOranPct) : "—"}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] text-slate-400 font-clash">Bedelsiz Tem.</span>
                      <span className={item.bedelsizTemettuOranPct > 0 ? "font-semibold text-blue-700 dark:text-blue-400" : "text-slate-400"}>
                        {item.bedelsizTemettuOranPct > 0 ? formatPct(item.bedelsizTemettuOranPct) : "—"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800/70 text-[11px] font-numbers">
                    <span className="text-[10px] text-slate-400 font-clash">Yeni Sermaye</span>
                    <span className="font-medium text-[#0E1E38] dark:text-slate-200">{formatCompactTL(item.bolunmeSonrasiSermayeTL)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-[#0F1936] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 whitespace-nowrap">Tarih</th>
                    <th className="py-3 px-4 whitespace-nowrap">İşlem Türü</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Bedelli (%)</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Bedelsiz İK (%)</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Bedelsiz Temettü (%)</th>
                    {hasRhkColumn && (
                      <th className="py-3 px-4 text-right whitespace-nowrap">Rüçhan Kısıtlı (%)</th>
                    )}
                    <th className="py-3 px-4 text-right whitespace-nowrap">Yeni Sermaye</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {visibleCapital.map((item, idx) => (
                    <tr
                      key={`${item.tarih}-${item.tip}-${idx}`}
                      className={cn(
                        "transition-colors",
                        item.durum === "planlanan"
                          ? "bg-amber-50/50 dark:bg-amber-950/20"
                          : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      )}
                    >
                      <td className="py-3 px-4 font-semibold text-[#0E1E38] dark:text-white whitespace-nowrap">
                        {item.tarih}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-200 font-medium whitespace-nowrap">
                        {item.tip}
                      </td>
                      <td
                        className={cn(
                          "py-3 px-4 text-right whitespace-nowrap",
                          item.bedelliOranPct > 0
                            ? "font-semibold text-amber-700 dark:text-amber-400"
                            : "text-slate-400"
                        )}
                      >
                        {item.bedelliOranPct > 0 ? formatPct(item.bedelliOranPct) : "—"}
                      </td>
                      <td
                        className={cn(
                          "py-3 px-4 text-right whitespace-nowrap",
                          item.bedelsizIcKaynakOranPct > 0
                            ? "font-semibold text-emerald-700 dark:text-emerald-400"
                            : "text-slate-400"
                        )}
                      >
                        {item.bedelsizIcKaynakOranPct > 0
                          ? formatPct(item.bedelsizIcKaynakOranPct)
                          : "—"}
                      </td>
                      <td
                        className={cn(
                          "py-3 px-4 text-right whitespace-nowrap",
                          item.bedelsizTemettuOranPct > 0
                            ? "font-semibold text-blue-700 dark:text-blue-400"
                            : "text-slate-400"
                        )}
                      >
                        {item.bedelsizTemettuOranPct > 0
                          ? formatPct(item.bedelsizTemettuOranPct)
                          : "—"}
                      </td>
                      {hasRhkColumn && (
                        <td
                          className={cn(
                            "py-3 px-4 text-right whitespace-nowrap",
                            item.ruchhanKisitliOranPct > 0
                              ? "font-semibold text-indigo-700 dark:text-indigo-400"
                              : "text-slate-400"
                          )}
                        >
                          {item.ruchhanKisitliOranPct > 0
                            ? formatPct(item.ruchhanKisitliOranPct)
                            : "—"}
                        </td>
                      )}
                      <td className="py-3 px-4 text-right font-medium text-[#0E1E38] dark:text-slate-200 whitespace-nowrap">
                        {formatCompactTL(item.bolunmeSonrasiSermayeTL)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {item.durum === "planlanan" ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                            Planlanan
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-[#040989] dark:text-blue-300">
                            Tamamlandı
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredCapitalEvents.length > 10 && (
              <div className="p-3 border-t border-slate-100 dark:border-slate-800 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllCapital((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium text-[#0E1E38] dark:text-blue-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  {showAllCapital ? (
                    <>
                      <span>Daha Az Göster</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Tüm {filteredCapitalEvents.length} Sermaye Artırımını Göster</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="p-8 text-center text-xs text-slate-400">
            Seçili filtre için sermaye artırımı kaydı bulunmamaktadır.
          </div>
        )}
      </section>
    </div>
  );
}
