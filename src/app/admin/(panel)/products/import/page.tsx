import type { Metadata } from "next";
import { Download, FileSpreadsheet } from "lucide-react";
import { Card, PageTitle, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { ImportForm } from "./ImportForm";

export const metadata: Metadata = { title: "Bulk Import Products" };

export default async function ImportPage() {
  await requireAdmin("products");
  const [categories, collections] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true } }),
  ]);

  return (
    <>
      <PageTitle
        title="Bulk Product Listing"
        subtitle="Upload an Excel (.xlsx) workbook or CSV file to create or update hundreds of jewellery pieces — synced live to the storefront."
        actions={
          <>
            <a href="/api/admin/products/template?format=xlsx" download className={btnCls("gold")}>
              <FileSpreadsheet className="size-4" aria-hidden /> Excel Template (.xlsx)
            </a>
            <a href="/api/admin/products/export?format=xlsx" download className={btnCls("outline")}>
              <Download className="size-4" aria-hidden /> Export Catalogue (.xlsx)
            </a>
            <a href="/api/admin/products/template?format=csv" download className={btnCls("outline")}>
              <Download className="size-4" aria-hidden /> CSV Template
            </a>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card title="Upload & Preview Spreadsheet">
          <ImportForm />
        </Card>

        <Card title="Royal Import Guide">
          <ul className="list-disc space-y-2.5 pl-4 text-sm text-ink-soft">
            <li>
              <strong>Zero blind writes:</strong> Preview every row first. Only click <strong>Import</strong> when ready.
            </li>
            <li>
              <strong>Smart SKU matching:</strong> Existing SKUs update in place; new SKUs create new pieces and compute today&apos;s live INR price automatically.
            </li>
            <li>
              <strong>Partial updates supported:</strong> Leaving optional columns empty on an existing SKU preserves its current data (e.g. upload just <code>sku</code> + <code>stock</code> + <code>status</code>).
            </li>
            <li>
              <strong>Required for new products:</strong> <code>sku</code>, <code>name_en</code>, <code>category</code>, <code>gross_weight</code>, <code>net_weight</code>.
            </li>
            <li>
              <strong>Website visibility:</strong> Set <code>status</code> to <code>LIVE</code> with at least one URL in <code>images</code> (or check <em>Publish LIVE</em> above) to display immediately on the website.
            </li>
            <li>
              <code>purity</code>: 24K, 22K, 18K, 14K, SILVER999, SILVER925, PT950. <code>pricing</code>: GOLD_RATE, FIXED, or ON_REQUEST.
            </li>
            <li>
              <code>making_type</code>: PER_GRAM, PERCENT, or FIXED. Multiple values (collections, occasions, tags, images) separate with <code>|</code>.
            </li>
            <li>
              <strong>Categories:</strong> <code className="break-words">{categories.map((c) => c.slug).join(", ") || "—"}</code>
            </li>
            <li>
              <strong>Collections:</strong> <code className="break-words">{collections.map((c) => c.slug).join(", ") || "—"}</code>
            </li>
          </ul>
        </Card>
      </div>
    </>
  );
}
