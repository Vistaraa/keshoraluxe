import { describe, expect, it } from "vitest";
import { calculatePrice, computeRateDeltas, estimateEmi, formatINR, makingCharge, PricingError, type RateTable } from "./pricing";

const rates: RateTable = { K24: 7800, K22: 7150, K18: 5850, SILVER_925: 92 };

describe("makingCharge", () => {
  it("per gram multiplies by net weight", () => {
    expect(makingCharge("PER_GRAM", 650, 10.5, 0)).toBe(6825);
  });
  it("percent is taken on metal value", () => {
    expect(makingCharge("PERCENT", 12, 0, 75075)).toBe(9009);
  });
  it("fixed ignores weight", () => {
    expect(makingCharge("FIXED", 2500, 99, 99)).toBe(2500);
  });
});

describe("calculatePrice — gold rate", () => {
  const necklace = {
    pricingMode: "GOLD_RATE" as const,
    purity: "K22" as const,
    netWeight: 10.5,
    makingType: "PER_GRAM" as const,
    makingValue: 650,
    stones: [{ price: 4000 }, { price: 1500 }],
    otherCharges: 45,
  };

  it("builds the full breakup", () => {
    const p = calculatePrice(necklace, rates)!;
    expect(p.metal).toBe(75075); // 10.5 × 7150
    expect(p.making).toBe(6825);
    expect(p.stones).toBe(5500);
    expect(p.other).toBe(45);
    expect(p.subtotal).toBe(87445);
    expect(p.gst).toBe(2623.35);
    expect(p.total).toBe(90068);
  });

  it("re-prices when the rate changes", () => {
    const before = calculatePrice(necklace, rates)!;
    const after = calculatePrice(necklace, { ...rates, K22: 7300 })!;
    // 10.5 g × ₹150 = ₹1575 more before GST; totals are rounded separately so allow ±₹1
    expect(after.subtotal - before.subtotal).toBe(1575);
    expect(Math.abs(after.total - before.total - 1575 * 1.03)).toBeLessThanOrEqual(1);
  });

  it("applies a making-charge discount before GST", () => {
    const p = calculatePrice(necklace, rates, { makingDiscount: 0.5 })!;
    expect(p.makingDiscount).toBe(3412.5);
    expect(p.subtotal).toBe(87445 - 3412.5);
  });

  it("caps a flat discount at the subtotal", () => {
    const p = calculatePrice(necklace, rates, { flatDiscount: 10_000_000 })!;
    expect(p.subtotal).toBe(0);
    expect(p.total).toBe(0);
  });

  it("honours a custom GST rate", () => {
    const p = calculatePrice(necklace, rates, { gstRate: 0.05 })!;
    expect(p.gst).toBe(4372.25);
  });

  it("throws when the purity has no rate", () => {
    expect(() => calculatePrice({ ...necklace, purity: "K14" }, rates)).toThrow(PricingError);
  });

  it("treats missing making as zero", () => {
    const p = calculatePrice({ ...necklace, makingType: null, makingValue: null, stones: [], otherCharges: 0 }, rates)!;
    expect(p.subtotal).toBe(75075);
  });
});

describe("calculatePrice — other modes", () => {
  it("returns null for price-on-request", () => {
    expect(calculatePrice({ pricingMode: "ON_REQUEST", purity: "K22", netWeight: 80 }, rates)).toBeNull();
  });

  it("treats fixed prices as GST-inclusive", () => {
    const p = calculatePrice({ pricingMode: "FIXED", purity: "SILVER_925", netWeight: 12, fixedPrice: 5150 }, rates)!;
    expect(p.total).toBe(5150);
    expect(p.subtotal + p.gst).toBeCloseTo(5150, 2);
  });

  it("rejects a fixed product without a price", () => {
    expect(() => calculatePrice({ pricingMode: "FIXED", purity: "K22", netWeight: 1 }, rates)).toThrow(PricingError);
  });
});

describe("formatINR", () => {
  it("uses Indian digit grouping", () => {
    expect(formatINR(1234567)).toBe("₹12,34,567");
  });
});

describe("computeRateDeltas", () => {
  it("computes positive and negative deltas against the most recent distinct rate", () => {
    const deltas = computeRateDeltas(
      { K24: 11560, K22: 10600, K18: 8670, SILVER_925: 128 },
      [
        { purity: "K24", ratePerGram: 11560 },
        { purity: "K24", ratePerGram: 12850 },
        { purity: "K22", ratePerGram: 10600 },
        { purity: "K22", ratePerGram: 10500 },
        { purity: "K22", ratePerGram: 11780 },
        { purity: "SILVER_925", ratePerGram: 128 },
      ],
    );
    expect(deltas.K24).toEqual({ delta: -1290, prev: 12850 });
    expect(deltas.K22).toEqual({ delta: 100, prev: 10500 });
    expect(deltas.K18).toBeUndefined();
    expect(deltas.SILVER_925).toBeUndefined();
  });
});

describe("estimateEmi", () => {
  it("computes reducing-balance monthly EMI", () => {
    expect(estimateEmi(120000, 12, 14)).toBe(10774);
    expect(estimateEmi(0, 12, 14)).toBe(0);
  });
});
