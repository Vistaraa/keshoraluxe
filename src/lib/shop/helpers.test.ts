import { describe, expect, it } from "vitest";
import { formatPhone, normalisePhone } from "./phone";
import { stateCode } from "./states";
import { numberToWords, rupeesInWords } from "./words";

describe("normalisePhone", () => {
  it.each([
    ["9876543210", "+919876543210"],
    ["+91 98765 43210", "+919876543210"],
    ["09876543210", "+919876543210"],
    ["919876543210", "+919876543210"],
  ])("%s → %s", (input, out) => expect(normalisePhone(input)).toBe(out));
  it.each(["12345", "5876543210", "98765432101", "abc"])("rejects %s", (input) => expect(normalisePhone(input)).toBeNull());
  it("formats for display", () => expect(formatPhone("+919876543210")).toBe("+91 98765 43210"));
});

describe("numberToWords", () => {
  it.each([
    [0, "Zero"],
    [15, "Fifteen"],
    [105, "One Hundred Five"],
    [181423, "One Lakh Eighty One Thousand Four Hundred Twenty Three"],
    [12500000, "One Crore Twenty Five Lakh"],
    [100000, "One Lakh"],
  ])("%d", (n, words) => expect(numberToWords(n)).toBe(words));
  it("adds paise", () => expect(rupeesInWords(1001.5)).toBe("Rupees One Thousand One and Fifty Paise Only"));
});

describe("stateCode", () => {
  it("finds GST codes", () => {
    expect(stateCode("Gujarat")).toBe("24");
    expect(stateCode("Nowhere")).toBeNull();
  });
});
