import { cache } from "react";
import { tx } from "./catalog";
import { db } from "./db";
import { storeCache } from "./store-cache";

/** Text in the visitor's language, falling back to English. */
const pick = (v: unknown, locale: string) => tx(v as never, locale);

const loadPage = storeCache(["cms-page"], async (slug: string, locale: string) => {
  const p = await db.page.findUnique({ where: { slug } });
  if (!p) return null;
  return {
    slug: p.slug,
    kind: p.kind,
    title: pick(p.title, locale),
    body: pick(p.body, locale),
    seoDesc: pick(p.seoDesc, locale),
    isPublished: p.isPublished,
    updatedAt: p.updatedAt.toISOString(),
  };
});

export const getPage = cache(async (slug: string, locale: string) => {
  const p = await loadPage(slug, locale);
  return p ? { ...p, updatedAt: new Date(p.updatedAt) } : null;
});

const loadPublishedPages = storeCache(["published-pages"], async () => {
  const rows = await db.page.findMany({ where: { isPublished: true }, select: { slug: true, kind: true, updatedAt: true } });
  return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }));
});

export const getPublishedPages = cache(async () => {
  const rows = await loadPublishedPages();
  return rows.map((r) => ({ ...r, updatedAt: new Date(r.updatedAt) }));
});

const loadPosts = storeCache(["journal-posts"], async (locale: string) => {
  const rows = await db.blogPost.findMany({ where: { publishedAt: { lte: new Date() } }, orderBy: { publishedAt: "desc" } });
  return rows.map((p) => ({
    slug: p.slug,
    title: pick(p.title, locale),
    excerpt: pick(p.excerpt, locale),
    cover: p.cover,
    publishedAt: p.publishedAt!.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  }));
});

export const getPosts = cache(async (locale: string) => {
  const rows = await loadPosts(locale);
  return rows.map((p) => ({ ...p, publishedAt: new Date(p.publishedAt), updatedAt: new Date(p.updatedAt) }));
});

const loadPost = storeCache(["journal-post"], async (slug: string, locale: string) => {
  const p = await db.blogPost.findUnique({ where: { slug } });
  if (!p?.publishedAt || p.publishedAt > new Date()) return null;
  return {
    slug: p.slug,
    title: pick(p.title, locale),
    excerpt: pick(p.excerpt, locale),
    body: pick(p.body, locale),
    cover: p.cover,
    publishedAt: p.publishedAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
});

export const getPost = cache(async (slug: string, locale: string) => {
  const p = await loadPost(slug, locale);
  return p ? { ...p, publishedAt: new Date(p.publishedAt), updatedAt: new Date(p.updatedAt) } : null;
});

const loadFaqs = storeCache(["faq-items"], async (locale: string, onlyHome: boolean) => {
  const rows = await db.faqItem.findMany({
    where: { isActive: true, ...(onlyHome && { showOnHome: true }) },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
  });
  return rows.map((f) => ({ id: f.id, category: f.category, q: pick(f.question, locale), a: pick(f.answer, locale) }));
});

export const getFaqs = cache(async (locale: string, onlyHome = false) => loadFaqs(locale, onlyHome));

/** Policy pages, linked from the footer at /policies/<slug>. */
export const POLICY_SLUGS = ["shipping", "returns", "buyback", "cancellation", "privacy", "terms"];
