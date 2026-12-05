import { describe, expect, it } from "vitest";
import type { PricingInput, RateTable } from "../pricing";
import { priceCart, type CouponRule } from "./cart-pricing";

const rates: RateTable = { K22: 10000, K18: 8000 };
const now = new Date("2026-10-07T10:00:00Z");

// 10 g × 10,000 = 1,00,000 metal + 10% making 10,000 = 1,10,000 subtotal
const necklace: PricingInput = { pricingMode: "GOLD_RATE", purity: "K22", netWeight: 10, makingType: "PERCENT", makingValue: 10 };
// 5 g × 8,000 = 40,000 + ₹500/g making 2,500 + stone 7,500 = 50,000 subtotal
const ring: PricingInput = { pricingMode: "GOLD_RATE", purity: "K18", netWeight: 5, makingType: "PER_GRAM", makingValue: 500, stones: [{ price: 7500 }] };
const onRequest: PricingInput = { pricingMode: "ON_REQUEST", purity: "K22", netWeight: 80 };

const coupon = (c: Partial<CouponRule>): CouponRule => ({ code: "TEST", type: "PERCENT", value: 10, usedCount: 0, isActive: true, ...c });

describe("priceCart", () => {
  it("adds lines and GST, rounding the total to the rupee", () => {
    const t = priceCart([{ key: "a", quantity: 1, pricing: necklace }, { key: "b", quantity: 2, pricing: ring }], rates, 0.03);
    expect(t.itemsSubtotal).toBe(210000);
    expect(t.gst).toBe(6300);
    expect(t.total).toBe(216300);
    expect(t.roundOff).toBe(0);
    expect(t.lines[1].subtotal).toBe(100000);
  });

  it("ignores price-on-request lines", () => {
    const t = priceCart([{ key: "a", quantity: 1, pricing: necklace }, { key: "x", quantity: 1, pricing: onRequest }], rates, 0.03);
    expect(t.lines[1].unit).toBeNull();
    expect(t.total).toBe(113300);
  });

  it("spreads a percent coupon across lines before GST", () => {
    const t = priceCart([{ key: "a", quantity: 1, pricing: necklace }, { key: "b", quantity: 1, pricing: ring }], rates, 0.03, coupon({ value: 10 }), now);
    expect(t.couponDiscount).toBe(16000);
    expect(t.lines[0].couponDiscount).toBe(11000);
    expect(t.lines[1].couponDiscount).toBe(5000);
    expect(t.taxable).toBe(144000);
    expect(t.total).toBe(148320);
  });

  it("caps a percent coupon at maxDiscount", () => {
    const t = priceCart([{ key: "a", quantity: 1, pricing: necklace }], rates, 0.03, coupon({ value: 10, maxDiscount: 2500 }), now);
    expect(t.couponDiscount).toBe(2500);
  });

  it("allocates odd amounts without losing a paisa", () => {
    const t = priceCart(
      [{ key: "a", quantity: 1, pricing: necklace }, { key: "b", quantity: 1, pricing: ring }, { key: "c", quantity: 1, pricing: ring }],
      rates,
      0.03,
      coupon({ type: "FLAT", value: 1000 }),
      now,
    );
    expect(t.lines.reduce((s, l) => s + l.couponDiscount, 0)).toBeCloseTo(1000, 2);
    expect(t.couponDiscount).toBe(1000);
  });

  it("applies a making-charge coupon only to making", () => {
    const t = priceCart([{ key: "a", quantity: 1, pricing: necklace }], rates, 0.03, coupon({ type: "MAKING_PERCENT", value: 50 }), now);
    expect(t.makingDiscount).toBe(5000);
    expect(t.taxable).toBe(105000);
  });

  it("caps a making coupon at maxDiscount", () => {
    const t = priceCart([{ key: "a", quantity: 1, pricing: necklace }], rates, 0.03, coupon({ type: "MAKING_PERCENT", value: 50, maxDiscount: 1000 }), now);
    expect(t.makingDiscount).toBe(1000);
  });

  it("reports why a coupon does not apply", () => {
    const lines = [{ key: "a", quantity: 1, pricing: necklace }];
    expect(priceCart(lines, rates, 0.03, coupon({ minOrder: 500000 }), now).coupon).toMatchObject({ applied: false, problem: "minOrder", minOrder: 500000 });
    expect(priceCart(lines, rates, 0.03, coupon({ expiresAt: new Date("2026-01-01") }), now).coupon?.problem).toBe("expired");
    expect(priceCart(lines, rates, 0.03, coupon({ usageLimit: 5, usedCount: 5 }), now).coupon?.problem).toBe("usedUp");
    expect(priceCart(lines, rates, 0.03, coupon({ isActive: false }), now).coupon?.problem).toBe("inactive");
    expect(priceCart(lines, rates, 0.03, coupon({ startsAt: new Date("2027-01-01") }), now).coupon?.problem).toBe("notStarted");
    // and the order is charged in full
    expect(priceCart(lines, rates, 0.03, coupon({ isActive: false }), now).total).toBe(113300);
  });

  it("never discounts below zero", () => {
    const t = priceCart([{ key: "a", quantity: 1, pricing: ring }], rates, 0.03, coupon({ type: "FLAT", value: 999999 }), now);
    expect(t.taxable).toBe(0);
    expect(t.total).toBe(0);
  });

  it("keeps fixed-price items at their displayed price", () => {
    const fixed: PricingInput = { pricingMode: "FIXED", purity: "K22", netWeight: 1, fixedPrice: 6450 };
    const t = priceCart([{ key: "f", quantity: 1, pricing: fixed }], rates, 0.03);
    expect(t.total).toBe(6450);
  });
});
