"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { Globe } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { LOCALE_LABEL, routing, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export function LanguageSwitcher({ label, className }: { label: string; className?: string }) {
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <label className={cn("flex items-center gap-1.5", pending && "opacity-60", className)}>
      <Globe className="size-3.5 text-gold-300" strokeWidth={1.5} />
      <span className="sr-only">{label}</span>
      <select
        value={locale}
        onChange={(e) => {
          const next = e.target.value as Locale;
          startTransition(() => router.replace(pathname, { locale: next }));
        }}
        className={cn("min-h-9 cursor-pointer appearance-none bg-transparent pr-1 text-inherit focus-visible:outline-2 focus-visible:outline-gold-300 focus-visible:outline-offset-2 [&>option]:text-ink", FOCUS_RING)}
      >
        {routing.locales.map((l) => (
          <option key={l} value={l}>
            {LOCALE_LABEL[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
