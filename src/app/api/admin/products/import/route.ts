import { NextResponse } from "next/server";
import { assertAdmin, audit, ForbiddenError } from "@/lib/admin/auth";
import { applyImport, prepareImport } from "@/lib/admin/product-import";
import { parseSpreadsheetBuffer } from "@/lib/admin/spreadsheet";
import { revalidateStore } from "@/lib/admin/util";
import { refreshCachedPrices } from "@/lib/catalog";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_EXT = /\.(xlsx|csv)$/i;

export async function POST(req: Request) {
  let admin;
  try {
    admin = await assertAdmin("products");
  } catch (e) {
    if (e instanceof ForbiddenError) return NextResponse.json({ ok: false, error: "Not signed in" }, { status: 401 });
    throw e;
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const mode = form?.get("mode") === "import" ? "import" : "preview";
  const autoPublishWithImages = form?.get("autoPublish") === "true";

  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Choose an Excel (.xlsx) or CSV (.csv) file." }, { status: 400 });
  }
  if (!ALLOWED_EXT.test(file.name)) {
    return NextResponse.json(
      { ok: false, error: "Unsupported format. Upload an Excel workbook (.xlsx) or CSV (.csv)." },
      { status: 400 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ ok: false, error: "File exceeds the 4 MB limit." }, { status: 400 });
  }

  const buf = new Uint8Array(await file.arrayBuffer());
  let sheet;
  try {
    sheet = await parseSpreadsheetBuffer(buf, file.name);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not read this file. Make sure it is a valid .xlsx workbook or UTF-8 .csv." },
      { status: 400 },
    );
  }

  const { rows, fatal } = await prepareImport(sheet, { autoPublishWithImages });
  if (fatal) return NextResponse.json({ ok: false, error: fatal });

  if (mode === "preview") {
    return NextResponse.json({
      ok: true,
      rows: rows.map((r) => ({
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
      })),
    });
  }

  const skipped = rows.filter((r) => r.errors.length).length;
  const { created, updated, liveCount } = await applyImport(rows);
  await refreshCachedPrices();
  await audit(admin, "product.import", "Product", null, {
    file: file.name,
    created,
    updated,
    skipped,
    liveCount,
  });
  revalidateStore();

  return NextResponse.json({ ok: true, created, updated, skipped, liveCount });
}
