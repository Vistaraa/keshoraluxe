import type { NextRequest } from "next/server";
import { z } from "zod";
import { jsonNoStore, pickLocale } from "@/lib/api-http";
import { listProductsBySlugs } from "@/lib/catalog";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/shop/customer";

export const dynamic = "force-dynamic";

const SLUG_RE = /^[a-z0-9-]+$/i;

async function customerSlugs(userId: string): Promise<string[]> {
  const rows = await db.wishlistItem.findMany({
    where: { userId, product: { status: "LIVE" } },
    orderBy: { createdAt: "desc" },
    include: { product: { select: { slug: true } } },
  });
  return rows.map((r) => r.product.slug);
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const locale = pickLocale(sp.get("locale"));
  const customer = await getCustomer();
  if (customer) {
    const slugs = await customerSlugs(customer.id);
    const items = await listProductsBySlugs(slugs, locale);
    return jsonNoStore({ authenticated: true, slugs, items });
  }
  const guestSlugs = (sp.get("slugs") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => SLUG_RE.test(s))
    .slice(0, 60);
  const items = await listProductsBySlugs(guestSlugs, locale);
  return jsonNoStore({ authenticated: false, slugs: guestSlugs, items });
}

const bodySchema = z.object({
  slug: z.string().trim().min(1).max(120).optional(),
  syncSlugs: z.array(z.string().trim().min(1).max(120)).max(60).optional(),
  action: z.enum(["add", "remove", "toggle", "sync"]).default("toggle"),
});

export async function POST(req: NextRequest) {
  const customer = await getCustomer();
  if (!customer) return jsonNoStore({ authenticated: false, ok: false }, 200);

  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return jsonNoStore({ ok: false, error: "Invalid request" }, 400);

  const { slug, syncSlugs, action } = parsed.data;

  if (syncSlugs?.length) {
    const products = await db.product.findMany({
      where: { slug: { in: syncSlugs }, status: "LIVE" },
      select: { id: true },
    });
    if (products.length) {
      await db.wishlistItem.createMany({
        data: products.map((p) => ({ userId: customer.id, productId: p.id })),
        skipDuplicates: true,
      });
    }
  }

  if (slug && action !== "sync") {
    const product = await db.product.findFirst({ where: { slug, status: "LIVE" }, select: { id: true } });
    if (product) {
      const existing = await db.wishlistItem.findUnique({
        where: { userId_productId: { userId: customer.id, productId: product.id } },
      });
      if ((action === "remove" || action === "toggle") && existing) {
        await db.wishlistItem.delete({ where: { id: existing.id } });
      } else if ((action === "add" || action === "toggle") && !existing) {
        await db.wishlistItem.create({ data: { userId: customer.id, productId: product.id } });
      }
    }
  }

  const slugs = await customerSlugs(customer.id);
  return jsonNoStore({ authenticated: true, ok: true, slugs });
}

export async function DELETE(req: NextRequest) {
  const customer = await getCustomer();
  if (!customer) return jsonNoStore({ authenticated: false, ok: false }, 200);
  const slug = req.nextUrl.searchParams.get("slug")?.trim();
  if (!slug) return jsonNoStore({ ok: false, error: "Missing slug" }, 400);
  const product = await db.product.findUnique({ where: { slug }, select: { id: true } });
  if (product) {
    await db.wishlistItem.deleteMany({ where: { userId: customer.id, productId: product.id } });
  }
  const slugs = await customerSlugs(customer.id);
  return jsonNoStore({ authenticated: true, ok: true, slugs });
}
