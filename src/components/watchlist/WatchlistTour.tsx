'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, ArrowRight, ArrowLeft } from 'lucide-react';

interface TourStep {
  element: string;
  title: string;
  description: string;
  placement: 'left' | 'right' | 'top' | 'bottom';
}

interface WatchlistTourProps {
  className?: string;
}

const STORAGE_KEY = 'finai_watchlist_tour_seen';
const MOBILE_BREAKPOINT = 700;

export function WatchlistTour({ className = '' }: WatchlistTourProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [winSize, setWinSize] = useState({ width: 1440, height: 900 });
  const [isMounted, setIsMounted] = useState(false);
  const hasAutoStartedRef = useRef(false);

  const isMobile = winSize.width <= MOBILE_BREAKPOINT;

  useEffect(() => {
    setIsMounted(true);
    const updateSize = () => {
      setWinSize({ width: window.innerWidth, height: window.innerHeight });
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const steps: TourStep[] = useMemo(
    () => [
      {
        element: '#finai-watchlist-search',
        title: 'Portföy Dışı Hızlı BIST Takibi',
        description:
          'Portföyünde henüz bulunmayan BIST hisselerini buradan saniyeler içinde favorilere ekleyebilirsin. Zaten portföyünde olan hisseler "Portföyde" rozetiyle ayrıştırılır; böylece izleme listen her zaman saf fırsat radarı olarak kalır.',
        placement: 'bottom',
      },
      {
        element: '#finai-watchlist-kpi',
        title: 'Canlı Radar & Takip Listesi Nabzı',
        description:
          'Takip listendeki hisselerin günlük ortalama performansını, belirlediğin alım bölgesine giren fırsat sayısını, günün liderini ve yaklaşan bilanço/temettü olaylarını tek bakışta izle.',
        placement: 'bottom',
      },
      {
        element: '#finai-watchlist-groups',
        title: 'Çoklu Özel Listeler',
        description:
          'Aday hisselerini "Alım Fırsatı", "Temettü Adayları" veya "Bilanço Radarı" gibi kendi renkli listelerine ayırabilir, tek tıkla hazır şablonları kurabilirsin.',
        placement: 'bottom',
      },
      {
        element: '#finai-watchlist-tabs',
        title: '4 Boyutlu İstihbarat & VS Karşılaştırma',
        description:
          'İzleme Listesi sekmesinde hedef alım bandı, 52 haftalık konum, portföy sektör uyumu ve takibe aldığından beri getiriyi gör; 2–3 favoriyi seçip Kafa Kafaya (VS) karşılaştır. Diğer sekmelerden yalnızca favorilerine ait KAP, Takvim ve Haber akışını takip et.',
        placement: 'top',
      },
    ],
    []
  );

  const activeSteps = useMemo(() => {
    if (typeof document === 'undefined') return steps;
    return steps.filter((s) => Boolean(document.querySelector(s.element)));
  }, [steps, isOpen]);

  const currentStep = activeSteps[stepIdx] || steps[0];

  const measureCurrentStep = useCallback(() => {
    if (!isOpen || !currentStep) return;
    const el = document.querySelector(currentStep.element) as HTMLElement | null;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTargetRect(rect);
  }, [isOpen, currentStep]);

  // Scroll target smoothly into view when step changes
  useEffect(() => {
    if (!isOpen || !currentStep) return;
    const el = document.querySelector(currentStep.element) as HTMLElement | null;
    if (!el) return;

    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const t1 = setTimeout(measureCurrentStep, 120);
    const t2 = setTimeout(measureCurrentStep, 420);

    window.addEventListener('scroll', measureCurrentStep, { passive: true });
    window.addEventListener('resize', measureCurrentStep);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('scroll', measureCurrentStep);
      window.removeEventListener('resize', measureCurrentStep);
    };
  }, [isOpen, currentStep, measureCurrentStep]);

  // Auto-start after 750ms for first-time visitors or ?tour=true
  useEffect(() => {
    if (!isMounted || hasAutoStartedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const forceTour = params.get('tour') === 'true';
    const seen = localStorage.getItem(STORAGE_KEY) === 'true';

    if (forceTour || !seen) {
      hasAutoStartedRef.current = true;
      const timer = setTimeout(() => {
        const firstEl = document.querySelector(steps[0].element);
        if (firstEl) {
          setStepIdx(0);
          setIsOpen(true);
        }
      }, 750);
      return () => clearTimeout(timer);
    }
  }, [isMounted, steps]);

  const closeTour = useCallback(() => {
    setIsOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // ignore
    }
  }, []);

  const handleNext = useCallback(() => {
    if (stepIdx < activeSteps.length - 1) {
      setStepIdx((prev) => prev + 1);
    } else {
      closeTour();
    }
  }, [stepIdx, activeSteps.length, closeTour]);

  const handlePrev = useCallback(() => {
    if (stepIdx > 0) setStepIdx((prev) => prev - 1);
  }, [stepIdx]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeTour();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeTour, handleNext, handlePrev]);

  const pad = 10;
  const rx = 24;
  const holeX = targetRect ? Math.max(8, targetRect.left - pad) : 0;
  const holeY = targetRect ? Math.max(8, targetRect.top - pad) : 0;
  const holeW = targetRect ? Math.min(winSize.width - 16, targetRect.width + pad * 2) : 0;
  const holeH = targetRect ? Math.min(winSize.height - 16, targetRect.height + pad * 2) : 0;

  // Smart empty-space text placement
  const textPositionStyle = useMemo<React.CSSProperties>(() => {
    if (!targetRect) {
      return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)', maxWidth: 420 };
    }
    const spaceBelow = winSize.height - (holeY + holeH);
    const spaceAbove = holeY;

    if (isMobile || currentStep.placement === 'bottom' || currentStep.placement === 'top') {
      const placeBelow =
        currentStep.placement === 'top' ? spaceAbove < 210 && spaceBelow > spaceAbove : spaceBelow >= 210 || spaceBelow >= spaceAbove;

      if (placeBelow) {
        return {
          top: Math.min(winSize.height - 230, holeY + holeH + 22),
          left: isMobile ? 16 : Math.max(24, Math.min(holeX, winSize.width - 480)),
          maxWidth: isMobile ? 'calc(100vw - 32px)' : 440,
        };
      }
      return {
        bottom: Math.min(winSize.height - 200, winSize.height - holeY + 22),
        left: isMobile ? 16 : Math.max(24, Math.min(holeX, winSize.width - 480)),
        maxWidth: isMobile ? 'calc(100vw - 32px)' : 440,
      };
    }

    if (currentStep.placement === 'right' && winSize.width - (holeX + holeW) > 360) {
      return {
        top: Math.max(24, Math.min(holeY, winSize.height - 260)),
        left: holeX + holeW + 36,
        maxWidth: Math.min(420, winSize.width - (holeX + holeW) - 52),
      };
    }

    return {
      top: Math.max(24, Math.min(holeY, winSize.height - 260)),
      right: Math.max(24, winSize.width - holeX + 36),
      maxWidth: 420,
    };
  }, [targetRect, winSize, holeX, holeY, holeW, holeH, isMobile, currentStep]);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStepIdx(0);
          setIsOpen(true);
        }}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/35 text-xs font-semibold text-[#040989] dark:text-[#D6E4FF] hover:border-[#004BFA]/50 hover:bg-[#D6E4FF]/25 transition-all shadow-2xs min-h-[38px] ${className}`}
      >
        <Compass className="w-3.5 h-3.5 text-[#004BFA]" />
        <span>Sayfa Rehberi</span>
      </button>

      {isMounted &&
        isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] select-none"
            onClick={(e) => {
              if (targetRect) {
                const cx = e.clientX;
                const cy = e.clientY;
                const insideHole =
                  cx >= holeX && cx <= holeX + holeW && cy >= holeY && cy <= holeY + holeH;
                if (insideHole) return;
              }
              closeTour();
            }}
          >
            {/* FinAi Signature Gradient Overlay with SVG Cutout Mask */}
            <svg
              className="fixed inset-0 w-full h-full pointer-events-none"
              width={winSize.width}
              height={winSize.height}
            >
              <defs>
                <linearGradient id="finai-watchlist-tour-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#02041A" stopOpacity="0.92" />
                  <stop offset="50%" stopColor="#040989" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#02041A" stopOpacity="0.94" />
                </linearGradient>
                <mask id="finai-watchlist-tour-mask">
                  <rect width="100%" height="100%" fill="white" />
                  {targetRect && (
                    <motion.rect
                      initial={false}
                      animate={{ x: holeX, y: holeY, width: holeW, height: holeH }}
                      transition={{ type: 'spring', stiffness: 95, damping: 18, mass: 0.9 }}
                      rx={rx}
                      ry={rx}
                      fill="black"
                    />
                  )}
                </mask>
              </defs>

              <rect
                width="100%"
                height="100%"
                fill="url(#finai-watchlist-tour-grad)"
                mask="url(#finai-watchlist-tour-mask)"
              />

              {/* Glowing #5B80FF Focus Frame */}
              {targetRect && (
                <motion.rect
                  initial={false}
                  animate={{ x: holeX, y: holeY, width: holeW, height: holeH }}
                  transition={{ type: 'spring', stiffness: 95, damping: 18, mass: 0.9 }}
                  rx={rx}
                  ry={rx}
                  fill="none"
                  stroke="#5B80FF"
                  strokeWidth="2.5"
                  className="animate-pulse"
                />
              )}
            </svg>

            {/* Ambient Blue Glow Orbs */}
            <div className="fixed -top-40 -left-40 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px] pointer-events-none" />
            <div className="fixed -bottom-40 -right-40 w-[540px] h-[540px] bg-[#004BFA]/20 rounded-full blur-[140px] pointer-events-none" />

            {/* Zero-Box Floating Typography */}
            <div
              style={textPositionStyle}
              className="fixed z-10 text-white pointer-events-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep.element}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-3"
                >
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#D6E4FF]/80">
                    <span>
                      Adım {stepIdx + 1} / {activeSteps.length}
                    </span>
                    <span className="w-8 h-[1px] bg-[#5B80FF]/60" />
                    <span>Favoriler Rehberi</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-medium tracking-tight text-white drop-shadow-sm">
                    {currentStep.title}
                  </h3>

                  <p className="text-xs sm:text-sm leading-relaxed text-[#D6E4FF]/90 font-normal">
                    {currentStep.description}
                  </p>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-1.5">
                      {activeSteps.map((s, idx) => (
                        <button
                          key={s.element}
                          type="button"
                          aria-label={`Adım ${idx + 1}`}
                          onClick={() => setStepIdx(idx)}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === stepIdx
                              ? 'w-7 bg-[#5B80FF]'
                              : 'w-2 bg-white/30 hover:bg-white/60'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      {stepIdx > 0 && (
                        <button
                          type="button"
                          onClick={handlePrev}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-[#D6E4FF] hover:text-white hover:bg-white/10 transition-colors"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Önceki</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleNext}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#040989] hover:bg-[#D6E4FF] text-xs font-semibold transition-colors shadow-lg"
                      >
                        <span>
                          {stepIdx === activeSteps.length - 1 ? 'Tamamla' : 'Sonraki'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={closeTour}
                        className="px-2.5 py-2 rounded-xl text-xs font-medium text-white/70 hover:text-white transition-colors"
                      >
                        Geç
                      </button>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
