"use client";

import React from "react";

export interface NavEmblemProps {
  className?: string;
}

/**
 * FinAi Özel Duotone Menü Amblemleri
 * 24x24 geometrik ızgara, çift katmanlı (duotone) dolgu ve net 1.75px çizgi standardı.
 */

export function NavHomeEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 10.6L11.2 4.9C11.66 4.51 12.34 4.51 12.8 4.9L19.5 10.6V18.5C19.5 19.33 18.83 20 18 20H6C5.17 20 4.5 19.33 4.5 18.5V10.6Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <path
        d="M3.5 11L11.18 4.54C11.65 4.14 12.35 4.14 12.82 4.54L20.5 11"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.25 10.25V18.5C5.25 19.33 5.92 20 6.75 20H17.25C18.08 20 18.75 19.33 18.75 18.5V10.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="9.75"
        y="13.5"
        width="4.5"
        height="6.5"
        rx="1.25"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function NavPortfolioEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M11.25 4.25C6.83 4.62 3.5 8.33 3.5 12.85C3.5 17.63 7.37 21.5 12.15 21.5C16.67 21.5 20.38 18.17 20.75 13.75H11.25V4.25Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.25 3.5C17.85 3.88 20.62 6.65 21 10.25H14.25V3.5Z"
        fill="currentColor"
        fillOpacity="0.38"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function NavFavoritesEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5L14.62 8.81L20.48 9.66L16.24 13.79L17.24 19.63L12 16.87L6.76 19.63L7.76 13.79L3.52 9.66L9.38 8.81L12 3.5Z"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12.25" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function NavAcademyEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 4L2.75 8.75L12 13.5L21.25 8.75L12 4Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.25 11.2V16.1C6.25 17.4 8.82 19 12 19C15.18 19 17.75 17.4 17.75 16.1V11.2"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 9.25V15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="21" cy="16.25" r="1.25" fill="currentColor" />
    </svg>
  );
}

export function NavStocksEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="4"
        y="12"
        width="3.6"
        height="7.5"
        rx="1.1"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path d="M5.8 9.2V12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <rect
        x="10.2"
        y="8.5"
        width="3.6"
        height="11"
        rx="1.1"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path d="M12 5.5V8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <rect
        x="16.4"
        y="5"
        width="3.6"
        height="14.5"
        rx="1.1"
        fill="currentColor"
        fillOpacity="0.4"
        stroke="currentColor"
        strokeWidth="1.65"
      />
      <path d="M18.2 3.2V5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function NavSectorsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 3.5L20.25 8L12 12.5L3.75 8L12 3.5Z"
        fill="currentColor"
        fillOpacity="0.26"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.75 12.25L12 16.75L20.25 12.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.75 16.25L12 20.75L20.25 16.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.72"
      />
    </svg>
  );
}

export function NavCalendarEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 9.25H20V18.25C20 19.35 19.1 20.25 18 20.25H6C4.9 20.25 4 19.35 4 18.25V9.25Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <rect
        x="4"
        y="5.25"
        width="16"
        height="15"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M4 9.5H20M8.25 3.5V6.5M15.75 3.5V6.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <rect x="7.5" y="12.5" width="3" height="2.75" rx="0.75" fill="currentColor" />
      <rect x="13.5" y="12.5" width="3" height="2.75" rx="0.75" fill="currentColor" fillOpacity="0.45" />
    </svg>
  );
}

export function NavNewsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 6C4 4.9 4.9 4 6 4H16.5C17.6 4 18.5 4.9 18.5 6V18.5C18.5 19.33 17.83 20 17 20H5.5C4.67 20 4 19.33 4 18.5V6Z"
        fill="currentColor"
        fillOpacity="0.15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 8.5H20C20.55 8.5 21 8.95 21 9.5V17.75C21 19 20 20 18.75 20H17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="7.25" y="7.5" width="4.5" height="4.25" rx="0.9" fill="currentColor" fillOpacity="0.45" />
      <path
        d="M13.5 8.25H15.5M13.5 11H15.5M7.25 14.5H15.5M7.25 17H13"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function NavKapEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 4.75C5 3.92 5.67 3.25 6.5 3.25H14.25L19 8V19.25C19 20.08 18.33 20.75 17.5 20.75H6.5C5.67 20.75 5 20.08 5 19.25V4.75Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M14 3.5V8.25H18.75"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.25 12.25L10.35 14.35L14.75 10"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.25 17.25H15.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

export function NavNotificationsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.25 10.25C6.25 7.07 8.82 4.5 12 4.5C15.18 4.5 17.75 7.07 17.75 10.25V14.25L19.4 16.45C19.72 16.88 19.41 17.5 18.88 17.5H5.12C4.59 17.5 4.28 16.88 4.6 16.45L6.25 14.25V10.25Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M9.75 18.25C10.1 19.55 10.97 20.4 12 20.4C13.03 20.4 13.9 19.55 14.25 18.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle cx="17.5" cy="5.5" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function NavSettingsEmblem({ className = "w-5 h-5" }: NavEmblemProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 7.5H19.5M4.5 12H19.5M4.5 16.5H19.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      <circle cx="9" cy="7.5" r="2.25" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="15.25" cy="12" r="2.25" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="10.5" cy="16.5" r="2.25" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.75" />
    </svg>
  );
}
