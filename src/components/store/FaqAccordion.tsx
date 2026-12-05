"use client";

import { useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export interface FaqEntry {
  q: string;
  answer: React.ReactNode;
}

/** Smooth height-animated accessible FAQ accordion powered by Framer Motion. */
export function FaqAccordion({ items }: { items: FaqEntry[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map(({ q, answer }, idx) => {
        const open = openIndex === idx;
        return (
          <div key={q} className="py-1">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`faq-panel-${idx}`}
              onClick={() => setOpenIndex(open ? null : idx)}
              className={cn(
                "flex min-h-11 w-full items-center justify-between gap-6 py-5 text-left font-display text-xl font-semibold text-maroon transition-colors hover:text-kumkum sm:text-2xl",
                FOCUS_RING,
              )}
            >
              <span>{q}</span>
              <m.span
                animate={{ rotate: open ? 45 : 0, scale: open ? 1.05 : 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 26 }}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full border border-gold/60 transition-colors duration-200",
                  open ? "bg-maroon text-gold-200 shadow-[var(--shadow-gold-glow)]" : "text-gold-text",
                )}
              >
                <Plus className="size-4" aria-hidden />
              </m.span>
            </button>
            <AnimatePresence initial={false}>
              {open && (
                <m.div
                  id={`faq-panel-${idx}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden"
                >
                  <p className="max-w-3xl pb-6 leading-relaxed text-ink-soft">{answer}</p>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
