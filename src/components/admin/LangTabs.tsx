"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";

export const LANGS = [
  { code: "en", label: "English", required: true },
  { code: "gu", label: "ગુજરાતી", required: false },
  { code: "hi", label: "हिन्दी", required: false },
] as const;

export type Lang = (typeof LANGS)[number]["code"];

/**
 * Tabs for entering the same fields in English, Gujarati and Hindi.
 * All three panels stay mounted (just hidden) so every value is submitted.
 */
export function LangTabs({ children, missing = [] }: { children: (lang: Lang) => React.ReactNode; missing?: Lang[] }) {
  const [active, setActive] = useState<Lang>("en");
  return (
    <div>
      <div role="tablist" className="mb-4 flex gap-1 border-b border-line">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            role="tab"
            aria-selected={active === l.code}
            onClick={() => setActive(l.code)}
            className={cn(
              "-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition",
              active === l.code ? "border-maroon text-maroon" : "border-transparent text-ink-soft hover:text-maroon",
            )}
          >
            {l.label}
            {l.required && <span className="text-kumkum"> *</span>}
            {missing.includes(l.code) && <span className="ml-1.5 inline-block size-1.5 rounded-full bg-gold-600" title="Not filled in" />}
          </button>
        ))}
      </div>
      {LANGS.map((l) => (
        <div key={l.code} role="tabpanel" hidden={active !== l.code} className="space-y-4">
          {children(l.code)}
        </div>
      ))}
    </div>
  );
}
