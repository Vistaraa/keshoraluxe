/**
 * Seeds an empty database with the sample catalogue from src/lib/sample-data.ts.
 * Only ADDS what is missing — it never overwrites rates, settings, banners or
 * products that already exist, so it is safe to re-run after the admin has made changes.
 *
 *   npx prisma db seed
 *   SEED_SAMPLES=0 npx prisma db seed   # live site: no sample products or testimonials
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient, type Metal, type Purity, type StoneType } from "@prisma/client";
import { CATEGORIES, COLLECTIONS, HERO_FALLBACK, PRODUCT_MEDIA, PRODUCTS, SAMPLE_RATES, TAXONOMY_MEDIA, TESTIMONIALS } from "../src/lib/sample-data";
import { refreshCachedPrices } from "../src/lib/catalog";
import { FAQS, PAGES, POSTS } from "./content";

const db = new PrismaClient();

const METAL_OF: Record<Purity, Metal> = {
  K24: "GOLD",
  K22: "GOLD",
  K18: "GOLD",
  K14: "GOLD",
  SILVER_999: "SILVER",
  SILVER_925: "SILVER",
  PT_950: "PLATINUM",
};

type Messages = { Home: { hero: Record<string, Record<string, string>> } };
const messages = Object.fromEntries(
  (["en", "gu", "hi"] as const).map((l) => [l, JSON.parse(readFileSync(path.join(__dirname, "..", "messages", `${l}.json`), "utf8")) as Messages]),
) as Record<"en" | "gu" | "hi", Messages>;
const heroText = (slide: string, field: string) => ({
  en: messages.en.Home.hero[slide][field],
  gu: messages.gu.Home.hero[slide][field],
  hi: messages.hi.Home.hero[slide][field],
});

async function main() {
  const added: Record<string, number> = {};
  const bump = (k: string) => (added[k] = (added[k] ?? 0) + 1);
  const samples = process.env.SEED_SAMPLES !== "0";

  // Rates
  for (const [purity, rate] of Object.entries(SAMPLE_RATES) as [Purity, number][]) {
    if (await db.metalRate.findUnique({ where: { purity } })) continue;
    await db.metalRate.create({ data: { purity, metal: METAL_OF[purity], ratePerGram: rate, updatedBy: "seed" } });
    await db.rateHistory.create({ data: { purity, ratePerGram: rate, createdBy: "seed" } });
    bump("rates");
  }

  // Categories & collections
  for (const [i, c] of CATEGORIES.entries()) {
    if (await db.category.findUnique({ where: { slug: c.slug } })) continue;
    await db.category.create({ data: { slug: c.slug, name: c.name, image: TAXONOMY_MEDIA[c.slug]?.image, banner: TAXONOMY_MEDIA[c.slug]?.banner, sortOrder: i } });
    bump("categories");
  }
  for (const [i, c] of COLLECTIONS.entries()) {
    if (await db.collection.findUnique({ where: { slug: c.slug } })) continue;
    await db.collection.create({
      data: {
        slug: c.slug,
        name: c.name,
        description: c.blurb,
        image: TAXONOMY_MEDIA[c.slug]?.image,
        banner: TAXONOMY_MEDIA[c.slug]?.banner,
        sortOrder: i,
        isFeatured: true,
      },
    });
    bump("collections");
  }

  // Products
  for (const p of samples ? PRODUCTS : []) {
    if (await db.product.findFirst({ where: { OR: [{ sku: p.sku }, { slug: p.slug }] } })) continue;
    const category = await db.category.findUniqueOrThrow({ where: { slug: p.category } });
    await db.product.create({
      data: {
        sku: p.sku,
        slug: p.slug,
        status: "LIVE",
        categoryId: category.id,
        occasions: p.occasions,
        metal: METAL_OF[p.purity],
        purity: p.purity,
        grossWeight: p.grossWeight,
        netWeight: p.netWeight,
        pricingMode: p.pricingMode,
        fixedPrice: p.fixedPrice ?? null,
        makingType: p.makingType ?? null,
        makingValue: p.makingValue ?? null,
        otherCharges: p.otherCharges ?? 0,
        stock: 5,
        isNewArrival: p.badge === "new",
        isBestseller: p.badge === "bestseller",
        collections: { connect: p.collections.map((slug) => ({ slug })) },
        translations: { create: (["en", "gu", "hi"] as const).map((locale) => ({ locale, name: p.name[locale] })) },
        images: {
          create: (PRODUCT_MEDIA[p.sku] ?? []).map((url, i) => ({ url, sortOrder: i })),
        },
        stones: { create: (p.stones ?? []).map((s) => ({ type: s.type as StoneType, price: s.price })) },
      },
    });
    bump("products");
  }

  // Hero banners (from the built-in slide text)
  if ((await db.banner.count()) === 0) {
    for (const [i, s] of HERO_FALLBACK.entries()) {
      await db.banner.create({
        data: {
          eyebrow: heroText(s.key, "eyebrow"),
          title: heroText(s.key, "title"),
          subtitle: heroText(s.key, "subtitle"),
          ctaLabel: heroText(s.key, "cta"),
          ctaHref: s.href,
          image: s.image,
          imageMob: s.imageMob,
          video: s.video,
          sortOrder: i,
        },
      });
      bump("banners");
    }
  }

  // Testimonials (samples — replace with real reviews in the admin)
  if (samples && (await db.testimonial.count()) === 0) {
    await db.testimonial.createMany({
      data: TESTIMONIALS.map((r, i) => ({ name: r.name, city: r.city, quote: r.quote, sortOrder: i })),
    });
    added.testimonials = TESTIMONIALS.length;
  }

  // Content: guides published, policies and story as drafts
  for (const p of PAGES) {
    if (await db.page.findUnique({ where: { slug: p.slug } })) continue;
    await db.page.create({ data: { slug: p.slug, kind: p.kind, title: p.title, body: p.body, seoDesc: p.seoDesc ?? undefined, isPublished: p.isPublished } });
    bump("pages");
  }
  if ((await db.faqItem.count()) === 0) {
    await db.faqItem.createMany({ data: FAQS.map((f, i) => ({ ...f, sortOrder: i })) });
    added.faqs = FAQS.length;
  }
  for (const post of POSTS) {
    if (await db.blogPost.findUnique({ where: { slug: post.slug } })) continue;
    await db.blogPost.create({ data: { ...post, publishedAt: new Date() } });
    bump("posts");
  }

  // Settings — empty store details until the owner fills them in
  if (!(await db.setting.findUnique({ where: { key: "gstRate" } }))) {
    await db.setting.create({ data: { key: "gstRate", value: 0.03 } });
    bump("settings");
  }
  if (!(await db.setting.findUnique({ where: { key: "store" } }))) {
    await db.setting.create({ data: { key: "store", value: {} } });
    bump("settings");
  }

  const priced = await refreshCachedPrices();
  console.log("Seed added:", Object.keys(added).length ? added : "nothing (database already has data)", `· ${priced} prices refreshed`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
