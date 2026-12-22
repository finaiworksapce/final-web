"use client";

import React, { useEffect, useState } from "react";

interface NewsThumbnailProps {
    imageUrl?: string | null;
    title: string;
    className?: string;
    aspectRatio?: "square" | "video" | "wide" | "hero";
    caption?: string | null;
}

export function NewsThumbnail({ 
    imageUrl, 
    title, 
    className = "",
    aspectRatio = "square",
    caption
}: NewsThumbnailProps) {
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        setHasError(false);
    }, [imageUrl]);

    const aspectClasses = {
        square: "aspect-square",
        video: "aspect-video",
        wide: "aspect-[16/10]",
        hero: "aspect-[16/7]"
    };

    if (imageUrl && !hasError) {
        return (
            <div className={`overflow-hidden shrink-0 border border-slate-100 bg-slate-100 relative shadow-2xs group-hover:border-blue-100 transition-colors ${aspectClasses[aspectRatio]} ${className}`}>
                <img
                    src={imageUrl}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={() => setHasError(true)}
                    loading="lazy"
                />
                {caption && (
                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-3 sm:p-4 text-white/90 text-xs font-medium backdrop-blur-[2px]">
                        <span>{caption}</span>
                    </div>
                )}
            </div>
        );
    }

    const isLargeFormat = aspectRatio === "hero" || aspectRatio === "wide" || aspectRatio === "video";

    // FinAi Brand Fallback Placeholder
    return (
        <div
            className={`shrink-0 overflow-hidden border border-slate-100 bg-gradient-to-br from-white via-slate-50 to-blue-50/40 flex flex-col items-center justify-center relative select-none shadow-2xs group-hover:border-blue-100 transition-colors ${aspectClasses[aspectRatio]} ${className}`}
        >
            <img
                src="/logo.png"
                alt="FinAi"
                draggable={false}
                loading={isLargeFormat ? "eager" : "lazy"}
                className={
                    isLargeFormat
                        ? "w-14 h-14 sm:w-20 sm:h-20 object-contain group-hover:scale-105 transition-transform duration-300"
                        : "w-7 h-7 sm:w-9 sm:h-9 object-contain group-hover:scale-105 transition-transform duration-300"
                }
            />
            {isLargeFormat && (
                <span className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] text-slate-400 mt-3">
                    FinAi Özel
                </span>
            )}
            {caption && (
                <div className="absolute bottom-2 left-3 right-3 text-slate-500 text-[10px] font-medium truncate text-center">
                    {caption}
                </div>
            )}
        </div>
    );
}
