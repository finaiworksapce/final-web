"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  Lock, 
  ArrowRight, 
  Play, 
  BookOpen,
  Check,
  Clock
} from "lucide-react";
import { UNIT_1_CONFIG, getLessonContent, getAcademyTopicById } from "@/data/academy/unit-1";
import { CashFlowSimulator } from "@/components/academy/CashFlowSimulator";
import { ExpenseNegotiator } from "@/components/academy/ExpenseNegotiator";
import { BudgetRuleBalancer } from "@/components/academy/BudgetRuleBalancer";
import { DebtXRayTable } from "@/components/academy/DebtXRayTable";
import { EmergencyFundStudio } from "@/components/academy/EmergencyFundStudio";
import { InflationRealityStudio } from "@/components/academy/InflationRealityStudio";
import {
  ACADEMY_PROFILE_UPDATED_EVENT,
  getAcademyProgressSnapshot,
  getFirstIncompletePrerequisite,
  getFocusWidgetState,
  hydrateAcademyStateFromCloud,
  isAcademyTopicUnlocked,
} from "@/data/academy/academy-sync";
import { useUser } from "@/components/providers/UserProvider";
import { PageTour, type PageTourStep } from "@/components/tour/PageTour";

const AKADEMI_TOUR_STEPS: PageTourStep[] = [
  {
    element: "#finai-akademi-focus",
    title: "Bu Haftanın Odağı",
    description:
      "Kaldığın yerden devam edebileceğin aktif eğitim modülünü burada görürsün. Tek tıkla dersi açıp interaktif simülatöre geçebilirsin.",
    placement: "bottom",
  },
  {
    element: "#finai-akademi-roadmap",
    title: "12 Haftalık Eğitim Müfredatı",
    description:
      "Nakit akışından bütçe yönetimine ve şirket bilançosu okumaya kadar tüm haftalık modülleri ve tamamlanma yüzdelerini bu listeden takip edebilirsin.",
    placement: "left",
  },
];

function AkademiContent({ initialTopicId }: { initialTopicId?: string }) {
  const router = useRouter();
  
  // Kullanıcı adı ve bağlam bilgisi
  const userCtx = useUser();
  const userName = userCtx?.userName || null;

  // SSR'da hemen ders metnini bas (Suspense spinner olmadan anında boyama)
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(initialTopicId || null);

  useEffect(() => {
    if (typeof window !== "undefined" && !initialTopicId) {
      const qsTopic = new URLSearchParams(window.location.search).get("ders");
      if (qsTopic) {
        const matched = getAcademyTopicById(qsTopic);
        if (matched) {
          setSelectedTopicId(matched.id);
        }
      }
    }
  }, [initialTopicId]);

  const lessonContent = useMemo(() => {
    return getLessonContent(selectedTopicId || "1-1", userName);
  }, [selectedTopicId, userName]);
  
  // Uygulama ekranı açık mı durumu
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [completedTopics, setCompletedTopics] = useState<Record<string, boolean>>({});
  const [topicProgress, setTopicProgress] = useState<Record<string, number>>({});
  const [hasCheckedLocal, setHasCheckedLocal] = useState(false);
  const [isCloudChecking, setIsCloudChecking] = useState(false);

  useEffect(() => {
    let active = true;
    const syncSnapshot = () => {
      try {
        if (typeof window !== "undefined") {
          const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || {};
          const snapshot = getAcademyProgressSnapshot(userCtx?.user?.id, userMeta);
          setCompletedTopics(snapshot.completedTopics);
          setTopicProgress(snapshot.topicProgress);
        }
      } catch {}
    };

    syncSnapshot();
    setHasCheckedLocal(true);

    if (userCtx?.user?.id) {
      const userMeta = userCtx?.user?.user_metadata || userCtx?.userMetadata || {};
      setIsCloudChecking(true);
      hydrateAcademyStateFromCloud(userCtx.user.id, userMeta)
        .then((didHydrate) => {
          if (active && didHydrate) {
            syncSnapshot();
          }
        })
        .finally(() => {
          if (active) setIsCloudChecking(false);
        });
    } else {
      setIsCloudChecking(false);
    }

    if (typeof window !== "undefined") {
      window.addEventListener(ACADEMY_PROFILE_UPDATED_EVENT, syncSnapshot);
      window.addEventListener("storage", syncSnapshot);
      return () => {
        active = false;
        window.removeEventListener(ACADEMY_PROFILE_UPDATED_EVENT, syncSnapshot);
        window.removeEventListener("storage", syncSnapshot);
      };
    }
    return () => {
      active = false;
    };
  }, [userCtx?.user?.id, userCtx?.user?.user_metadata, userCtx?.userMetadata, selectedTopicId, isSimulatorOpen]);

  const isSelectedTopicUnlocked = useMemo(() => {
    if (!selectedTopicId) return true;
    return isAcademyTopicUnlocked(selectedTopicId, completedTopics, topicProgress);
  }, [selectedTopicId, completedTopics, topicProgress]);

  const missingPrerequisite = useMemo(() => {
    if (!selectedTopicId || isSelectedTopicUnlocked) return null;
    return getFirstIncompletePrerequisite(selectedTopicId, completedTopics, topicProgress);
  }, [selectedTopicId, isSelectedTopicUnlocked, completedTopics, topicProgress]);

  const selectedTopicMeta = useMemo(
    () => (selectedTopicId ? getAcademyTopicById(selectedTopicId) : null),
    [selectedTopicId]
  );

  const isWaitingForLockCheck =
    Boolean(selectedTopicId) &&
    !isSelectedTopicUnlocked &&
    (!hasCheckedLocal || userCtx?.authState === "INITIALIZING" || isCloudChecking);

  const focusWidget = useMemo(
    () => getFocusWidgetState(completedTopics),
    [completedTopics]
  );

  const focusTargetTopic = useMemo(
    () => getAcademyTopicById(focusWidget.targetTopicId),
    [focusWidget.targetTopicId]
  );

  useEffect(() => {
    if (initialTopicId) {
      setSelectedTopicId(initialTopicId);
      setIsSimulatorOpen(false);
    }
  }, [initialTopicId]);

  const handleBackToOverview = () => {
    setSelectedTopicId(null);
    setIsSimulatorOpen(false);
    router.push("/akademi", { scroll: true });
  };

  return (
    <div className="min-h-screen font-clash w-full bg-white text-[#0E1E38] selection:bg-blue-100 selection:text-[#0E1E38]">
      
      {/* =========================================================================
          DURUM 1: AKADEMİ MERKEZİ & YOL HARİTASI
          ========================================================================= */}
      {selectedTopicId === null ? (
        <div className="min-h-screen flex flex-col lg:flex-row w-full">
          
          {/* SOL KOLON: %70 BEYAZ ZEMİN */}
          <section className="w-full lg:w-[70%] bg-white flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 2xl:p-20">
            <div className="w-full space-y-8 xl:space-y-10">

              {/* Başlık */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-normal text-[#0E1E38] tracking-tight clash-title">
                  FinAi Akademi
                </h1>
                <PageTour pageKey="akademi" steps={AKADEMI_TOUR_STEPS} />
              </div>

              {/* AÇIKLAMA METNİ */}
              <div className="w-full max-w-6xl">
                <p className="text-base sm:text-lg lg:text-xl text-slate-700 leading-relaxed font-normal">
                  Finansal piyasaları öğrenmek isteyen çoğu insan, ezberletilen teorik formüller ve sonu gelmeyen teknik terimler yüzünden başlangıçta pes eder. Biz FinAi Akademi&apos;de önce <strong>1. Ünite</strong> ile kendi nakit akışınızı, tasarruf ve bütçe sisteminizi sağlamlaştırıyor; ardından ilerleyen ünitelerde doğrudan şirket bilançosu ve piyasa okuma mantığına geçiyoruz.
                </p>
              </div>

              {/* BU HAFTANIN ODAK WIDGET'I */}
              <div id="finai-akademi-focus" className="w-full p-5 sm:p-6 xl:p-8 bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl shadow-[#0E1E38]/20 border border-white/10 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none z-0" />
                <div className="space-y-2 flex-1 pr-0 md:pr-4 relative z-10">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#004BFA]/25 border border-[#5B80FF]/40 text-[11px] font-semibold uppercase tracking-wider text-[#78B8F5]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5B80FF] animate-pulse" />
                    <span>{focusWidget.allActiveCompleted ? "Ünite İlerlemesi" : "Bu Haftanın Odağı"}</span>
                  </div>
                  <h2 className="text-lg sm:text-xl lg:text-2xl font-medium text-white clash-title tracking-tight">
                    {focusWidget.title}
                  </h2>
                  <p className="text-xs sm:text-sm lg:text-base text-white/75 leading-relaxed font-normal">
                    {focusWidget.description}
                  </p>
                </div>

                <Link
                  href={focusTargetTopic?.slug ? `/akademi/${focusTargetTopic.slug}` : "/akademi"}
                  className="relative z-10 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 xl:px-6 xl:py-3.5 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold transition-all duration-200 shadow-md hover:shadow-lg shrink-0 cursor-pointer group"
                >
                  <span>{focusWidget.buttonLabel}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>

              {/* BİZ NEYİ FARKLI YAPIYORUZ? */}
              <div className="w-full pt-6 border-t border-slate-200 space-y-6">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-normal text-[#0E1E38] clash-title tracking-tight">
                    Biz Neyi Farklı Yapıyoruz?
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 xl:gap-8 w-full">
                  
                  {/* Kart 01 */}
                  <div className="group p-6 xl:p-8 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-[#004BFA]/60 hover:shadow-lg transition-all duration-300 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#004BFA] text-sm font-bold flex items-center justify-center shrink-0">
                          01
                        </span>
                        <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-400 group-hover:text-[#004BFA] transition-colors whitespace-nowrap">
                          Pratik Mantık
                        </span>
                      </div>
                      <h3 className="text-lg xl:text-xl font-semibold text-[#0E1E38] tracking-tight">
                        Teori Yerine Pratik Mantık
                      </h3>
                      <p className="text-sm xl:text-base text-slate-600 leading-relaxed font-normal">
                        Kitaplardaki finansal terimleri ezberletmek yerine, önce kendi bütçenize ve nakit akışınıza, ardından şirketlerin kasasına nasıl yansıdığını gösteriyoruz.
                      </p>
                    </div>
                  </div>

                  {/* Kart 02 */}
                  <div className="group p-6 xl:p-8 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-[#004BFA]/60 hover:shadow-lg transition-all duration-300 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#004BFA] text-sm font-bold flex items-center justify-center shrink-0">
                          02
                        </span>
                        <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-400 group-hover:text-[#004BFA] transition-colors whitespace-nowrap">
                          Karar Refleksi
                        </span>
                      </div>
                      <h3 className="text-lg xl:text-xl font-semibold text-[#0E1E38] tracking-tight">
                        Ezber Sınavı Yok, Karar Var
                      </h3>
                      <p className="text-sm xl:text-base text-slate-600 leading-relaxed font-normal">
                        Bölüm sonlarında klasik test soruları çözdürmüyoruz. Anlatım bittiğinde kendi gerçek sayılarınızla karar masasına oturup sonuçları canlı olarak görüyorsunuz.
                      </p>
                    </div>
                  </div>

                  {/* Kart 03 */}
                  <div className="group p-6 xl:p-8 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-[#004BFA]/60 hover:shadow-lg transition-all duration-300 flex flex-col justify-between space-y-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#004BFA] text-sm font-bold flex items-center justify-center shrink-0">
                          03
                        </span>
                        <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-400 group-hover:text-[#004BFA] transition-colors whitespace-nowrap">
                          Bütüncül Sistem
                        </span>
                      </div>
                      <h3 className="text-lg xl:text-xl font-semibold text-[#0E1E38] tracking-tight">
                        Birbirine Bağlanan Sistem
                      </h3>
                      <p className="text-sm xl:text-base text-slate-600 leading-relaxed font-normal">
                        Burada öğrendiğiniz hiçbir konu havada kalmaz. 1. Ünitede kurduğunuz nakit akışı ve bütçe sistemi, sonraki ünitelerde bilanço okuma ve hisse seçimine doğrudan zemin olur.
                      </p>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          </section>

          {/* SAĞ KOLON: %30 DERİN LACİVERT VİTRİN & 12 HAFTALIK İLERLEME */}
          <aside
            id="finai-akademi-roadmap"
            aria-label="1. Ünite Konu Başlıkları"
            className="w-full lg:w-[30%] bg-gradient-to-b from-[#02041A] via-[#040989] to-[#02041A] text-white p-6 sm:p-8 lg:p-10 xl:p-12 flex flex-col justify-between relative overflow-hidden border-t lg:border-t-0 lg:border-l border-white/10"
          >
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent pointer-events-none z-0" />
            <div className="absolute -top-32 -right-32 w-[450px] h-[450px] bg-[#004BFA]/20 rounded-full blur-[140px] pointer-events-none" />
            <div className="absolute -bottom-32 -left-32 w-[350px] h-[350px] bg-[#78B8F5]/10 rounded-full blur-[140px] pointer-events-none" />

            <div className="relative z-10 space-y-6">
              
              {/* Üst: Konu Başlıkları */}
              <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
                <span className="w-2.5 h-2.5 rounded-full bg-[#004BFA] animate-pulse" />
                <span className="text-lg font-bold tracking-tight text-white clash-title">
                  Konu Başlıkları
                </span>
              </div>

              {/* Ünite Bilgisi */}
              <div className="space-y-1">
                <span className="text-xs font-semibold text-white/50 uppercase tracking-wider block">
                  1. Ünite · Sermaye İnşası
                </span>
                <h2 className="text-base sm:text-lg font-normal text-white clash-title leading-snug">
                  {UNIT_1_CONFIG.title}
                </h2>
              </div>

              {/* 12 HAFTALIK TÜM KONULAR */}
              <nav aria-label="12 haftalık müfredat" className="space-y-2 pt-2">
                {UNIT_1_CONFIG.topics.map((topic) => {
                  const isPublished = topic.status === "active";
                  const isUnlocked = isAcademyTopicUnlocked(
                    topic.id,
                    completedTopics,
                    topicProgress
                  );
                  const isCompleted =
                    isUnlocked &&
                    isPublished &&
                    (completedTopics[topic.id] === true || topicProgress[topic.id] === 100);
                  const progress = isUnlocked && isPublished ? topicProgress[topic.id] || 0 : 0;
                  const prereq = !isUnlocked
                    ? getFirstIncompletePrerequisite(topic.id, completedTopics, topicProgress)
                    : null;

                  const itemClassName = `min-h-[46px] p-2.5 sm:p-3 rounded-xl border transition-all text-xs flex items-center justify-between gap-3 ${
                    isCompleted
                      ? "bg-emerald-950/20 border-emerald-500/40 text-white cursor-pointer hover:bg-emerald-950/30 hover:border-emerald-500/60 shadow-xs"
                      : isUnlocked
                      ? "bg-[#004BFA]/25 border-[#004BFA]/70 text-white cursor-pointer hover:bg-[#004BFA]/35 hover:border-[#004BFA]"
                      : "bg-white/[0.02] border-white/5 text-white/40 cursor-not-allowed"
                  }`;

                  const innerContent = (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="shrink-0">
                          {isCompleted ? (
                            <div className="w-4 h-4 rounded-full bg-emerald-500/90 flex items-center justify-center text-white shadow-xs">
                              <Check className="w-2.5 h-2.5 stroke-[3] text-white" />
                            </div>
                          ) : isUnlocked ? (
                            <div className="w-4 h-4 rounded-full bg-[#004BFA] flex items-center justify-center text-white">
                              {isPublished ? (
                                <Play className="w-2 h-2 fill-white text-white ml-0.5" />
                              ) : (
                                <Clock className="w-2.5 h-2.5 text-white" />
                              )}
                            </div>
                          ) : (
                            <div className="w-4 h-4 rounded-full bg-white/10 flex items-center justify-center text-white/40">
                              <Lock className="w-2.5 h-2.5" />
                            </div>
                          )}
                        </div>

                        <span className={`font-semibold truncate text-xs sm:text-sm ${isUnlocked ? "text-white" : "text-white/55"}`}>
                          {topic.shortTitle}
                        </span>
                      </div>

                      {isUnlocked && isPublished && (isCompleted || progress > 0) ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-semibold text-emerald-400 hidden min-[420px]:inline">
                            {isCompleted ? "Tamamlandı" : "Devam Et"}
                          </span>
                          <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
                            <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                              <defs>
                                <linearGradient id={`circleGrad-${topic.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                  <stop offset="0%" stopColor="#004BFA" />
                                  <stop offset="50%" stopColor="#5B80FF" />
                                  <stop offset="100%" stopColor="#10B981" />
                                </linearGradient>
                              </defs>
                              <circle
                                cx="18"
                                cy="18"
                                r="13"
                                fill="none"
                                stroke="rgba(255, 255, 255, 0.12)"
                                strokeWidth="3.5"
                              />
                              <circle
                                cx="18"
                                cy="18"
                                r="13"
                                fill="none"
                                stroke={isCompleted ? "#10B981" : `url(#circleGrad-${topic.id})`}
                                strokeWidth="3.5"
                                strokeDasharray={81.68}
                                strokeDashoffset={isCompleted ? 0 : 81.68 - (81.68 * progress) / 100}
                                strokeLinecap="round"
                              />
                            </svg>
                            {progress > 0 && progress < 100 && (
                              <span className="absolute text-[8px] font-sans font-bold text-white tracking-tight">
                                %{progress}
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className={`text-[10px] shrink-0 font-medium whitespace-nowrap ${isUnlocked ? "text-[#78B8F5] font-semibold" : "text-white/35"}`}>
                          {isUnlocked
                            ? isPublished
                              ? "Derse Başla"
                              : "Çok yakında"
                            : prereq
                            ? `Önce ${prereq.weekNumber}. Hafta`
                            : topic.readTime}
                        </span>
                      )}
                    </>
                  );

                  if (isUnlocked) {
                    return (
                      <Link
                        key={topic.id}
                        href={`/akademi/${topic.slug}`}
                        className={itemClassName}
                      >
                        {innerContent}
                      </Link>
                    );
                  }

                  return (
                    <div
                      key={topic.id}
                      aria-disabled="true"
                      title={
                        prereq
                          ? `Bu dersi açmak için önce ${prereq.weekNumber}. Haftayı %100 tamamlamalısın.`
                          : "Önceki dersleri tamamladığında açılır."
                      }
                      className={itemClassName}
                    >
                      {innerContent}
                    </div>
                  );
                })}
              </nav>

            </div>

            {/* Sağ Kolon Alt Bilgi */}
            <div className="relative z-10 pt-5 mt-5 border-t border-white/10">
              <p className="text-[11px] text-white/55 leading-relaxed">
                Her ders, önceki haftalar %100 tamamlandığında açılır ve verilerin sonraki haftalara otomatik aktarılır.
              </p>
            </div>

          </aside>

        </div>
      ) : (
        /* =========================================================================
            DURUM 2: KONU VE UYGULAMA ALANI
            ========================================================================= */
        <div className={`min-h-screen w-full bg-white flex flex-col justify-between ${isSimulatorOpen ? 'p-4 sm:p-6 lg:p-8' : 'p-5 sm:p-10 lg:p-12 xl:p-16'}`}>
          
          <div className={`w-full ${isSimulatorOpen ? 'flex-1 flex flex-col space-y-6' : 'space-y-8'}`}>
            
            {/* Üst Navigasyon Çubuğu */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 w-full">
              <Link
                href="/akademi"
                onClick={(e) => {
                  if (!initialTopicId) {
                    e.preventDefault();
                    handleBackToOverview();
                  }
                }}
                className="min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#0E1E38] uppercase tracking-wider transition-colors group cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform shrink-0" />
                <span>Akademi Haritasına Dön</span>
              </Link>

              {isSimulatorOpen && isSelectedTopicUnlocked && (
                <button
                  type="button"
                  onClick={() => setIsSimulatorOpen(false)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-[#004BFA] hover:underline cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Ders Anlatımını Yeniden Oku</span>
                </button>
              )}
            </div>

            {/* SIRALI DERS KİLİDİ KORUMASI (Doğrudan URL veya ?ders= ile kilitli haftaya giriş engeli) */}
            {isWaitingForLockCheck ? (
              <div className="w-full max-w-2xl mx-auto my-12 p-8 rounded-2xl border border-slate-200 bg-slate-50/70 text-center space-y-2">
                <p className="text-sm font-medium text-slate-600">
                  Ders ilerlemen kontrol ediliyor...
                </p>
              </div>
            ) : !isSelectedTopicUnlocked ? (
              <div className="w-full max-w-2xl mx-auto my-8 sm:my-12 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-5 text-center">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#004BFA] flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#004BFA] block">
                    {selectedTopicMeta ? `${selectedTopicMeta.weekNumber}. Hafta Kilitli` : "Ders Kilitli"}
                  </span>
                  <h1 className="text-xl sm:text-2xl font-semibold text-[#0E1E38] clash-title">
                    {selectedTopicMeta?.shortTitle || lessonContent.title}
                  </h1>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
                    {missingPrerequisite
                      ? `FinAi Akademi'de her ders bir önceki haftanın gerçek verileri üzerine kurulur. Bu dersi açabilmek için önce ${missingPrerequisite.weekNumber}. Hafta (${missingPrerequisite.shortTitle}) dersini %100 tamamlaman gerekiyor.`
                      : "Bu ders henüz yayına açılmadı."}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
                  {missingPrerequisite && (
                    <Link
                      href={`/akademi/${missingPrerequisite.slug}`}
                      className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
                    >
                      <span>{missingPrerequisite.weekNumber}. Haftaya Git</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </Link>
                  )}
                  <Link
                    href="/akademi"
                    onClick={(e) => {
                      if (!initialTopicId) {
                        e.preventDefault();
                        handleBackToOverview();
                      }
                    }}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Akademi Haritasına Dön</span>
                  </Link>
                </div>
              </div>
            ) : selectedTopicMeta && selectedTopicMeta.status !== "active" ? (
              /* HENÜZ HAZIRLANAN HAFTALAR (6–12. Hafta): "Çok yakında..." EKRANI */
              <div className="w-full max-w-2xl mx-auto my-8 sm:my-12 p-6 sm:p-10 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-[#004BFA] flex items-center justify-center mx-auto">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="space-y-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-[#004BFA]">
                    {selectedTopicMeta.weekNumber}. Hafta · Çok Yakında
                  </span>
                  <h1 className="text-xl sm:text-3xl font-semibold text-[#0E1E38] clash-title tracking-tight">
                    {selectedTopicMeta.title}
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto">
                    Çok yakında... Bu haftanın ders anlatımı ve kendi verilerinle çalışan etkileşimli
                    karar masası şu an hazırlanıyor. Yayına alındığında önceki haftalardaki verilerin
                    buraya otomatik olarak aktarılacak.
                  </p>
                  {selectedTopicMeta.description && (
                    <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto pt-1">
                      <strong>Bu derste seni ne bekliyor?</strong> {selectedTopicMeta.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
                  <Link
                    href="/akademi"
                    onClick={(e) => {
                      if (!initialTopicId) {
                        e.preventDefault();
                        handleBackToOverview();
                      }
                    }}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm font-semibold shadow-md transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                    <span>Akademi Haritasına Dön</span>
                  </Link>
                </div>
              </div>
            ) : !isSimulatorOpen ? (
              <article className="w-full space-y-10 py-2">
                
                {/* Tek ve Görünür H1 Başlık */}
                <div className="border-b border-slate-200 pb-6 w-full space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#004BFA]">
                    {lessonContent.readTime}
                  </span>
                  <h1 className="text-2xl sm:text-4xl lg:text-5xl font-normal text-[#0E1E38] tracking-tight clash-title">
                    {lessonContent.title}
                  </h1>
                </div>

                {/* İÇERİK ANLATIMI */}
                {lessonContent.blocks && lessonContent.blocks.length > 0 ? (
                  <div className="space-y-12 w-full">
                    {lessonContent.blocks.map((block, bIdx) => (
                      <div key={block.id} className="space-y-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#004BFA] text-xs font-bold flex items-center justify-center border border-blue-100/80 shrink-0">
                            {String(bIdx + 1).padStart(2, '0')}
                          </span>
                          <h2 className="text-xl sm:text-2xl font-semibold text-[#0E1E38] clash-title tracking-tight">
                            {block.title}
                          </h2>
                        </div>
                        <div className="space-y-3.5 pl-4 sm:pl-5 border-l-2 border-slate-200">
                          {block.paragraphs.map((p, pIdx) => (
                            <p key={pIdx} className="text-sm sm:text-base lg:text-lg text-slate-700 leading-relaxed font-normal">
                              {p}
                            </p>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-6 sm:space-y-8 w-full max-w-5xl text-slate-700 font-normal leading-relaxed text-base sm:text-lg lg:text-xl">
                    {lessonContent.paragraphs
                      ?.slice(0, lessonContent.highlightInsertAfterIndex ?? 3)
                      .map((p, pIdx) => (
                        <p key={pIdx}>{p}</p>
                      ))}

                    {/* İki Kritik Soru */}
                    {lessonContent.bulletQuestions && lessonContent.bulletQuestions.length > 0 && (
                      <div className="space-y-4 my-6 pl-3 sm:pl-4 border-l-2 border-[#004BFA]/30 py-1">
                        {lessonContent.bulletQuestions.map((q, qIdx) => (
                          <div key={qIdx} className="flex items-start gap-3">
                            <span className="w-2 h-2 rounded-full bg-[#004BFA] mt-2 sm:mt-2.5 shrink-0" />
                            <p className="text-base sm:text-lg lg:text-xl font-medium text-[#0E1E38] italic">
                              {q}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Vurgu Maddeleri */}
                    {lessonContent.highlightBullets && lessonContent.highlightBullets.length > 0 && (
                      <div className="space-y-4 my-6 pl-3 sm:pl-4 border-l-2 border-[#004BFA]/30 py-1">
                        {lessonContent.highlightBullets.map((b, bIdx) => (
                          <div key={bIdx} className="flex items-start gap-3">
                            <span className="w-2 h-2 rounded-full bg-[#004BFA] mt-2.5 shrink-0" />
                            <p className="text-base sm:text-lg lg:text-xl text-slate-700 leading-relaxed">
                              <strong className="font-semibold text-[#0E1E38]">{b.prefix}</strong>{' '}
                              {b.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {lessonContent.paragraphs
                      ?.slice(lessonContent.highlightInsertAfterIndex ?? 3)
                      .map((p, pIdx) => (
                        <p key={pIdx + (lessonContent.highlightInsertAfterIndex ?? 3)}>{p}</p>
                      ))}
                  </div>
                )}

                {/* UYGULAMAYA GEÇİŞ BUTONU */}
                <div className="pt-8 border-t border-slate-200 w-full flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsSimulatorOpen(true)}
                    className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-sm sm:text-base font-semibold transition-all duration-200 shadow-md hover:shadow-lg cursor-pointer group"
                  >
                    <span>{lessonContent.actionButtonText}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform shrink-0" />
                  </button>
                </div>

              </article>
            ) : (
              /* FAZ 2: SAF UYGULAMA MASASI */
              <div className="flex-1 flex flex-col space-y-6 animate-in fade-in duration-300 w-full">
                {selectedTopicId === "1-6" ? (
                  <InflationRealityStudio />
                ) : selectedTopicId === "1-5" ? (
                  <EmergencyFundStudio />
                ) : selectedTopicId === "1-4" ? (
                  <DebtXRayTable />
                ) : selectedTopicId === "1-3" ? (
                  <BudgetRuleBalancer />
                ) : selectedTopicId === "1-2" ? (
                  <ExpenseNegotiator />
                ) : (
                  <CashFlowSimulator />
                )}
              </div>
            )}

          </div>

          {/* Alt Dönüş Şeridi (Çift copyright footer kaldırıldı) */}
          <div className="pt-6 mt-10 border-t border-slate-200 flex items-center justify-end">
            <Link
              href="/akademi"
              onClick={(e) => {
                if (!initialTopicId) {
                  e.preventDefault();
                  handleBackToOverview();
                }
              }}
              className="min-h-[44px] inline-flex items-center text-xs sm:text-sm text-[#004BFA] hover:underline font-semibold cursor-pointer"
            >
              Yol Haritasına Geri Dön ↑
            </Link>
          </div>

        </div>
      )}

    </div>
  );
}

export default function FinAiAkademiPage({ initialTopicId }: { initialTopicId?: string } = {}) {
  return <AkademiContent initialTopicId={initialTopicId} />;
}
