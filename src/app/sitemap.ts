import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { db } from "@/lib/db";
import { POLICY_SLUGS } from "@/lib/content";
import { localizedPath, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

const STATIC = ["/", "/shop", "/collections", "/bridal", "/gold-rate", "/about", "/journal", "/faq", "/contact", "/appointment"];

/** Every public page in every language, with hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, collections, products, posts, pages] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.collection.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.product.findMany({ where: { status: "LIVE" }, select: { slug: true, updatedAt: true } }),
    db.blogPost.findMany({ where: { publishedAt: { lte: new Date() } }, select: { slug: true, updatedAt: true } }),
    db.page.findMany({ where: { isPublished: true, slug: { not: "about" } }, select: { slug: true, updatedAt: true } }),
  ]);

  const entries: { path: string; lastModified?: Date; priority: number }[] = [
    ...STATIC.map((path) => ({ path, priority: path === "/" ? 1 : 0.7 })),
    ...categories.map((c) => ({ path: `/category/${c.slug}`, lastModified: c.updatedAt, priority: 0.8 })),
    ...collections.map((c) => ({ path: `/collections/${c.slug}`, lastModified: c.updatedAt, priority: 0.7 })),
    ...products.map((p) => ({ path: `/product/${p.slug}`, lastModified: p.updatedAt, priority: 0.9 })),
    ...posts.map((p) => ({ path: `/journal/${p.slug}`, lastModified: p.updatedAt, priority: 0.5 })),
    ...pages.map((p) => ({ path: POLICY_SLUGS.includes(p.slug) ? `/policies/${p.slug}` : `/${p.slug}`, lastModified: p.updatedAt, priority: 0.3 })),
  ];

  return entries.flatMap(({ path, lastModified, priority }) => {
    const languages = Object.fromEntries(routing.locales.map((l) => [`${l}-IN`, `${SITE_URL}${localizedPath(l, path)}`]));
    return routing.locales.map((locale) => ({
      url: `${SITE_URL}${localizedPath(locale, path)}`,
      ...(lastModified && { lastModified }),
      priority,
      alternates: { languages },
    }));
  });
}
