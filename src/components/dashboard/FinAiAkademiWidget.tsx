"use client";

import React from "react";
import Link from "next/link";
import { GraduationCap, ArrowRight } from "lucide-react";
import { getActiveAcademyTopics } from "@/data/academy/unit-1";

export interface FinAiAkademiWidgetProps {
  expanded?: boolean;
  banner?: boolean;
}

export function FinAiAkademiWidget({ expanded = false, banner = false }: FinAiAkademiWidgetProps) {
  const activeCount = getActiveAcademyTopics().length;

  return (
    <Link
      href="/akademi"
      className={`cursor-pointer bg-gradient-to-br from-[#02041A] via-[#040989] to-[#02041A] text-white shadow-xl shadow-[#0E1E38]/20 relative overflow-hidden flex flex-col justify-between group rounded-2xl min-[360px]:rounded-3xl font-clash transition-all duration-300 hover:shadow-2xl ${
        banner
          ? "min-h-[168px] sm:min-h-[182px] p-4 sm:p-5"
          : expanded
          ? "h-[380px] min-[360px]:h-[395px] xl:h-[420px] 2xl:h-[450px] p-5 sm:p-7"
          : "h-full p-3 min-[360px]:p-4 sm:p-5 min-h-[220px] min-[360px]:min-h-[250px]"
      }`}
    >
      {/* Akademi Özgün Mimari Arka Plan Motifi (Lacivert Palet Korunur, Dalgalı Borsa Çizgisi Yerine Geometrik Yörünge & Bilgi Basamakları) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <svg viewBox="0 0 560 220" className="w-full h-full" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          <defs>
            <pattern id="akademiDotMatrix" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#93C5FD" fillOpacity="0.16" />
            </pattern>
            <radialGradient id="akademiGlowOrb" cx="85%" cy="50%" r="48%">
              <stop offset="0%" stopColor="#5B80FF" stopOpacity="0.28" />
              <stop offset="65%" stopColor="#004BFA" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#02041A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="akademiStepFill" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#5B80FF" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.24" />
            </linearGradient>
          </defs>

          {/* İnce Nokta Matrisi (Sağ Yarım Küre) */}
          <rect x="240" y="0" width="320" height="220" fill="url(#akademiDotMatrix)" />
          <rect x="0" y="0" width="560" height="220" fill="url(#akademiGlowOrb)" />

          {/* Eş Merkezli Mimari Yörünge Yayları */}
          <circle cx="485" cy="110" r="62" fill="none" stroke="#93C5FD" strokeOpacity="0.18" strokeWidth="1" />
          <circle cx="485" cy="110" r="102" fill="none" stroke="#5B80FF" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="485" cy="110" r="146" fill="none" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1" />

          {/* Yükselen Bilgi / Ünite Basamakları */}
          <rect x="386" y="138" width="22" height="58" rx="4" fill="url(#akademiStepFill)" stroke="#93C5FD" strokeOpacity="0.22" strokeWidth="1" />
          <rect x="420" y="112" width="22" height="84" rx="4" fill="url(#akademiStepFill)" stroke="#93C5FD" strokeOpacity="0.26" strokeWidth="1" />
          <rect x="454" y="84" width="22" height="112" rx="4" fill="url(#akademiStepFill)" stroke="#93C5FD" strokeOpacity="0.32" strokeWidth="1" />
          <rect x="488" y="54" width="22" height="142" rx="4" fill="url(#akademiStepFill)" stroke="#FFFFFF" strokeOpacity="0.34" strokeWidth="1" />

          {/* Köşe Çapraz Mimari Işın */}
          <line x1="360" y1="196" x2="536" y2="28" stroke="#93C5FD" strokeOpacity="0.2" strokeWidth="1" />
          <circle cx="500" cy="40" r="3" fill="#93C5FD" fillOpacity="0.7" />
        </svg>
      </div>

      <div className="relative z-10 flex flex-col justify-between h-full">
        {/* 1. Üst Başlık */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-1.5">
            <h3 className="clash-subtitle font-[325] text-white tracking-tight text-[11px] min-[360px]:text-xs sm:text-[13px]">
              FinAi Akademi
            </h3>
          </div>
        </div>

        {/* 2. Orta Büyük Başlık & Tasarım */}
        <div className={`my-auto ${banner ? "py-1.5" : "py-3"}`}>
          <div className="flex items-baseline gap-2">
            <span
              className={`clash-title font-[500] text-white tracking-tight ${
                banner
                  ? "text-2xl sm:text-3xl"
                  : expanded
                  ? "text-3xl sm:text-4xl xl:text-5xl"
                  : "text-2xl min-[360px]:text-3xl sm:text-4xl"
              }`}
            >
              FinAi Akademi
            </span>
          </div>
          <p
            className={`clash-desc font-[225] text-white/85 ${
              banner ? "text-xs mt-1" : expanded ? "text-sm sm:text-base mt-2.5" : "text-xs mt-1.5"
            }`}
          >
            Ücretsiz Finansal Okuryazarlık · {activeCount} İnteraktif Ders Aktif
          </p>
        </div>

        {/* 3. Alt Durum Çubuğu */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs clash-subtitle font-[325] text-white">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[11px] text-white/90">Kişisel Finans & Yatırım Temelleri</span>
          </div>
          <span className="text-[11px] text-white font-medium flex items-center gap-1 group-hover:translate-x-0.5 transition-transform shrink-0">
            <span>Derse Geç</span>
            <ArrowRight className="w-3 h-3 text-white" />
          </span>
        </div>
      </div>
    </Link>
  );
}
