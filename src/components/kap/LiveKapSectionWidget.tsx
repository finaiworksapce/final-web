'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  FileText,
  ArrowUpRight,
  ExternalLink,
  X,
  Loader2,
  AlertCircle,
  RotateCcw,
  Paperclip,
} from 'lucide-react';
import type { MynetKapItem, KapDetailResult } from '@/lib/kap-mynet-storage';
import { getKapUrl } from '@/lib/kap-member-map';
import KapTablesRenderer, { KapDocumentRenderer } from '@/components/kap/KapTablesRenderer';
import { isVerifiedBistStock } from '@/components/StockLogo';

export default function LiveKapSectionWidget() {
  const [items, setItems] = useState<MynetKapItem[]>([]);
  const [totalMaterial, setTotalMaterial] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<MynetKapItem | null>(null);
  const [detail, setDetail] = useState<KapDetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const detailAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch('/api/finai/kap-feed?onlyMaterial=true&limit=6&page=1', {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as any;
        if (!controller.signal.aborted && json.success) {
          setItems(json.data || []);
          setTotalMaterial(json.meta?.archive?.totalMaterialCount || json.meta?.total || 0);
        }
      } catch {
        // Silent graceful fallback on home/news widget
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    detailAbortRef.current?.abort();
    if (!selected) {
      setDetail(null);
      setDetailError(null);
      setDetailLoading(false);
      return;
    }

    const controller = new AbortController();
    detailAbortRef.current = controller;

    async function fetchDetail(id: string) {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const res = await fetch(`/api/finai/kap-feed/${id}?v=7`, {
          signal: controller.signal,
        });
        const json = (await res.json().catch(() => null)) as any;
        if (!res.ok || !json?.success) {
          throw new Error(json?.error || `KAP detayı geçici olarak alınamadı (HTTP ${res.status}).`);
        }
        if (!controller.signal.aborted) setDetail(json.data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setDetailError(err instanceof Error ? err.message : 'KAP detayı yüklenemedi.');
        }
      } finally {
        if (!controller.signal.aborted) setDetailLoading(false);
      }
    }
    fetchDetail(selected.id);
    return () => controller.abort();
  }, [selected, retryTick]);

  // Close modal on Escape key
  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  if (!loading && items.length === 0) return null;

  const getOfficialKapPortalUrl = (item: MynetKapItem) => {
    if (detail?.officialKapUrl) return detail.officialKapUrl;
    if (item.symbols.length === 1) {
      const memberUrl = getKapUrl(item.symbols[0], 'bildirimler');
      if (memberUrl) return memberUrl;
    }
    return 'https://www.kap.org.tr/tr/bildirim-sorgu';
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#004BFA] dark:text-blue-400 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white tracking-tight">
            Resmi KAP Bildirim Akışı
          </h2>
          {totalMaterial > 0 && (
            <span className="text-xs font-mono text-slate-500 dark:text-slate-300">
              ({totalMaterial.toLocaleString('tr-TR')} önemli bildirim arşivde)
            </span>
          )}
        </div>

        <Link
          href="/kap-haberleri"
          prefetch={false}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#004BFA] dark:text-blue-400 hover:underline self-start sm:self-auto"
        >
          <span>Tüm KAP Akışını Tek Tek İncele</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              className="h-28 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <article
              key={item.id}
              tabIndex={0}
              role="button"
              onClick={() => setSelected(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(item);
                }
              }}
              className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-[#004BFA] dark:hover:border-blue-500 rounded-lg p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFA]"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {item.symbols.slice(0, 2).map((sym) =>
                      isVerifiedBistStock(sym) ? (
                        <Link
                          key={sym}
                          href={`/varlik/${sym}#kap`}
                          prefetch={false}
                          onClick={(e) => e.stopPropagation()}
                          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-100 hover:bg-[#004BFA] hover:text-white text-[11px] font-mono font-semibold transition-colors"
                        >
                          {sym}
                        </Link>
                      ) : (
                        <span
                          key={sym}
                          className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-100 text-[11px] font-mono font-semibold"
                        >
                          {sym}
                        </span>
                      )
                    )}
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {item.category}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">{item.dateTr}</span>
                </div>

                <h3 className="text-sm font-medium text-[#0E1E38] dark:text-slate-100 line-clamp-2 leading-snug">
                  {item.header}
                </h3>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate pr-2">{item.companyTitle}</span>
                <span className="text-[#004BFA] dark:text-blue-400 font-medium shrink-0">Oku →</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* KAP Detay Okuma Modalı */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selected.header}
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-4xl w-full max-h-[88vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-[#004BFA] dark:text-blue-400">{selected.category}</span>
                  <span className="text-slate-400 font-mono">· {selected.dateTr}</span>
                </div>
                <h3 className="text-lg font-semibold text-[#0E1E38] dark:text-white leading-snug">
                  {selected.header}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selected.companyTitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#004BFA]" />
                <span>Resmi KAP metni getiriliyor...</span>
              </div>
            ) : detailError ? (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{detailError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRetryTick((t) => t + 1)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tekrar Dene</span>
                </button>
              </div>
            ) : detail ? (
              <div className="space-y-5">
                {detail.blocks && detail.blocks.length > 0 ? (
                  <KapDocumentRenderer blocks={detail.blocks} maxInitialRows={20} docKey={selected.id} />
                ) : (
                  <>
                    {detail.summaryInfo && (
                      <p className="text-sm font-medium text-[#0E1E38] dark:text-slate-100 leading-relaxed">
                        {detail.summaryInfo}
                      </p>
                    )}
                    <KapTablesRenderer tables={detail.tables} maxInitialRows={20} docKey={selected.id} />
                    {detail.keyValues.length > 0 && (
                      <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                        {detail.keyValues.map((kv, i) => (
                          <div key={i} className="py-2 grid grid-cols-12 gap-2">
                            <dt className="col-span-5 text-slate-500 font-medium">{kv.label}</dt>
                            <dd className="col-span-7 text-[#0E1E38] dark:text-slate-200">{kv.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {detail.paragraphs.length > 0 && (
                      <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {detail.paragraphs.map((p, i) => (
                          <p key={i}>{p}</p>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {detail.attachments && detail.attachments.length > 0 && (
                  <div className="rounded-lg border border-blue-200/80 dark:border-blue-800/40 bg-blue-50/60 dark:bg-blue-950/25 p-3.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0E1E38] dark:text-blue-200">
                      <Paperclip className="w-3.5 h-3.5 text-[#004BFA]" />
                      <span>Ekli Resmi Belgeler ({detail.attachments.length})</span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {detail.attachments.map((att, idx) => (
                        <a
                          key={idx}
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded bg-white dark:bg-slate-800 text-xs text-[#004BFA] dark:text-blue-300 hover:underline"
                        >
                          <span className="truncate">{att.label}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                {selected.symbols.filter((sym) => isVerifiedBistStock(sym)).slice(0, 3).map((sym) => (
                  <Link
                    key={sym}
                    href={`/varlik/${sym}#kap`}
                    prefetch={false}
                    onClick={() => setSelected(null)}
                    className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-100 font-mono font-semibold hover:bg-[#004BFA] hover:text-white transition-colors"
                  >
                    {sym} KAP Sekmesi →
                  </Link>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={getOfficialKapPortalUrl(selected)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#004BFA] dark:text-blue-400 hover:underline"
                >
                  <span>{detail?.officialKapUrl ? 'Resmi KAP Bildirimi' : 'KAP.org.tr'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <a
                  href={selected.detailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-[#0E1E38] dark:hover:text-white"
                >
                  <span>Mynet Finans Kaynağı</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
