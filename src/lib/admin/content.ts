"use server";

import { z } from "zod";
import { OPTIONAL_IMAGE_URL_RE, OPTIONAL_VIDEO_URL_RE } from "@/lib/images";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { compactI18n, firstIssue, i18nFrom, i18nOptional, i18nRequired, revalidateStore } from "@/lib/admin/util";
import { db } from "@/lib/db";

const image = z
  .string()
  .regex(OPTIONAL_IMAGE_URL_RE, "Invalid image");

// ─── Hero banners ──────────────────────────────────────────────────────

const bannerSchema = z.object({
  id: z.string().optional(),
  eyebrow: i18nOptional,
  title: i18nRequired,
  subtitle: i18nOptional,
  ctaLabel: i18nOptional,
  ctaHref: z
    .string()
    .trim()
    .max(200)
    .regex(/^$|^\/[^\s]*$|^https:\/\/\S+$/, "Link must start with / (a page on this site) or https://"),
  image: image.refine((v) => v !== "", "Upload a banner image"),
  imageMob: image,
  video: z.string().trim().regex(OPTIONAL_VIDEO_URL_RE, "Choose a library video or paste a Cloudinary video link"),
  sortOrder: z.coerce.number().int().min(0).max(999),
  isActive: z.boolean(),
});

export async function saveBanner(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  const parsed = bannerSchema.safeParse({
    id: String(form.get("id") ?? "") || undefined,
    eyebrow: i18nFrom(form, "eyebrow"),
    title: i18nFrom(form, "title"),
    subtitle: i18nFrom(form, "subtitle"),
    ctaLabel: i18nFrom(form, "ctaLabel"),
    ctaHref: String(form.get("ctaHref") ?? ""),
    image: String(form.get("image") ?? ""),
    imageMob: String(form.get("imageMob") ?? ""),
    video: String(form.get("video") ?? ""),
    sortOrder: String(form.get("sortOrder") || "0"),
    isActive: form.get("isActive") === "on",
  });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const b = parsed.data;
  const opt = (v: { en?: string; gu?: string; hi?: string }) => (v.en ? compactI18n({ en: v.en, gu: v.gu, hi: v.hi }) : undefined);
  const data = {
    placement: "HOME_HERO",
    eyebrow: opt(b.eyebrow) ?? undefined,
    title: compactI18n(b.title),
    subtitle: opt(b.subtitle) ?? undefined,
    ctaLabel: opt(b.ctaLabel) ?? undefined,
    ctaHref: b.ctaHref || null,
    image: b.image,
    imageMob: b.imageMob || null,
    video: b.video || null,
    sortOrder: b.sortOrder,
    isActive: b.isActive,
  };
  const saved = b.id ? await db.banner.update({ where: { id: b.id }, data }) : await db.banner.create({ data });
  await audit(admin, b.id ? "banner.update" : "banner.create", "Banner", saved.id);
  revalidateStore();
  return { ok: true, id: saved.id, message: "Banner saved." };
}

export async function deleteBanner(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  await db.banner.delete({ where: { id } });
  await audit(admin, "banner.delete", "Banner", id);
  revalidateStore();
  return { ok: true, message: "Banner deleted." };
}

// ─── Testimonials ──────────────────────────────────────────────────────

const testimonialSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Name is required").max(80),
  city: z.string().trim().max(60),
  quote: z.object({
    en: z.string().trim().min(1, "English quote is required").max(500),
    gu: z.string().trim().max(500),
    hi: z.string().trim().max(500),
  }),
  rating: z.coerce.number().int().min(1).max(5),
  sortOrder: z.coerce.number().int().min(0).max(999),
  isActive: z.boolean(),
});

export async function saveTestimonial(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  const parsed = testimonialSchema.safeParse({
    id: String(form.get("id") ?? "") || undefined,
    name: String(form.get("name") ?? ""),
    city: String(form.get("city") ?? ""),
    quote: i18nFrom(form, "quote"),
    rating: String(form.get("rating") || "5"),
    sortOrder: String(form.get("sortOrder") || "0"),
    isActive: form.get("isActive") === "on",
  });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const t = parsed.data;
  const data = { name: t.name, city: t.city || null, quote: compactI18n(t.quote), rating: t.rating, sortOrder: t.sortOrder, isActive: t.isActive };
  const saved = t.id ? await db.testimonial.update({ where: { id: t.id }, data }) : await db.testimonial.create({ data });
  await audit(admin, t.id ? "testimonial.update" : "testimonial.create", "Testimonial", saved.id);
  revalidateStore();
  return { ok: true, id: saved.id, message: "Testimonial saved." };
}

export async function deleteTestimonial(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  await db.testimonial.delete({ where: { id } });
  await audit(admin, "testimonial.delete", "Testimonial", id);
  revalidateStore();
  return { ok: true, message: "Testimonial deleted." };
}
