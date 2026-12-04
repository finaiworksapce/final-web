"use client";

import React from "react";
import { PAGE_SIZE_OPTIONS, PageSizeOption } from "./calendar-utils";

interface CalendarPaginationBarProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: PageSizeOption;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (size: PageSizeOption) => void;
}

export function CalendarPaginationBar({
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    onPageChange,
    onItemsPerPageChange,
}: CalendarPaginationBarProps) {
    const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    const visiblePages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
        (p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1
    );

    const handleGoToPage = (page: number) => {
        onPageChange(page);
        if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    return (
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 pb-2 border-t border-slate-200/80 dark:border-slate-800 text-sm">
            {/* Left: Range + Page Size Selector */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-slate-600 dark:text-slate-300">
                <span className="font-numbers text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                    {totalItems > 0
                        ? `${startItem}–${endItem} / ${totalItems} kayıt`
                        : "0 kayıt"}
                </span>

                <div className="flex items-center gap-3 text-xs sm:text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Sayfada göster</span>
                    <div className="flex items-center gap-3">
                        {PAGE_SIZE_OPTIONS.map((size) => {
                            const isActive = itemsPerPage === size;
                            return (
                                <button
                                    key={size}
                                    type="button"
                                    onClick={() => onItemsPerPageChange(size)}
                                    className={`font-numbers pb-0.5 transition-colors cursor-pointer ${
                                        isActive
                                            ? "text-[#1D4ED8] dark:text-[#78B8F5] border-b-2 border-[#1D4ED8] dark:border-[#78B8F5]"
                                            : "text-slate-500 hover:text-[#0E1E38] dark:text-slate-400 dark:hover:text-white border-b-2 border-transparent"
                                    }`}
                                >
                                    {size}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Right: Prev / Page Numbers / Next */}
            {totalPages > 1 && (
                <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                        type="button"
                        onClick={() => handleGoToPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                        className="px-2 py-1 text-xs sm:text-sm text-slate-600 hover:text-[#0E1E38] dark:text-slate-300 dark:hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                        Önceki
                    </button>

                    <div className="flex items-center gap-1">
                        {visiblePages.map((p, idx, arr) => (
                            <React.Fragment key={p}>
                                {idx > 0 && arr[idx - 1] !== p - 1 && (
                                    <span className="px-1.5 text-slate-400 select-none">…</span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleGoToPage(p)}
                                    aria-current={p === currentPage ? "page" : undefined}
                                    className={`font-numbers min-w-[30px] h-[30px] px-2 rounded-md text-xs sm:text-sm transition-colors cursor-pointer ${
                                        p === currentPage
                                            ? "bg-[#2563EB] text-white"
                                            : "text-slate-600 hover:bg-slate-100 hover:text-[#0E1E38] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                                    }`}
                                >
                                    {p}
                                </button>
                            </React.Fragment>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => handleGoToPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                        className="px-2 py-1 text-xs sm:text-sm text-slate-600 hover:text-[#0E1E38] dark:text-slate-300 dark:hover:text-white disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                        Sonraki
                    </button>
                </div>
            )}
        </div>
    );
}
