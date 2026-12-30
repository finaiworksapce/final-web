'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface WatchlistFlagIconProps {
  filled?: boolean;
  className?: string;
}

/**
 * FinAi İzleme Listesi / Favori Yatay Bayrak Simgesi
 * TradingView tarzı çentikli yatay bayrak geometrisi — kırmızı yerine FinAi imza menü rengi (#040989 / #004BFA).
 */
export function WatchlistFlagIcon({
  filled = false,
  className = 'w-4 h-4',
}: WatchlistFlagIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={cn('shrink-0 transition-transform', className)}
      aria-hidden="true"
    >
      <path
        d="M3.5 5.5H20L16.25 12L20 18.5H3.5V5.5Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
