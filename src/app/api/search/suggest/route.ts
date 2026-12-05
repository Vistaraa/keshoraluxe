import type { NextRequest } from "next/server";
import { jsonNoStore, pickLocale } from "@/lib/api-http";
import { getCategories, getCollections, listProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim().slice(0, 80);
  const locale = pickLocale(sp.get("locale"));
  if (q.length < 2) return jsonNoStore({ products: [], categories: [], collections: [] });

  const needle = q.toLowerCase();
  const [listing, categories, collections] = await Promise.all([
    listProducts({ q, page: 1 }, locale),
    getCategories(locale),
    getCollections(locale),
  ]);

  return jsonNoStore({
    products: listing.items.slice(0, 5),
    categories: categories.filter((c) => c.name.toLowerCase().includes(needle) || c.slug.includes(needle)).slice(0, 4),
    collections: collections.filter((c) => c.name.toLowerCase().includes(needle) || c.slug.includes(needle)).slice(0, 3),
  });
}
