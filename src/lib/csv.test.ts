import { describe, expect, it } from "vitest";
import { csvRecords, parseCsv, toCsv } from "./csv";

describe("csv", () => {
  it("parses quotes, commas and newlines inside cells", () => {
    expect(parseCsv('a,b,c\n"x, y","he said ""hi""","line1\nline2"\n')).toEqual([
      ["a", "b", "c"],
      ["x, y", 'he said "hi"', "line1\nline2"],
    ]);
  });

  it("handles Excel BOM, CRLF and blank lines", () => {
    expect(parseCsv("﻿sku,name\r\nA1,One\r\n\r\nA2,Two")).toEqual([["sku", "name"], ["A1", "One"], ["A2", "Two"]]);
  });

  it("maps rows to records by header", () => {
    const { headers, records } = csvRecords("SKU, Name_EN\nKL-1, Rani Haar\nKL-2,");
    expect(headers).toEqual(["sku", "name_en"]);
    expect(records).toEqual([{ sku: "KL-1", name_en: "Rani Haar" }, { sku: "KL-2", name_en: "" }]);
  });

  it("round-trips through toCsv, including Gujarati", () => {
    const rows = [["sku", "name"], ["KL-1", 'કુંદન, "હાર"']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});
