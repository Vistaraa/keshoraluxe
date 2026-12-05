"use server";

import { assertAdmin, audit } from "@/lib/admin/auth";
import { revalidateStore } from "@/lib/admin/util";
import { refreshCachedPrices } from "@/lib/catalog";
import { applyImport, prepareImport, type ImportRow, type PrepareOptions } from "./product-import";

const MAX_BYTES = 4 * 1024 * 1024;

export type PreviewResult = { ok: true; rows: ImportRow[] } | { ok: false; error: string };

function pickPreviewRow(r: ImportRow): ImportRow {
  return {
    line: r.line,
    sku: r.sku,
    name: r.name,
    category: r.category,
    purity: r.purity,
    netWeight: r.netWeight,
    status: r.status,
    pricingMode: r.pricingMode,
    imageCount: r.imageCount,
    action: r.action,
    errors: r.errors,
  };
}

export async function previewImport(text: string, options?: PrepareOptions): Promise<PreviewResult> {
  await assertAdmin("products");
  if (text.length > MAX_BYTES) return { ok: false, error: "File is larger than 4 MB." };
  const { rows, fatal } = await prepareImport(text, options);
  if (fatal) return { ok: false, error: fatal };
  return { ok: true, rows: rows.map(pickPreviewRow) };
}

export async function runImport(text: string, options?: PrepareOptions) {
  const admin = await assertAdmin("products");
  if (text.length > MAX_BYTES) return { ok: false as const, error: "File is larger than 4 MB." };
  const { rows, fatal } = await prepareImport(text, options);
  if (fatal) return { ok: false as const, error: fatal };
  const skipped = rows.filter((r) => r.errors.length).length;
  const { created, updated, liveCount } = await applyImport(rows);
  await refreshCachedPrices();
  await audit(admin, "product.import", "Product", null, { created, updated, skipped, liveCount });
  revalidateStore();
  return { ok: true as const, created, updated, skipped, liveCount };
}
