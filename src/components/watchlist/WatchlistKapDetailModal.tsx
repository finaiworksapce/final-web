'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { X, FileText, ExternalLink, Loader2, AlertCircle } from 'lucide-react';
import type { KapDetailResult, MynetKapItem } from '@/lib/kap-mynet-storage';
import KapTablesRenderer, { KapDocumentRenderer } from '@/components/kap/KapTablesRenderer';

interface WatchlistKapDetailModalProps {
  kapItem: MynetKapItem | null;
  onClose: () => void;
}

export function WatchlistKapDetailModal({ kapItem, onClose }: WatchlistKapDetailModalProps) {
  const [detail, setDetail] = useState<KapDetailResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!kapItem) {
      setDetail(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setDetail(null);

    fetch(`/api/finai/kap-feed/${encodeURIComponent(kapItem.id)}`)
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        if (json?.success && json?.data) {
          setDetail(json.data);
        } else {
          setError(json?.error || 'KAP bildirim detayı alınamadı.');
        }
      })
      .catch(() => {
        if (!cancelled) setError('KAP bildirim detayı yüklenirken bağlantı hatası oluştu.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [kapItem]);

  if (!kapItem) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-[#02041A]/75 backdrop-blur-md p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#0B1228] border border-slate-200/90 dark:border-[#5B80FF]/35 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 bg-gradient-to-r from-[#02041A] via-[#040989] to-[#02041A] text-white">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <FileText className="w-4 h-4 text-[#D6E4FF] shrink-0" />
              {kapItem.symbols.slice(0, 4).map((sym) => (
                <span
                  key={sym}
                  className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white/15 border border-white/20"
                >
                  {sym}
                </span>
              ))}
              <span className="text-[11px] text-[#D6E4FF]/80">{kapItem.dateTr}</span>
            </div>
            <h3 className="text-sm sm:text-base font-semibold leading-snug">{kapItem.header}</h3>
            <p className="text-[11px] text-[#D6E4FF]/80 truncate">{kapItem.companyTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-[#004BFA]" />
              <span className="text-xs font-medium">Resmi KAP bildirimi yükleniyor...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-center gap-2.5 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : detail ? (
            <div className="space-y-4">
              {detail.summaryInfo && (
                <div className="p-3.5 rounded-2xl bg-[#D6E4FF]/35 dark:bg-[#004BFA]/15 border border-[#004BFA]/20 text-xs text-[#040989] dark:text-[#D6E4FF]">
                  <strong className="block mb-1">Özet Bilgi</strong>
                  {detail.summaryInfo}
                </div>
              )}

              {detail.blocks && detail.blocks.length > 0 ? (
                <KapDocumentRenderer blocks={detail.blocks} />
              ) : (
                <>
                  {detail.paragraphs && detail.paragraphs.length > 0 && (
                    <div className="space-y-2.5 leading-relaxed">
                      {detail.paragraphs.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>
                  )}
                  {detail.tables && detail.tables.length > 0 && (
                    <KapTablesRenderer tables={detail.tables} />
                  )}
                </>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-[#02041A]/60">
          <Link
            href={`/kap-haberleri?id=${encodeURIComponent(kapItem.id)}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004BFA] hover:underline"
          >
            <span>Tam KAP Sayfasında Aç</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-[#040989] text-white text-xs font-semibold hover:bg-[#004BFA] transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
