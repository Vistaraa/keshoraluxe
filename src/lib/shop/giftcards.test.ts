import { describe, expect, it } from "vitest";
import { computeGiftCardRedemption, generateGiftCardCode } from "./giftcards";

describe("giftcards", () => {
  it("generates prefixed gift card codes", () => {
    const code = generateGiftCardCode();
    expect(code).toMatch(/^KSH-GIFT-[0-9A-F]{8}$/);
  });

  it("applies partial and full gift card balances accurately", () => {
    expect(computeGiftCardRedemption(64313, 11000)).toEqual({
      appliedAmount: 11000,
      remainingPayable: 53313,
      remainingBalance: 0,
    });

    expect(computeGiftCardRedemption(8500, 11000)).toEqual({
      appliedAmount: 8500,
      remainingPayable: 0,
      remainingBalance: 2500,
    });
  });
});
