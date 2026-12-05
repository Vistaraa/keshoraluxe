import { describe, expect, it } from "vitest";
import {
  buildProductsWorkbookBuffer,
  COLUMNS,
  normalizeCsvText,
  normalizeHeader,
  parseSpreadsheetBuffer,
} from "./spreadsheet";

describe("spreadsheet helpers", () => {
  it("normalizes friendly Excel header aliases", () => {
    expect(normalizeHeader("SKU")).toBe("sku");
    expect(normalizeHeader("Product Name")).toBe("name_en");
    expect(normalizeHeader("Net Weight (g)")).toBe("net_weight");
    expect(normalizeHeader("Net Wt")).toBe("net_weight");
    expect(normalizeHeader("Metal Color")).toBe("metal_colour");
    expect(normalizeHeader("Photos")).toBe("images");
  });

  it("roundtrips product rows through styled .xlsx workbooks", async () => {
    const sampleRow: Record<string, string> = Object.fromEntries(COLUMNS.map((c) => [c, ""]));
    sampleRow.sku = "KL-TST-01";
    sampleRow.name_en = "Maharani Choker";
    sampleRow.name_gu = "મહારાણી ચોકર";
    sampleRow.category = "necklaces";
    sampleRow.status = "LIVE";
    sampleRow.purity = "22K";
    sampleRow.gross_weight = "45.5";
    sampleRow.net_weight = "41.0";
    sampleRow.images = "/media/library/temple-gold/temple-jewellery-silk.webp";

    const buf = await buildProductsWorkbookBuffer([sampleRow], {
      categories: [{ slug: "necklaces", name: "Necklaces" }],
      collections: [{ slug: "bridal", name: "Bridal" }],
      mediaExamples: ["/media/library/temple-gold/temple-jewellery-silk.webp"],
    });

    const parsed = await parseSpreadsheetBuffer(buf, "catalogue.xlsx");
    expect(parsed.headers).toContain("sku");
    expect(parsed.records).toHaveLength(1);
    expect(parsed.records[0].line).toBe(2);
    expect(parsed.records[0].data.sku).toBe("KL-TST-01");
    expect(parsed.records[0].data.name_gu).toBe("મહારાણી ચોકર");
    expect(parsed.records[0].data.net_weight).toBe("41.0");
    expect(parsed.records[0].data.status).toBe("LIVE");
  });

  it("parses CSV text with UTF-8 BOM and friendly headers", () => {
    const csv = "\uFEFFSKU,Product Name,Category,Net Wt\nKL-2,Kundan Ring,rings,6.5\n";
    const parsed = normalizeCsvText(csv);
    expect(parsed.records).toHaveLength(1);
    expect(parsed.records[0].data).toEqual({
      sku: "KL-2",
      name_en: "Kundan Ring",
      category: "rings",
      net_weight: "6.5",
    });
  });
});
