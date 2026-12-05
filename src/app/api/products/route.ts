import type { NextRequest } from "next/server";
import { jsonNoStore, pickLocale } from "@/lib/api-http";
import { listProducts } from "@/lib/catalog";
import { parseFilters, type SearchParams } from "@/lib/filters";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const locale = pickLocale(sp.get("locale"));
  const raw: SearchParams = {};
  for (const key of ["collection", "occasion", "purity", "colour", "stone", "gender", "weight", "ready", "min", "max", "sort", "page", "q"] as const) {
    const val = sp.get(key);
    if (val) raw[key] = val;
  }
  const filters = {
    ...parseFilters(raw),
    category: sp.get("category")?.trim() || undefined,
  };
  const data = await listProducts(filters, locale);
  return jsonNoStore({ locale, ...data });
}
