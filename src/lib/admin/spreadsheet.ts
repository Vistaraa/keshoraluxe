import ExcelJS from "exceljs";
import { csvRecords } from "@/lib/csv";

/** Canonical spreadsheet columns, in template/export order. */
export const COLUMNS = [
  "sku", "name_en", "name_gu", "name_hi", "category", "collections", "status",
  "purity", "metal_colour", "gross_weight", "net_weight", "huid",
  "pricing", "making_type", "making_value", "other_charges", "fixed_price",
  "stock", "occasions", "tags", "new_arrival", "bestseller", "featured",
  "description_en", "description_gu", "description_hi", "images", "slug",
  "gender", "dimensions", "tagline_en", "tagline_gu", "tagline_hi",
  "karigar_note_en", "karigar_note_gu", "karigar_note_hi", "video_url",
] as const;

export type ColumnKey = (typeof COLUMNS)[number];

/** Friendly header aliases so hand-crafted Excel sheets work seamlessly. */
const HEADER_ALIASES: Record<string, ColumnKey> = {
  sku: "sku",
  item_code: "sku",
  product_code: "sku",
  name: "name_en",
  product_name: "name_en",
  title: "name_en",
  name_en: "name_en",
  name_english: "name_en",
  name_gu: "name_gu",
  name_gujarati: "name_gu",
  name_hi: "name_hi",
  name_hindi: "name_hi",
  category: "category",
  category_slug: "category",
  collection: "collections",
  collections: "collections",
  status: "status",
  purity: "purity",
  karat: "purity",
  metal_colour: "metal_colour",
  metal_color: "metal_colour",
  color: "metal_colour",
  colour: "metal_colour",
  gross_weight: "gross_weight",
  gross_wt: "gross_weight",
  gross_weight_g: "gross_weight",
  net_weight: "net_weight",
  net_wt: "net_weight",
  net_weight_g: "net_weight",
  weight: "net_weight",
  huid: "huid",
  pricing: "pricing",
  pricing_mode: "pricing",
  price_mode: "pricing",
  making_type: "making_type",
  making_charge_type: "making_type",
  making_value: "making_value",
  making_charge: "making_value",
  making_charges: "making_value",
  other_charges: "other_charges",
  fixed_price: "fixed_price",
  price: "fixed_price",
  mrp: "fixed_price",
  stock: "stock",
  qty: "stock",
  quantity: "stock",
  occasion: "occasions",
  occasions: "occasions",
  tag: "tags",
  tags: "tags",
  new_arrival: "new_arrival",
  new: "new_arrival",
  bestseller: "bestseller",
  best_seller: "bestseller",
  featured: "featured",
  description: "description_en",
  description_en: "description_en",
  description_gu: "description_gu",
  description_hi: "description_hi",
  image: "images",
  images: "images",
  photo: "images",
  photos: "images",
  image_url: "images",
  slug: "slug",
  gender: "gender",
  dimensions: "dimensions",
  size: "dimensions",
  tagline: "tagline_en",
  tagline_en: "tagline_en",
  tagline_gu: "tagline_gu",
  tagline_hi: "tagline_hi",
  karigar_note: "karigar_note_en",
  karigar_note_en: "karigar_note_en",
  karigar_note_gu: "karigar_note_gu",
  karigar_note_hi: "karigar_note_hi",
  video: "video_url",
  video_url: "video_url",
};

export function normalizeHeader(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return HEADER_ALIASES[cleaned] ?? cleaned;
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val == null) return "";
  if (typeof val === "string") return val.trim();
  if (typeof val === "number" || typeof val === "boolean") return String(val).trim();
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === "object") {
    if ("result" in val && val.result !== undefined) return cellToString(val.result as ExcelJS.CellValue);
    if ("richText" in val && Array.isArray(val.richText)) {
      return val.richText.map((part) => part.text).join("").trim();
    }
    if ("text" in val && typeof val.text === "string") return val.text.trim();
    if ("hyperlink" in val && typeof val.hyperlink === "string") return val.hyperlink.trim();
  }
  return String(val).trim();
}

export interface ParsedSheet {
  headers: string[];
  records: { line: number; data: Record<string, string> }[];
}

export function normalizeCsvText(text: string): ParsedSheet {
  const { headers: rawHeaders, records } = csvRecords(text);
  const headers = rawHeaders.map(normalizeHeader);
  return {
    headers,
    records: records.map((rec, idx) => {
      const data: Record<string, string> = {};
      rawHeaders.forEach((orig, colIdx) => {
        const key = headers[colIdx];
        if (!key) return;
        const v = rec[orig] ?? "";
        if (v !== "" || !(key in data)) data[key] = v;
      });
      return { line: idx + 2, data };
    }),
  };
}

function looksLikeZip(buf: Uint8Array): boolean {
  return buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

/** Parses `.xlsx` Excel workbooks or UTF-8 `.csv` files into normalized header/row records. */
export async function parseSpreadsheetBuffer(buffer: Uint8Array, fileName: string): Promise<ParsedSheet> {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".csv") && !looksLikeZip(buffer)) {
    return normalizeCsvText(Buffer.from(buffer).toString("utf8"));
  }
  if (!looksLikeZip(buffer) && !lower.endsWith(".xlsx")) {
    return normalizeCsvText(Buffer.from(buffer).toString("utf8"));
  }

  const wb = new ExcelJS.Workbook();
  const nodeBuf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  await wb.xlsx.load(nodeBuf as unknown as Parameters<typeof wb.xlsx.load>[0]);
  const sheet =
    wb.getWorksheet("Products") ??
    wb.worksheets.find((ws) => !/guide|instruction|reference/i.test(ws.name)) ??
    wb.worksheets[0];

  if (!sheet) return { headers: [], records: [] };

  const headerRow = sheet.getRow(1);
  const headerValues: string[] = [];
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    headerValues[colNumber] = normalizeHeader(cellToString(cell.value));
  });
  const headers = headerValues.filter(Boolean);
  if (headers.length === 0) return { headers: [], records: [] };

  const records: { line: number; data: Record<string, string> }[] = [];
  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const data: Record<string, string> = {};
    let hasContent = false;
    for (let col = 1; col < headerValues.length; col++) {
      const key = headerValues[col];
      if (!key) continue;
      const str = cellToString(row.getCell(col).value);
      if (str !== "") hasContent = true;
      data[key] = str;
    }
    if (hasContent) records.push({ line: rowNumber, data });
  });

  return { headers, records };
}

export interface WorkbookGuideData {
  categories: { slug: string; name: string }[];
  collections: { slug: string; name: string }[];
  mediaExamples: string[];
}

/** Builds a Keshora Rajshahi styled `.xlsx` workbook with Products + Reference Guide tabs. */
export async function buildProductsWorkbookBuffer(
  rows: Record<string, string>[],
  guide: WorkbookGuideData,
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Keshora Luxe Admin";
  wb.created = new Date();

  const sheet = wb.addWorksheet("Products", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = COLUMNS.map((col) => ({
    header: col,
    key: col,
    width: col.startsWith("description") || col === "images" ? 36 : col.startsWith("name") || col.startsWith("tagline") ? 26 : 16,
  }));

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B0E1A" } };
    cell.font = { bold: true, color: { argb: "FFF5E6BD" }, size: 10, name: "Calibri" };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = { bottom: { style: "medium", color: { argb: "FFC9A24A" } } };
  });

  rows.forEach((row, idx) => {
    const added = sheet.addRow(COLUMNS.map((c) => row[c] ?? ""));
    if (idx % 2 === 1) {
      added.eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFBF7EE" } };
      });
    }
  });

  const guideSheet = wb.addWorksheet("Reference Guide");
  guideSheet.columns = [
    { header: "Field / Concept", key: "field", width: 26 },
    { header: "Allowed Values / Format", key: "values", width: 80 },
  ];
  const gHeader = guideSheet.getRow(1);
  gHeader.height = 22;
  gHeader.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B0E1A" } };
    cell.font = { bold: true, color: { argb: "FFF5E6BD" }, size: 10 };
  });

  const guideRows: [string, string][] = [
    ["Required for NEW pieces", "sku, name_en, category, gross_weight, net_weight"],
    ["Categories (slug)", guide.categories.map((c) => `${c.slug} (${c.name})`).join(" | ") || "necklaces | earrings | bangles"],
    ["Collections (slugs)", guide.collections.map((c) => `${c.slug} (${c.name})`).join(" | ") || "bridal | rajwadi"],
    ["status", "DRAFT | LIVE | ARCHIVED  (LIVE items require at least 1 valid image URL in 'images')"],
    ["purity", "24K | 22K | 18K | 14K | SILVER999 | SILVER925 | PT950"],
    ["metal_colour", "YELLOW | ROSE | WHITE | TWO_TONE"],
    ["pricing", "GOLD_RATE | FIXED | ON_REQUEST"],
    ["making_type", "PER_GRAM | PERCENT | FIXED"],
    ["gender", "WOMEN | MEN | KIDS | UNISEX"],
    ["occasions (separate by |)", "wedding | engagement | festive | daily | gifting"],
    ["new_arrival / bestseller / featured", "yes (or blank)"],
    ["images (separate by |)", "Paths from Admin Media / Uploader (/api/uploads/...), Cloudinary URLs, or built-in /media/library/..."],
    ["video_url (separate by |)", "Up to 2 MP4 video URLs (/api/uploads/....mp4, /media/videos/....mp4, or Cloudinary video URLs, max 8 MB each)"],
    ["Sample Built-in Image URLs", guide.mediaExamples.join(" | ")],
  ];
  guideRows.forEach((r) => guideSheet.addRow(r));

  const out = await wb.xlsx.writeBuffer();
  return new Uint8Array(out as ArrayBuffer);
}
