import type { NextRequest } from "next/server";
import { z } from "zod";
import { jsonNoStore } from "@/lib/api-http";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/shop/customer";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const product = await db.product.findFirst({ where: { slug, status: "LIVE" }, select: { id: true } });
  if (!product) return jsonNoStore({ error: "Not found" }, 404);

  const reviews = await db.review.findMany({
    where: { productId: product.id, isApproved: true },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { id: true, name: true, rating: true, title: true, body: true, createdAt: true },
  });

  const count = reviews.length;
  const avg = count ? Number((reviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)) : null;

  return jsonNoStore({
    count,
    average: avg,
    reviews: reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  });
}

const reviewSchema = z.object({
  name: z.string().trim().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(""),
  body: z.string().trim().min(5).max(1000),
  website: z.string().optional().default(""),
  startedAt: z.coerce.number().optional().default(0),
});

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const raw = await req.json().catch(() => ({}));
  const parsed = reviewSchema.safeParse(raw);
  if (!parsed.success) return jsonNoStore({ ok: false, error: "invalid" }, 400);

  const data = parsed.data;
  if (data.website) return jsonNoStore({ ok: false, error: "spam" }, 400);
  if (data.startedAt && Date.now() - data.startedAt < 1500) return jsonNoStore({ ok: false, error: "spam" }, 400);

  const product = await db.product.findFirst({ where: { slug, status: "LIVE" }, select: { id: true } });
  if (!product) return jsonNoStore({ ok: false, error: "notFound" }, 404);

  const customer = await getCustomer();
  const created = await db.review.create({
    data: {
      productId: product.id,
      userId: customer?.id ?? null,
      name: data.name,
      rating: data.rating,
      title: data.title || null,
      body: data.body,
      isApproved: false,
    },
    select: { id: true },
  });

  return jsonNoStore({ ok: true, id: created.id }, 201);
}
