"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { CornerFlourish, Lotus } from "@/components/royal";
import { formatINR } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

type RateRow = { purity: string; label: string; rate: number };

export function GoldCalculator({
  rates: initialRates,
  labels,
}: {
  rates: RateRow[];
  labels: { title: string; weight: string; purity: string; result: string; note: string };
}) {
  const [rates, setRates] = useState(initialRates);
  const [weight, setWeight] = useState("10");
  const [purity, setPurity] = useState(initialRates.find((r) => r.purity === "K22")?.purity ?? initialRates[0]?.purity ?? "");

  useEffect(() => {
    let alive = true;
    fetch("/api/rates", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ rates: RateRow[] }>) : null))
      .then((d) => {
        if (alive && d?.rates?.length) setRates(d.rates.map((r) => ({ purity: r.purity, label: r.label, rate: r.rate })));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const rate = rates.find((r) => r.purity === purity)?.rate ?? 0;
  const grams = Math.max(0, Number(weight.replace(",", ".")) || 0);
  const targetTotal = grams * rate;
  const [displayTotal, setDisplayTotal] = useState(targetTotal);
  const prevTotalRef = useRef(targetTotal);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) {
      prevTotalRef.current = targetTotal;
      setDisplayTotal(targetTotal);
      return;
    }
    const startVal = prevTotalRef.current;
    const ctrl = animate(startVal, targetTotal, {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplayTotal(v),
      onComplete: () => {
        prevTotalRef.current = targetTotal;
        setDisplayTotal(targetTotal);
      },
    });
    return () => {
      prevTotalRef.current = targetTotal;
      ctrl.stop();
    };
  }, [targetTotal, reduce]);

  return (
    <div className="bg-jaali-dark relative border border-gold/65 bg-maroon p-6 text-ivory shadow-[var(--shadow-float)] sm:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-9 text-gold/80" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-9 rotate-90 text-gold/80" />
      <CornerFlourish className="pointer-events-none absolute -right-px -bottom-px size-9 rotate-180 text-gold/80" />
      <CornerFlourish className="pointer-events-none absolute -bottom-px -left-px size-9 -rotate-90 text-gold/80" />

      <h2 className="text-gold-metal tracking-royal relative flex items-center gap-2.5 font-heading text-lg font-semibold uppercase">
        <Lotus className="h-4 shrink-0 text-gold-300" />
        {labels.title}
      </h2>
      <div className="relative mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="font-heading text-[11px] tracking-[0.14em] text-gold-200/90 uppercase">{labels.weight}</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className={cn(
              "mt-1.5 h-12 w-full border border-gold/50 bg-maroon-950/60 px-4 text-lg text-gold-100 transition duration-150 focus-visible:border-gold-300",
              FOCUS_RING,
            )}
          />
        </label>
        <label className="block text-sm">
          <span className="font-heading text-[11px] tracking-[0.14em] text-gold-200/90 uppercase">{labels.purity}</span>
          <select
            value={purity}
            onChange={(e) => setPurity(e.target.value)}
            className={cn(
              "mt-1.5 h-12 w-full cursor-pointer border border-gold/50 bg-maroon-950/60 px-4 text-lg text-gold-100 transition duration-150 focus-visible:border-gold-300 [&>option]:text-ink",
              FOCUS_RING,
            )}
          >
            {rates.map((r) => (
              <option key={r.purity} value={r.purity}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="relative mt-6 border border-gold/40 bg-maroon-950/60 p-4 sm:p-5">
        <p className="font-heading text-[11px] tracking-[0.14em] text-gold-200/90 uppercase">{labels.result}</p>
        <p className="text-gold-metal mt-1 font-heading text-4xl font-semibold tabular-nums" aria-live="polite">
          {formatINR(displayTotal)}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-ivory/75">{labels.note}</p>
      </div>
    </div>
  );
}
