"use client";

import React, { useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export interface FinAiFaqItem {
  question: string;
  answer: string;
}

export interface FinAiFaqAccordionProps {
  title: string;
  subtitle?: string;
  badge?: string;
  items: FinAiFaqItem[];
}

/**
 * FinAI ana sayfa SSS bölümüyle birebir aynı tipografik, çerçevesiz,
 * üstten alta akordeon SSS bileşeni.
 */
export function FinAiFaqAccordion({
  title,
  subtitle = "Veriler, hesaplama yöntemleri ve kullanım detayları hakkında en çok sorulan sorular.",
  badge = "Sıkça Sorulan Sorular",
  items,
}: FinAiFaqAccordionProps) {
  const [activeItem, setActiveItem] = useState<string>("faq-0");

  if (!items || items.length === 0) return null;

  return (
    <section
      aria-label={title}
      className="w-full bg-white dark:bg-[#050B1E] text-[#0E1E38] dark:text-white border-t border-slate-200/80 dark:border-slate-800/80 py-12 sm:py-16"
    >
      <div className="w-full px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Sol Kolon: Başlık ve Açıklama */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-[#004BFA]" />
              <span className="text-xs font-semibold tracking-widest uppercase text-slate-500 dark:text-slate-400">
                {badge}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl lg:text-3xl font-normal text-[#0E1E38] dark:text-white tracking-tight leading-snug">
              {title}
            </h2>

            <p className="text-sm text-slate-600 dark:text-slate-400 font-normal leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* Sağ Kolon: Üstten Alta Çerçevesiz Akordeon */}
          <div className="lg:col-span-8 divide-y divide-slate-200/80 dark:divide-slate-800/80">
            <Accordion
              type="single"
              collapsible
              defaultValue="faq-0"
              value={activeItem}
              onValueChange={(val) => setActiveItem(val)}
              className="w-full"
            >
              {items.map((item, idx) => (
                <AccordionItem
                  key={idx}
                  value={`faq-${idx}`}
                  className="border-b border-slate-200/80 dark:border-slate-800/80 py-1.5 first:pt-0 last:border-b-0"
                >
                  <AccordionTrigger className="cursor-pointer py-4 sm:py-5 text-left hover:no-underline group">
                    <span className="text-base sm:text-lg font-normal text-[#0E1E38] dark:text-slate-100 group-hover:text-[#004BFA] dark:group-hover:text-blue-400 transition-colors pr-4">
                      {item.question}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5">
                    <p className="text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed pr-4">
                      {item.answer}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  );
}
