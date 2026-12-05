"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { CornerFlourish, Lotus } from "@/components/royal";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

const RING_CHART = [
  { indian: 8, us: "4.5", mm: 15.3 },
  { indian: 10, us: "5.5", mm: 16.0 },
  { indian: 12, us: "6", mm: 16.5 },
  { indian: 14, us: "7", mm: 17.3 },
  { indian: 16, us: "7.5", mm: 17.7 },
  { indian: 18, us: "8.5", mm: 18.5 },
  { indian: 20, us: "9.5", mm: 19.4 },
  { indian: 22, us: "10", mm: 19.8 },
  { indian: 24, us: "11", mm: 20.6 },
  { indian: 26, us: "11.5", mm: 21.0 },
];

const BANGLE_CHART = [
  { size: "2-2", mm: 54.0, cm: "17.0 cm" },
  { size: "2-4", mm: 57.2, cm: "18.0 cm" },
  { size: "2-6", mm: 60.3, cm: "19.0 cm" },
  { size: "2-8", mm: 63.5, cm: "20.0 cm" },
  { size: "2-10", mm: 66.7, cm: "21.0 cm" },
];

export function SizeFinderTool({
  initialTab = "ring",
  onPickSize,
}: {
  initialTab?: "ring" | "bangle";
  onPickSize?: (label: string) => void;
}) {
  const [tab, setTab] = useState<"ring" | "bangle">(initialTab);
  const [ringMm, setRingMm] = useState(17.3);
  const [bangleMm, setBangleMm] = useState(57.2);

  const closestRing = RING_CHART.reduce((best, r) =>
    Math.abs(r.mm - ringMm) < Math.abs(best.mm - ringMm) ? r : best,
  );
  const closestBangle = BANGLE_CHART.reduce((best, b) =>
    Math.abs(b.mm - bangleMm) < Math.abs(best.mm - bangleMm) ? b : best,
  );

  return (
    <div className="bg-jaali relative border border-gold/60 bg-ivory-dark/90 p-5 shadow-[var(--shadow-float)] sm:p-7">
      <div aria-hidden className="pointer-events-none absolute inset-[5px] border border-gold/25" />
      <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/80" />
      <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/80" />

      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-gold/30 pb-4">
        <h3 className="flex items-center gap-2 font-heading text-sm font-semibold tracking-[0.16em] text-maroon uppercase">
          <Lotus className="h-3.5 text-gold" /> Interactive Royal Size Finder
        </h3>
        <div className="inline-flex border border-gold/60 bg-ivory p-0.5">
          <button
            type="button"
            onClick={() => setTab("ring")}
            className={cn(
              "px-4 py-1.5 font-heading text-[11px] tracking-[0.14em] uppercase transition",
              tab === "ring" ? "bg-maroon text-gold-100" : "text-maroon hover:bg-sandal/60",
              FOCUS_RING,
            )}
          >
            Ring Size
          </button>
          <button
            type="button"
            onClick={() => setTab("bangle")}
            className={cn(
              "px-4 py-1.5 font-heading text-[11px] tracking-[0.14em] uppercase transition",
              tab === "bangle" ? "bg-maroon text-gold-100" : "text-maroon hover:bg-sandal/60",
              FOCUS_RING,
            )}
          >
            Bangle / Kada
          </button>
        </div>
      </div>

      {tab === "ring" ? (
        <div className="relative mt-5 space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span className="font-heading tracking-wider text-maroon uppercase">Inner Ring Diameter (mm)</span>
              <span className="font-heading text-base font-semibold text-kumkum tabular-nums">{ringMm.toFixed(1)} mm</span>
            </div>
            <input
              type="range"
              min={15.0}
              max={21.2}
              step={0.1}
              value={ringMm}
              onChange={(e) => setRingMm(Number(e.target.value))}
              aria-label="Inner ring diameter in millimetres"
              className="mt-2 h-2 w-full cursor-pointer accent-maroon"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border border-gold/50 bg-maroon px-5 py-4 text-ivory">
            <div>
              <p className="font-heading text-[10px] tracking-[0.18em] text-gold-200 uppercase">Recommended Indian Size</p>
              <p className="text-gold-metal mt-0.5 font-heading text-3xl font-semibold tabular-nums">
                Size {closestRing.indian}
              </p>
              <p className="mt-0.5 text-xs text-ivory/80">
                Diameter {closestRing.mm} mm · US {closestRing.us}
              </p>
            </div>
            {onPickSize && (
              <button
                type="button"
                onClick={() => onPickSize(`Size ${closestRing.indian}`)}
                className={cn("border border-gold bg-gold-metal px-4 py-2 font-heading text-xs font-semibold tracking-[0.14em] text-maroon-950 uppercase", FOCUS_RING)}
              >
                Use Size {closestRing.indian}
              </button>
            )}
          </div>

          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
            {RING_CHART.map((r) => (
              <button
                key={r.indian}
                type="button"
                onClick={() => {
                  setRingMm(r.mm);
                  onPickSize?.(`Size ${r.indian}`);
                }}
                className={cn(
                  "border px-2 py-2 text-center transition",
                  closestRing.indian === r.indian
                    ? "border-gold bg-maroon text-gold-100"
                    : "border-gold/35 bg-ivory hover:border-gold",
                  FOCUS_RING,
                )}
              >
                <span className="block font-heading text-xs font-semibold tabular-nums">{r.indian}</span>
                <span className="block text-[10px] opacity-75 tabular-nums">{r.mm}mm</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative mt-5 space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span className="font-heading tracking-wider text-maroon uppercase">Inner Bangle Diameter (mm)</span>
              <span className="font-heading text-base font-semibold text-kumkum tabular-nums">{bangleMm.toFixed(1)} mm</span>
            </div>
            <input
              type="range"
              min={53.5}
              max={67.0}
              step={0.1}
              value={bangleMm}
              onChange={(e) => setBangleMm(Number(e.target.value))}
              aria-label="Inner bangle diameter in millimetres"
              className="mt-2 h-2 w-full cursor-pointer accent-maroon"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border border-gold/50 bg-maroon px-5 py-4 text-ivory">
            <div>
              <p className="font-heading text-[10px] tracking-[0.18em] text-gold-200 uppercase">Recommended Indian Bangle</p>
              <p className="text-gold-metal mt-0.5 font-heading text-3xl font-semibold tabular-nums">
                {closestBangle.size}
              </p>
              <p className="mt-0.5 text-xs text-ivory/80">
                Diameter {closestBangle.mm} mm · Circumference {closestBangle.cm}
              </p>
            </div>
            {onPickSize && (
              <button
                type="button"
                onClick={() => onPickSize(`Bangle ${closestBangle.size}`)}
                className={cn("border border-gold bg-gold-metal px-4 py-2 font-heading text-xs font-semibold tracking-[0.14em] text-maroon-950 uppercase", FOCUS_RING)}
              >
                Use {closestBangle.size}
              </button>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2">
            {BANGLE_CHART.map((b) => (
              <button
                key={b.size}
                type="button"
                onClick={() => {
                  setBangleMm(b.mm);
                  onPickSize?.(`Bangle ${b.size}`);
                }}
                className={cn(
                  "border px-2 py-2.5 text-center transition",
                  closestBangle.size === b.size
                    ? "border-gold bg-maroon text-gold-100"
                    : "border-gold/35 bg-ivory hover:border-gold",
                  FOCUS_RING,
                )}
              >
                <span className="block font-heading text-xs font-semibold tabular-nums">{b.size}</span>
                <span className="block text-[10px] opacity-75 tabular-nums">{b.mm}mm</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SizeFinderModal({
  open,
  initialTab = "ring",
  onClose,
  onPickSize,
}: {
  open: boolean;
  initialTab?: "ring" | "bangle";
  onClose: () => void;
  onPickSize?: (label: string) => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Royal Size Guide"
      className="fixed inset-0 z-[110] flex items-center justify-center bg-maroon-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div className="relative w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close size guide"
          className={cn("absolute -top-3 -right-3 z-20 grid size-9 place-items-center rounded-full border border-gold bg-ivory text-maroon shadow-md hover:bg-sandal", FOCUS_RING)}
        >
          <X className="size-4" />
        </button>
        <SizeFinderTool
          initialTab={initialTab}
          onPickSize={(label) => {
            onPickSize?.(label);
            onClose();
          }}
        />
      </div>
    </div>,
    document.body,
  );
}
