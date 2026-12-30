"use client";

import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, ArrowRight, ArrowLeft } from "lucide-react";
import { useUser } from "@/components/providers/UserProvider";
import { supabase } from "@/lib/supabase";

interface StepConfig {
  element: string;
  title: string;
  description: string;
  placement: "left" | "right" | "top" | "bottom";
}

interface DashboardTourProps {
  hasActiveAssets: boolean;
  news?: any[];
  className?: string;
}

const STORAGE_KEY = "finai_dashboard_tour_seen";
const MOBILE_BREAKPOINT = 700;
const SCROLL_BLOCK_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
  "Spacebar",
]);

function sameRect(a: DOMRect | null, b: DOMRect): boolean {
  return (
    !!a &&
    Math.abs(a.left - b.left) < 1 &&
    Math.abs(a.top - b.top) < 1 &&
    Math.abs(a.width - b.width) < 1 &&
    Math.abs(a.height - b.height) < 1
  );
}

export function DashboardTour({ hasActiveAssets, className = "" }: DashboardTourProps) {
  const { user, userMetadata, authState, isDataLoaded, updateProfile } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [windowDimensions, setWindowDimensions] = useState({ width: 1440, height: 900 });
  const [measuredTextHeight, setMeasuredTextHeight] = useState(240);
  const [isMounted, setIsMounted] = useState(false);
  const [textBoxEl, setTextBoxEl] = useState<HTMLDivElement | null>(null);
  const textBoxRef = useRef<HTMLDivElement | null>(null);
  const handleTextBoxRef = useCallback((node: HTMLDivElement | null) => {
    textBoxRef.current = node;
    setTextBoxEl(node);
  }, []);
  const lockedScrollYRef = useRef<number | null>(null);
  const scrollLockStylesRef = useRef<{
    htmlOverflow: string;
    htmlOverscroll: string;
    bodyOverflow: string;
    bodyOverscroll: string;
    bodyPaddingRight: string;
  } | null>(null);
  const isScrollLockedRef = useRef(false);
  const autoCheckedUserIdRef = useRef<string | null>(null);
  const forceTourTriggeredRef = useRef(false);
  const isPersistingSeenRef = useRef(false);
  const persistedUserIdRef = useRef<string | null>(null);
  const isMobile = windowDimensions.width <= MOBILE_BREAKPOINT;

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Senaryo A (Portföyünde Varlık Olan Kullanıcı)
  const stepsWithAssets: StepConfig[] = useMemo(
    () => [
      {
        element: "#finai-widget-summary",
        title: "Portföyünün Finansal Nabzı",
        description:
          "Sahip olduğun tüm hisse senedi, fon ve nakit varlıklarının güncel toplam değerini tek bakışta buradan izleyebilirsin. Günlük kâr/zarar durumunu ve genel getiri oranını anlık olarak takip ederek portföyünün performansını ölçebilirsin. Detaylı varlık listene ve işlem geçmişine ulaşmak için kartlara tıklayabilirsin.",
        placement: "right",
      },
      {
        element: "#finai-widget-movers",
        title: "Portföy Öne Çıkanlar",
        description:
          "Portföyündeki hisselerden günün en çok yükselen ve en çok düşen ilk 5 hissesini tek bakışta takip edebilir, herhangi bir hisseye tıklayarak doğrudan detay sayfasına geçebilirsin.",
        placement: "left",
      },
      {
        element: "#finai-widget-agenda",
        title: "Günlük Ajanda & Kritik Gelişmeler",
        description:
          "Takvim sayfandaki bugün içerisinde açıklanacak önemli şirket ve ekonomi gelişmelerini senin için bu kısımda kısayol olarak özetler. Takip ettiğin şirketlerin bugünkü bilanço açıklamaları, temettü ödemeleri veya kritik KAP bildirimleri doğrudan bu karta düşer. Detaylı takvime gitmeden günün en kritik olaylarını anında yakalamanı sağlar.",
        placement: "right",
      },
      {
        element: "#finai-widget-academy",
        title: "Finansal Okuryazarlık & Akademi",
        description:
          "Bütçe yönetiminden hisse senedi ve şirket ortaklığına uzanan adım adım interaktif eğitim haritandır. Her hafta yeni bir modülü tamamlayarak finansal okuryazarlığını geliştirebilir ve tasarruflarını bilinçli yatırımlara dönüştürmeyi öğrenebilirsin.",
        placement: "left",
      },
      {
        element: "#finai-widget-allocation",
        title: "Risk ve Varlık Dağılımı",
        description:
          "Portföyünün hisse, yatırım fonu, emtia ve nakit arasındaki oransal ağırlığını gösterir. Finansal okuryazarlığın temel kuralı tüm birikimi tek bir enstrümana bağlamamaktır; buradaki dağılım grafiği risk dengeni anında kontrol etmeni sağlar. Bu widget'ın üzerine bastığın zaman ise seni doğrudan detaylı Portföy sayfana yönlendirir.",
        placement: "top",
      },
      {
        element: "#finai-widget-kap-feed",
        title: "Canlı KAP Akışı & Favori Takip",
        description:
          "Borsa İstanbul şirketlerinin resmi KAP bildirimlerini canlı olarak buradan izleyebilir, portföyündeki veya favorilere eklediğin hisselerin kritik açıklamalarını anında okuyabilirsin. Herhangi bir bildirime tıkladığında resmi metin ve tablolar doğrudan açılır.",
        placement: "top",
      },
      {
        element: "#finai-widget-news",
        title: "Doğrulanmış Ekonomi ve Borsa Gündemi",
        description:
          "Borsa İstanbul, şirketler ve makroekonomiye dair en güncel haber akışını filtreleyerek sana sunar. Spekülasyonlardan uzak, doğrudan şirket KAP açıklamalarına ve resmi verilere dayalı haberlerle piyasayı ilk elden takip edebilirsin.",
        placement: "top",
      },
    ],
    []
  );

  // Senaryo B (Henüz Varlık Eklememiş Kullanıcı)
  const stepsWithoutAssets: StepConfig[] = useMemo(
    () => [
      {
        element: "#finai-widget-sample-portfolio",
        title: "Model Portföy Rehberi",
        description:
          "Henüz portföyüne varlık eklemediysen, FinAi uzmanları ve algoritmaları tarafından dengeli biçimde hazırlanmış BIST model portföyünü buradan inceleyebilirsin. Risk dağılımı yapılmış örnek bir hisse senedi sepetinin nasıl kurgulandığını görerek kendi portföyün için ilham alabilirsin.",
        placement: "right",
      },
      {
        element: "#finai-widget-academy",
        title: "Finansal Okuryazarlık & Akademi",
        description:
          "Bütçe yönetiminden hisse senedi ve şirket ortaklığına uzanan adım adım interaktif eğitim haritandır. Her hafta yeni bir modülü tamamlayarak finansal okuryazarlığını geliştirebilir ve tasarruflarını bilinçli yatırımlara dönüştürmeyi öğrenebilirsin.",
        placement: "bottom",
      },
      {
        element: "#finai-widget-kap-feed",
        title: "Canlı KAP Akışı & Favori Takip",
        description:
          "Borsa İstanbul şirketlerinin resmi KAP bildirimlerini canlı olarak buradan izleyebilir, portföyündeki veya favorilere eklediğin hisselerin kritik açıklamalarını anında okuyabilirsin. Herhangi bir bildirime tıkladığında resmi metin ve tablolar doğrudan açılır.",
        placement: "right",
      },
      {
        element: "#finai-widget-agenda",
        title: "Günlük Ajanda & Kritik Gelişmeler",
        description:
          "Takvim sayfandaki bugün içerisinde açıklanacak önemli şirket ve ekonomi gelişmelerini senin için bu kısımda kısayol olarak özetler. Takip ettiğin şirketlerin bugünkü bilanço açıklamaları, temettü ödemeleri veya kritik KAP bildirimleri doğrudan bu karta düşer. Detaylı takvime gitmeden günün en kritik olaylarını anında yakalamanı sağlar.",
        placement: "left",
      },
      {
        element: "#finai-widget-news",
        title: "Doğrulanmış Ekonomi ve Borsa Gündemi",
        description:
          "Borsa İstanbul, şirketler ve makroekonomiye dair en güncel haber akışını filtreleyerek sana sunar. Spekülasyonlardan uzak, doğrudan şirket KAP açıklamalarına ve resmi verilere dayalı haberlerle piyasayı ilk elden takip edebilirsin.",
        placement: "top",
      },
    ],
    []
  );

  // Doğrudan portföy durumuna göre adımları belirle (DOM mevcudiyeti öncelikli)
  const resolveActiveSteps = useCallback(() => {
    if (typeof document !== "undefined") {
      if (document.querySelector("#finai-widget-summary")) {
        return stepsWithAssets;
      }
      if (document.querySelector("#finai-widget-sample-portfolio")) {
        return stepsWithoutAssets;
      }
    }
    return hasActiveAssets ? stepsWithAssets : stepsWithoutAssets;
  }, [hasActiveAssets, stepsWithAssets, stepsWithoutAssets]);

  const steps = useMemo(() => resolveActiveSteps(), [resolveActiveSteps]);

  // Programatik kaydırma kilidi yardımcısı: rehber açıkken kullanıcı kaydırmasını tamamen kilitler
  const applyScrollLockStyles = useCallback(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    const html = document.documentElement;
    const body = document.body;

    if (!scrollLockStylesRef.current) {
      const scrollbarWidth = Math.max(0, window.innerWidth - html.clientWidth);
      scrollLockStylesRef.current = {
        htmlOverflow: html.style.overflow,
        htmlOverscroll: html.style.overscrollBehavior,
        bodyOverflow: body.style.overflow,
        bodyOverscroll: body.style.overscrollBehavior,
        bodyPaddingRight: body.style.paddingRight,
      };
      if (scrollbarWidth > 0) {
        const computedPadding = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
      }
    }

    html.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    isScrollLockedRef.current = true;
  }, []);

  const releaseScrollLockStyles = useCallback(() => {
    if (typeof document === "undefined") return;
    const prev = scrollLockStylesRef.current;
    if (!prev) return;
    const html = document.documentElement;
    const body = document.body;

    html.style.overflow = prev.htmlOverflow;
    html.style.overscrollBehavior = prev.htmlOverscroll;
    body.style.overflow = prev.bodyOverflow;
    body.style.overscrollBehavior = prev.bodyOverscroll;
    body.style.paddingRight = prev.bodyPaddingRight;
    scrollLockStylesRef.current = null;
    isScrollLockedRef.current = false;
    lockedScrollYRef.current = null;
  }, []);

  // Seçili widget'ı ekranın merkezine al (üstte/altta metin alanı varsa metnin tamamı sığacak pay bırakır)
  const centerElementAndMeasure = useCallback(
    (step: StepConfig | undefined) => {
      if (!step || typeof document === "undefined" || typeof window === "undefined") return;
      const el = document.querySelector(step.element) as HTMLElement | null;
      if (!el) return;

      const winWidth = window.innerWidth;
      const winHeight = window.innerHeight;
      const isDesktop = winWidth >= 1024;
      const rectBefore = el.getBoundingClientRect();
      const docTop = rectBefore.top + window.scrollY;
      const elHeight = rectBefore.height;
      const maxScrollY = Math.max(0, document.documentElement.scrollHeight - winHeight);

      // Varsayılan hedef: seçili widget'ı dikeyde ekranın tam merkezine getir
      let desiredTopInViewport = (winHeight - elHeight) / 2;

      // Metin widget'ın üstüne/altına yerleşiyorsa, metnin tamamının kaydırmadan sığması için güvenli boşluk bırak
      const safeEdge = isDesktop ? 24 : 16;
      const gap = isDesktop ? 28 : 16;
      const textReserve = Math.min(measuredTextHeight + gap + safeEdge, winHeight * 0.48);

      if (!isDesktop) {
        if (elHeight + textReserve > winHeight - safeEdge) {
          // Çok uzun widget: üstteki yazının tamamı görünsün diye widget'ı metnin hemen altına hizala
          desiredTopInViewport = Math.min(textReserve, Math.max(safeEdge, winHeight - elHeight - safeEdge));
        } else {
          // Metin üstte kalacak kadar pay bırakıp widget'ı görsel merkezde tut
          desiredTopInViewport = Math.max(textReserve, (winHeight - elHeight) / 2);
        }
      } else if (step.placement === "top") {
        // Üstteki metnin tamamı kaydırmadan ekranda kalsın
        desiredTopInViewport = Math.max(textReserve, (winHeight - elHeight) / 2);
      } else if (step.placement === "bottom") {
        // Alttaki metin ekrandan taşmasın
        const maxBottomWidgetTop = winHeight - elHeight - textReserve;
        desiredTopInViewport = Math.max(safeEdge, Math.min((winHeight - elHeight) / 2, maxBottomWidgetTop));
      }

      const targetScrollY = Math.max(0, Math.min(maxScrollY, docTop - desiredTopInViewport));
      lockedScrollYRef.current = targetScrollY;

      // Kilit açık değilse doğrudan kaydır; kilitli ise senkron aç-kaydır-kapat ile tüm tarayıcılarda kesin konumlandır
      const wasLocked = isScrollLockedRef.current;
      if (wasLocked) {
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }
      window.scrollTo({ top: targetScrollY, behavior: "instant" as ScrollBehavior });
      lockedScrollYRef.current = window.scrollY;
      if (wasLocked) {
        document.documentElement.style.overflow = "hidden";
        document.body.style.overflow = "hidden";
      }

      const rectAfter = el.getBoundingClientRect();
      setTargetRect((prev) => (sameRect(prev, rectAfter) ? prev : rectAfter));
    },
    [measuredTextHeight]
  );

  // Hedef elementi yeniden ölç (resize/layout yerleşimi için)
  const updateTargetRect = useCallback(() => {
    if (!isOpen || steps.length === 0) return;
    const step = steps[currentStepIndex];
    if (!step) return;

    const el = document.querySelector(step.element);
    if (el) {
      const rect = el.getBoundingClientRect();
      setTargetRect((prev) => (sameRect(prev, rect) ? prev : rect));
    }
  }, [isOpen, steps, currentStepIndex]);

  // Rehber açıkken sayfa kaydırmasını tamamen kilitle (fare tekeri, dokunmatik, klavye, scrollbar)
  useEffect(() => {
    if (!isOpen) return;

    applyScrollLockStyles();

    const canScrollTextBox = (deltaY: number, target: EventTarget | null) => {
      const box = textBoxRef.current;
      if (!box || !(target instanceof Node) || !box.contains(target)) return false;
      if (box.scrollHeight <= box.clientHeight + 1) return false;
      if (deltaY < 0 && box.scrollTop > 0) return true;
      if (deltaY > 0 && box.scrollTop + box.clientHeight < box.scrollHeight - 1) return true;
      return false;
    };

    const handleWheel = (e: WheelEvent) => {
      if (canScrollTextBox(e.deltaY, e.target)) return;
      e.preventDefault();
    };

    let lastTouchY: number | null = null;
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        lastTouchY = e.touches[0].clientY;
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      const currentY = e.touches.length === 1 ? e.touches[0].clientY : null;
      const deltaY = lastTouchY !== null && currentY !== null ? lastTouchY - currentY : 0;
      lastTouchY = currentY;
      if (canScrollTextBox(deltaY, e.target)) return;
      e.preventDefault();
    };

    const handleScrollKeyBlock = (e: KeyboardEvent) => {
      if (SCROLL_BLOCK_KEYS.has(e.key)) {
        const box = textBoxRef.current;
        if (box && document.activeElement && box.contains(document.activeElement)) {
          return;
        }
        e.preventDefault();
      }
    };

    const handleScrollPin = () => {
      if (
        isScrollLockedRef.current &&
        lockedScrollYRef.current !== null &&
        Math.abs(window.scrollY - lockedScrollYRef.current) > 1
      ) {
        window.scrollTo({ top: lockedScrollYRef.current, behavior: "instant" as ScrollBehavior });
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("keydown", handleScrollKeyBlock, { passive: false });
    window.addEventListener("scroll", handleScrollPin, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("keydown", handleScrollKeyBlock);
      window.removeEventListener("scroll", handleScrollPin);
      releaseScrollLockStyles();
    };
  }, [isOpen, applyScrollLockStyles, releaseScrollLockStyles]);

  // Pencere boyutu değiştiğinde boyutları güncelle ve aktif widget'ı yeniden merkezle
  useEffect(() => {
    const handleResize = () => {
      setWindowDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
      });
      if (isOpen && steps[currentStepIndex]) {
        centerElementAndMeasure(steps[currentStepIndex]);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen, currentStepIndex, steps, centerElementAndMeasure]);

  // Adım değiştiğinde widget'ı ekranın merkezine al ve sabit tut
  useLayoutEffect(() => {
    if (!isOpen || steps.length === 0) return;
    const step = steps[currentStepIndex];
    if (!step) return;

    centerElementAndMeasure(step);

    const el = document.querySelector(step.element);
    let resizeObserver: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        centerElementAndMeasure(step);
      });
      resizeObserver.observe(el);
    }

    const t1 = window.setTimeout(() => centerElementAndMeasure(step), 120);
    const t2 = window.setTimeout(() => updateTargetRect(), 320);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [isOpen, currentStepIndex, steps, centerElementAndMeasure, updateTargetRect]);

  // Metin bloğunun gerçek yüksekliğini ölç (AnimatePresence geçişleri dahil sıfır taşma)
  useLayoutEffect(() => {
    if (!isOpen || !textBoxEl) return;

    const measure = () => {
      const h = Math.ceil(textBoxEl.getBoundingClientRect().height) + 4;
      if (h > 40) {
        setMeasuredTextHeight((prev) => (Math.abs(prev - h) >= 2 ? h : prev));
      }
    };
    measure();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(textBoxEl);
      return () => ro.disconnect();
    }
  }, [isOpen, textBoxEl, windowDimensions.width, windowDimensions.height]);

  const markTourSeen = useCallback(
    async (targetUserId?: string) => {
      const uid = targetUserId || user?.id;
      if (!uid) return;

      try {
        localStorage.setItem(`${STORAGE_KEY}_${uid}`, "true");
      } catch {}

      if (persistedUserIdRef.current === uid || isPersistingSeenRef.current) {
        return;
      }

      const currentMeta = user?.user_metadata ?? userMetadata;
      if (currentMeta?.dashboard_tour_seen === true) {
        persistedUserIdRef.current = uid;
        return;
      }

      isPersistingSeenRef.current = true;
      try {
        await updateProfile({ dashboard_tour_seen: true });
        persistedUserIdRef.current = uid;
      } catch (err) {
        console.warn("[DashboardTour] Rehber durumu sunucuya kaydedilemedi:", err);
      } finally {
        isPersistingSeenRef.current = false;
      }
    },
    [user?.id, user?.user_metadata, userMetadata, updateProfile]
  );

  const markTourSeenRef = useRef(markTourSeen);
  markTourSeenRef.current = markTourSeen;

  const handleClose = useCallback(() => {
    if (user?.id) {
      void markTourSeen(user.id);
    }
    setIsOpen(false);
  }, [user?.id, markTourSeen]);

  const handleNext = useCallback(() => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      handleClose();
    }
  }, [currentStepIndex, steps.length, handleClose]);

  const handlePrev = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [currentStepIndex]);

  // Klavye kontrolleri
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "ArrowRight") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleClose, handleNext, handlePrev]);

  // Butona basıldığında veya otomatik açılışta ilk hedefi merkezle ve turu başlat
  const handleStart = useCallback(() => {
    if (user?.id) {
      autoCheckedUserIdRef.current = user.id;
    }
    const activeSteps = resolveActiveSteps();
    setCurrentStepIndex(0);
    const firstStep = activeSteps[0];
    if (firstStep) {
      centerElementAndMeasure(firstStep);
    }
    setIsOpen(true);
  }, [user?.id, resolveActiveSteps, centerElementAndMeasure]);

  const handleStartRef = useRef(handleStart);
  handleStartRef.current = handleStart;

  // Yalnızca yeni e-posta ile kayıt olup ilk kez ana sayfaya giren kullanıcılar için otomatik karşılama rehberi (tüm cihazlar arası sunucu bazlı takip)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const urlParams = new URLSearchParams(window.location.search);
    const forceTour = urlParams.get("tour") === "true";

    if (forceTour) {
      if (forceTourTriggeredRef.current || !isDataLoaded) return;
      const timer = window.setTimeout(() => {
        if (forceTourTriggeredRef.current) return;
        forceTourTriggeredRef.current = true;
        handleStartRef.current();
      }, 750);
      return () => window.clearTimeout(timer);
    }

    // Oturum doğrulanmadan ve dashboard verileri yüklenmeden rehberi tetikleme
    if (authState !== "AUTHENTICATED" || !user?.id || !isDataLoaded) {
      return;
    }

    if (autoCheckedUserIdRef.current === user.id) {
      return;
    }

    const userStorageKey = `${STORAGE_KEY}_${user.id}`;
    const effectiveMetadata = user.user_metadata ?? userMetadata;

    // Yalnızca yeni kayıt olan ve rehberi henüz görmemiş hesaplar (dashboard_tour_seen === false)
    if (effectiveMetadata?.dashboard_tour_seen !== false) {
      autoCheckedUserIdRef.current = user.id;
      return;
    }

    try {
      if (localStorage.getItem(userStorageKey) === "true") {
        autoCheckedUserIdRef.current = user.id;
        return;
      }
    } catch {
      // localStorage erişim kısıtlamasında sunucu doğrulaması ile devam et
    }

    let cancelled = false;
    let timer: number | undefined;

    const verifyAndAutoStart = async () => {
      try {
        // Farklı cihazlardan giriş yapıldığında da kesin tutarlılık için sunucudaki güncel kullanıcı bilgisini kontrol et
        const { data } = await supabase.auth.getUser();
        if (cancelled || autoCheckedUserIdRef.current === user.id) return;

        const serverUser = data?.user;
        if (!serverUser || serverUser.id !== user.id) return;

        if (serverUser.user_metadata?.dashboard_tour_seen !== false) {
          autoCheckedUserIdRef.current = user.id;
          try {
            localStorage.setItem(userStorageKey, "true");
          } catch {}
          return;
        }

        timer = window.setTimeout(() => {
          if (cancelled || autoCheckedUserIdRef.current === user.id) return;
          autoCheckedUserIdRef.current = user.id;
          void markTourSeenRef.current(user.id);
          handleStartRef.current();
        }, 750);
      } catch {
        // Sunucu doğrulaması yapılamazsa mevcut kullanıcılara yanlışlıkla rehber açmamak için sessizce geç
      }
    };

    void verifyAndAutoStart();

    return () => {
      cancelled = true;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [authState, user?.id, user?.user_metadata, userMetadata, isDataLoaded]);

  const currentStep = steps[currentStepIndex];

  // Kutusuz tipografi yerleşim koordinatları (Ölçülen Yükseklik & Sıfır Taşma Garantili)
  const textPositionStyles = useMemo<React.CSSProperties>(() => {
    const { width: winWidth, height: winHeight } = windowDimensions;
    const isDesktop = winWidth >= 1024;
    const safeTop = isDesktop ? 24 : 16;
    const safeBottom = isDesktop ? 24 : 16;
    const safeSide = isDesktop ? 32 : 16;
    const gap = isDesktop ? 28 : 16;
    const maxViewportHeight = Math.max(120, winHeight - safeTop - safeBottom);
    const effectiveHeight = Math.min(measuredTextHeight, maxViewportHeight);

    const clampTop = (desiredTop: number, containerMaxHeight = maxViewportHeight) => {
      const h = Math.min(measuredTextHeight, containerMaxHeight);
      return Math.max(safeTop, Math.min(desiredTop, winHeight - safeBottom - h));
    };

    if (!targetRect || !currentStep) {
      return {
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        maxWidth: Math.min(600, winWidth - safeSide * 2),
        maxHeight: maxViewportHeight,
        overflowY: "auto",
      };
    }

    // Yardımcı: Dikey yerleştirme (üst veya alt — ekran sınırlarını asla aşmaz)
    const placeAboveOrBelow = (preferred: "top" | "bottom"): React.CSSProperties => {
      const widthLimit = isDesktop
        ? Math.min(760, winWidth - safeSide * 2)
        : Math.max(200, winWidth - safeSide * 2);
      const leftPos = isDesktop
        ? Math.max(safeSide, Math.min(targetRect.left, winWidth - safeSide - widthLimit))
        : safeSide;

      const spaceAbove = Math.max(0, targetRect.top - gap - safeTop);
      const spaceBelow = Math.max(0, winHeight - safeBottom - (targetRect.bottom + gap));

      const placeAbove =
        preferred === "top"
          ? spaceAbove >= effectiveHeight || spaceAbove >= spaceBelow
          : spaceBelow < effectiveHeight && spaceAbove > spaceBelow;

      if (placeAbove) {
        // Metnin tamamı üstte kaydırmadan görünsün: eğer boşluk yeterliyse widget'ın hemen üstüne,
        // yetmezse güvenli üst sınır (safeTop) ile widget arasına tam sığdır
        const boxMaxHeight = Math.max(120, Math.min(maxViewportHeight, spaceAbove));
        const topPos = Math.max(safeTop, targetRect.top - gap - Math.min(effectiveHeight, boxMaxHeight));
        return {
          position: "fixed",
          top: topPos,
          left: leftPos,
          right: isDesktop ? undefined : safeSide,
          maxWidth: widthLimit,
          maxHeight: spaceAbove >= effectiveHeight ? maxViewportHeight : Math.max(120, spaceAbove),
          overflowY: "auto",
        };
      }

      const topPos = clampTop(targetRect.bottom + gap, Math.max(120, spaceBelow));
      return {
        position: "fixed",
        top: topPos,
        left: leftPos,
        right: isDesktop ? undefined : safeSide,
        maxWidth: widthLimit,
        maxHeight: spaceBelow >= effectiveHeight ? maxViewportHeight : Math.max(120, spaceBelow),
        overflowY: "auto",
      };
    };

    // Mobil ve tablet (<1024px): Üst veya alt boşluğa tam sığdır
    if (!isDesktop) {
      return placeAboveOrBelow(currentStep.placement === "bottom" ? "bottom" : "top");
    }

    const placement = currentStep.placement;

    // 1. SAĞ YERLEŞİM (Toplam Varlık Değeri & Market Grafikleri İçin)
    if (placement === "right") {
      const rightAvailableSpace = winWidth - targetRect.right - gap - safeSide;
      if (rightAvailableSpace >= 320) {
        const leftPos = targetRect.right + gap;
        const availableWidth = Math.min(580, rightAvailableSpace);
        const centeredTop = targetRect.top + (targetRect.height - effectiveHeight) / 2;
        return {
          position: "fixed",
          top: clampTop(centeredTop),
          left: leftPos,
          maxWidth: availableWidth,
          maxHeight: maxViewportHeight,
          overflowY: "auto",
        };
      }
      return placeAboveOrBelow("top");
    }

    // 2. SOL YERLEŞİM (Akademi & Ajanda İçin)
    if (placement === "left") {
      const leftAvailableSpace = targetRect.left - gap - safeSide;
      if (leftAvailableSpace >= 320) {
        const rightPos = winWidth - targetRect.left + gap;
        const availableWidth = Math.min(540, leftAvailableSpace);
        const centeredTop = targetRect.top + (targetRect.height - effectiveHeight) / 2;
        return {
          position: "fixed",
          top: clampTop(centeredTop),
          right: rightPos,
          maxWidth: availableWidth,
          maxHeight: maxViewportHeight,
          overflowY: "auto",
        };
      }
      return placeAboveOrBelow("top");
    }

    // 3. ALT YERLEŞİM (Varlık Dağılımı İçin)
    if (placement === "bottom") {
      const spaceBelow = winHeight - safeBottom - (targetRect.bottom + gap);
      const rightAvailableSpace = winWidth - targetRect.right - gap - safeSide;
      if (spaceBelow >= effectiveHeight) {
        return placeAboveOrBelow("bottom");
      }
      if (rightAvailableSpace >= 340) {
        const leftPos = targetRect.right + gap;
        const centeredTop = targetRect.top + (targetRect.height - effectiveHeight) / 2;
        return {
          position: "fixed",
          top: clampTop(centeredTop),
          left: leftPos,
          maxWidth: Math.min(580, rightAvailableSpace),
          maxHeight: maxViewportHeight,
          overflowY: "auto",
        };
      }
      return placeAboveOrBelow("bottom");
    }

    // 4. ÜST YERLEŞİM (Son Haberler %100 Genişlik İçin)
    if (placement === "top") {
      return placeAboveOrBelow("top");
    }

    return placeAboveOrBelow("top");
  }, [targetRect, currentStep, windowDimensions, measuredTextHeight]);

  return (
    <>
      {/* Sayfa Başlığı Yanındaki Tetikleme Butonu */}
      <button
        id="finai-dashboard-tour-trigger"
        type="button"
        onClick={handleStart}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200/80 dark:border-white/15 text-xs font-semibold text-[#040989] dark:text-white shadow-2xs hover:shadow-xs transition-all duration-200 cursor-pointer ${className}`}
        title="Sayfa Rehberini Başlat"
      >
        <Compass className="w-3.5 h-3.5 text-[#004BFA] dark:text-[#5B80FF]" />
        <span>Sayfa Rehberi</span>
      </button>

      {/* =========================================================================
          PORTAL: BODY ÜZERİNDE EN ÜST KATMAN SPOTLIGHT (GRADYANLI & KUTUSUZ)
          ========================================================================= */}
      {isMounted &&
        createPortal(
          <AnimatePresence>
            {isOpen && currentStep && (
              <div className="fixed inset-0 z-[99999] pointer-events-auto overflow-hidden overscroll-none touch-none">
                {/* 1. Spotlight Katmanı: Mobilde ultra hafif box-shadow çerçevesi, masaüstünde SVG gradyan maske */}
                {isMobile ? (
                  <>
                    <div
                      className="fixed inset-0 pointer-events-auto"
                      style={{ backgroundColor: targetRect ? "transparent" : "rgba(2, 4, 26, 0.95)" }}
                    />
                    {targetRect && (
                      <div
                        className="fixed top-0 left-0 pointer-events-none rounded-[20px] border-2 border-[#5B80FF] will-change-transform transition-[transform,width,height] duration-200 ease-out"
                        style={{
                          transform: `translate3d(${targetRect.left - 6}px, ${targetRect.top - 6}px, 0)`,
                          width: targetRect.width + 12,
                          height: targetRect.height + 12,
                          boxShadow: "0 0 0 9999px rgba(2, 4, 26, 0.95)",
                        }}
                      />
                    )}
                  </>
                ) : (
                  <svg
                    className="fixed inset-0 w-full h-full pointer-events-none"
                    style={{ width: "100vw", height: "100vh" }}
                  >
                    <defs>
                      <mask id="finai-portal-spotlight-mask">
                        <rect x="0" y="0" width="100%" height="100%" fill="white" />
                        {targetRect && (
                          <motion.rect
                            initial={false}
                            animate={{
                              x: targetRect.left - 6,
                              y: targetRect.top - 6,
                              width: targetRect.width + 12,
                              height: targetRect.height + 12,
                            }}
                            transition={{
                              type: "spring",
                              stiffness: 95,
                              damping: 18,
                              mass: 0.9,
                            }}
                            rx="24"
                            fill="black"
                          />
                        )}
                      </mask>

                      {/* Toplam Varlık Değeri & Menü ile Birebir Aynı Gradyan */}
                      <linearGradient id="finaiTourGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#02041A" stopOpacity="0.96" />
                        <stop offset="45%" stopColor="#040989" stopOpacity="0.93" />
                        <stop offset="100%" stopColor="#02041A" stopOpacity="0.96" />
                      </linearGradient>
                    </defs>

                    {/* Arka Plan Gradyan Maskesi */}
                    <rect
                      x="0"
                      y="0"
                      width="100%"
                      height="100%"
                      fill="url(#finaiTourGradient)"
                      mask="url(#finai-portal-spotlight-mask)"
                      className="pointer-events-auto"
                    />

                    {/* Vurgulanan Widget Çevresindeki İnce Işıklı Çerçeve */}
                    {targetRect && (
                      <motion.rect
                        initial={false}
                        animate={{
                          x: targetRect.left - 6,
                          y: targetRect.top - 6,
                          width: targetRect.width + 12,
                          height: targetRect.height + 12,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 95,
                          damping: 18,
                          mass: 0.9,
                        }}
                        rx="24"
                        fill="none"
                        stroke="#5B80FF"
                        strokeWidth="2.5"
                        opacity="0.95"
                        className="animate-pulse"
                      />
                    )}
                  </svg>
                )}

                {/* 2. Arka Plan Ambient Işık Halkaları (Yalnızca masaüstünde — mobilde GPU yükünü sıfırlar) */}
                <div className="hidden md:block fixed inset-0 pointer-events-none overflow-hidden">
                  <div className="absolute -top-32 -right-32 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px]" />
                  <div className="absolute -bottom-32 -left-32 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px]" />
                </div>

                {/* 3. KUTUSUZ, DOĞRUDAN ALANA YERLEŞEN ZARİF TİPOGRAFİ METİN ALANI */}
                <AnimatePresence mode="wait">
                  <motion.div
                    ref={handleTextBoxRef}
                    key={`tour-step-${currentStepIndex}`}
                    initial={{ opacity: 0, y: isMobile ? 8 : 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: isMobile ? -8 : -14, transition: { duration: isMobile ? 0.12 : 0.2 } }}
                    transition={{ duration: isMobile ? 0.18 : 0.4, ease: [0.22, 1, 0.36, 1] }}
                    style={textPositionStyles}
                    onClick={(e) => e.stopPropagation()}
                    className="z-[100000] space-y-2.5 sm:space-y-3 pointer-events-auto select-none overscroll-contain touch-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {/* Başlık (Kutusuz, doğrudan gradyan üzerinde) */}
                    <h3 className="text-xl sm:text-2xl lg:text-[28px] xl:text-[32px] font-normal text-white clash-title tracking-tight leading-tight">
                      {currentStep.title}
                    </h3>

                    {/* Açıklama Paragrafı (Kutusuz, berrak beyaz kontrast) */}
                    <p className="text-[13px] sm:text-sm lg:text-[15.5px] text-white/90 leading-snug sm:leading-relaxed font-normal font-clash">
                      {currentStep.description}
                    </p>

                    {/* Şık Gezinme Butonları */}
                    <div className="flex items-center gap-2 sm:gap-3 pt-1 flex-wrap">
                      {currentStepIndex > 0 && (
                        <button
                          type="button"
                          onClick={handlePrev}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer backdrop-blur-md shadow-xs"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          <span>Önceki</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-[#004BFA]/30 hover:shadow-xl transition-all cursor-pointer group"
                      >
                        <span>{currentStepIndex < steps.length - 1 ? "Sonraki Adım" : "Turu Tamamla"}</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </button>

                      <button
                        type="button"
                        onClick={handleClose}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-white/80 hover:text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer backdrop-blur-md"
                      >
                        <span>Atla</span>
                      </button>
                    </div>

                    {/* İlerleme Çizgisi / Noktalar */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {steps.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCurrentStepIndex(idx)}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === currentStepIndex
                              ? "w-8 bg-[#5B80FF]"
                              : idx < currentStepIndex
                              ? "w-4 bg-emerald-400/80"
                              : "w-3 bg-white/20 hover:bg-white/40"
                          }`}
                          title={`Adım ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
