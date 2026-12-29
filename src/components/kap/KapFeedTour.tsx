'use client';

import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, ArrowRight, ArrowLeft } from 'lucide-react';

interface StepConfig {
  element: string;
  title: string;
  description: string;
  placement: 'left' | 'right' | 'top' | 'bottom';
}

const STORAGE_KEY = 'finai_kap_tour_seen';
const MOBILE_BREAKPOINT = 700;

function sameRect(a: DOMRect | null, b: DOMRect): boolean {
  return (
    !!a &&
    Math.abs(a.left - b.left) < 1 &&
    Math.abs(a.top - b.top) < 1 &&
    Math.abs(a.width - b.width) < 1 &&
    Math.abs(a.height - b.height) < 1
  );
}

export function KapFeedTour({ className = '' }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [windowDimensions, setWindowDimensions] = useState({ width: 1440, height: 900 });
  const [isMounted, setIsMounted] = useState(false);
  const hasAutoStartedRef = useRef(false);

  const isMobile = windowDimensions.width <= MOBILE_BREAKPOINT;

  useEffect(() => {
    setIsMounted(true);
    const updateSize = () =>
      setWindowDimensions({ width: window.innerWidth, height: window.innerHeight });
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const allSteps: StepConfig[] = useMemo(
    () => [
      {
        element: '#finai-kap-filters',
        title: 'Önemli Bildirimler & Kategori Filtresi',
        description:
          'Varsayılan "Önemli Bildirimler" görünümü; devre kesici ve rutin bono bildirimlerini gizleyerek yalnızca fiyatı etkileyebilecek açıklamaları öne çıkarır. Dilerseniz "Tüm KAP Akışı"na geçebilir veya kategori ve hisse koduyla Türkçe karakter duyarlı arama yapabilirsiniz.',
        placement: 'bottom',
      },
      {
        element: '#finai-kap-list',
        title: 'Kronolojik Bildirim Akışı',
        description:
          'Borsa İstanbul şirketlerinin en güncel bildirimleri tarih sırasıyla burada listelenir. Herhangi bir satıra tıklayarak resmi bildirim içeriğini ve tablolarını inceleyebilir, hisse koduna tıklayarak doğrudan ilgili hissenin KAP sekmesine geçebilirsiniz.',
        placement: 'right',
      },
      {
        element: '#finai-kap-reader',
        title: 'Resmi Metin, Tablolar ve Kaynaklar',
        description:
          'Seçtiğiniz bildirimin temizlenmiş Türkçe metni, kâr payı veya geri alım tabloları, varsa ekli PDF dokümanları ve resmi KAP bağlantıları bu alanda açılır. Dilerseniz bildirimin doğrudan bağlantısını kopyalayıp paylaşabilirsiniz.',
        placement: 'left',
      },
    ],
    []
  );

  // Filter steps to only elements currently visible in DOM (e.g. reader is modal on mobile)
  const steps = useMemo(() => {
    if (typeof document === 'undefined') return allSteps;
    const visible = allSteps.filter((s) => {
      const el = document.querySelector(s.element) as HTMLElement | null;
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    return visible.length > 0 ? visible : allSteps.slice(0, 2);
  }, [allSteps, isOpen, windowDimensions.width]);

  const measureCurrentStep = useCallback(
    (idx: number) => {
      const step = steps[idx];
      if (!step || typeof document === 'undefined') return;
      const el = document.querySelector(step.element) as HTMLElement | null;
      if (!el) return;

      el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'center' });
      const rect = el.getBoundingClientRect();
      setTargetRect((prev) => (sameRect(prev, rect) ? prev : rect));
    },
    [steps]
  );

  useLayoutEffect(() => {
    if (!isOpen) return;
    measureCurrentStep(currentStepIndex);
    const t = window.setTimeout(() => measureCurrentStep(currentStepIndex), 120);
    return () => window.clearTimeout(t);
  }, [isOpen, currentStepIndex, measureCurrentStep, windowDimensions.width, windowDimensions.height]);

  const handleClose = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {}
    setIsOpen(false);
  }, []);

  const handleNext = useCallback(() => {
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((p) => p + 1);
    } else {
      handleClose();
    }
  }, [currentStepIndex, steps.length, handleClose]);

  const handlePrev = useCallback(() => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((p) => p - 1);
    }
  }, [currentStepIndex]);

  const handleStart = useCallback(() => {
    setCurrentStepIndex(0);
    setIsOpen(true);
  }, []);

  // Auto-open on ?tour=true or for newly registered logged-in users after 750ms
  useEffect(() => {
    if (typeof window === 'undefined' || hasAutoStartedRef.current) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const forceTour = params.get('tour') === 'true';
      const hasSeen = localStorage.getItem(STORAGE_KEY) === 'true';
      const hasAuthCookie = document.cookie.includes('sb-');

      if (!forceTour && (hasSeen || !hasAuthCookie)) {
        hasAutoStartedRef.current = true;
        return;
      }

      const timer = window.setTimeout(() => {
        if (hasAutoStartedRef.current) return;
        hasAutoStartedRef.current = true;
        setCurrentStepIndex(0);
        setIsOpen(true);
      }, 750);
      return () => window.clearTimeout(timer);
    } catch {
      // ignore
    }
  }, []);

  // Keyboard navigation + body scroll lock while tour is active
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, handleClose, handleNext, handlePrev]);

  const currentStep = steps[currentStepIndex];

  const getTextPosition = (): React.CSSProperties => {
    if (!targetRect || !currentStep) {
      return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)', maxWidth: 420 };
    }
    const { width: winW, height: winH } = windowDimensions;
    const desktop = winW >= 1024;

    if (!desktop || isMobile) {
      const spaceBelow = winH - targetRect.bottom;
      const top = spaceBelow > 230 ? Math.min(targetRect.bottom + 20, winH - 220) : Math.max(20, targetRect.top - 220);
      return {
        top,
        left: 16,
        right: 16,
        maxWidth: 'calc(100vw - 32px)',
      };
    }

    if (currentStep.placement === 'right' && winW - targetRect.right > 380) {
      return {
        top: Math.max(32, Math.min(targetRect.top + 16, winH - 280)),
        left: targetRect.right + 36,
        maxWidth: Math.min(440, winW - targetRect.right - 56),
      };
    }
    if (currentStep.placement === 'left' && targetRect.left > 380) {
      return {
        top: Math.max(32, Math.min(targetRect.top + 16, winH - 280)),
        right: winW - targetRect.left + 36,
        maxWidth: Math.min(440, targetRect.left - 56),
      };
    }
    if (currentStep.placement === 'top' && targetRect.top > 240) {
      return {
        bottom: winH - targetRect.top + 28,
        left: Math.max(32, targetRect.left),
        maxWidth: 480,
      };
    }
    return {
      top: Math.min(targetRect.bottom + 24, winH - 240),
      left: Math.max(32, targetRect.left),
      maxWidth: 480,
    };
  };

  const pad = 10;
  const rx = targetRect ? Math.max(0, targetRect.left - pad) : 0;
  const ry = targetRect ? Math.max(0, targetRect.top - pad) : 0;
  const rw = targetRect ? Math.min(windowDimensions.width - rx, targetRect.width + pad * 2) : 0;
  const rh = targetRect ? Math.min(windowDimensions.height - ry, targetRect.height + pad * 2) : 0;

  return (
    <>
      <button
        type="button"
        onClick={handleStart}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/[0.04] hover:bg-slate-50 dark:hover:bg-white/[0.08] border border-slate-200/80 dark:border-white/10 text-[#0E1E38] dark:text-slate-200 transition-colors font-medium text-xs cursor-pointer ${className}`}
      >
        <Compass className="w-3.5 h-3.5 text-[#004BFA] dark:text-blue-400" />
        <span>Sayfa Rehberi</span>
      </button>

      {isMounted &&
        isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] select-none"
            role="dialog"
            aria-modal="true"
            aria-label="KAP Haber Akışı Sayfa Rehberi"
            onClick={(e) => {
              if (targetRect) {
                const inside =
                  e.clientX >= targetRect.left - 8 &&
                  e.clientX <= targetRect.right + 8 &&
                  e.clientY >= targetRect.top - 8 &&
                  e.clientY <= targetRect.bottom + 8;
                if (inside) return;
              }
              handleClose();
            }}
          >
            {/* FinAi İmza Gradyanlı SVG Maskesi + Parlayan #5B80FF Odak Çerçevesi */}
            <svg className="fixed inset-0 w-full h-full pointer-events-none">
              <defs>
                <linearGradient id="finai-kap-tour-bg" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#02041A" stopOpacity="0.90" />
                  <stop offset="50%" stopColor="#040989" stopOpacity="0.86" />
                  <stop offset="100%" stopColor="#02041A" stopOpacity="0.92" />
                </linearGradient>
                <mask id="finai-kap-tour-mask">
                  <rect width="100%" height="100%" fill="white" />
                  {targetRect && (
                    <motion.rect
                      initial={false}
                      animate={{ x: rx, y: ry, width: rw, height: rh }}
                      transition={{ type: 'spring', stiffness: 95, damping: 18, mass: 0.9 }}
                      rx={24}
                      ry={24}
                      fill="black"
                    />
                  )}
                </mask>
              </defs>
              <rect width="100%" height="100%" fill="url(#finai-kap-tour-bg)" mask="url(#finai-kap-tour-mask)" />
              {targetRect && (
                <motion.rect
                  initial={false}
                  animate={{ x: rx, y: ry, width: rw, height: rh }}
                  transition={{ type: 'spring', stiffness: 95, damping: 18, mass: 0.9 }}
                  rx={24}
                  ry={24}
                  fill="none"
                  stroke="#5B80FF"
                  strokeWidth={2.5}
                  className="animate-pulse"
                />
              )}
            </svg>

            {/* Ambient Mavi Işıma */}
            <div className="fixed -top-40 -right-40 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px] pointer-events-none" />
            <div className="fixed -bottom-40 -left-40 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px] pointer-events-none" />

            {/* Kutusuz Saf Tipografi Katmanı */}
            <div
              className="fixed z-10 pointer-events-auto"
              style={getTextPosition()}
              onClick={(e) => e.stopPropagation()}
            >
              <AnimatePresence mode="wait">
                {currentStep && (
                  <motion.div
                    key={currentStepIndex}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-3.5 text-white font-sans"
                  >
                    <div className="flex items-center gap-2 text-xs text-blue-300 font-medium tracking-wide uppercase">
                      <span>
                        Adım {currentStepIndex + 1} / {steps.length}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-normal text-white leading-snug tracking-tight">
                      {currentStep.title}
                    </h3>
                    <p className="text-sm text-blue-100/90 leading-relaxed font-normal">
                      {currentStep.description}
                    </p>

                    <div className="pt-2 flex flex-wrap items-center gap-3">
                      {currentStepIndex > 0 && (
                        <button
                          type="button"
                          onClick={handlePrev}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-blue-100 hover:text-white border border-white/20 hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Önceki</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[#004BFA] hover:bg-blue-500 text-white transition-colors cursor-pointer"
                      >
                        <span>{currentStepIndex === steps.length - 1 ? 'Tamamla' : 'Sonraki Adım'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleClose}
                        className="text-xs text-blue-200/75 hover:text-white transition-colors cursor-pointer ml-1"
                      >
                        Kapat (Esc)
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
