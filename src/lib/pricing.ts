/**
 * Keshora gold-rate pricing engine.
 *
 *   metal   = net weight × rate[purity]
 *   making  = per gram × net weight | % of metal | fixed
 *   stones  = Σ stone line prices
 *   other   = hallmark / HUID / misc
 *   subtotal = metal + making + stones + other − discount
 *   gst     = subtotal × gstRate
 *   total   = round(subtotal + gst)
 *
 * All amounts are rupees. Components are rounded to paise; the final total to the rupee.
 */

export type Purity = "K24" | "K22" | "K18" | "K14" | "SILVER_999" | "SILVER_925" | "PT_950";
export type MakingType = "PER_GRAM" | "PERCENT" | "FIXED";
export type PricingMode = "GOLD_RATE" | "FIXED" | "ON_REQUEST";

export type RateTable = Partial<Record<Purity, number>>;

export interface PricingInput {
  pricingMode: PricingMode;
  purity: Purity;
  netWeight: number;
  makingType?: MakingType | null;
  makingValue?: number | null;
  stones?: { price: number }[];
  otherCharges?: number;
  fixedPrice?: number | null;
}

export interface PricingOptions {
  gstRate?: number;
  /** Discount applied to making charges only, as a fraction (0.25 = 25% off making). */
  makingDiscount?: number;
  /** Flat discount in rupees taken off the subtotal before GST. */
  flatDiscount?: number;
}

export interface PriceBreakup {
  mode: PricingMode;
  purity: Purity;
  ratePerGram: number;
  netWeight: number;
  metal: number;
  making: number;
  makingDiscount: number;
  stones: number;
  other: number;
  discount: number;
  subtotal: number;
  gstRate: number;
  gst: number;
  total: number;
}

export const DEFAULT_GST_RATE = 0.03;

export const PURITY_LABEL: Record<Purity, string> = {
  K24: "24K",
  K22: "22K",
  K18: "18K",
  K14: "14K",
  SILVER_999: "Silver 999",
  SILVER_925: "Silver 925",
  PT_950: "Platinum 950",
};

const paise = (n: number) => Math.round(n * 100) / 100;

export class PricingError extends Error {}

export function makingCharge(type: MakingType, value: number, netWeight: number, metalValue: number): number {
  switch (type) {
    case "PER_GRAM":
      return paise(value * netWeight);
    case "PERCENT":
      return paise((metalValue * value) / 100);
    case "FIXED":
      return paise(value);
  }
}

/**
 * Returns the full breakup, or null for ON_REQUEST products (no public price).
 * Throws PricingError when a GOLD_RATE product has no rate for its purity.
 */
export function calculatePrice(
  input: PricingInput,
  rates: RateTable,
  opts: PricingOptions = {},
): PriceBreakup | null {
  const gstRate = opts.gstRate ?? DEFAULT_GST_RATE;

  if (input.pricingMode === "ON_REQUEST") return null;

  if (input.pricingMode === "FIXED") {
    if (input.fixedPrice == null) throw new PricingError("Fixed-price product has no fixedPrice");
    // Fixed prices are entered GST-inclusive.
    const total = Math.round(Math.max(0, input.fixedPrice - (opts.flatDiscount ?? 0)));
    const subtotal = paise(total / (1 + gstRate));
    return {
      mode: "FIXED",
      purity: input.purity,
      ratePerGram: 0,
      netWeight: input.netWeight,
      metal: 0,
      making: 0,
      makingDiscount: 0,
      stones: 0,
      other: 0,
      discount: paise(opts.flatDiscount ?? 0),
      subtotal,
      gstRate,
      gst: paise(total - subtotal),
      total,
    };
  }

  const ratePerGram = rates[input.purity];
  if (ratePerGram == null) throw new PricingError(`No rate set for ${input.purity}`);

  const metal = paise(input.netWeight * ratePerGram);
  const making =
    input.makingType && input.makingValue != null
      ? makingCharge(input.makingType, input.makingValue, input.netWeight, metal)
      : 0;
  const makingDiscount = paise(making * Math.min(1, Math.max(0, opts.makingDiscount ?? 0)));
  const stones = paise((input.stones ?? []).reduce((s, st) => s + st.price, 0));
  const other = paise(input.otherCharges ?? 0);

  const beforeDiscount = metal + making - makingDiscount + stones + other;
  const discount = paise(Math.min(opts.flatDiscount ?? 0, beforeDiscount));
  const subtotal = paise(beforeDiscount - discount);
  const gst = paise(subtotal * gstRate);
  const total = Math.round(subtotal + gst);

  return {
    mode: "GOLD_RATE",
    purity: input.purity,
    ratePerGram,
    netWeight: input.netWeight,
    metal,
    making,
    makingDiscount,
    stones,
    other,
    discount,
    subtotal,
    gstRate,
    gst,
    total,
  };
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inrPaise = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

export function formatINR(amount: number, withPaise = false): string {
  return (withPaise ? inrPaise : inr).format(amount);
}

export interface RateDelta {
  delta: number;
  prev: number;
}

export type RateDeltas = Partial<Record<Purity, RateDelta>>;

/**
 * Computes each purity's rupee change vs the most recent distinct stored rate in
 * newest-first history so daily market moves surface cleanly across the ticker.
 */
export function computeRateDeltas(
  rates: RateTable,
  history: readonly { purity: Purity; ratePerGram: number }[],
): RateDeltas {
  const deltas: RateDeltas = {};
  for (const [purity, current] of Object.entries(rates) as [Purity, number | undefined][]) {
    if (typeof current !== "number" || !Number.isFinite(current)) continue;
    const prevRow = history.find((h) => h.purity === purity && h.ratePerGram !== current);
    if (!prevRow) continue;
    deltas[purity] = {
      delta: Math.round((current - prevRow.ratePerGram) * 100) / 100,
      prev: prevRow.ratePerGram,
    };
  }
  return deltas;
}

/** Standard reducing-balance monthly EMI estimate for high-ticket jewellery previews. */
export function estimateEmi(totalAmount: number, months = 12, annualRatePct = 14): number {
  if (!Number.isFinite(totalAmount) || totalAmount <= 0 || months <= 0) return 0;
  const r = annualRatePct / 12 / 100;
  if (r === 0) return Math.round(totalAmount / months);
  const factor = Math.pow(1 + r, months);
  return Math.round((totalAmount * r * factor) / (factor - 1));
}
