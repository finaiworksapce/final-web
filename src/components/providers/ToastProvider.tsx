'use client';

import React, { createContext, useContext, useState } from 'react';
import Link from 'next/link';
import { X, CheckCircle, AlertCircle } from 'lucide-react';

export interface ToastActionOptions {
    actionLabel?: string;
    actionHref?: string;
    onAction?: () => void;
    durationMs?: number;
}

interface Toast {
    id: string;
    message: string;
    type: 'success' | 'error';
    actionLabel?: string;
    actionHref?: string;
    onAction?: () => void;
}

interface ToastContextType {
    addToast: (message: string, type: 'success' | 'error', options?: ToastActionOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const dismissToast = (id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    const addToast = (
        message: string,
        type: 'success' | 'error',
        options?: ToastActionOptions
    ) => {
        const id = Math.random().toString(36).substring(7);
        const duration = options?.durationMs ?? (options?.actionLabel ? 5500 : 3200);
        setToasts(prev => [
            ...prev,
            {
                id,
                message,
                type,
                actionLabel: options?.actionLabel,
                actionHref: options?.actionHref,
                onAction: options?.onAction,
            },
        ]);
        setTimeout(() => {
            dismissToast(id);
        }, duration);
    };

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div className="fixed top-5 right-5 z-[110] flex flex-col gap-2.5 pointer-events-none max-w-[calc(100vw-2rem)]">
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={`flex items-center gap-3 pl-3 pr-3.5 py-2.5 rounded-2xl backdrop-blur-xl text-white pointer-events-auto animate-in slide-in-from-right fade-in duration-300 shadow-[0_18px_42px_-12px_rgba(2,4,26,0.55)] ${
                            toast.type === 'success'
                                ? 'bg-gradient-to-r from-[#02041A]/95 via-[#07143A]/95 to-[#040989]/95 border border-white/15'
                                : 'bg-gradient-to-r from-[#3B0A14]/95 to-[#9F1239]/95 border border-rose-400/25'
                        }`}
                    >
                        <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                                toast.type === 'success'
                                    ? 'bg-emerald-400/15 border border-emerald-400/30 text-emerald-300'
                                    : 'bg-rose-400/15 border border-rose-400/30 text-rose-200'
                            }`}
                        >
                            {toast.type === 'success' ? (
                                <CheckCircle className="w-4 h-4" />
                            ) : (
                                <AlertCircle className="w-4 h-4" />
                            )}
                        </div>
                        <span className="text-xs sm:text-[13px] font-medium tracking-tight text-white/95 leading-snug">
                            {toast.message}
                        </span>
                        {toast.actionLabel && toast.actionHref && (
                            <Link
                                href={toast.actionHref}
                                onClick={() => dismissToast(toast.id)}
                                className="ml-1 px-3 py-1 rounded-full bg-white text-[#02041A] hover:bg-blue-50 text-[11px] font-bold tracking-tight whitespace-nowrap shadow-xs transition-all shrink-0"
                            >
                                {toast.actionLabel}
                            </Link>
                        )}
                        {toast.actionLabel && toast.onAction && !toast.actionHref && (
                            <button
                                type="button"
                                onClick={() => {
                                    toast.onAction?.();
                                    dismissToast(toast.id);
                                }}
                                className="ml-1 px-3 py-1 rounded-full bg-white text-[#02041A] hover:bg-blue-50 text-[11px] font-bold tracking-tight whitespace-nowrap shadow-xs transition-all shrink-0"
                            >
                                {toast.actionLabel}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => dismissToast(toast.id)}
                            aria-label="Kapat"
                            className="ml-0.5 text-white/55 hover:text-white hover:bg-white/10 rounded-full p-1 transition-colors shrink-0 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast must be used within ToastProvider');
    return context;
};
