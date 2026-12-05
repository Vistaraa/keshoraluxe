"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { TOAST_EVENT, type ToastDetail } from "./events";

export function Toaster() {
  const [toast, setToast] = useState<(ToastDetail & { id: number }) | null>(null);
  const [closing, setClosing] = useState(false);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const dismiss = useCallback(() => {
    clearTimeout(autoTimer.current);
    clearTimeout(exitTimer.current);
    setClosing(true);
    exitTimer.current = setTimeout(() => {
      setToast(null);
      setClosing(false);
    }, 220);
  }, []);

  useEffect(() => {
    const on = (e: Event) => {
      const detail = (e as CustomEvent<ToastDetail>).detail;
      clearTimeout(autoTimer.current);
      clearTimeout(exitTimer.current);
      setClosing(false);
      setToast({ ...detail, id: Date.now() });
      autoTimer.current = setTimeout(dismiss, 4500);
    };
    window.addEventListener(TOAST_EVENT, on);
    return () => {
      window.removeEventListener(TOAST_EVENT, on);
      clearTimeout(autoTimer.current);
      clearTimeout(exitTimer.current);
    };
  }, [dismiss]);

  if (!toast) return null;
  const Icon = toast.kind === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-20 z-70 flex justify-center lg:inset-x-8 lg:top-auto lg:bottom-8 lg:justify-center"
    >
      <div
        key={toast.id}
        className={cn(
          "pointer-events-auto flex w-full max-w-md items-center gap-3 border bg-ivory px-4 py-3 shadow-[var(--shadow-modal)]",
          closing ? "animate-[var(--animate-fade-out-down)]" : "animate-fade-up",
          toast.kind === "error" ? "border-kumkum" : "border-gold",
        )}
      >
        <Icon className={cn("size-5 shrink-0", toast.kind === "error" ? "text-kumkum" : "text-emerald")} aria-hidden />
        <p className="flex-1 text-sm text-ink">{toast.message}</p>
        {toast.action &&
          (toast.action.href ? (
            <Link
              href={toast.action.href}
              onClick={dismiss}
              className={cn(
                "px-2 py-1 font-heading text-xs tracking-[0.15em] whitespace-nowrap text-maroon uppercase underline-offset-4 hover:underline",
                FOCUS_RING,
              )}
            >
              {toast.action.label}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick?.();
                dismiss();
              }}
              className={cn(
                "min-h-9 px-2 py-1 font-heading text-xs tracking-[0.15em] whitespace-nowrap text-maroon uppercase underline-offset-4 hover:underline",
                FOCUS_RING,
              )}
            >
              {toast.action.label}
            </button>
          ))}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close"
          className={cn("grid size-9 place-items-center text-ink-soft hover:text-maroon", FOCUS_RING)}
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
