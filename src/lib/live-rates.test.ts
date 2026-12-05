import { describe, expect, it } from "vitest";
import { parseSuratGoldHtml, parseSuratSilverHtml } from "./live-rates";

describe("Surat bullion parsers", () => {
  it("parses Surat 24K, 22K, 18K rates and daily changes (including &#x20b9; entities)", () => {
    const html = `
      <div>
        <span>24K Gold /g &#x20b9;13,205 + 485</span>
        <span>22K Gold /g &#x20b9;12,105 + 445</span>
        <span>18K Gold /g &#x20b9;9,905 + 364</span>
      </div>
    `;
    expect(parseSuratGoldHtml(html)).toEqual({
      k24: 13205,
      k22: 12105,
      k18: 9905,
      prevK24: 12720,
      prevK22: 11660,
      prevK18: 9541,
    });
  });

  it("handles negative Surat daily changes accurately", () => {
    const html = `
      <p>24K Gold /g ₹12,800 - 150</p>
      <p>22K Gold /g ₹11,730 - 140</p>
      <p>18K Gold /g ₹9,600 - 110</p>
    `;
    expect(parseSuratGoldHtml(html)).toEqual({
      k24: 12800,
      k22: 11730,
      k18: 9600,
      prevK24: 12950,
      prevK22: 11870,
      prevK18: 9710,
    });
  });

  it("parses Surat silver rate and daily per-kg move", () => {
    const html = `
      <div>Silver /g ₹175 Silver /kg ₹1,75,000</div>
      <div>Silver Rate in Surat for Last 10 Days Date 10 gram 100 gram 1 Kg Dec 05, 2026 ₹1,750 ₹17,500 ₹1,75,000 (+5,000)</div>
    `;
    expect(parseSuratSilverHtml(html)).toEqual({
      silver999: 175,
      prevSilver999: 170,
    });
  });
});
