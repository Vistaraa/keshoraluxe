import "server-only";
import { tx } from "@/lib/catalog";
import { db } from "@/lib/db";
import type { RateTable } from "@/lib/pricing";
import { getGstRate } from "@/lib/catalog";

/** Everything the product form needs besides the product itself. */
export async function formOptions() {
  const [categories, collections, rates, gstRate] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { makingRule: true } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" } }),
    db.metalRate.findMany(),
    getGstRate(),
  ]);
  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: tx(c.name, "en"),
      makingType: c.makingRule?.type ?? null,
      makingValue: c.makingRule ? Number(c.makingRule.value) : null,
    })),
    collections: collections.map((c) => ({ id: c.id, name: tx(c.name, "en") })),
    rates: Object.fromEntries(rates.map((r) => [r.purity, Number(r.ratePerGram)])) as RateTable,
    gstRate,
  };
}
