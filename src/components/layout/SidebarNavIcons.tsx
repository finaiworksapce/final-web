"use client";

import React from "react";

export interface NavEmblemProps {
  className?: string;
}

/**
 * FinAi Zarif & Birbirinden Ayrışan Menü Simgeleri
 * 24x24 hassas ızgara, 1.5px ince mimari çizgiler ve her öğe için tamamen özgün siluet.
 */

/** Ana Sayfa: Açık kemerli zarif mimari ev silueti */
export function NavHomeEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.75 10.75L11.22 4.45C11.67 4.07 12.33 4.07 12.78 4.45L20.25 10.75"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.75 9.5V18.25C5.75 19.22 6.53 20 7.5 20H16.5C17.47 20 18.25 19.22 18.25 18.25V9.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.75 20V14.75C9.75 13.51 10.76 12.5 12 12.5C13.24 12.5 14.25 13.51 14.25 14.75V20"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Portföyüm: İnce ayrık dilimli daire portföy halkası */
export function NavPortfolioEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M11 4.35A7.75 7.75 0 1 0 19.65 13H11V4.35Z"
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 3.55A7.45 7.45 0 0 1 20.45 10H14V3.55Z"
        fill="currentColor"
        fillOpacity="0.3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Favorilerim: Zarif ince kurdele/bayrak silueti */
export function NavFavoritesEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.75 4.25C6.75 3.7 7.2 3.25 7.75 3.25H16.25C16.8 3.25 17.25 3.7 17.25 4.25V20.25L12 16.4L6.75 20.25V4.25Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="9.25" r="1.35" fill="currentColor" />
    </svg>
  );
}

/** FinAi Akademi: Minimalist akademik kep + zarif püskül */
export function NavAcademyEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 4.5L3 9L12 13.5L21 9L12 4.5Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.75 11.2V15.9C6.75 17.15 9.1 18.6 12 18.6C14.9 18.6 17.25 17.15 17.25 15.9V11.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M20.75 9.4V15.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="20.75" cy="16.4" r="1.05" fill="currentColor" />
    </svg>
  );
}

/** Hisseler: Akıcı yükselen borsa trend çizgisi + zirve noktası (kutu bar yerine) */
export function NavStocksEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.75 16.75L8.75 11.75L12.5 14.75L19.75 6.75"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.25 6.75H19.75V11.25"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.75 19.75H20.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
  );
}

/** Sektörler: 3 ince perspektif katman prizması */
export function NavSectorsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 4L20 8.25L12 12.5L4 8.25L12 4Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.25 12.25L12 16.35L19.75 12.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.25 16L12 20.1L19.75 16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.6"
      />
    </svg>
  );
}

/** Takvim: Minimalist ince çerçeve + tek vurgulu tarih dairesi */
export function NavCalendarEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="4.25"
        y="5.5"
        width="15.5"
        height="14.25"
        rx="2.75"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4.25 9.75H19.75M8.5 3.75V6.5M15.5 3.75V6.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="9.25" cy="14.25" r="1.5" fill="currentColor" />
      <path d="M13 14.25H16.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.65" />
    </svg>
  );
}

/** Haberler: Zarif küresel yayın / bülten ikonu (dosya kutusu yerine küre/meridyen yayın) */
export function NavNewsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <ellipse cx="12" cy="12" rx="3.75" ry="8" stroke="currentColor" strokeWidth="1.4" />
      <path d="M4.5 9.25H19.5M4.5 14.75H19.5" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.7" />
    </svg>
  );
}

/** KAP Akışı: Resmi onaylı kalkan / mühür amblemi (düz dosya yerine) */
export function NavKapEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5L18.75 6.25V11.6C18.75 15.85 15.88 19.25 12 20.5C8.12 19.25 5.25 15.85 5.25 11.6V6.25L12 3.5Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M9.1 12.1L11.1 14.1L15.1 9.9"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Bildirimler: İnce klasik çan + zarif nokta */
export function NavNotificationsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 10.5C6.5 7.46 8.96 5 12 5C15.04 5 17.5 7.46 17.5 10.5V14.2L19 16.35C19.28 16.75 19 17.3 18.5 17.3H5.5C5 17.3 4.72 16.75 5 16.35L6.5 14.2V10.5Z"
        fill="currentColor"
        fillOpacity="0.13"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M9.8 18.25C10.15 19.45 11 20.2 12 20.2C13 20.2 13.85 19.45 14.2 18.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="17.5" cy="5.75" r="1.9" fill="currentColor" />
    </svg>
  );
}

/** Ayarlar: Zarif 6-kol minimalist çark halkası */
export function NavSettingsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="3.25"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M12 4V6.25M12 17.75V20M5.07 8L7.02 9.12M16.98 14.88L18.93 16M5.07 16L7.02 14.88M16.98 9.12L18.93 8"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="6.75" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.6" />
    </svg>
  );
}
