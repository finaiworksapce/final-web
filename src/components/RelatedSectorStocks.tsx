"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { sectorMapping } from "@/data/sectorMapping";
import { getSectorDefinitionByName } from "@/lib/seo-bilanco-shared";
import StockLogo from "./StockLogo";
import { FavoriteToggleButton } from "@/components/watchlist/FavoriteToggleButton";
import { Layers } from "lucide-react";

interface RelatedSectorStocksProps {
  currentSymbol: string;
  className?: string;
  maxCount?: number;
  variant?: "light" | "navy";
}

const POPULAR_SYMBOLS = new Set([
  "THYAO", "PGSUS", "TAVHL", "ASELS", "EREGL", "KRDMD", "TUPRS", "PETKM", "SASA", "HEKTS",
  "GARAN", "AKBNK", "ISCTR", "YKBNK", "VAKBN", "HALKB", "KCHOL", "SAHOL", "BIMAS", "MGROS",
  "SOKM", "SISE", "FROTO", "TOASO", "TCELL", "TTKOM", "ENKAI", "ASTOR", "KONTR", "CWENE",
  "EUPWR", "GESAN", "ODAS", "ZOREN", "ALARK", "ARCLK", "OYAKC", "CIMSA", "ISMEN", "TKFEN",
  "EKGYO", "ENJSA", "CCOLA", "MIATK", "REEDR", "TABGD", "CANTE", "BRSAN", "VESTL", "KOZAL"
]);

export default function RelatedSectorStocks({
  currentSymbol,
  className = "",
  maxCount = 8,
  variant = "light",
}: RelatedSectorStocksProps) {
  const symbol = (currentSymbol || "").toUpperCase().replace(".IS", "").trim();
  const sector = sectorMapping[symbol] || "Borsa İstanbul";
  const isNavy = variant === "navy";

  const peerStocks = useMemo(() => {
    const rawSector = sectorMapping[symbol];
    if (!rawSector) {
      return Array.from(POPULAR_SYMBOLS)
        .filter((s) => s !== symbol)
        .slice(0, maxCount);
    }

    const peers = Object.keys(sectorMapping).filter(
      (s) => s !== symbol && sectorMapping[s] === rawSector
    );

    peers.sort((a, b) => {
      const aPop = POPULAR_SYMBOLS.has(a) ? 1 : 0;
      const bPop = POPULAR_SYMBOLS.has(b) ? 1 : 0;
      return bPop - aPop;
    });

    return peers.slice(0, maxCount);
  }, [symbol, maxCount]);

  if (peerStocks.length === 0) return null;

  const sectorDef = getSectorDefinitionByName(sector);

  return (
    <section
      className={
        isNavy
          ? `bg-gradient-to-br from-[#02041A] via-[#040989] to-[#0E1E38] border border-blue-900/60 text-white rounded-3xl p-6 shadow-xl space-y-4 ${className}`
          : `bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xl space-y-4 ${className}`
      }
    >
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b ${
          isNavy ? "border-white/15" : "border-slate-100"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={
              isNavy
                ? "p-2 bg-white/10 text-sky-300 rounded-xl"
                : "p-2 bg-blue-50 text-blue-700 rounded-xl"
            }
          >
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h3
              className={`text-base sm:text-lg font-bold tracking-tight ${
                isNavy ? "text-white" : "text-[#0E1E38]"
              }`}
            >
              {sector} Sektöründeki Diğer Hisseler
            </h3>
            <p
              className={`text-xs font-normal ${
                isNavy ? "text-blue-200/80" : "text-slate-500"
              }`}
            >
              {symbol} ile aynı sektörde yer alan şirketler ve bilanço karşılaştırmaları
            </p>
          </div>
        </div>
        {sectorDef ? (
          <Link
            href={`/varlik/sektor/${sectorDef.slug}`}
            className={
              isNavy
                ? "text-xs font-semibold px-3 py-1.5 bg-white text-[#040989] hover:bg-blue-50 rounded-lg self-start sm:self-auto transition-colors"
                : "text-xs font-semibold px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-[#0E1E38] hover:text-white rounded-lg self-start sm:self-auto transition-colors"
            }
          >
            {sector} Bilançoları →
          </Link>
        ) : (
          <span
            className={
              isNavy
                ? "text-xs font-semibold px-2.5 py-1 bg-white/10 text-blue-100 rounded-lg self-start sm:self-auto"
                : "text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg self-start sm:self-auto"
            }
          >
            {sector}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-1">
        {peerStocks.map((peer) => (
          <div key={peer} className="relative group">
            <div className="absolute top-1.5 right-1.5 z-10">
              <FavoriteToggleButton
                symbol={peer}
                variant="icon"
                className="w-6 h-6 rounded-lg"
              />
            </div>
            <Link
              href={`/varlik/${peer}`}
              className={
                isNavy
                  ? "flex flex-col items-center justify-center p-3 pt-4 rounded-2xl border border-white/15 bg-white/10 hover:bg-white/20 hover:border-white/35 transition-all duration-200 text-center backdrop-blur-sm h-full"
                  : "flex flex-col items-center justify-center p-3 pt-4 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-white hover:border-blue-500 hover:shadow-md transition-all duration-200 text-center h-full"
              }
              title={`${peer} Hisse ve Bilanço Analizi`}
            >
              <StockLogo
                symbol={peer}
                className={
                  isNavy
                    ? "w-10 h-10 rounded-full ring-2 ring-white/20 group-hover:ring-sky-300 group-hover:scale-105 transition-all mb-2 bg-white"
                    : "w-10 h-10 rounded-full ring-2 ring-slate-100 group-hover:ring-blue-400 group-hover:scale-105 transition-all mb-2"
                }
              />
              <span
                className={
                  isNavy
                    ? "text-sm font-bold text-white group-hover:text-sky-200 transition-colors"
                    : "text-sm font-bold text-[#0E1E38] group-hover:text-blue-600 transition-colors"
                }
              >
                {peer}
              </span>
              <span
                className={
                  isNavy
                    ? "text-[10px] text-blue-200/75 font-medium group-hover:text-white truncate max-w-[80px]"
                    : "text-[10px] text-slate-400 font-medium group-hover:text-slate-600 truncate max-w-[80px]"
                }
              >
                Analiz & Grafik
              </span>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
