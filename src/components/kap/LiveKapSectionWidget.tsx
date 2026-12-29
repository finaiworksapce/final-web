'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  ArrowUpRight,
  ExternalLink,
  X,
  Loader2,
} from 'lucide-react';
import type { MynetKapItem, KapDetailResult } from '@/lib/kap-mynet-storage';
import KapTablesRenderer from '@/components/kap/KapTablesRenderer';

export default function LiveKapSectionWidget() {
  const [items, setItems] = useState<MynetKapItem[]>([]);
  const [totalMaterial, setTotalMaterial] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  const [selected, setSelected] = useState<MynetKapItem | null>(null);
  const [detail, setDetail] = useState<KapDetailResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch('/api/finai/kap-feed?onlyMaterial=true&limit=6&page=1');
        const json = (await res.json()) as any;
        if (active && json.success) {
          setItems(json.data || []);
          setTotalMaterial(json.meta?.archive?.totalMaterialCount || json.meta?.total || 0);
        }
      } catch {
        // Silent graceful fallback
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    async function fetchDetail(id: string) {
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/finai/kap-feed/${id}?v=5`);
        const json = (await res.json()) as any;
        if (!cancelled && json.success) setDetail(json.data);
      } catch {
        // ignore
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }
    fetchDetail(selected.id);
    return () => {
      cancelled = true;
    };
  }, [selected]);

  if (!loading && items.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-[#004BFA] dark:text-blue-400 shrink-0" />
          <h2 className="text-base sm:text-lg font-bold text-[#0E1E38] dark:text-white tracking-tight">
            Resmi KAP Bildirim Akışı
          </h2>
          {totalMaterial > 0 && (
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              ({totalMaterial.toLocaleString('tr-TR')} önemli bildirim arşivde)
            </span>
          )}
        </div>

        <Link
          href="/kap-haberleri"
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
              onClick={() => setSelected(item)}
              className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-[#004BFA] dark:hover:border-blue-500 rounded-lg p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {item.symbols.slice(0, 2).map((sym) => (
                      <Link
                        key={sym}
                        href={`/varlik/${sym}#kap`}
                        onClick={(e) => e.stopPropagation()}
                        className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-100 hover:bg-[#004BFA] hover:text-white text-[11px] font-mono font-semibold transition-colors"
                      >
                        {sym}
                      </Link>
                    ))}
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
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-4xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 shadow-xl"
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
            ) : detail ? (
              <div className="space-y-5">
                {detail.summaryInfo && (
                  <p className="text-sm font-medium text-[#0E1E38] dark:text-slate-100 leading-relaxed">
                    {detail.summaryInfo}
                  </p>
                )}
                <KapTablesRenderer tables={detail.tables} maxInitialRows={20} />
                {detail.keyValues.length > 0 && (
                  <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {detail.keyValues.slice(0, 12).map((kv, i) => (
                      <div key={i} className="py-2 grid grid-cols-12 gap-2">
                        <dt className="col-span-5 text-slate-500 font-medium">{kv.label}</dt>
                        <dd className="col-span-7 text-[#0E1E38] dark:text-slate-200">{kv.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {detail.paragraphs.length > 0 && (
                  <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {detail.paragraphs.slice(0, 8).map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                {selected.symbols.slice(0, 3).map((sym) => (
                  <Link
                    key={sym}
                    href={`/varlik/${sym}#kap`}
                    className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[#0E1E38] dark:text-slate-100 font-mono font-semibold hover:bg-[#004BFA] hover:text-white transition-colors"
                  >
                    {sym} Sayfası →
                  </Link>
                ))}
              </div>
              <a
                href={selected.detailUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#004BFA] dark:text-blue-400 hover:underline"
              >
                <span>Orijinal KAP Sayfası</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
