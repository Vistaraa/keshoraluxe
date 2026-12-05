import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Download, FileSpreadsheet, Plus, Search, X } from "lucide-react";
import { BtnLink, Card, Input, Notice, PageTitle, Select, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { tx } from "@/lib/catalog";
import { cn } from "@/lib/cn";
import { db } from "@/lib/db";
import { formatINR, PURITY_LABEL } from "@/lib/pricing";
import { ProductsBulkTable, type AdminProductRow } from "./ProductsBulkTable";

export const metadata: Metadata = { title: "Products" };

const PAGE = 25;

type IssueKey = "no-images" | "no-gu" | "no-hi" | "gold-no-huid" | "out-of-stock";
type SP = { q?: string; status?: string; category?: string; issue?: string; page?: string; deleted?: string };

const ISSUE_LABEL: Record<IssueKey, string> = {
  "no-images": "Missing images",
  "no-gu": "Missing Gujarati",
  "no-hi": "Missing Hindi",
  "gold-no-huid": "Live Gold missing HUID",
  "out-of-stock": "Live Out of stock",
};

function issueWhere(issue: string | undefined): Prisma.ProductWhereInput {
  switch (issue) {
    case "no-images":
      return { images: { none: {} } };
    case "no-gu":
      return { translations: { none: { locale: "gu" } } };
    case "no-hi":
      return { translations: { none: { locale: "hi" } } };
    case "gold-no-huid":
      return { status: "LIVE", metal: "GOLD", huid: null };
    case "out-of-stock":
      return { status: "LIVE", stock: 0, pricingMode: { not: "ON_REQUEST" } };
    default:
      return {};
  }
}

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin("products");
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const issue = (sp.issue && sp.issue in ISSUE_LABEL ? sp.issue : undefined) as IssueKey | undefined;

  const where: Prisma.ProductWhereInput = {
    ...(sp.status && ["DRAFT", "LIVE", "ARCHIVED"].includes(sp.status) ? { status: sp.status as "DRAFT" } : {}),
    ...(sp.category ? { categoryId: sp.category } : {}),
    ...issueWhere(issue),
    ...(q
      ? {
          OR: [
            { sku: { contains: q, mode: "insensitive" } },
            { translations: { some: { name: { contains: q, mode: "insensitive" } } } },
          ],
        }
      : {}),
  };

  const [products, total, categories, counts] = await Promise.all([
    db.product.findMany({
      where,
      include: { translations: { where: { locale: "en" } }, images: { take: 1, orderBy: { sortOrder: "asc" } }, category: true },
      orderBy: { updatedAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
    }),
    db.product.count({ where }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.product.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const allCount = counts.reduce((s, c) => s + c._count, 0);
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (extra: Record<string, string | number | undefined>) => {
    const entries = Object.entries({ q: q || undefined, status: sp.status, category: sp.category, issue, ...extra }).filter(
      ([, v]) => v !== undefined && v !== "",
    );
    return entries.length ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)]))}` : "";
  };

  const tableRows: AdminProductRow[] = products.map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.translations[0]?.name ?? "(no name)",
    category: tx(p.category.name, "en"),
    purityLabel: PURITY_LABEL[p.purity],
    netWeight: Number(p.netWeight).toFixed(2),
    priceLabel: p.pricingMode === "ON_REQUEST" ? "On request" : p.cachedPrice ? formatINR(Number(p.cachedPrice)) : "—",
    pricingOnRequest: p.pricingMode === "ON_REQUEST",
    stock: p.stock,
    status: p.status,
    imageUrl: p.images[0]?.url ?? null,
  }));

  return (
    <>
      <PageTitle
        title="Products"
        subtitle={`${count("LIVE")} live · ${count("DRAFT")} draft · ${count("ARCHIVED")} archived`}
        actions={
          <>
            <a href="/api/admin/products/export?format=xlsx" download className={btnCls("outline")}>
              <Download className="size-4" aria-hidden /> Export Excel
            </a>
            <BtnLink href="/admin/products/import" variant="gold">
              <FileSpreadsheet className="size-4" aria-hidden /> Bulk Import (.xlsx / .csv)
            </BtnLink>
            <BtnLink href="/admin/products/new">
              <Plus className="size-4" aria-hidden /> Add product
            </BtnLink>
          </>
        }
      />
      {sp.deleted && (
        <div className="mb-4">
          <Notice>Product deleted.</Notice>
        </div>
      )}
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2" role="navigation" aria-label="Product status filters">
          {[
            { value: undefined, label: "All", n: allCount },
            { value: "LIVE", label: "Live", n: count("LIVE") },
            { value: "DRAFT", label: "Draft", n: count("DRAFT") },
            { value: "ARCHIVED", label: "Archived", n: count("ARCHIVED") },
          ].map((tab) => {
            const active = (sp.status || undefined) === tab.value && !issue;
            return (
              <Link
                key={tab.label}
                href={`/admin/products${qs({ status: tab.value, issue: undefined, page: undefined })}`}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 border px-3 py-1 font-heading text-[11px] font-semibold tracking-[0.12em] uppercase transition",
                  active ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory/80 text-maroon/80 hover:border-maroon",
                )}
              >
                {tab.label} <span className="tabular-nums">({tab.n})</span>
              </Link>
            );
          })}
          {issue && (
            <Link
              href={`/admin/products${qs({ issue: undefined, page: undefined })}`}
              className="inline-flex min-h-9 items-center gap-1.5 border border-kumkum/45 bg-kumkum/10 px-3 py-1 font-heading text-[11px] font-semibold tracking-[0.1em] text-kumkum uppercase hover:bg-kumkum hover:text-ivory"
            >
              <span>Filter: {ISSUE_LABEL[issue]}</span>
              <X className="size-3.5" aria-hidden />
            </Link>
          )}
        </div>

        <form className="mb-5 flex flex-wrap gap-3">
          {issue && <input type="hidden" name="issue" value={issue} />}
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <Input name="q" defaultValue={q} placeholder="Search name or SKU" className="pl-9" aria-label="Search products" />
          </div>
          <Select name="status" defaultValue={sp.status ?? ""} className="w-full sm:w-40" aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="LIVE">Live</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </Select>
          <Select name="category" defaultValue={sp.category ?? ""} className="w-full sm:w-48" aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {tx(c.name, "en")}
              </option>
            ))}
          </Select>
          <button type="submit" className={btnCls("outline")}>
            Filter
          </button>
        </form>

        {tableRows.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">No products found.</p>
        ) : (
          <ProductsBulkTable rows={tableRows} />
        )}

        {pages > 1 && (
          <div className="mt-5 flex items-center justify-between text-sm">
            <span className="text-ink-soft tabular-nums">
              Page {page} of {pages} · {total} products
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <BtnLink href={`/admin/products${qs({ page: page - 1 })}`} variant="outline">
                  Previous
                </BtnLink>
              )}
              {page < pages && (
                <BtnLink href={`/admin/products${qs({ page: page + 1 })}`} variant="outline">
                  Next
                </BtnLink>
              )}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
