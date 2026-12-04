"use client";

import React, { useState, useRef, useEffect } from "react";
import {
    Calendar as CalendarIcon,
    ChevronDown,
    Search,
    X,
    Briefcase,
    Info,
} from "lucide-react";
import { CustomDateRange, getDateRangeLabel } from "./calendar-utils";

export interface DatePresetOption {
    value: string;
    label: string;
}

interface CalendarDateSelectorProps {
    value: string;
    options: DatePresetOption[];
    customRange?: CustomDateRange | null;
    onChange: (value: string, customRange?: CustomDateRange | null) => void;
}

export function CalendarDateSelector({
    value,
    options,
    customRange,
    onChange,
}: CalendarDateSelectorProps) {
    const [open, setOpen] = useState(false);
    const [draftStart, setDraftStart] = useState(customRange?.start || "");
    const [draftEnd, setDraftEnd] = useState(customRange?.end || "");
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    const displayLabel = getDateRangeLabel(value, customRange);

    const handleApplyCustom = () => {
        if (draftStart && draftEnd) {
            onChange("custom", { start: draftStart, end: draftEnd });
            setOpen(false);
        }
    };

    return (
        <div className="relative" ref={containerRef}>
            <span className="block text-xs font-medium text-[#0E1E38] dark:text-slate-200 mb-1.5">
                Tarih Seçimi
            </span>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="inline-flex items-center justify-between gap-2.5 h-9 px-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-xs sm:text-[13px] text-[#0E1E38] dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer min-w-[230px]"
            >
                <span className="inline-flex items-center gap-2 truncate">
                    <CalendarIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="font-numbers truncate">{displayLabel}</span>
                </span>
                <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                        open ? "rotate-180" : ""
                    }`}
                />
            </button>

            {open && (
                <div className="absolute left-0 mt-1.5 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg z-40 p-2 space-y-1">
                    {options.map((opt) => {
                        const active = value === opt.value;
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                    onChange(opt.value, null);
                                    setOpen(false);
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                                    active
                                        ? "bg-[#EFF5FF] text-[#1D4ED8] dark:bg-blue-950/60 dark:text-[#78B8F5] font-medium"
                                        : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                                }`}
                            >
                                {opt.label}
                            </button>
                        );
                    })}

                    <div className="pt-2 mt-1 border-t border-slate-100 dark:border-slate-800 px-2 pb-1 space-y-2">
                        <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Özel Tarih Aralığı
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                            <input
                                type="date"
                                value={draftStart}
                                onChange={(e) => setDraftStart(e.target.value)}
                                aria-label="Başlangıç tarihi"
                                className="h-8 px-2 text-[11px] font-numbers rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                            />
                            <input
                                type="date"
                                value={draftEnd}
                                onChange={(e) => setDraftEnd(e.target.value)}
                                aria-label="Bitiş tarihi"
                                className="h-8 px-2 text-[11px] font-numbers rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
                            />
                        </div>
                        <button
                            type="button"
                            disabled={!draftStart || !draftEnd}
                            onClick={handleApplyCustom}
                            className="w-full h-8 rounded-md bg-[#0E1E38] hover:bg-[#162C52] disabled:opacity-40 text-white text-xs transition-colors cursor-pointer"
                        >
                            Aralığı Uygula
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

interface CalendarSelectProps {
    value: string;
    onChange: (value: string) => void;
    ariaLabel: string;
    options: { value: string; label: string }[];
    className?: string;
}

export function CalendarSelect({
    value,
    onChange,
    ariaLabel,
    options,
    className = "",
}: CalendarSelectProps) {
    return (
        <div className={`relative ${className}`}>
            <select
                aria-label={ariaLabel}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                style={{
                    WebkitAppearance: "none",
                    MozAppearance: "none",
                    appearance: "none",
                    backgroundImage: "none",
                }}
                className="appearance-none bg-none h-9 pl-3.5 pr-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-xs sm:text-[13px] text-[#0E1E38] dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:outline-none focus:border-[#2563EB] transition-colors cursor-pointer w-full"
            >
                {options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </div>
    );
}

interface CalendarPortfolioToggleProps {
    active: boolean;
    onToggle: () => void;
    accent?: "blue" | "emerald";
}

export function CalendarPortfolioToggle({
    active,
    onToggle,
    accent = "blue",
}: CalendarPortfolioToggleProps) {
    const activeClasses =
        accent === "emerald"
            ? "bg-emerald-700 text-white border-emerald-700"
            : "bg-[#0E1E38] text-white border-[#0E1E38] dark:bg-[#2563EB] dark:border-[#2563EB]";

    return (
        <button
            type="button"
            onClick={onToggle}
            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border text-xs sm:text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                active
                    ? activeClasses
                    : "bg-white dark:bg-slate-900 text-[#0E1E38] dark:text-slate-100 border-slate-200/90 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
            }`}
        >
            <Briefcase className="w-3.5 h-3.5 shrink-0" />
            <span>Portföyümdekiler</span>
        </button>
    );
}

interface CalendarSearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
}

export function CalendarSearchInput({
    value,
    onChange,
    placeholder,
}: CalendarSearchInputProps) {
    return (
        <div className="relative w-full sm:w-64 md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full h-9 pl-8 pr-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700 text-xs text-[#0E1E38] dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] transition-colors"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    aria-label="Aramayı temizle"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                    <X className="w-3.5 h-3.5" />
                </button>
            )}
        </div>
    );
}

export interface ActiveFilterChip {
    id: string;
    label: string;
    clear: () => void;
}

export function CalendarActiveFilterChips({
    chips,
    onClearAll,
}: {
    chips: ActiveFilterChip[];
    onClearAll: () => void;
}) {
    if (chips.length === 0) return null;

    return (
        <div className="flex items-center gap-2 flex-wrap pt-2">
            <span className="text-[11px] text-slate-400 uppercase tracking-wider">
                Aktif Filtreler:
            </span>
            {chips.map((chip) => (
                <span
                    key={chip.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-100 border border-slate-200/80 dark:border-slate-700"
                >
                    <span>{chip.label}</span>
                    <button
                        type="button"
                        onClick={chip.clear}
                        aria-label={`${chip.label} filtresini kaldır`}
                        className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                    >
                        <X className="w-3 h-3" />
                    </button>
                </span>
            ))}
            <button
                type="button"
                onClick={onClearAll}
                className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 hover:underline ml-1 cursor-pointer"
            >
                Filtreleri Temizle
            </button>
        </div>
    );
}

/**
 * FinAi Öğretici Misyonu (Kural #27):
 * Ekran dışına taşmayan (Kural #18), sade finansal okuryazarlık mikro-rehber butonu.
 */
export function EducationalTermInfo({
    label,
    explanation,
}: {
    label: string;
    explanation: string;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    return (
        <div className="relative inline-flex items-center" ref={ref}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#0E1E38] dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer"
            >
                <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span>{label}</span>
            </button>

            {open && (
                <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] p-3 rounded-lg bg-[#0E1E38] text-white text-xs leading-relaxed shadow-lg z-40">
                    {explanation}
                </div>
            )}
        </div>
    );
}
