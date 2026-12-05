"use server";

import { z } from "zod";
import { OPTIONAL_IMAGE_URL_RE } from "@/lib/images";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { compactI18n, firstIssue, i18nFrom, i18nOptional, i18nRequired, revalidateStore, slugSchema } from "@/lib/admin/util";
import { db } from "@/lib/db";

const imageSchema = z
  .string()
  .regex(OPTIONAL_IMAGE_URL_RE, "Invalid image");

const base = z.object({
  id: z.string().optional(),
  slug: slugSchema,
  name: i18nRequired,
  description: i18nOptional,
  image: imageSchema,
  banner: imageSchema,
  sortOrder: z.coerce.number().int().min(0).max(9999),
  isActive: z.boolean(),
});

function read(form: FormData) {
  return {
    id: String(form.get("id") ?? "") || undefined,
    slug: String(form.get("slug") ?? "").trim().toLowerCase(),
    name: i18nFrom(form, "name"),
    description: i18nFrom(form, "description"),
    image: String(form.get("image") ?? ""),
    banner: String(form.get("banner") ?? ""),
    sortOrder: String(form.get("sortOrder") ?? "0") || "0",
    isActive: form.get("isActive") === "on",
  };
}

// ─── Categories ────────────────────────────────────────────────────────

const categorySchema = base.extend({
  makingType: z.union([z.literal(""), z.enum(["PER_GRAM", "PERCENT", "FIXED"])]),
  makingValue: z.union([z.literal(""), z.coerce.number().min(0).max(1_000_000)]),
});

export async function saveCategory(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("catalog");
  const parsed = categorySchema.safeParse({
    ...read(form),
    makingType: String(form.get("makingType") ?? ""),
    makingValue: String(form.get("makingValue") ?? ""),
  });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const c = parsed.data;
  if ((c.makingType === "") !== (c.makingValue === "")) return { ok: false, error: "Set both making type and value, or neither", fields: { makingValue: "Required" } };

  const clash = await db.category.findFirst({ where: { slug: c.slug, NOT: c.id ? { id: c.id } : undefined } });
  if (clash) return { ok: false, error: "Another category uses this slug", fields: { slug: "Already in use" } };

  const data = {
    slug: c.slug,
    name: compactI18n(c.name),
    description: compactI18n({ en: c.description.en ?? "", gu: c.description.gu, hi: c.description.hi }),
    image: c.image || null,
    banner: c.banner || null,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
  };
  const saved = c.id ? await db.category.update({ where: { id: c.id }, data }) : await db.category.create({ data });

  if (c.makingType && c.makingValue !== "") {
    await db.makingChargeRule.upsert({
      where: { categoryId: saved.id },
      update: { type: c.makingType, value: c.makingValue },
      create: { categoryId: saved.id, type: c.makingType, value: c.makingValue },
    });
  } else {
    await db.makingChargeRule.deleteMany({ where: { categoryId: saved.id } });
  }

  await audit(admin, c.id ? "category.update" : "category.create", "Category", saved.id, { slug: c.slug });
  revalidateStore();
  return { ok: true, id: saved.id, message: c.id ? "Category saved." : "Category created." };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("catalog");
  const n = await db.product.count({ where: { categoryId: id } });
  if (n > 0) return { ok: false, error: `This category has ${n} product(s). Move them to another category first, or hide the category instead.` };
  await db.category.delete({ where: { id } });
  await audit(admin, "category.delete", "Category", id);
  revalidateStore();
  return { ok: true, message: "Category deleted." };
}

// ─── Collections ───────────────────────────────────────────────────────

const collectionSchema = base.extend({ isFeatured: z.boolean() });

export async function saveCollection(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("catalog");
  const parsed = collectionSchema.safeParse({ ...read(form), isFeatured: form.get("isFeatured") === "on" });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const c = parsed.data;

  const clash = await db.collection.findFirst({ where: { slug: c.slug, NOT: c.id ? { id: c.id } : undefined } });
  if (clash) return { ok: false, error: "Another collection uses this slug", fields: { slug: "Already in use" } };

  const data = {
    slug: c.slug,
    name: compactI18n(c.name),
    description: compactI18n({ en: c.description.en ?? "", gu: c.description.gu, hi: c.description.hi }),
    image: c.image || null,
    banner: c.banner || null,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
    isFeatured: c.isFeatured,
  };
  const saved = c.id ? await db.collection.update({ where: { id: c.id }, data }) : await db.collection.create({ data });
  await audit(admin, c.id ? "collection.update" : "collection.create", "Collection", saved.id, { slug: c.slug });
  revalidateStore();
  return { ok: true, id: saved.id, message: c.id ? "Collection saved." : "Collection created." };
}

export async function deleteCollection(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("catalog");
  // Products stay; they're just removed from this collection.
  await db.collection.delete({ where: { id } });
  await audit(admin, "collection.delete", "Collection", id);
  revalidateStore();
  return { ok: true, message: "Collection deleted." };
}
