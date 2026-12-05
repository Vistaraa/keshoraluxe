"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CreditCard, ShieldCheck, X } from "lucide-react";
import { CornerFlourish } from "@/components/royal";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { estimateEmi, formatINR } from "@/lib/pricing";

const TENURES = [
  { months: 3, ratePct: 0, badge: "No-Cost" },
  { months: 6, ratePct: 0, badge: "No-Cost" },
  { months: 9, ratePct: 14 },
  { months: 12, ratePct: 14 },
  { months: 18, ratePct: 14 },
  { months: 24, ratePct: 14 },
];

/** Clickable trigger and portal modal displaying flexible No-Cost & standard EMI tenures. */
export function EmiPlansModal({ price }: { price: number }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "font-heading text-[11px] tracking-[0.12em] text-gold-200 underline decoration-gold/60 underline-offset-4 transition hover:text-gold-100",
          FOCUS_RING,
        )}
      >
        See EMI plans
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Flexible EMI Plans"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[110] grid place-items-center bg-maroon-950/80 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-jaali relative w-full max-w-lg border border-gold/70 bg-ivory p-5 text-ink shadow-[var(--shadow-float)] sm:p-6"
            >
              <span aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/80" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/80" />
              <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px size-8 rotate-180 text-gold/80" />
              <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px size-8 -rotate-90 text-gold/80" />

              <div className="relative flex items-start justify-between gap-4 border-b border-gold/30 pb-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-heading text-[10px] tracking-[0.2em] text-gold-text uppercase">
                    <CreditCard className="size-3.5" aria-hidden /> Flexible Heirloom Financing
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold text-maroon">Monthly EMI Plans</h2>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    Heirloom value: <strong className="text-maroon tabular-nums">{formatINR(price)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close EMI plans"
                  className={cn("grid size-9 place-items-center rounded-full border border-gold/45 text-maroon transition hover:bg-sandal", FOCUS_RING)}
                >
                  <X className="size-4" aria-hidden />
                </button>
              </div>

              <div className="relative mt-4 overflow-hidden border border-gold/45 bg-ivory-dark/70">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-gold/35 bg-maroon text-gold-100">
                    <tr>
                      <th className="px-3.5 py-2.5 font-heading text-[10px] tracking-[0.14em] uppercase">Tenure</th>
                      <th className="px-3.5 py-2.5 font-heading text-[10px] tracking-[0.14em] uppercase">Monthly EMI</th>
                      <th className="px-3.5 py-2.5 font-heading text-[10px] tracking-[0.14em] uppercase">Interest</th>
                      <th className="px-3.5 py-2.5 text-right font-heading text-[10px] tracking-[0.14em] uppercase">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/25">
                    {TENURES.map(({ months, ratePct, badge }) => {
                      const monthly = estimateEmi(price, months, ratePct);
                      const total = monthly * months;
                      return (
                        <tr key={months} className="transition hover:bg-sandal/35">
                          <td className="px-3.5 py-2.5 font-medium text-maroon tabular-nums">
                            {months} months{" "}
                            {badge && (
                              <span className="ml-1 border border-emerald/35 bg-emerald/10 px-1.5 py-0.5 font-heading text-[9px] tracking-wider text-emerald uppercase">
                                {badge}
                              </span>
                            )}
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-kumkum tabular-nums">{formatINR(monthly)}/mo</td>
                          <td className="px-3.5 py-2.5 text-ink-soft tabular-nums">
                            {ratePct === 0 ? "0% p.a." : `${ratePct}% p.a.`}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-medium text-maroon tabular-nums">{formatINR(total)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <p className="relative mt-3.5 flex items-center gap-2 text-[11px] text-ink-soft">
                <ShieldCheck className="size-4 shrink-0 text-emerald" aria-hidden />
                No-Cost 3 & 6 month plans available on eligible Indian credit cards and Razorpay EMI at checkout.
              </p>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
