"use client";

import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Compass, ArrowRight, ArrowLeft } from "lucide-react";
import { useUser } from "@/components/providers/UserProvider";
import { supabase } from "@/lib/supabase";

export interface PageTourStep {
  element: string;
  title: string;
  description: string;
  placement?: "left" | "right" | "top" | "bottom";
}

export interface PageTourProps {
  /** Unique key per page, e.g. 'dashboard', 'portfolio', 'calendar' */
  pageKey: string;
  /** Ordered list of steps; steps whose DOM element is missing are automatically skipped */
  steps: PageTourStep[];
  /** Optional dynamic resolver evaluated when tour starts (useful when DOM changes based on data) */
  resolveSteps?: () => PageTourStep[];
  /** Wait until page data/DOM is ready before auto-starting (default: true) */
  ready?: boolean;
  /** Delay in ms before auto-opening on first visit (default: 550) */
  autoStartDelay?: number;
  /** Optional button label (default: 'Sayfa Rehberi') */
  buttonLabel?: string;
  /** Extra classes for the trigger button */
  className?: string;
  /** Hide trigger button if you only want auto-start or custom trigger */
  hideTrigger?: boolean;
  /** Optional id for the trigger button */
  triggerId?: string;
}

const MOBILE_BREAKPOINT = 768;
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

function getViewportSize() {
  if (typeof window === "undefined") return { width: 1440, height: 900 };
  const vv = window.visualViewport;
  return {
    width: Math.round(vv?.width || window.innerWidth),
    height: Math.round(vv?.height || window.innerHeight),
  };
}

export function PageTour({
  pageKey,
  steps: propSteps,
  resolveSteps,
  ready = true,
  autoStartDelay = 550,
  buttonLabel = "Sayfa Rehberi",
  className = "",
  hideTrigger = false,
  triggerId,
}: PageTourProps) {
  const { user, userMetadata, authState, updateProfile } = useUser();

  const [isOpen, setIsOpen] = useState(false);
  const [activeSteps, setActiveSteps] = useState<PageTourStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [windowDimensions, setWindowDimensions] = useState({ width: 1440, height: 900 });
  const [measuredTextHeight, setMeasuredTextHeight] = useState(210);
  const [isMounted, setIsMounted] = useState(false);

  const textBoxRef = useRef<HTMLDivElement | null>(null);
  const [textBoxEl, setTextBoxEl] = useState<HTMLDivElement | null>(null);
  const handleTextBoxRef = useCallback((node: HTMLDivElement | null) => {
    textBoxRef.current = node;
    setTextBoxEl(node);
  }, []);

  const measuredTextHeightRef = useRef(210);
  measuredTextHeightRef.current = measuredTextHeight;

  const lockedScrollYRef = useRef<number | null>(null);
  const scrollLockStylesRef = useRef<{
    htmlOverflow: string;
    htmlOverscroll: string;
    bodyOverflow: string;
    bodyOverscroll: string;
    bodyPaddingRight: string;
  } | null>(null);
  const isScrollLockedRef = useRef(false);

  const autoCheckedKeyRef = useRef<string | null>(null);
  const forceTourTriggeredRef = useRef(false);
  const isPersistingSeenRef = useRef(false);
  const persistedKeyRef = useRef<string | null>(null);

  const propStepsRef = useRef(propSteps);
  propStepsRef.current = propSteps;
  const resolveStepsRef = useRef(resolveSteps);
  resolveStepsRef.current = resolveSteps;

  const storagePrefix = `finai_${pageKey}_tour_seen`;
  const isMobile = windowDimensions.width <= MOBILE_BREAKPOINT;

  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  // Hedef elementi dikeyde en uygun konuma getirip ölç (ref kullanarak reflow döngüsünü önler)
  const centerElementAndMeasure = useCallback((step: PageTourStep | undefined) => {
    if (!step || typeof document === "undefined" || typeof window === "undefined") return;
    const el = document.querySelector(step.element) as HTMLElement | null;
    if (!el) return;

    const { width: winWidth, height: winHeight } = getViewportSize();
    const isDesktop = winWidth >= 1024;
    const rectBefore = el.getBoundingClientRect();
    const docTop = rectBefore.top + window.scrollY;
    const elHeight = rectBefore.height;
    const maxScrollY = Math.max(0, document.documentElement.scrollHeight - winHeight);

    let desiredTopInViewport = (winHeight - elHeight) / 2;

    const safeEdge = isDesktop ? 24 : 14;
    const gap = isDesktop ? 28 : 14;
    const estTextH = measuredTextHeightRef.current;
    const textReserve = Math.min(estTextH + gap + safeEdge, winHeight * 0.46);

    if (!isDesktop) {
      if (elHeight + textReserve > winHeight - safeEdge) {
        // Çok uzun widget: üstte metin + butonlar için kesin boşluk bırak, widget hemen altından başlasın
        desiredTopInViewport = textReserve;
      } else {
        desiredTopInViewport = Math.max(textReserve, (winHeight - elHeight) / 2);
      }
    } else if (step.placement === "top") {
      desiredTopInViewport = Math.max(textReserve, (winHeight - elHeight) / 2);
    } else if (step.placement === "bottom") {
      const maxBottomWidgetTop = winHeight - elHeight - textReserve;
      desiredTopInViewport = Math.max(safeEdge, Math.min((winHeight - elHeight) / 2, maxBottomWidgetTop));
    }

    const targetScrollY = Math.max(0, Math.min(maxScrollY, docTop - desiredTopInViewport));
    lockedScrollYRef.current = targetScrollY;

    if (Math.abs(window.scrollY - targetScrollY) > 2) {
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
    }

    const rectAfter = el.getBoundingClientRect();
    setTargetRect((prev) => (sameRect(prev, rectAfter) ? prev : rectAfter));
  }, []);

  // Rehber açıkken sayfa kaydırmasını kilitle (kapalıyken sıfır listener)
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

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("keydown", handleScrollKeyBlock, { passive: false });

    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("keydown", handleScrollKeyBlock);
      releaseScrollLockStyles();
    };
  }, [isOpen, applyScrollLockStyles, releaseScrollLockStyles]);

  // Sadece rehber açıkken pencere/viewport boyutunu dinle (kapalıyken sıfır maliyet)
  useEffect(() => {
    if (!isOpen) return;
    let rafId = 0;

    const handleResize = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setWindowDimensions(getViewportSize());
        const step = activeSteps[currentStepIndex];
        if (step) centerElementAndMeasure(step);
      });
    };

    setWindowDimensions(getViewportSize());
    window.addEventListener("resize", handleResize, { passive: true });
    window.visualViewport?.addEventListener("resize", handleResize, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, [isOpen, activeSteps, currentStepIndex, centerElementAndMeasure]);

  // Adım değiştiğinde hedefi tek seferde hizala ve ölç
  useLayoutEffect(() => {
    if (!isOpen || activeSteps.length === 0) return;
    const step = activeSteps[currentStepIndex];
    if (!step) return;

    centerElementAndMeasure(step);

    const t1 = window.setTimeout(() => {
      const el = document.querySelector(step.element) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        setTargetRect((prev) => (sameRect(prev, rect) ? prev : rect));
      }
    }, 140);

    return () => {
      window.clearTimeout(t1);
    };
  }, [isOpen, currentStepIndex, activeSteps, centerElementAndMeasure]);

  // Metin bloğunun yüksekliğini yalnızca bir kez ölç
  useLayoutEffect(() => {
    if (!isOpen || !textBoxEl) return;
    const h = Math.ceil(textBoxEl.getBoundingClientRect().height) + 4;
    if (h > 40 && Math.abs(measuredTextHeightRef.current - h) >= 4) {
      setMeasuredTextHeight(h);
    }
  }, [isOpen, textBoxEl, currentStepIndex, windowDimensions.width]);

  const markTourSeen = useCallback(
    async (targetUserId?: string) => {
      const uid = targetUserId || user?.id;
      if (!uid) return;

      const userStorageKey = `${storagePrefix}_${uid}`;
      try {
        localStorage.setItem(userStorageKey, "true");
      } catch {}

      const persistId = `${pageKey}:${uid}`;
      if (persistedKeyRef.current === persistId || isPersistingSeenRef.current) {
        return;
      }

      const currentMeta = (user?.user_metadata ?? userMetadata ?? {}) as Record<string, any>;
      const existingSeenMap =
        currentMeta.seen_page_tours && typeof currentMeta.seen_page_tours === "object"
          ? (currentMeta.seen_page_tours as Record<string, boolean>)
          : {};

      const alreadySaved =
        existingSeenMap[pageKey] === true &&
        (pageKey !== "dashboard" || currentMeta.dashboard_tour_seen === true);

      if (alreadySaved) {
        persistedKeyRef.current = persistId;
        return;
      }

      isPersistingSeenRef.current = true;
      try {
        const patch: Record<string, any> = {
          seen_page_tours: {
            ...existingSeenMap,
            [pageKey]: true,
          },
        };
        if (pageKey === "dashboard") {
          patch.dashboard_tour_seen = true;
        }
        await updateProfile(patch);
        persistedKeyRef.current = persistId;
      } catch (err) {
        console.warn(`[PageTour:${pageKey}] Rehber durumu sunucuya kaydedilemedi:`, err);
      } finally {
        isPersistingSeenRef.current = false;
      }
    },
    [user?.id, user?.user_metadata, userMetadata, updateProfile, pageKey, storagePrefix]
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
    if (currentStepIndex < activeSteps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      handleClose();
    }
  }, [currentStepIndex, activeSteps.length, handleClose]);

  const handlePrev = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }, [currentStepIndex]);

  // Klavye kısayolları (yalnızca açıkken)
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

  const handleStart = useCallback(() => {
    if (typeof document === "undefined") return;
    const rawSteps = resolveStepsRef.current ? resolveStepsRef.current() : propStepsRef.current;
    const validSteps = rawSteps.filter((s) => {
      const el = document.querySelector(s.element) as HTMLElement | null;
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    if (validSteps.length === 0) return;

    if (user?.id) {
      autoCheckedKeyRef.current = `${pageKey}:${user.id}`;
    }

    setWindowDimensions(getViewportSize());
    setActiveSteps(validSteps);
    setCurrentStepIndex(0);
    centerElementAndMeasure(validSteps[0]);
    setIsOpen(true);
  }, [user?.id, pageKey, centerElementAndMeasure]);

  const handleStartRef = useRef(handleStart);
  handleStartRef.current = handleStart;

  // Yeni kayıt olan kullanıcıların ilk kez girdiği her sayfada otomatik açılış (cihazlar arası sunucu + localStorage)
  useEffect(() => {
    if (typeof window === "undefined" || !ready) return;

    const urlParams = new URLSearchParams(window.location.search);
    const forceTour = urlParams.get("tour") === "true";

    if (forceTour) {
      if (forceTourTriggeredRef.current) return;
      const timer = window.setTimeout(() => {
        if (forceTourTriggeredRef.current) return;
        forceTourTriggeredRef.current = true;
        handleStartRef.current();
      }, autoStartDelay);
      return () => window.clearTimeout(timer);
    }

    if (authState !== "AUTHENTICATED" || !user?.id) {
      return;
    }

    const checkKey = `${pageKey}:${user.id}`;
    if (autoCheckedKeyRef.current === checkKey) {
      return;
    }

    const userStorageKey = `${storagePrefix}_${user.id}`;
    const effectiveMeta = (user.user_metadata ?? userMetadata ?? {}) as Record<string, any>;
    const seenMap =
      effectiveMeta.seen_page_tours && typeof effectiveMeta.seen_page_tours === "object"
        ? (effectiveMeta.seen_page_tours as Record<string, boolean>)
        : {};

    // Yalnızca yeni kayıt sonrası rehber akışı aktif olan hesaplar
    const isNewUserEligible =
      pageKey === "dashboard"
        ? effectiveMeta.dashboard_tour_seen === false ||
          (effectiveMeta.page_tours_enabled === true && seenMap.dashboard !== true)
        : effectiveMeta.page_tours_enabled === true || effectiveMeta.dashboard_tour_seen !== undefined;

    if (!isNewUserEligible || seenMap[pageKey] === true) {
      autoCheckedKeyRef.current = checkKey;
      return;
    }

    try {
      if (localStorage.getItem(userStorageKey) === "true") {
        autoCheckedKeyRef.current = checkKey;
        return;
      }
    } catch {}

    let cancelled = false;
    let timer: number | undefined;

    const verifyAndAutoStart = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (cancelled || autoCheckedKeyRef.current === checkKey) return;

        const serverUser = data?.user;
        if (!serverUser || serverUser.id !== user.id) return;

        const serverMeta = (serverUser.user_metadata ?? {}) as Record<string, any>;
        const serverSeenMap =
          serverMeta.seen_page_tours && typeof serverMeta.seen_page_tours === "object"
            ? (serverMeta.seen_page_tours as Record<string, boolean>)
            : {};

        const serverEligible =
          pageKey === "dashboard"
            ? serverMeta.dashboard_tour_seen === false ||
              (serverMeta.page_tours_enabled === true && serverSeenMap.dashboard !== true)
            : serverMeta.page_tours_enabled === true || serverMeta.dashboard_tour_seen !== undefined;

        if (!serverEligible || serverSeenMap[pageKey] === true) {
          autoCheckedKeyRef.current = checkKey;
          try {
            localStorage.setItem(userStorageKey, "true");
          } catch {}
          return;
        }

        timer = window.setTimeout(() => {
          if (cancelled || autoCheckedKeyRef.current === checkKey) return;
          autoCheckedKeyRef.current = checkKey;
          void markTourSeenRef.current(user.id);
          handleStartRef.current();
        }, autoStartDelay);
      } catch {}
    };

    void verifyAndAutoStart();

    return () => {
      cancelled = true;
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [authState, user?.id, user?.user_metadata, userMetadata, ready, pageKey, storagePrefix, autoStartDelay]);

  const currentStep = activeSteps[currentStepIndex];

  // Mobilde ekrandan uzun widget'larda (tablo, müfredat vb.) spotlight kesitini metin alanıyla çakışmayacak şekilde kırp
  const spotlightBox = useMemo(() => {
    if (!targetRect) return null;
    const { height: winHeight } = windowDimensions;
    const pad = isMobile ? 5 : 6;
    const rawX = targetRect.left - pad;
    const rawY = targetRect.top - pad;
    const rawW = targetRect.width + pad * 2;
    const rawH = targetRect.height + pad * 2;

    if (!isMobile) {
      return { x: rawX, y: rawY, width: rawW, height: rawH };
    }

    const safeTop = 14;
    const safeBottom = 14;
    const gap = 14;
    const textReserve = Math.min(measuredTextHeight + gap + safeTop, winHeight * 0.46);
    const isTooTall = targetRect.height + textReserve > winHeight - safeBottom;

    if (!isTooTall) {
      return { x: rawX, y: rawY, width: rawW, height: rawH };
    }

    const clampedY = Math.max(rawY, textReserve);
    const maxVisibleH = Math.max(80, winHeight - clampedY - safeBottom);
    return {
      x: rawX,
      y: clampedY,
      width: rawW,
      height: Math.min(rawH, maxVisibleH),
    };
  }, [targetRect, windowDimensions, isMobile, measuredTextHeight]);

  // Kutusuz tipografi yerleşim koordinatları (Mobil & Masaüstü sıfır taşma)
  const textPositionStyles = useMemo<React.CSSProperties>(() => {
    const { width: winWidth, height: winHeight } = windowDimensions;
    const isDesktop = winWidth >= 1024;
    const safeTop = isDesktop ? 24 : 14;
    const safeBottom = isDesktop ? 24 : 14;
    const safeSide = isDesktop ? 32 : 16;
    const gap = isDesktop ? 28 : 14;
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

    const boxTop = spotlightBox ? spotlightBox.y : targetRect.top;
    const boxBottom = spotlightBox ? spotlightBox.y + spotlightBox.height : targetRect.bottom;

    const placeAboveOrBelow = (preferred: "top" | "bottom"): React.CSSProperties => {
      const widthLimit = isDesktop
        ? Math.min(760, winWidth - safeSide * 2)
        : Math.max(200, winWidth - safeSide * 2);
      const leftPos = isDesktop
        ? Math.max(safeSide, Math.min(targetRect.left, winWidth - safeSide - widthLimit))
        : safeSide;

      const spaceAbove = Math.max(0, boxTop - gap - safeTop);
      const spaceBelow = Math.max(0, winHeight - safeBottom - (boxBottom + gap));

      const placeAbove =
        preferred === "top"
          ? spaceAbove >= effectiveHeight || spaceAbove >= spaceBelow
          : spaceBelow < effectiveHeight && spaceAbove > spaceBelow;

      if (placeAbove) {
        const boxMaxHeight = Math.max(120, Math.min(maxViewportHeight, spaceAbove));
        const topPos = Math.max(safeTop, boxTop - gap - Math.min(effectiveHeight, boxMaxHeight));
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

      const topPos = clampTop(boxBottom + gap, Math.max(120, spaceBelow));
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

    if (!isDesktop) {
      return placeAboveOrBelow(currentStep.placement === "bottom" ? "bottom" : "top");
    }

    const placement = currentStep.placement || "bottom";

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

    return placeAboveOrBelow("top");
  }, [targetRect, spotlightBox, currentStep, windowDimensions, measuredTextHeight]);

  const maskId = `finai-tour-mask-${pageKey}`;
  const gradId = `finai-tour-grad-${pageKey}`;

  return (
    <>
      {!hideTrigger && (
        <button
          id={triggerId || `finai-${pageKey}-tour-trigger`}
          type="button"
          onClick={handleStart}
          className={`inline-flex items-center gap-1.5 px-3 py-2 md:py-1.5 rounded-xl bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 border border-slate-200/80 dark:border-white/15 text-xs font-semibold text-[#040989] dark:text-white shadow-2xs hover:shadow-xs transition-colors duration-150 cursor-pointer shrink-0 ${className}`}
          title="Sayfa Rehberini Başlat"
        >
          <Compass className="w-3.5 h-3.5 text-[#004BFA] dark:text-[#5B80FF]" />
          <span>{buttonLabel}</span>
        </button>
      )}

      {isMounted &&
        isOpen &&
        currentStep &&
        createPortal(
          <div className="fixed inset-0 z-[99999] pointer-events-auto overflow-hidden overscroll-none touch-none">
            {/* 1. Spotlight Katmanı: Mobilde animasyonsuz tek-paint SVG (0 kasma), masaüstünde yaylı morf */}
            <svg
              className="fixed inset-0 w-full h-full pointer-events-none"
              style={{ width: "100vw", height: "100vh" }}
            >
              <defs>
                <mask id={maskId}>
                  <rect x="0" y="0" width="100%" height="100%" fill="white" />
                  {spotlightBox &&
                    (isMobile ? (
                      <rect
                        x={spotlightBox.x}
                        y={spotlightBox.y}
                        width={spotlightBox.width}
                        height={spotlightBox.height}
                        rx="18"
                        fill="black"
                      />
                    ) : (
                      <motion.rect
                        initial={false}
                        animate={{
                          x: spotlightBox.x,
                          y: spotlightBox.y,
                          width: spotlightBox.width,
                          height: spotlightBox.height,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 110,
                          damping: 20,
                          mass: 0.85,
                        }}
                        rx="24"
                        fill="black"
                      />
                    ))}
                </mask>

                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#02041A" stopOpacity="0.96" />
                  <stop offset="45%" stopColor="#040989" stopOpacity="0.93" />
                  <stop offset="100%" stopColor="#02041A" stopOpacity="0.96" />
                </linearGradient>
              </defs>

              <rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill={`url(#${gradId})`}
                mask={`url(#${maskId})`}
                className="pointer-events-auto"
              />

              {spotlightBox &&
                (isMobile ? (
                  <rect
                    x={spotlightBox.x}
                    y={spotlightBox.y}
                    width={spotlightBox.width}
                    height={spotlightBox.height}
                    rx="18"
                    fill="none"
                    stroke="#5B80FF"
                    strokeWidth="2"
                    opacity="0.95"
                  />
                ) : (
                  <motion.rect
                    initial={false}
                    animate={{
                      x: spotlightBox.x,
                      y: spotlightBox.y,
                      width: spotlightBox.width,
                      height: spotlightBox.height,
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 110,
                      damping: 20,
                      mass: 0.85,
                    }}
                    rx="24"
                    fill="none"
                    stroke="#5B80FF"
                    strokeWidth="2.5"
                    opacity="0.95"
                    className="animate-pulse"
                  />
                ))}
            </svg>

            {/* 2. Ambient Işık Halkaları (Sadece masaüstünde — mobilde GPU yükü 0) */}
            {!isMobile && (
              <div className="hidden md:block fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-32 -right-32 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px]" />
                <div className="absolute -bottom-32 -left-32 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px]" />
              </div>
            )}

            {/* 3. Kutusuz Tipografi Metin Alanı */}
            <AnimatePresence mode="wait">
              <motion.div
                ref={handleTextBoxRef}
                key={`tour-${pageKey}-step-${currentStepIndex}`}
                initial={{ opacity: 0, y: isMobile ? 6 : 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: isMobile ? -6 : -12, transition: { duration: isMobile ? 0.1 : 0.18 } }}
                transition={{ duration: isMobile ? 0.15 : 0.32, ease: [0.22, 1, 0.36, 1] }}
                style={textPositionStyles}
                onClick={(e) => e.stopPropagation()}
                className="z-[100000] space-y-2.5 sm:space-y-3 pointer-events-auto select-none overscroll-contain touch-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <h3 className="text-lg sm:text-2xl lg:text-[28px] xl:text-[32px] font-normal text-white clash-title tracking-tight leading-tight">
                  {currentStep.title}
                </h3>

                <p className="text-[13px] sm:text-sm lg:text-[15.5px] text-white/90 leading-snug sm:leading-relaxed font-normal font-clash">
                  {currentStep.description}
                </p>

                <div className="flex items-center gap-2 sm:gap-3 pt-1 flex-wrap">
                  {currentStepIndex > 0 && (
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer md:backdrop-blur-md"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Önceki</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl bg-[#004BFA] hover:bg-[#003ad1] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-[#004BFA]/30 transition-colors cursor-pointer group"
                  >
                    <span>{currentStepIndex < activeSteps.length - 1 ? "Sonraki Adım" : "Turu Tamamla"}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white/85 hover:text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer md:backdrop-blur-md"
                  >
                    <span>Atla</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  {activeSteps.map((_, idx) => (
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
          </div>,
          document.body
        )}
    </>
  );
}
