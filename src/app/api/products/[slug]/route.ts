import type { NextRequest } from "next/server";
import { jsonNoStore, pickLocale } from "@/lib/api-http";
import { getProduct, getRelated } from "@/lib/catalog";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const locale = pickLocale(req.nextUrl.searchParams.get("locale"));
  const product = await getProduct(slug, locale);
  if (!product) return jsonNoStore({ error: "Not found" }, 404);

  const [related, reviews] = await Promise.all([
    getRelated(product, locale, 4),
    db.review.findMany({
      where: { productId: product.id, isApproved: true },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { id: true, name: true, rating: true, title: true, body: true, createdAt: true },
    }),
  ]);

  return jsonNoStore({ product, related, reviews });
}
