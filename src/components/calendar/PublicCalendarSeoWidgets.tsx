import React from "react";
import Link from "next/link";
import { Award, Calendar, Coins, Flame, HelpCircle, Sparkles, TrendingUp } from "lucide-react";
import StockLogo from "@/components/StockLogo";
import {
  formatEconomicCountryCode,
  getEconomicEventTimestamp,
  getEconomicImpactLevel,
  getIpoPhase,
  getItemAmount,
  getItemTimestamp,
  getItemYield,
  isDividendDateAnnounced,
  isEconomicEventReleased,
  normalizeSymbol,
} from "@/components/calendar/views/calendar-utils";

export interface CalendarFaqItem {
  question: string;
  answer: string;
}

/**
 * W1: /haberler/temettu — 3'lü Temettü Liderleri Vitrini
 */
export function DividendHighlightsWidget({ items }: { items: any[] }) {
  if (!items || items.length === 0) return null;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  const upcoming = [...items]
    .filter((i) => isDividendDateAnnounced(i) && getItemTimestamp(i, "dividends") >= todayStart)
    .sort((a, b) => getItemTimestamp(a, "dividends") - getItemTimestamp(b, "dividends"))
    .slice(0, 5);

  const topYield = [...items]
    .filter((i) => getItemYield(i) > 0)
    .sort((a, b) => getItemYield(b) - getItemYield(a))
    .slice(0, 10);

  const topAmount = [...items]
    .filter((i) => getItemAmount(i) > 0)
    .sort((a, b) => getItemAmount(b) - getItemAmount(a))
    .slice(0, 5);

  if (upcoming.length === 0 && topYield.length === 0 && topAmount.length === 0) return null;

  return (
    <section
      aria-label="2026 Temettü Liderleri ve Yaklaşan Ödemeler"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Yaklaşan En Yakın Ödemeler */}
        <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-[#0E1E38] dark:text-white">
                Yaklaşan En Yakın Ödemeler
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kesinleşmiş ödeme tarihine göre
              </p>
            </div>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
              Önümüzdeki günler için açıklanmış yeni ödeme tarihi bulunmuyor; tüm kararlar aşağıdaki takvimdedir.
            </p>
          ) : (
            <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {upcoming.map((item, idx) => {
                const sym = normalizeSymbol(item.symbol);
                return (
                  <li key={`${sym}-${idx}`} className="py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <StockLogo symbol={sym} className="w-6 h-6 shrink-0" />
                      <Link href={`/varlik/${sym}`} className="font-bold text-[#0E1E38] dark:text-white hover:text-blue-700 hover:underline">
                        {sym}
                      </Link>
                      <span className="text-[11px] text-slate-400 truncate">{item.paymentDate || item.dateRange}</span>
                    </div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap tabular-nums">
                      {item.netAmountFormatted || `${getItemAmount(item).toFixed(2)} TL`}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* 2. En Yüksek Temettü Verimi (%) */}
        <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-[#0E1E38] dark:text-white">
                2026 En Yüksek Temettü Verimli 10 Hisse (%)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Temettü verimine göre ilk 10 BIST şirketi
              </p>
            </div>
          </div>
          <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
            {topYield.map((item, idx) => {
              const sym = normalizeSymbol(item.symbol);
              return (
                <li key={`${sym}-y-${idx}`} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <StockLogo symbol={sym} className="w-6 h-6 shrink-0" />
                    <Link href={`/varlik/${sym}`} className="font-bold text-[#0E1E38] dark:text-white hover:text-emerald-700 hover:underline">
                      {sym}
                    </Link>
                    <span className="text-[11px] text-slate-400 truncate">{item.netAmountFormatted || ""}</span>
                  </div>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap tabular-nums">
                    %{getItemYield(item).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {/* 3. Hisse Başına En Yüksek Net Temettü (TL) */}
        <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <Coins className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-[#0E1E38] dark:text-white">
                En Yüksek Net Temettü (TL)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Hisse başına nakit ödeme liderleri
              </p>
            </div>
          </div>
          <ol className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
            {topAmount.map((item, idx) => {
              const sym = normalizeSymbol(item.symbol);
              return (
                <li key={`${sym}-a-${idx}`} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <StockLogo symbol={sym} className="w-6 h-6 shrink-0" />
                    <Link href={`/varlik/${sym}`} className="font-bold text-[#0E1E38] dark:text-white hover:text-amber-700 hover:underline">
                      {sym}
                    </Link>
                    <span className="text-[11px] text-slate-400 truncate">{item.paymentDate || ""}</span>
                  </div>
                  <span className="font-bold text-[#0E1E38] dark:text-white whitespace-nowrap tabular-nums">
                    {item.netAmountFormatted || `${getItemAmount(item).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL`}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/**
 * W3: /haberler/halka-arz — Canlı Halka Arz Durum Özeti Şeridi (Sayaçlar + Snippet Metni)
 */
export function IpoSummaryStripWidget({ items }: { items: any[] }) {
  if (!items || items.length === 0) return null;

  const activeList = items.filter((i) => getIpoPhase(i) === "active");
  const upcomingList = items.filter((i) => getIpoPhase(i) === "upcoming");
  const completedList = items.filter((i) => getIpoPhase(i) === "completed");
  const recentWithSym = completedList.filter((i) => normalizeSymbol(i.symbol) && normalizeSymbol(i.symbol) !== "-").slice(0, 6);

  return (
    <section
      aria-label="Halka Arz Canlı Durum Özeti"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 space-y-4"
    >
      <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 p-3 text-center">
            <p className="text-[11px] font-medium text-blue-700 dark:text-blue-300">Aktif Talep Toplama</p>
            <p className="text-xl sm:text-2xl font-bold text-[#0E1E38] dark:text-white tabular-nums mt-0.5">
              {activeList.length}
            </p>
          </div>
          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/60 p-3 text-center">
            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">SPK Onaylı / Yaklaşan</p>
            <p className="text-xl sm:text-2xl font-bold text-[#0E1E38] dark:text-white tabular-nums mt-0.5">
              {upcomingList.length}
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/60 p-3 text-center">
            <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">Tamamlanan Arz</p>
            <p className="text-xl sm:text-2xl font-bold text-[#0E1E38] dark:text-white tabular-nums mt-0.5">
              {completedList.length}
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-purple-600 inline mr-1.5 -mt-0.5" />
          {activeList.length > 0 ? (
            <>
              Şu anda aktif talep toplayan <strong>{activeList.length} halka arz</strong> bulunmaktadır:{" "}
              <strong>{activeList.slice(0, 3).map((x) => `${x.companyName} (${normalizeSymbol(x.symbol) || "Yeni"})`).join(", ")}</strong>.
            </>
          ) : upcomingList.length > 0 ? (
            <>
              SPK onaylı ve talep toplama tarihi yaklaşan <strong>{upcomingList.length} halka arz</strong> listelenmektedir:{" "}
              <strong>{upcomingList.slice(0, 3).map((x) => `${x.companyName} (${x.dateRange || "Yakında"})`).join(", ")}</strong>.
            </>
          ) : (
            <>
              Güncel halka arz takviminde toplam <strong>{items.length} şirket</strong> kayıtlı olup, yeni SPK bülteni ve talep toplama tarihleri yayınlandığında takvim otomatik güncellenir.
            </>
          )}
        </p>

        {recentWithSym.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
            <span className="text-[11px] font-semibold text-slate-500">Son Halka Arzların Bilançoları:</span>
            {recentWithSym.map((item) => {
              const sym = normalizeSymbol(item.symbol);
              return (
                <Link
                  key={sym}
                  href={`/varlik/${sym}/bilanco`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-200 font-semibold hover:bg-purple-700 hover:text-white transition-colors"
                >
                  <span>{sym}</span>
                  <span className="text-[10px] opacity-75">Bilanço →</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * W5: /haberler/ekonomi — Bu Haftanın Kritik (3/3) Verileri Şeridi
 */
export function EconomicHighImpactStripWidget({ items }: { items: any[] }) {
  if (!items || items.length === 0) return null;

  const highImpact = items
    .filter((i) => getEconomicImpactLevel(i.impact) >= 3)
    .sort((a, b) => {
      // Önce açıklanmamış yaklaşanlar, sonra en güncel açıklananlar
      const aRel = isEconomicEventReleased(a) ? 1 : 0;
      const bRel = isEconomicEventReleased(b) ? 1 : 0;
      if (aRel !== bRel) return aRel - bRel;
      return getEconomicEventTimestamp(a) - getEconomicEventTimestamp(b);
    })
    .slice(0, 6);

  if (highImpact.length === 0) return null;

  return (
    <section
      aria-label="Haftanın Kritik 3/3 Ekonomik Verileri"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          <h2 className="text-xs sm:text-sm font-bold text-[#0E1E38] dark:text-white">
            Öne Çıkan Yüksek Önemli (3/3) Makro Veriler
          </h2>
        </div>
        <span className="text-[11px] text-slate-500">TCMB, TÜFE, FED ve kritik küresel veriler</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {highImpact.map((item, idx) => {
          const code = formatEconomicCountryCode(item.country, item.currency);
          const released = isEconomicEventReleased(item);
          return (
            <div
              key={item.id || `${item.event}-${idx}`}
              className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 shadow-2xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-md font-bold bg-[#0E1E38] text-white">
                  {code}
                </span>
                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.dateFormatted || "—"} {item.time || ""}
                </span>
              </div>
              <p className="text-xs font-bold text-[#0E1E38] dark:text-white line-clamp-2 leading-snug">
                {item.event}
              </p>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                <span className="text-slate-500">Beklenti: <strong className="text-slate-700 dark:text-slate-200">{item.forecast || "—"}</strong></span>
                <span className={released ? "text-emerald-700 dark:text-emerald-300 font-bold" : "text-amber-600 dark:text-amber-400 font-semibold"}>
                  {released ? `Açıklanan: ${item.actual}` : "Bekleniyor"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/**
 * W2 / W4 / W6: Dinamik Takvim SSS Bölümü (JSON-LD FAQPage ile birebir uyumlu)
 */
export function buildCategorySeoFaq(
  category: "ekonomi" | "temettu" | "halka-arz",
  items: any[]
): CalendarFaqItem[] {
  if (category === "temettu") {
    const topYield = [...items].filter((i) => getItemYield(i) > 0).sort((a, b) => getItemYield(b) - getItemYield(a))[0];
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const nextDivs = [...items]
      .filter((i) => isDividendDateAnnounced(i) && getItemTimestamp(i, "dividends") >= todayStart)
      .sort((a, b) => getItemTimestamp(a, "dividends") - getItemTimestamp(b, "dividends"))
      .slice(0, 3);

    return [
      {
        question: "2026 temettü takviminde en yüksek temettü verimine sahip hisse hangisi?",
        answer: topYield
          ? `Güncel BIST temettü takvimine göre en yüksek verim oranlarından biri %${getItemYield(topYield).toLocaleString("tr-TR", { maximumFractionDigits: 2 })} ile ${topYield.companyName || normalizeSymbol(topYield.symbol)} (${normalizeSymbol(topYield.symbol)}) hissesinde kaydedilmiştir.`
          : "Borsa İstanbul şirketlerinin güncel temettü verimleri, açıklanan net nakit temettü tutarının güncel hisse fiyatına oranlanmasıyla FinAI temettü takviminde canlı takip edilir.",
      },
      {
        question: "Yaklaşan en yakın BIST temettü ödemeleri hangileri?",
        answer:
          nextDivs.length > 0
            ? `Önümüzdeki dönemde kesinleşmiş en yakın temettü ödemeleri: ${nextDivs.map((d) => `${normalizeSymbol(d.symbol)} (${d.paymentDate || d.dateRange}${d.netAmountFormatted ? `, ${d.netAmountFormatted}` : ""})`).join(", ")}.`
            : "Yeni genel kurul ve yönetim kurulu temettü tarihleri KAP'ta duyurulduğu anda FinAI temettü takvimine otomatik yansır.",
      },
      {
        question: "Temettü almak için hisse en geç ne zaman portföyde olmalı?",
        answer:
          "Borsa İstanbul kurallarına göre temettü hakkı kazanmak için hisse senedinin temettü hak kullanım (ödeme) tarihinden bir iş günü önce seans kapanışında portföyde bulunması gerekir; nakit ödeme T+2 iş gününde hesaba geçer.",
      },
    ];
  }

  if (category === "halka-arz") {
    const active = items.filter((i) => getIpoPhase(i) === "active");
    const upcoming = items.filter((i) => getIpoPhase(i) === "upcoming");
    return [
      {
        question: "Bu hafta hangi şirketler halka arz oluyor?",
        answer:
          active.length > 0
            ? `Şu anda aktif talep toplayan şirketler: ${active.slice(0, 4).map((x) => `${x.companyName} (${x.dateRange || "Aktif"})`).join(", ")}.`
            : upcoming.length > 0
            ? `Aktif talep toplama bulunmamakta; SPK onaylı yaklaşan halka arzlar: ${upcoming.slice(0, 4).map((x) => `${x.companyName} (${x.dateRange || "Yakında"})`).join(", ")}.`
            : "Bu hafta aktif talep toplayan yeni halka arz bulunmamaktadır; SPK haftalık bülteni yayınlandığında onaylı şirketler takvimde otomatik listelenir.",
      },
      {
        question: "Halka arz takvimindeki taslak ve SPK onaylı farkı nedir?",
        answer:
          "Taslak aşamasındaki şirketler SPK'ya izahname başvurusu yapmış ancak henüz onay almamış şirketlerdir. SPK onayı sonrası kesin talep toplama tarihleri ve halka arz fiyatı netleşir.",
      },
      {
        question: "Yeni halka arz olan şirketlerin bilançolarına nereden bakılır?",
        answer:
          "Borsa İstanbul'da işlem görmeye başlayan yeni halka arz şirketlerinin tüm resmi bilanço, gelir tablosu ve nakit akış kalemleri FinAI hisse ve bilanço sayfalarında otomatik olarak yayınlanır.",
      },
    ];
  }

  // ekonomi
  const highTr = items.filter(
    (i) =>
      getEconomicImpactLevel(i.impact) >= 3 &&
      formatEconomicCountryCode(i.country, i.currency) === "TR"
  );
  const highUs = items.filter(
    (i) =>
      getEconomicImpactLevel(i.impact) >= 3 &&
      formatEconomicCountryCode(i.country, i.currency) === "ABD"
  );

  return [
    {
      question: "Bu hafta açıklanacak en kritik Türkiye (TR) ekonomik verileri neler?",
      answer:
        highTr.length > 0
          ? `Türkiye tarafında öne çıkan yüksek önemli (3/3) veriler: ${highTr.slice(0, 3).map((x) => `${x.event} (${x.dateFormatted || ""})`).join(", ")}.`
          : "Türkiye ekonomisinde TCMB faiz kararı, TÜFE enflasyon, sanayi üretimi ve büyüme (GSYH) verileri FinAI ekonomik takviminde canlı takip edilir.",
    },
    {
      question: "ABD ve küresel piyasalarda hangi yüksek etkili veriler takip edilmeli?",
      answer:
        highUs.length > 0
          ? `ABD tarafında piyasaları en çok etkileyen 3/3 veriler: ${highUs.slice(0, 3).map((x) => `${x.event} (${x.dateFormatted || ""})`).join(", ")}.`
          : "FED faiz kararları, ABD TÜFE enflasyonu ve Tarım Dışı İstihdam (NFP) verileri küresel piyasalar ve BIST yönü açısından en kritik göstergelerdir.",
    },
    {
      question: "Ekonomik takvimdeki 3/3 yüksek önem derecesi ne anlama gelir?",
      answer:
        "3/3 önem derecesi, açıklanan rakamın piyasa beklentisinden sapması durumunda döviz kurları, tahvil faizleri, altın ve Borsa İstanbul üzerinde anlık yüksek oynaklık yaratabilecek kritik makro verileri ifade eder.",
    },
  ];
}

export function CalendarFaqSection({
  title,
  items,
}: {
  title: string;
  items: CalendarFaqItem[];
}) {
  if (!items || items.length === 0) return null;
  return (
    <section
      aria-label={title}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8"
    >
      <div className="bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
        <h2 className="text-sm sm:text-base font-bold text-[#0E1E38] dark:text-white flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>{title}</span>
        </h2>
        <dl className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-slate-50/80 dark:bg-slate-900/50 border border-slate-200/70 dark:border-slate-800 p-4 space-y-1.5"
            >
              <dt className="text-xs font-semibold text-[#0E1E38] dark:text-white leading-snug">
                {item.question}
              </dt>
              <dd className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
