'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { KapDocumentBlock, KapParsedTable } from '@/lib/kap-mynet-storage';

interface KapTablesRendererProps {
  tables?: KapParsedTable[];
  maxInitialRows?: number;
}

function isNumericLike(val: string): boolean {
  const s = val.trim();
  if (!s || s === '-') return false;
  return /^[%₺$€+\-]?[\d.,\s]+%?$/.test(s);
}

function renderCellValue(val: string) {
  const clean = val.trim();
  const lower = clean.toLowerCase();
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

  const isLargeChronological = table.rows.length > maxInitialRows;
  const displayPool = isLargeChronological ? [...table.rows].reverse() : table.rows;
  const visibleRows = expanded ? displayPool : displayPool.slice(0, maxInitialRows);

  return (
    <div className="space-y-2 font-sans">
      {(table.title || isLargeChronological) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-semibold text-[#0E1E38] dark:text-slate-100 tracking-tight">
            {table.title || `İşlem Tablosu ${index + 1}`}
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            {table.totalRows} satır
            {isLargeChronological && !expanded ? ' · en güncel üstte' : ''}
          </span>
        </div>
      )}

      <div className="w-full overflow-x-auto rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#050B1E]">
        <table className="w-full border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="bg-slate-100/90 dark:bg-white/[0.05] border-b border-slate-200 dark:border-white/15">
              {table.headers.map((header, hIdx) => (
                <th
                  key={hIdx}
                  className="px-3.5 py-2.5 font-semibold text-[#0E1E38] dark:text-slate-100 align-bottom whitespace-normal break-words min-w-[96px] max-w-[210px] leading-snug text-[11.5px] border-r last:border-r-0 border-slate-200/70 dark:border-white/10"
                >
                  {header}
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
                      className={`px-3.5 py-2.5 align-top leading-snug border-r last:border-r-0 border-slate-100 dark:border-white/[0.06] ${
                        numeric
                          ? 'font-mono tabular-nums whitespace-nowrap text-right text-[#0E1E38] dark:text-slate-100 font-medium'
                          : 'whitespace-normal break-words text-slate-800 dark:text-slate-200'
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

      {isLargeChronological && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-[11.5px] font-medium text-[#004BFA] dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Sadece En Güncel {maxInitialRows} Satırı Göster</span>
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
}: {
  blocks?: KapDocumentBlock[];
  maxInitialRows?: number;
}) {
  if (!blocks || blocks.length === 0) return null;

  let tableCounter = 0;

  return (
    <div className="space-y-4 font-sans">
      {blocks.map((block, idx) => {
        if (block.type === 'section') {
          return (
            <div
              key={idx}
              className="mt-5 first:mt-0 px-4 py-2 rounded-md bg-gradient-to-r from-[#02041A] via-[#0A1E5E] to-[#0E1E38] text-white text-[13px] font-semibold tracking-wide"
            >
              {block.title}
            </div>
          );
        }

        if (block.type === 'kv') {
          return (
            <div
              key={idx}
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
            <div key={idx} className="pt-1">
              <SingleKapTable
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
              <div key={idx} className="space-y-1 px-1 text-[12px] text-slate-500 dark:text-slate-400 italic">
                {block.paragraphs.map((p, pIdx) => (
                  <p key={pIdx}>{p}</p>
                ))}
              </div>
            );
          }

          return (
            <div
              key={idx}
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
}: KapTablesRendererProps) {
  if (!tables || tables.length === 0) return null;

  return (
    <div className="space-y-6">
      {tables.map((table, idx) => (
        <SingleKapTable
          key={idx}
          table={table}
          index={idx}
          maxInitialRows={maxInitialRows}
        />
      ))}
    </div>
  );
}
