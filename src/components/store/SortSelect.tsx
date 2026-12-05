"use client";

import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export function SortSelect({ label, options }: { label: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  return (
    <label className={cn("flex items-center gap-2 text-sm", pending && "opacity-60")}>
      <span className="text-ink-soft">{label}</span>
      <span className="relative">
        <select
          value={params.get("sort") ?? "featured"}
          onChange={(e) => {
            const next = new URLSearchParams(params.toString());
            next.delete("page");
            if (e.target.value === "featured") next.delete("sort");
            else next.set("sort", e.target.value);
            const qs = next.toString();
            startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
          }}
          className={cn(
            "min-h-11 cursor-pointer appearance-none border border-gold/65 bg-ivory pr-9 pl-3.5 font-heading text-xs tracking-wider text-maroon uppercase transition duration-150 hover:border-kumkum sm:min-h-10",
            FOCUS_RING,
          )}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-gold-text" aria-hidden />
      </span>
    </label>
  );
}
