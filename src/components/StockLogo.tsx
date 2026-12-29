"use client";

import React, { useState } from "react";
import stockLogosData from "@/data/stock-logos.json";
import { cn } from "@/lib/utils";

const stockLogosMap: Record<string, { dosya: string }> = stockLogosData as any;

export interface StockLogoProps {
  symbol: string;
  logoId?: string | null;
  className?: string;
  alt?: string;
  showFallbackText?: boolean;
}

/**
 * Returns true if the symbol is a verified BIST equity stock in our catalog
 * (prevents linking non-equity fund/bond/issuer codes like YATVK, OPET, ROP to empty stock pages).
 */
export function isVerifiedBistStock(rawSymbol: string): boolean {
  if (!rawSymbol) return false;
  const clean = rawSymbol
    .toUpperCase()
    .replace(/\.IS$/, "")
    .replace(/^BIST:/, "")
    .trim();
  return Boolean(stockLogosMap[clean]);
}

/**
 * Returns the public URL path for a given stock symbol if present in catalog.
 */
export function getStockLogoUrl(rawSymbol: string): string | null {
  if (!rawSymbol) return null;
  const clean = rawSymbol
    .toUpperCase()
    .replace(/\.IS$/, "")
    .replace(/^BIST:/, "")
    .trim();

  const entry = stockLogosMap[clean];
  if (entry?.dosya) {
    return `/logos/${entry.dosya}`;
  }
  return null;
}

export function StockLogo({
  symbol,
  logoId,
  className = "w-10 h-10",
  alt,
  showFallbackText = true
}: StockLogoProps) {
  const [hasError, setHasError] = useState(false);
  const clean = (symbol || "")
    .toUpperCase()
    .replace(/\.IS$/, "")
    .replace(/^BIST:/, "")
    .trim();

  const localLogo = getStockLogoUrl(clean);
  const tvLogo = logoId ? `https://s3-symbol-logo.tradingview.com/${logoId}.svg` : null;
  const logoUrl = localLogo || tvLogo;

  // When exact logo file exists and hasn't errored
  if (logoUrl && !hasError) {
    return (
      <div
        className={cn(
          "rounded-full overflow-hidden shrink-0 aspect-square flex items-center justify-center bg-white shadow-xs select-none p-0.5",
          className
        )}
      >
        <img
          src={logoUrl}
          alt={alt || `${clean} Logo`}
          loading="lazy"
          decoding="async"
          onError={() => setHasError(true)}
          className="w-full h-full object-contain rounded-full"
        />
      </div>
    );
  }

  // Graceful circular fallback badge
  return (
    <div
      className={cn(
        "rounded-full shrink-0 aspect-square flex items-center justify-center font-normal text-white bg-gradient-to-br from-[#0E1E38] to-blue-600 shadow-xs select-none",
        className
      )}
      title={clean}
    >
      {showFallbackText ? (
        <span className="text-[10px] font-normal uppercase tracking-tight">
          {clean.slice(0, 2) || "•"}
        </span>
      ) : null}
    </div>
  );
}

export default StockLogo;
