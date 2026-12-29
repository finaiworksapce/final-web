'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp, MoveHorizontal } from 'lucide-react';
import type { KapDocumentBlock, KapParsedTable } from '@/lib/kap-mynet-storage';

interface KapTablesRendererProps {
  tables?: KapParsedTable[];
  maxInitialRows?: number;
  docKey?: string;
}

function isNumericLike(val: string): boolean {
  const s = val.trim();
  if (!s || s === '-') return false;
  return /^[%₺$€+\-]?[\d.,\s]+%?$/.test(s);
}

const DATE_CELL_RE = /^(\d{2})[./-](\d{2})[./-](\d{4})|(\d{4})[./-](\d{2})[./-](\d{2})$/;

function parseDateCellMs(val: string): number | null {
  const s = val.trim();
  const mTr = s.match(/^(\d{2})[./-](\d{2})[./-](\d{4})/);
  if (mTr) {
    const t = Date.UTC(Number(mTr[3]), Number(mTr[2]) - 1, Number(mTr[1]));
    return Number.isNaN(t) ? null : t;
  }
  const mIso = s.match(/^(\d{4})[./-](\d{2})[./-](\d{2})/);
  if (mIso) {
    const t = Date.UTC(Number(mIso[1]), Number(mIso[2]) - 1, Number(mIso[3]));
    return Number.isNaN(t) ? null : t;
  }
  return null;
}

/**
 * Yalnızca gerçekten tarih sütunu içeren ve eskiden yeniye (artan) sıralı kronolojik
 * işlem tablolarını (ör. pay geri alım / pay alım-satım) ters çevirir.
 * Kâr payı dağıtım, ortaklık yapısı, yönetim kurulu gibi kronolojik olmayan tabloların
 * sırasını ASLA bozmaz.
 */
function shouldReverseChronologicalTable(table: KapParsedTable): boolean {
  if (!table.rows || table.rows.length < 2) return false;

  // Check if any of the first 2 columns is a date column
  let dateColIdx = -1;
  const maxCheckCols = Math.min(2, table.headers.length || (table.rows[0]?.length ?? 0));
  for (let c = 0; c < maxCheckCols; c++) {
    const header = (table.headers[c] || '').toLocaleLowerCase('tr-TR');
    const sample = table.rows.slice(0, 12);
    const dateHits = sample.filter((r) => DATE_CELL_RE.test((r[c] || '').trim())).length;
    if (dateHits >= Math.max(2, Math.ceil(sample.length * 0.6)) || (header.includes('tarih') && dateHits >= 2)) {
      dateColIdx = c;
      break;
    }
  }
  if (dateColIdx === -1) return false;

  // Verify the table is actually oldest-first (ascending) before reversing
  const firstMs = parseDateCellMs(table.rows[0]?.[dateColIdx] || '');
  const lastMs = parseDateCellMs(table.rows[table.rows.length - 1]?.[dateColIdx] || '');
  if (firstMs !== null && lastMs !== null) {
    return lastMs > firstMs;
  }
  return false;
}

function renderCellValue(val: string) {
  const clean = val.trim();
  const lower = clean.toLocaleLowerCase('tr-TR');
  if (lower === 'alış' || lower === 'alım' || lower === 'alıs') {
    return (
      <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 font-medium text-[11px]">
        {clean}
      </span>
    );
  }
  if (lower === 'satış' || lower === 'satım' || lower === 'satıs') {
    return (
      <span className="inline-block px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/60 font-medium text-[11px]">
        {clean}
      </span>
    );
  }
  return clean || '-';
}

export function SingleKapTable({
  table,
  index,
  maxInitialRows = 20,
}: {
  table: KapParsedTable;
  index: number;
  maxInitialRows?: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const isChronologicalReversed = shouldReverseChronologicalTable(table);
  const isLargeTable = table.rows.length > maxInitialRows;
  const displayPool = isChronologicalReversed ? [...table.rows].reverse() : table.rows;
  const visibleRows = expanded ? displayPool : displayPool.slice(0, maxInitialRows);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateScrollHint = () => {
      setCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 8);
    };
    updateScrollHint();
    el.addEventListener('scroll', updateScrollHint, { passive: true });
    window.addEventListener('resize', updateScrollHint);
    return () => {
      el.removeEventListener('scroll', updateScrollHint);
      window.removeEventListener('resize', updateScrollHint);
    };
  }, [table.headers.length, visibleRows.length]);

  return (
    <div className="space-y-2 font-sans">
      {(table.title || isLargeTable || canScrollRight) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[#0E1E38] dark:text-slate-100 tracking-tight">
            {table.title || `İşlem Tablosu ${index + 1}`}
          </span>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-300">
            {canScrollRight && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-[#004BFA] dark:text-blue-300 font-sans text-[10.5px] font-medium">
                <MoveHorizontal className="w-3 h-3" />
                <span>Sağa kaydır</span>
              </span>
            )}
            <span>
              {table.totalRows} satır
              {isChronologicalReversed ? ' · en güncel üstte' : ''}
            </span>
          </div>
        </div>
      )}

      <div className="relative rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#050B1E] overflow-hidden">
        <div
          ref={scrollContainerRef}
          className="w-full overflow-x-auto overscroll-x-contain"
        >
          <table className="w-full border-collapse text-left text-[12px] sm:text-[12.5px]">
            <thead>
              <tr className="bg-slate-100/90 dark:bg-white/[0.06] border-b border-slate-200 dark:border-white/15">
                {table.headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    title={header}
                    className="px-3 py-2 font-semibold text-[#0E1E38] dark:text-slate-100 align-top whitespace-normal break-words min-w-[110px] max-w-[240px] leading-snug text-[11px] sm:text-[11.5px] border-r last:border-r-0 border-slate-200/70 dark:border-white/10"
                  >
                    <span className="line-clamp-3">{header}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.08]">
              {visibleRows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="odd:bg-white even:bg-slate-50/70 dark:odd:bg-transparent dark:even:bg-white/[0.02] hover:bg-blue-50/40 dark:hover:bg-white/[0.04] transition-colors"
                >
                  {row.map((cell, cIdx) => {
                    const numeric = isNumericLike(cell);
                    return (
                      <td
                        key={cIdx}
                        className={`px-3 py-2 align-top leading-snug border-r last:border-r-0 border-slate-100 dark:border-white/[0.06] ${
                          numeric
                            ? 'font-mono tabular-nums whitespace-nowrap text-right text-[#0E1E38] dark:text-slate-100 font-medium'
                            : 'whitespace-normal break-words text-slate-800 dark:text-slate-200 min-w-[110px] max-w-[260px]'
                        }`}
                      >
                        {renderCellValue(cell)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Sağ kenar yumuşak yatay kaydırma gölgesi */}
        {canScrollRight && (
          <div className="pointer-events-none absolute top-0 right-0 bottom-0 w-5 bg-gradient-to-l from-white/90 via-white/45 to-transparent dark:from-[#050B1E]/75 dark:via-[#050B1E]/30" />
        )}
      </div>

      {isLargeTable && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-[11.5px] font-medium text-[#004BFA] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>
                  {isChronologicalReversed
                    ? `Sadece En Güncel ${maxInitialRows} Satırı Göster`
                    : `İlk ${maxInitialRows} Satırı Göster`}
                </span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Tüm {table.totalRows} Satırı Göster</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Resmi KAP Bölüm Sıralı Belge Görüntüleyici (FinAi Lacivert Bölüm Şeritleri + Zebra Satırlar + Yüksek Okunaklılık)
 */
export function KapDocumentRenderer({
  blocks,
  maxInitialRows = 20,
  docKey = 'doc',
}: {
  blocks?: KapDocumentBlock[];
  maxInitialRows?: number;
  docKey?: string;
}) {
  if (!blocks || blocks.length === 0) return null;

  let tableCounter = 0;

  return (
    <div className="space-y-4 font-sans">
      {blocks.map((block, idx) => {
        if (block.type === 'section') {
          return (
            <div
              key={`${docKey}-sec-${idx}`}
              className="mt-5 first:mt-0 px-4 py-2 rounded-md bg-gradient-to-r from-[#02041A] via-[#0A1E5E] to-[#0E1E38] text-white text-[13px] font-semibold tracking-wide"
            >
              {block.title}
            </div>
          );
        }

        if (block.type === 'kv') {
          return (
            <div
              key={`${docKey}-kv-${idx}`}
              className="rounded-lg border border-slate-200/80 dark:border-white/10 overflow-hidden bg-white dark:bg-white/[0.02]"
            >
              <dl className="divide-y divide-slate-100 dark:divide-white/[0.06] text-[13px]">
                {block.rows.map((kv, rIdx) => {
                  const numeric = isNumericLike(kv.value);
                  return (
                    <div
                      key={rIdx}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 px-4 py-2.5 odd:bg-slate-50/90 even:bg-white dark:odd:bg-white/[0.03] dark:even:bg-transparent"
                    >
                      <dt className="sm:col-span-4 font-semibold text-[#0E1E38] dark:text-slate-200 break-words leading-snug">
                        {kv.label}
                      </dt>
                      <dd
                        className={`sm:col-span-8 text-slate-800 dark:text-slate-100 break-words leading-relaxed ${
                          numeric ? 'font-mono tabular-nums font-medium' : ''
                        }`}
                      >
                        {kv.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          );
        }

        if (block.type === 'table') {
          const currentIdx = tableCounter++;
          return (
            <div key={`${docKey}-tbl-${idx}`} className="pt-1">
              <SingleKapTable
                key={`${docKey}-stbl-${currentIdx}`}
                table={{
                  title: block.title,
                  headers: block.headers,
                  rows: block.rows,
                  totalRows: block.totalRows,
                }}
                index={currentIdx}
                maxInitialRows={maxInitialRows}
              />
            </div>
          );
        }

        if (block.type === 'text') {
          if (block.footnote) {
            return (
              <div key={`${docKey}-fn-${idx}`} className="space-y-1 px-1 text-[12px] text-slate-500 dark:text-slate-400 italic">
                {block.paragraphs.map((p, pIdx) => (
                  <p key={pIdx}>{p}</p>
                ))}
              </div>
            );
          }

          return (
            <div
              key={`${docKey}-txt-${idx}`}
              className="space-y-3 px-1 text-[14.5px] text-[#0E1E38] dark:text-slate-100 leading-[1.75] font-normal"
            >
              {block.paragraphs.map((p, pIdx) => (
                <p key={pIdx}>{p}</p>
              ))}
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

export default function KapTablesRenderer({
  tables,
  maxInitialRows = 20,
  docKey = 'doc',
}: KapTablesRendererProps) {
  if (!tables || tables.length === 0) return null;

  return (
    <div className="space-y-6">
      {tables.map((table, idx) => (
        <SingleKapTable
          key={`${docKey}-tbl-${idx}`}
          table={table}
          index={idx}
          maxInitialRows={maxInitialRows}
        />
      ))}
    </div>
  );
}
