"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import { Check, Minus, PenLine, Plus, Ruler, Sparkles } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { AddToCartButton } from "@/components/shop/AddToCartButton";
import { emitMetalTone } from "@/components/shop/events";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { SizeFinderModal } from "@/components/store/SizeFinderTool";
import { formatINR, PURITY_LABEL, type PriceBreakup, type Purity, type RateTable } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";

export interface PdpVariantOption {
  id: string;
  label: string;
  netWeight: number;
  stock: number;
  total: number | null;
}

const DEFAULT_RING_SIZES = ["Size 10", "Size 12", "Size 14", "Size 16", "Size 18", "Size 20"];
const DEFAULT_BANGLE_SIZES = ["2-2", "2-4", "2-6", "2-8"];
const DEFAULT_CHAIN_LENGTHS = ["16 in", "18 in", "22 in"];

function defaultSizePresets(categorySlug: string): { kind: "ring" | "bangle"; options: string[] } | null {
  const s = categorySlug.toLowerCase();
  if (s.includes("ring")) return { kind: "ring", options: DEFAULT_RING_SIZES };
  if (s.includes("bangle") || s.includes("kada")) return { kind: "bangle", options: DEFAULT_BANGLE_SIZES };
  if (s.includes("necklace") || s.includes("chain") || s.includes("choker") || s.includes("haar")) {
    return { kind: "ring", options: DEFAULT_CHAIN_LENGTHS };
  }
  return null;
}

type MetalTone = "YELLOW" | "ROSE" | "WHITE" | "TWO_TONE";

const GOLD_PURITIES: Purity[] = ["K24", "K22", "K18", "K14"];

const METAL_TONES: { key: MetalTone; label: string; style: string }[] = [
  { key: "YELLOW", label: "Yellow Gold", style: "linear-gradient(135deg, #F6DD92 0%, #D9AA43 55%, #9B6F1C 100%)" },
  { key: "ROSE", label: "Rose Gold", style: "linear-gradient(135deg, #F7CEC0 0%, #D88A76 55%, #9F5949 100%)" },
  { key: "WHITE", label: "White Gold", style: "linear-gradient(135deg, #FFFFFF 0%, #DCE1E8 55%, #9EA6B2 100%)" },
  { key: "TWO_TONE", label: "Two-Tone", style: "linear-gradient(135deg, #DFB34D 50%, #DCE1E8 50%)" },
];

function estimatePurityPrice(breakup: PriceBreakup, rates: RateTable, targetPurity: Purity): number | null {
  if (breakup.mode !== "GOLD_RATE") return null;
  const altRate = rates[targetPurity];
  if (altRate == null) return null;
  const altMetal = Math.round(altRate * breakup.netWeight * 100) / 100;
  const altSubtotal = Math.max(
    0,
    altMetal + breakup.making - breakup.makingDiscount + breakup.stones + breakup.other - breakup.discount,
  );
  return Math.round(altSubtotal * (1 + breakup.gstRate));
}

export function PdpPurchaseActions({
  productId,
  slug,
  sku,
  metal = "GOLD",
  purity = "K22",
  metalColour = "YELLOW",
  rates,
  baseBreakup = null,
  categorySlug = "",
  maxStock,
  formattedPrice,
  variants = [],
  labels,
}: {
  productId: string;
  slug: string;
  sku?: string;
  metal?: "GOLD" | "SILVER" | "PLATINUM";
  purity?: Purity;
  metalColour?: MetalTone;
  rates?: RateTable;
  baseBreakup?: PriceBreakup | null;
  categorySlug?: string;
  maxStock: number;
  formattedPrice: string;
  variants?: PdpVariantOption[];
  labels: {
    qty: string;
    selectSize: string;
    findSize: string;
    engravingLabel: string;
    engravingPlaceholder: string;
  };
}) {
  const presets = defaultSizePresets(categorySlug);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(variants[0]?.id ?? null);
  const [selectedSpec, setSelectedSpec] = useState<string>(variants[0]?.label ?? presets?.options[1] ?? presets?.options[0] ?? "");
  const [selectedPurity, setSelectedPurity] = useState<Purity>(purity);
  const [selectedTone, setSelectedTone] = useState<MetalTone>(metalColour);
  const [engravingOpen, setEngravingOpen] = useState(false);
  const [engraving, setEngraving] = useState("");
  const [sizeModalOpen, setSizeModalOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [showSticky, setShowSticky] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);

  const isGold = metal === "GOLD";
  const purityOptions = isGold && rates ? GOLD_PURITIES.filter((k) => k === purity || rates[k] != null) : [];
  const activeToneMeta = METAL_TONES.find((t) => t.key === selectedTone) ?? METAL_TONES[0];
  const altEstimate =
    selectedPurity !== purity && baseBreakup && rates ? estimatePurityPrice(baseBreakup, rates, selectedPurity) : null;

  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? null;
  const effectiveStock = activeVariant && activeVariant.stock > 0 ? activeVariant.stock : maxStock;
  const cap = Math.max(1, Math.min(10, effectiveStock));
  const activePrice = activeVariant?.total != null ? formatINR(activeVariant.total) : formattedPrice;
  const showSizeGuideBtn = Boolean(presets || variants.length > 0);
  const sizeGuideTab: "ring" | "bangle" = categorySlug.toLowerCase().includes("bangle") || categorySlug.toLowerCase().includes("kada") ? "bangle" : "ring";

  useEffect(() => {
    setQty((q) => Math.min(q, cap));
  }, [cap]);

  useEffect(() => {
    const el = actionsRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 120),
      { threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const combinedSpec = [selectedSpec, isGold ? activeToneMeta.label : ""].filter(Boolean).join(" · ");
  const cartOptions = {
    variantId: activeVariant?.id ?? null,
    specLabel: combinedSpec || null,
    engraving: engraving.trim() || null,
  };

  return (
    <>
      <div ref={actionsRef} className="mt-6 space-y-4 border border-gold/45 bg-ivory-dark/55 p-4 shadow-[var(--shadow-card)]">
        {isGold && purityOptions.length > 1 && (
          <div className="space-y-2 border-b border-gold/25 pb-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-heading text-xs tracking-[0.16em] text-maroon uppercase">
                Metal : <strong className="font-semibold text-kumkum">{PURITY_LABEL[selectedPurity]}</strong>
              </span>
              <span className="text-[11px] text-ink-soft">
                Stocked in {PURITY_LABEL[purity]}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {purityOptions.map((k) => {
                const active = selectedPurity === k;
                const isStocked = k === purity;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedPurity(k)}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex min-h-9 items-center gap-1.5 border px-3 py-1 font-heading text-xs tracking-wider uppercase transition",
                      active
                        ? "border-gold bg-maroon text-gold-100 shadow-xs"
                        : "border-gold/45 bg-ivory text-maroon hover:border-gold hover:bg-sandal/50",
                      FOCUS_RING,
                    )}
                  >
                    {isStocked && (
                      <Check className={cn("size-3.5", active ? "text-gold-300" : "text-emerald")} aria-hidden />
                    )}
                    {PURITY_LABEL[k]}
                  </button>
                );
              })}
            </div>
            {selectedPurity !== purity && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-gold/45 bg-ivory px-3 py-2 text-xs text-maroon">
                <span>
                  {altEstimate != null ? (
                    <>
                      Est. <strong className="text-kumkum tabular-nums">{formatINR(altEstimate)}</strong> in {PURITY_LABEL[selectedPurity]} (today&apos;s Surat rate)
                    </>
                  ) : (
                    <>Custom casting available in {PURITY_LABEL[selectedPurity]}.</>
                  )}
                </span>
                <Link
                  href={`/custom-jewellery${sku ? `?sku=${encodeURIComponent(sku)}&purity=${selectedPurity}` : ""}`}
                  className={cn(
                    "inline-flex items-center gap-1 font-heading text-[10px] tracking-[0.14em] text-kumkum uppercase underline underline-offset-4",
                    FOCUS_RING,
                  )}
                >
                  <Sparkles className="size-3" aria-hidden /> Commission in {PURITY_LABEL[selectedPurity]}
                </Link>
              </div>
            )}
          </div>
        )}

        {isGold && (
          <div className="space-y-2 border-b border-gold/25 pb-3.5">
            <p className="font-heading text-xs tracking-[0.16em] text-maroon uppercase">
              Metal Colour : <strong className="font-semibold text-kumkum">{activeToneMeta.label}</strong>
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {METAL_TONES.map((tone) => {
                const active = selectedTone === tone.key;
                return (
                  <button
                    key={tone.key}
                    type="button"
                    onClick={() => {
                      setSelectedTone(tone.key);
                      emitMetalTone(tone.key);
                    }}
                    aria-label={tone.label}
                    aria-pressed={active}
                    title={tone.label}
                    className={cn(
                      "relative size-8 rounded-sm border transition",
                      active
                        ? "border-maroon ring-2 ring-gold ring-offset-2 ring-offset-ivory"
                        : "border-gold/50 opacity-85 hover:scale-105 hover:opacity-100",
                      FOCUS_RING,
                    )}
                    style={{ backgroundImage: tone.style }}
                  />
                );
              })}
            </div>
          </div>
        )}
        {(variants.length > 0 || presets) && (
          <div className="space-y-2 border-b border-gold/25 pb-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-heading text-xs tracking-[0.16em] text-maroon uppercase">{labels.selectSize}</span>
              {showSizeGuideBtn && (
                <button
                  type="button"
                  onClick={() => setSizeModalOpen(true)}
                  className={cn("inline-flex items-center gap-1.5 text-xs font-medium text-kumkum underline-offset-4 hover:underline", FOCUS_RING)}
                >
                  <Ruler className="size-3.5" aria-hidden /> {labels.findSize}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {variants.length > 0
                ? variants.map((v) => {
                    const active = v.id === selectedVariantId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(v.id);
                          setSelectedSpec(v.label);
                        }}
                        className={cn(
                          "min-h-9 border px-3 py-1 font-heading text-xs tracking-wider uppercase transition",
                          active
                            ? "border-gold bg-maroon text-gold-100 shadow-xs"
                            : "border-gold/45 bg-ivory text-maroon hover:border-gold hover:bg-sandal/50",
                          FOCUS_RING,
                        )}
                      >
                        {v.label} · {v.netWeight.toFixed(2)}g
                      </button>
                    );
                  })
                : presets?.options.map((opt) => {
                    const active = selectedSpec === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedSpec(opt)}
                        className={cn(
                          "min-h-9 border px-3 py-1 font-heading text-xs tracking-wider uppercase transition",
                          active
                            ? "border-gold bg-maroon text-gold-100 shadow-xs"
                            : "border-gold/45 bg-ivory text-maroon hover:border-gold hover:bg-sandal/50",
                          FOCUS_RING,
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
            </div>
            {activeVariant?.total != null && (
              <p className="text-xs font-medium text-kumkum tabular-nums">
                Selected variant: {activePrice}
              </p>
            )}
          </div>
        )}

        <div>
          <button
            type="button"
            onClick={() => setEngravingOpen((o) => !o)}
            className={cn("inline-flex items-center gap-2 text-xs font-medium text-maroon hover:text-kumkum", FOCUS_RING)}
          >
            <PenLine className="size-3.5 text-gold-text" aria-hidden />
            {labels.engravingLabel}
          </button>
          {engravingOpen && (
            <input
              type="text"
              maxLength={30}
              value={engraving}
              onChange={(e) => setEngraving(e.target.value)}
              placeholder={labels.engravingPlaceholder}
              aria-label={labels.engravingLabel}
              className={cn(STORE_FIELD, "mt-2")}
            />
          )}
        </div>

        {cap > 1 && (
          <div className="flex items-center justify-between gap-4 border-t border-b border-gold/25 py-3">
            <span className="font-heading text-xs tracking-[0.16em] text-maroon uppercase">{labels.qty}</span>
            <div className="flex items-center border border-gold/60 bg-ivory" role="group" aria-label={labels.qty}>
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                aria-label="−"
                className={cn("grid size-10 place-items-center text-maroon transition hover:bg-sandal/50 disabled:opacity-35", FOCUS_RING)}
              >
                <Minus className="size-3.5" aria-hidden />
              </button>
              <span className="inline-flex h-6 w-10 items-center justify-center overflow-hidden text-center text-sm font-semibold text-maroon tabular-nums">
                <AnimatePresence mode="popLayout" initial={false}>
                  <m.span
                    key={qty}
                    initial={{ y: 8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -8, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                  >
                    {qty}
                  </m.span>
                </AnimatePresence>
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(cap, q + 1))}
                disabled={qty >= cap}
                aria-label="+"
                className={cn("grid size-10 place-items-center text-maroon transition hover:bg-sandal/50 disabled:opacity-35", FOCUS_RING)}
              >
                <Plus className="size-3.5" aria-hidden />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto] gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <AddToCartButton productId={productId} quantity={qty} cartOptions={cartOptions} className="w-full" />
          <AddToCartButton
            productId={productId}
            quantity={qty}
            cartOptions={cartOptions}
            buyNow
            variant="maroon"
            className="order-last col-span-2 w-full sm:order-none sm:col-span-1"
          />
          <WishlistButton slug={slug} className={buttonClass("outline", "lg", "min-w-12 px-4 text-xl")} />
        </div>
      </div>

      {/* Sticky mobile quick-buy bar once primary CTAs scroll out of view */}
      <AnimatePresence>
        {showSticky && (
          <m.div
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed inset-x-0 bottom-14 z-30 border-t border-gold/45 bg-ivory/95 px-4 py-2.5 shadow-[var(--shadow-float)] backdrop-blur lg:hidden"
          >
            <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-heading text-lg font-semibold text-kumkum tabular-nums">{activePrice}</p>
                {combinedSpec && <p className="truncate text-[11px] text-ink-soft">{combinedSpec}</p>}
              </div>
              <AddToCartButton productId={productId} quantity={qty} cartOptions={cartOptions} size="md" className="shrink-0" />
            </div>
          </m.div>
        )}
      </AnimatePresence>

      <SizeFinderModal
        open={sizeModalOpen}
        initialTab={sizeGuideTab}
        onClose={() => setSizeModalOpen(false)}
        onPickSize={(label) => {
          setSelectedSpec(label);
        }}
      />
    </>
  );
}
