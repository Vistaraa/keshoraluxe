"use server";

import { z } from "zod";
import { OPTIONAL_IMAGE_URL_RE } from "@/lib/images";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { compactI18n, firstIssue, i18nFrom, revalidateStore, slugSchema } from "@/lib/admin/util";
import { db } from "@/lib/db";
import { findPlaceholders } from "@/lib/markdown";

const LANGS = ["en", "gu", "hi"] as const;
const L = { en: "English", gu: "Gujarati", hi: "Hindi" };

/** Refuse to publish text that still has [[placeholders]]. */
function placeholderError(fields: Record<string, { en: string; gu?: string; hi?: string }>) {
  for (const [name, v] of Object.entries(fields))
    for (const l of LANGS) {
      const found = findPlaceholders(v[l] ?? "");
      if (found.length) return `Can't publish yet: the ${L[l]} ${name} still has ${found.length} placeholder(s), e.g. “${found[0]}”. Replace them first, or save as a draft.`;
    }
  return null;
}

// ─── Pages ─────────────────────────────────────────────────────────────

export async function savePage(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  const id = String(form.get("id") ?? "");
  const page = await db.page.findUnique({ where: { id } });
  if (!page) return { ok: false, error: "Page not found" };
  const title = i18nFrom(form, "title");
  const body = i18nFrom(form, "body");
  const seoDesc = i18nFrom(form, "seoDesc");
  const isPublished = form.get("isPublished") === "on";
  if (!title.en.trim()) return { ok: false, error: "English title is required", fields: { "title.en": "Required" } };
  if (body.en.length > 30000) return { ok: false, error: "Page is too long" };
  if (isPublished) {
    if (!body.en.trim()) return { ok: false, error: "Add the English text before publishing" };
    const err = placeholderError({ title, text: body });
    if (err) return { ok: false, error: err };
  }
  await db.page.update({
    where: { id },
    data: { title: compactI18n(title), body: compactI18n(body), seoDesc: seoDesc.en ? compactI18n(seoDesc) : undefined, isPublished },
  });
  await audit(admin, "page.update", "Page", id, { slug: page.slug, isPublished });
  revalidateStore();
  return { ok: true, message: isPublished ? "Saved and published." : "Saved as draft (not visible on the website)." };
}

// ─── Journal ───────────────────────────────────────────────────────────

const postSchema = z.object({
  id: z.string().optional(),
  slug: slugSchema,
  cover: z.string().regex(OPTIONAL_IMAGE_URL_RE, "Invalid image"),
  publish: z.boolean(),
  publishedOn: z.string(),
});

export async function savePost(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  const parsed = postSchema.safeParse({
    id: String(form.get("id") ?? "") || undefined,
    slug: String(form.get("slug") ?? "").trim().toLowerCase(),
    cover: String(form.get("cover") ?? ""),
    publish: form.get("publish") === "on",
    publishedOn: String(form.get("publishedOn") ?? ""),
  });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const p = parsed.data;
  const title = i18nFrom(form, "title");
  const excerpt = i18nFrom(form, "excerpt");
  const body = i18nFrom(form, "body");
  if (!title.en.trim()) return { ok: false, error: "English title is required", fields: { "title.en": "Required" } };
  if (p.publish) {
    if (!body.en.trim()) return { ok: false, error: "Add the English story before publishing" };
    const err = placeholderError({ title, summary: excerpt, story: body });
    if (err) return { ok: false, error: err };
  }
  const clash = await db.blogPost.findFirst({ where: { slug: p.slug, NOT: p.id ? { id: p.id } : undefined } });
  if (clash) return { ok: false, error: "Another story uses this URL", fields: { slug: "Already in use" } };

  const publishedAt = p.publish ? (p.publishedOn ? new Date(`${p.publishedOn}T09:00:00+05:30`) : new Date()) : null;
  const data = { slug: p.slug, title: compactI18n(title), excerpt: compactI18n(excerpt), body: compactI18n(body), cover: p.cover || null, publishedAt };
  const saved = p.id ? await db.blogPost.update({ where: { id: p.id }, data }) : await db.blogPost.create({ data });
  await audit(admin, p.id ? "post.update" : "post.create", "BlogPost", saved.id, { slug: p.slug, published: !!publishedAt });
  revalidateStore();
  return { ok: true, id: saved.id, message: publishedAt ? "Story saved and published." : "Story saved as draft." };
}

export async function deletePost(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  await db.blogPost.delete({ where: { id } });
  await audit(admin, "post.delete", "BlogPost", id);
  revalidateStore();
  return { ok: true, message: "Story deleted." };
}

// ─── FAQ ───────────────────────────────────────────────────────────────

export async function saveFaq(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  const id = String(form.get("id") ?? "") || undefined;
  const question = i18nFrom(form, "question");
  const answer = i18nFrom(form, "answer");
  const category = String(form.get("category") ?? "general");
  if (!["pricing", "quality", "orders", "general"].includes(category)) return { ok: false, error: "Choose a category" };
  if (!question.en.trim() || !answer.en.trim()) return { ok: false, error: "English question and answer are required" };
  const err = placeholderError({ question, answer });
  if (err) return { ok: false, error: err };
  const data = {
    category,
    question: compactI18n(question),
    answer: compactI18n(answer),
    sortOrder: Math.max(0, Math.min(999, Number(form.get("sortOrder")) || 0)),
    isActive: form.get("isActive") === "on",
    showOnHome: form.get("showOnHome") === "on",
  };
  const saved = id ? await db.faqItem.update({ where: { id }, data }) : await db.faqItem.create({ data });
  await audit(admin, id ? "faq.update" : "faq.create", "FaqItem", saved.id);
  revalidateStore();
  return { ok: true, id: saved.id, message: "Question saved." };
}

export async function deleteFaq(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("content");
  await db.faqItem.delete({ where: { id } });
  await audit(admin, "faq.delete", "FaqItem", id);
  revalidateStore();
  return { ok: true, message: "Question deleted." };
}
