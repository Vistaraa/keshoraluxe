"use server";

import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { firstIssue, revalidateStore } from "@/lib/admin/util";
import { getGstRate, pricingInput, refreshCachedPrices } from "@/lib/catalog";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { calculatePrice, type RateTable } from "@/lib/pricing";
import { PURITY_METAL, productSchema, type ProductInput } from "./schema";

const LOCALES = ["en", "gu", "hi"] as const;

export async function saveProduct(input: ProductInput): Promise<ActionResult> {
  const admin = await assertAdmin("products");
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const p = parsed.data;

  const clash = await db.product.findFirst({
    where: { OR: [{ sku: p.sku }, { slug: p.slug }], NOT: p.id ? { id: p.id } : undefined },
    select: { sku: true, slug: true },
  });
  if (clash) {
    const field = clash.sku === p.sku ? "sku" : "slug";
    return { ok: false, error: `Another product already uses this ${field.toUpperCase()}`, fields: { [field]: "Already in use" } };
  }

  // Price now, so listings can filter and sort by it straight away.
  const [rateRows, gstRate] = await Promise.all([db.metalRate.findMany(), getGstRate()]);
  const rates = Object.fromEntries(rateRows.map((r) => [r.purity, Number(r.ratePerGram)])) as RateTable;
  const num = (v: number | "") => (v === "" ? null : v);
  const priced = {
    pricingMode: p.pricingMode,
    purity: p.purity,
    netWeight: new Prisma.Decimal(p.netWeight),
    makingType: p.makingType || null,
    makingValue: num(p.makingValue) === null ? null : new Prisma.Decimal(p.makingValue as number),
    otherCharges: new Prisma.Decimal(p.otherCharges),
    fixedPrice: num(p.fixedPrice) === null ? null : new Prisma.Decimal(p.fixedPrice as number),
    stones: p.stones.map((s) => ({ price: new Prisma.Decimal(s.price) })),
  };
  let cachedPrice: number | null = null;
  try {
    cachedPrice = calculatePrice(pricingInput(priced), rates, { gstRate })?.total ?? null;
  } catch {
    if (p.status === "LIVE" && p.pricingMode === "GOLD_RATE") {
      return { ok: false, error: `No rate is set for this purity. Add it under Gold & metal rates first.`, fields: { purity: "No rate set" } };
    }
  }

  const resolvedVideos = p.videos.length ? p.videos : p.videoUrl ? [p.videoUrl] : [];
  const data = {
    sku: p.sku,
    slug: p.slug,
    status: p.status,
    categoryId: p.categoryId,
    gender: p.gender,
    occasions: p.occasions,
    tags: p.tags
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
    metal: PURITY_METAL[p.purity],
    purity: p.purity,
    metalColour: p.metalColour,
    grossWeight: p.grossWeight,
    netWeight: p.netWeight,
    huid: p.huid || null,
    dimensions: p.dimensions || null,
    pricingMode: p.pricingMode,
    fixedPrice: num(p.fixedPrice),
    makingType: p.makingType || null,
    makingValue: num(p.makingValue),
    otherCharges: p.otherCharges,
    cachedPrice,
    stock: p.stock,
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    isBestseller: p.isBestseller,
    videoUrl: resolvedVideos[0] ?? null,
    videos: resolvedVideos,
    spinFrames: p.spinFrames,
    model3dUrl: p.model3dUrl || null,
  };

  const id = await db.$transaction(async (tx) => {
    const product = p.id
      ? await tx.product.update({ where: { id: p.id }, data: { ...data, collections: { set: p.collectionIds.map((id) => ({ id })) } } })
      : await tx.product.create({ data: { ...data, collections: { connect: p.collectionIds.map((id) => ({ id })) } } });

    await tx.productTranslation.deleteMany({ where: { productId: product.id } });
    await tx.productImage.deleteMany({ where: { productId: product.id } });
    await tx.productStone.deleteMany({ where: { productId: product.id } });

    await tx.productTranslation.createMany({
      data: LOCALES.filter((l) => p.translations[l].name).map((locale) => {
        const t = p.translations[locale];
        return {
          productId: product.id,
          locale,
          name: t.name,
          tagline: t.tagline || null,
          description: t.description || null,
          karigarNote: t.karigarNote || null,
          seoTitle: t.seoTitle || null,
          seoDesc: t.seoDesc || null,
        };
      }),
    });
    if (p.images.length) {
      await tx.productImage.createMany({
        data: p.images.map((img, i) => ({ productId: product.id, url: img.url, alt: img.alt || null, sortOrder: i })),
      });
    }
    if (p.stones.length) {
      await tx.productStone.createMany({
        data: p.stones.map((s) => ({
          productId: product.id,
          type: s.type,
          name: s.name || null,
          count: s.count,
          carat: s.carat === "" ? null : s.carat,
          price: s.price,
          clarity: s.clarity || null,
          colour: s.colour || null,
          certNo: s.certNo || null,
        })),
      });
    }
    return product.id;
  });

  await audit(admin, p.id ? "product.update" : "product.create", "Product", id, { sku: p.sku, status: p.status });
  revalidateStore();
  return { ok: true, id, message: p.id ? "Product saved." : "Product created." };
}

export async function duplicateProduct(id: string) {
  const admin = await assertAdmin("products");
  const src = await db.product.findUniqueOrThrow({
    where: { id },
    include: { translations: true, images: true, stones: true, collections: { select: { id: true } } },
  });
  // Find a free "-copy" SKU/slug.
  let n = 1;
  const suffix = () => (n === 1 ? "-COPY" : `-COPY${n}`);
  while (await db.product.findFirst({ where: { OR: [{ sku: src.sku + suffix() }, { slug: src.slug + suffix().toLowerCase() }] } })) n++;

  const { id: _id, createdAt: _c, updatedAt: _u, translations, images, stones, collections, ...rest } = src;
  const copy = await db.product.create({
    data: {
      ...rest,
      sku: src.sku + suffix(),
      slug: src.slug + suffix().toLowerCase(),
      status: "DRAFT",
      collections: { connect: collections },
      translations: { create: translations.map(({ id: _, productId: __, ...t }) => ({ ...t, name: t.locale === "en" ? `${t.name} (copy)` : t.name })) },
      images: { create: images.map(({ id: _, productId: __, ...i }) => i) },
      stones: { create: stones.map(({ id: _, productId: __, ...s }) => s) },
    },
  });
  await audit(admin, "product.duplicate", "Product", copy.id, { from: src.sku });
  redirect(`/admin/products/${copy.id}?created=1`);
}

/** Deletes a product, or archives it when it already appears in orders. */
export async function deleteProduct(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("products.delete");
  const product = await db.product.findUnique({ where: { id }, include: { _count: { select: { orderItems: true } } } });
  if (!product) return { ok: false, error: "Product not found" };

  if (product._count.orderItems > 0) {
    await db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
    await audit(admin, "product.archive", "Product", id, { sku: product.sku });
    revalidateStore();
    return { ok: true, message: "This product has orders, so it was archived instead of deleted." };
  }
  await db.$transaction([db.cartItem.deleteMany({ where: { productId: id } }), db.product.delete({ where: { id } })]);
  await audit(admin, "product.delete", "Product", id, { sku: product.sku });
  revalidateStore();
  return { ok: true, message: "Product deleted." };
}

export async function bulkUpdateProducts(
  ids: string[],
  op: "LIVE" | "DRAFT" | "ARCHIVED" | "REPRICE",
): Promise<ActionResult> {
  const admin = await assertAdmin("products");
  const uniqueIds = [...new Set(ids.filter(Boolean))].slice(0, 100);
  if (uniqueIds.length === 0) return { ok: false, error: "Select at least one product first." };

  if (op === "REPRICE") {
    const count = await refreshCachedPrices();
    await audit(admin, "product.bulk", "Product", null, { op, count: uniqueIds.length });
    revalidateStore();
    revalidatePath("/admin/products");
    return { ok: true, message: `Recalculated live INR prices across ${count} catalog pieces.` };
  }

  let updated = 0;
  let skipped = 0;

  if (op === "LIVE") {
    const [items, rateRows] = await Promise.all([
      db.product.findMany({
        where: { id: { in: uniqueIds } },
        select: { id: true, pricingMode: true, purity: true, _count: { select: { images: true } } },
      }),
      db.metalRate.findMany({ select: { purity: true } }),
    ]);
    const rateSet = new Set(rateRows.map((r) => r.purity));
    const publishableIds = items
      .filter((p) => p._count.images > 0 && (p.pricingMode !== "GOLD_RATE" || rateSet.has(p.purity)))
      .map((p) => p.id);
    skipped = uniqueIds.length - publishableIds.length;
    if (publishableIds.length > 0) {
      const res = await db.product.updateMany({ where: { id: { in: publishableIds } }, data: { status: "LIVE" } });
      updated = res.count;
      await refreshCachedPrices();
    }
  } else {
    const res = await db.product.updateMany({ where: { id: { in: uniqueIds } }, data: { status: op } });
    updated = res.count;
  }

  await audit(admin, "product.bulk", "Product", null, { op, updated, skipped });
  revalidateStore();
  revalidatePath("/admin/products");
  return {
    ok: true,
    message:
      skipped > 0
        ? `Updated ${updated} product(s) to ${op}; skipped ${skipped} missing photos or gold rate.`
        : `Updated ${updated} product(s) to ${op}.`,
  };
}
