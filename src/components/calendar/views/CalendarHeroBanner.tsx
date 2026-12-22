"use client";

import React from "react";
import { ArrowLeft } from "lucide-react";

export type CalendarBannerTheme = "master" | "economic" | "earnings" | "ipo" | "dividends" | "capital";

interface CalendarHeroBannerProps {
    theme: CalendarBannerTheme;
    title: string;
    subtitle?: string;
    showBackButton?: boolean;
    onBack?: () => void;
    children?: React.ReactNode;
}

const THEME_STYLES: Record<CalendarBannerTheme, { container: string; title: string; subtitle: string; backBtn: string }> = {
    master: {
        container:
            "bg-gradient-to-b from-[#DCEAFE]/85 via-[#EDF4FF]/70 to-white dark:from-[#0C1D42] dark:via-[#081331] dark:to-[#02041A] border-b border-slate-200/70 dark:border-slate-800/80",
        title: "text-[#0E1E38] dark:text-white",
        subtitle: "text-slate-600 dark:text-slate-300",
        backBtn:
            "bg-white/80 hover:bg-white text-[#0E1E38] border border-slate-200/80 dark:bg-slate-900/70 dark:text-slate-100 dark:border-slate-700",
    },
    economic: {
        container:
            "bg-[linear-gradient(115deg,#F3F6FB_0%,#E2E9F6_48%,#8C9DBB_78%,#1B2D52_100%)] dark:bg-[linear-gradient(115deg,#0B142E_0%,#0F1F44_55%,#04091E_100%)] border-b border-slate-200/70 dark:border-slate-800/80",
        title: "text-[#0E1E38] dark:text-white",
        subtitle: "text-slate-700 dark:text-slate-300",
        backBtn:
            "bg-white/85 hover:bg-white text-[#0E1E38] border border-slate-200/90 dark:bg-slate-900/80 dark:text-slate-100 dark:border-slate-700",
    },
    earnings: {
        container:
            "bg-gradient-to-b from-[#D7E8FF]/85 via-[#EEF5FF]/70 to-white dark:from-[#0C1E46] dark:via-[#081533] dark:to-[#02041A] border-b border-blue-100/80 dark:border-slate-800/80",
        title: "text-[#0E1E38] dark:text-white",
        subtitle: "text-slate-600 dark:text-slate-300",
        backBtn:
            "bg-white/85 hover:bg-white text-[#0E1E38] border border-blue-200/70 dark:bg-slate-900/80 dark:text-slate-100 dark:border-slate-700",
    },
    ipo: {
        container:
            "bg-gradient-to-b from-[#E4DDFB]/85 via-[#F3EFFD]/70 to-white dark:from-[#1B1240] dark:via-[#110C2B] dark:to-[#02041A] border-b border-purple-100/80 dark:border-slate-800/80",
        title: "text-[#0E1E38] dark:text-white",
        subtitle: "text-slate-600 dark:text-slate-300",
        backBtn:
            "bg-white/85 hover:bg-white text-[#0E1E38] border border-purple-200/70 dark:bg-slate-900/80 dark:text-slate-100 dark:border-slate-700",
    },
    dividends: {
        container:
            "bg-gradient-to-b from-[#D2F2E3]/85 via-[#ECFAF3]/70 to-white dark:from-[#092920] dark:via-[#061C17] dark:to-[#02041A] border-b border-emerald-100/80 dark:border-slate-800/80",
        title: "text-[#0E1E38] dark:text-white",
        subtitle: "text-slate-600 dark:text-slate-300",
        backBtn:
            "bg-white/85 hover:bg-white text-[#0E1E38] border border-emerald-200/70 dark:bg-slate-900/80 dark:text-slate-100 dark:border-slate-700",
    },
    capital: {
        container:
            "bg-gradient-to-b from-[#CFFAFE]/80 via-[#ECFEFF]/70 to-white dark:from-[#082F49] dark:via-[#062038] dark:to-[#02041A] border-b border-cyan-100/80 dark:border-slate-800/80",
        title: "text-[#0E1E38] dark:text-white",
        subtitle: "text-slate-600 dark:text-slate-300",
        backBtn:
            "bg-white/85 hover:bg-white text-[#0E1E38] border border-cyan-200/70 dark:bg-slate-900/80 dark:text-slate-100 dark:border-slate-700",
    },
};

export function CalendarHeroBanner({
    theme,
    title,
    subtitle,
    showBackButton = false,
    onBack,
    children,
}: CalendarHeroBannerProps) {
    const styles = THEME_STYLES[theme];

    return (
        <section className={`w-full px-4 sm:px-6 lg:px-10 pt-5 pb-6 transition-colors ${styles.container}`}>
            <div className="w-full space-y-3">
                {showBackButton && onBack && (
                    <div>
                        <button
                            type="button"
                            onClick={onBack}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${styles.backBtn}`}
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Tüm Takvime Dön</span>
                        </button>
                    </div>
                )}

                <div className="space-y-1.5 max-w-4xl">
                    <h1
                        className={`clash-title text-2xl sm:text-[32px] leading-tight tracking-tight ${styles.title}`}
                    >
                        {title}
                    </h1>
                    {subtitle && (
                        <p className={`text-sm leading-relaxed font-normal max-w-3xl ${styles.subtitle}`}>
                            {subtitle}
                        </p>
                    )}
                </div>

                {children && <div className="pt-1">{children}</div>}
            </div>
        </section>
    );
}
