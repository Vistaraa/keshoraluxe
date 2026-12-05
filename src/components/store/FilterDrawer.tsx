"use client";

import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export function FilterDrawer({
  label,
  closeLabel,
  applyLabel,
  activeCount,
  children,
}: {
  label: string;
  closeLabel: string;
  applyLabel: string;
  activeCount: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (open) {
      wasOpen.current = true;
      const t = setTimeout(() => closeRef.current?.focus(), 20);
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      window.addEventListener("keydown", onKey);
      return () => {
        clearTimeout(t);
        window.removeEventListener("keydown", onKey);
        document.body.style.overflow = "";
      };
    } else if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        className={cn(
          "tracking-royal flex min-h-11 flex-1 items-center justify-center gap-2 border border-gold bg-ivory px-4 font-heading text-xs text-maroon uppercase transition hover:bg-sandal/50 lg:hidden",
          FOCUS_RING,
        )}
      >
        <SlidersHorizontal className="size-4" aria-hidden />
        {label}
        {activeCount > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-kumkum text-xs font-bold text-ivory tabular-nums">
            {activeCount}
          </span>
        )}
      </button>

      <div
        className={cn(
          "fixed inset-0 z-50 bg-maroon-950/60 transition lg:hidden",
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
        onClick={() => setOpen(false)}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal={open || undefined}
        aria-label={label}
        inert={!open}
        className={cn(
          "bg-jaali fixed inset-y-0 left-0 z-50 flex w-[88%] max-w-sm flex-col border-r border-gold/60 bg-ivory shadow-[var(--shadow-modal)] transition-transform duration-300 ease-[var(--ease-royal)] lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-gold/55 bg-ivory-dark/95 px-5 py-3.5">
          <p className="tracking-royal flex items-center gap-2 font-heading text-xs font-semibold text-maroon uppercase">
            <SlidersHorizontal className="size-4 text-gold-text" aria-hidden /> {label}
          </p>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label={closeLabel}
            className={cn("grid size-11 place-items-center text-maroon hover:text-kumkum", FOCUS_RING)}
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5">{children}</div>
        <div className="border-t border-gold/55 bg-ivory-dark/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={cn(
              "tracking-royal min-h-11 w-full border border-gold/70 bg-maroon px-6 font-heading text-xs font-semibold text-gold-200 uppercase shadow-[var(--shadow-gold-glow)] transition hover:bg-kumkum",
              FOCUS_RING,
            )}
          >
            {applyLabel}
          </button>
        </div>
      </aside>
    </>
  );
}
