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
            <div className="fixed top-4 right-4 z-[110] flex flex-col gap-2 pointer-events-none max-w-[calc(100vw-2rem)]">
                {toasts.map(toast => (
                    <div
                        key={toast.id}
                        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-white pointer-events-auto animate-in slide-in-from-right fade-in duration-300 ${
                            toast.type === 'success'
                                ? 'bg-[#040989] border border-[#5B80FF]/50'
                                : 'bg-red-600 border border-red-500'
                        }`}
                    >
                        {toast.type === 'success' ? (
                            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-300" />
                        ) : (
                            <AlertCircle className="w-4 h-4 shrink-0" />
                        )}
                        <span className="text-xs sm:text-sm font-medium leading-snug">{toast.message}</span>
                        {toast.actionLabel && toast.actionHref && (
                            <Link
                                href={toast.actionHref}
                                onClick={() => dismissToast(toast.id)}
                                className="ml-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0"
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
                                className="ml-1 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-[11px] font-semibold whitespace-nowrap transition-colors shrink-0"
                            >
                                {toast.actionLabel}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => dismissToast(toast.id)}
                            aria-label="Kapat"
                            className="ml-1 hover:bg-white/20 rounded-full p-1 transition-colors shrink-0"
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
