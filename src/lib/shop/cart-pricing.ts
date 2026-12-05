/**
 * Cart & order pricing. Pure functions — used by the cart page, checkout and
 * order creation so the customer always sees the same numbers that get charged.
 *
 * Per line:  unit breakup (gold-rate engine) × quantity → subtotal (pre-GST)
 * Coupon:    PERCENT / FLAT are spread across lines in proportion to their subtotal;
 *            MAKING_PERCENT reduces each line's making charges.
 * Then:      GST on each line's taxable value, order total rounded to the rupee.
 */
import { calculatePrice, type PriceBreakup, type PricingInput, type RateTable } from "../pricing";

export type CouponType = "PERCENT" | "FLAT" | "MAKING_PERCENT";

export interface CouponRule {
  code: string;
  type: CouponType;
  value: number;
  minOrder?: number | null;
  maxDiscount?: number | null;
  startsAt?: Date | null;
  expiresAt?: Date | null;
  usageLimit?: number | null;
  usedCount: number;
  isActive: boolean;
}

export type CouponProblem = "inactive" | "notStarted" | "expired" | "usedUp" | "minOrder";

export interface CartLineInput {
  key: string;
  quantity: number;
  pricing: PricingInput;
}

export interface PricedLine {
  key: string;
  quantity: number;
  /** null when the piece has no public price (price on request) or no rate is set. */
  unit: PriceBreakup | null;
  subtotal: number;
  makingDiscount: number;
  couponDiscount: number;
  taxable: number;
  gst: number;
  total: number;
}

export interface CartTotals {
  lines: PricedLine[];
  /** Before any discount, before GST. */
  itemsSubtotal: number;
  makingDiscount: number;
  couponDiscount: number;
  taxable: number;
  gst: number;
  gstRate: number;
  roundOff: number;
  total: number;
  coupon: { code: string; applied: boolean; problem?: CouponProblem; minOrder?: number } | null;
  giftCard?: { code: string; balance: number; applied: number } | null;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function couponProblem(c: CouponRule, orderSubtotal: number, now: Date): CouponProblem | null {
  if (!c.isActive) return "inactive";
  if (c.startsAt && c.startsAt > now) return "notStarted";
  if (c.expiresAt && c.expiresAt < now) return "expired";
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return "usedUp";
  if (c.minOrder != null && orderSubtotal < c.minOrder) return "minOrder";
  return null;
}

function safe(p: PricingInput, rates: RateTable, opts: Parameters<typeof calculatePrice>[2]) {
  try {
    return calculatePrice(p, rates, opts);
  } catch {
    return null;
  }
}

export function priceCart(
  input: CartLineInput[],
  rates: RateTable,
  gstRate: number,
  coupon: CouponRule | null = null,
  now: Date = new Date(),
): CartTotals {
  // 1. Undiscounted prices.
  const base = input.map((l) => ({ ...l, unit: safe(l.pricing, rates, { gstRate }) }));
  const itemsSubtotal = r2(base.reduce((s, l) => s + (l.unit ? l.unit.subtotal * l.quantity : 0), 0));

  // 2. Coupon eligibility.
  const problem = coupon ? couponProblem(coupon, itemsSubtotal, now) : null;
  const active = coupon && !problem ? coupon : null;

  // 3. Making-charge coupons: reprice each line with a making discount fraction (respecting the cap).
  let makingFraction = 0;
  if (active?.type === "MAKING_PERCENT") {
    makingFraction = Math.min(1, active.value / 100);
    const totalMaking = base.reduce((s, l) => s + (l.unit ? l.unit.making * l.quantity : 0), 0);
    if (active.maxDiscount != null && totalMaking * makingFraction > active.maxDiscount && totalMaking > 0) {
      makingFraction = active.maxDiscount / totalMaking;
    }
  }
  const lines = base.map((l) => {
    const unit = makingFraction > 0 && l.unit ? safe(l.pricing, rates, { gstRate, makingDiscount: makingFraction }) : l.unit;
    return { ...l, unit, subtotal: unit ? r2(unit.subtotal * l.quantity) : 0, makingDiscount: unit ? r2(unit.makingDiscount * l.quantity) : 0 };
  });

  // 4. Order-level coupons, spread across lines by subtotal.
  const discountable = r2(lines.reduce((s, l) => s + l.subtotal, 0));
  let couponDiscount = 0;
  if (active?.type === "PERCENT") couponDiscount = (discountable * active.value) / 100;
  if (active?.type === "FLAT") couponDiscount = active.value;
  if (active && active.type !== "MAKING_PERCENT" && active.maxDiscount != null) couponDiscount = Math.min(couponDiscount, active.maxDiscount);
  couponDiscount = r2(Math.min(couponDiscount, discountable));

  let allocated = 0;
  const priced: PricedLine[] = lines.map((l, i) => {
    const lastPriced = i === lines.map((x) => x.subtotal > 0).lastIndexOf(true);
    const share = discountable > 0 ? (lastPriced ? r2(couponDiscount - allocated) : r2((couponDiscount * l.subtotal) / discountable)) : 0;
    allocated = r2(allocated + share);
    const taxable = r2(l.subtotal - share);
    const gst = r2(taxable * gstRate);
    return {
      key: l.key,
      quantity: l.quantity,
      unit: l.unit,
      subtotal: l.subtotal,
      makingDiscount: l.makingDiscount,
      couponDiscount: share,
      taxable,
      gst,
      total: r2(taxable + gst),
    };
  });

  const before = r2(priced.reduce((s, l) => s + l.total, 0));
  const total = Math.round(before);
  return {
    lines: priced,
    itemsSubtotal,
    makingDiscount: r2(priced.reduce((s, l) => s + l.makingDiscount, 0)),
    couponDiscount,
    taxable: r2(priced.reduce((s, l) => s + l.taxable, 0)),
    gst: r2(priced.reduce((s, l) => s + l.gst, 0)),
    gstRate,
    roundOff: r2(total - before),
    total,
    coupon: coupon
      ? { code: coupon.code, applied: !problem, ...(problem && { problem }), ...(problem === "minOrder" && { minOrder: coupon.minOrder ?? 0 }) }
      : null,
  };
}
