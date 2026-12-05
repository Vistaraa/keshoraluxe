/**
 * Catalogue queries. Everything the store pages read comes through here,
 * already localised and priced at the current metal rates.
 */
import { cache } from "react";
import type { Gender, MetalColour, Prisma, Purity, StoneType } from "@prisma/client";
import type { ProductCardData } from "@/components/store/ProductCard";
import { db } from "./db";
import {
  calculatePrice,
  computeRateDeltas,
  DEFAULT_GST_RATE,
  type PriceBreakup,
  type PricingInput,
  type RateDeltas,
  type RateTable,
} from "./pricing";
import { storeCache } from "./store-cache";

export type I18nJson = { en: string; gu?: string; hi?: string };

/** Picks the locale's text from a { en, gu, hi } JSON field, falling back to English. */
export function tx(value: Prisma.JsonValue | null | undefined, locale: string): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const v = value as Record<string, unknown>;
  return (typeof v[locale] === "string" && v[locale]) || (typeof v.en === "string" ? v.en : "") || "";
}

// ─── Rates & settings ──────────────────────────────────────────────────

const loadRates = storeCache(["metal-rates"], async (): Promise<RateTable> => {
  const rows = await db.metalRate.findMany();
  return Object.fromEntries(rows.map((r) => [r.purity, Number(r.ratePerGram)])) as RateTable;
});

export const getRates = cache(async (): Promise<RateTable> => loadRates());

const loadRateRows = storeCache(["metal-rate-rows"], async () => {
  const rows = await db.metalRate.findMany({ orderBy: { ratePerGram: "desc" } });
  return rows.map((r) => ({ purity: r.purity, metal: r.metal, rate: Number(r.ratePerGram), updatedAt: r.updatedAt.toISOString() }));
});

export const getRateRows = cache(async () => {
  const rows = await loadRateRows();
  return rows.map((r) => ({ ...r, updatedAt: new Date(r.updatedAt) }));
});

const loadRateDeltas = storeCache(["rate-deltas"], async (): Promise<RateDeltas> => {
  const [rates, history] = await Promise.all([
    loadRates(),
    db.rateHistory.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      select: { purity: true, ratePerGram: true },
    }),
  ]);
  return computeRateDeltas(
    rates,
    history.map((h) => ({ purity: h.purity, ratePerGram: Number(h.ratePerGram) })),
  );
});

export const getRateDeltas = cache(async (): Promise<RateDeltas> => loadRateDeltas());

const loadGstRate = storeCache(["gst-rate"], async (): Promise<number> => {
  const row = await db.setting.findUnique({ where: { key: "gstRate" } });
  return typeof row?.value === "number" ? row.value : DEFAULT_GST_RATE;
});

export const getGstRate = cache(async (): Promise<number> => loadGstRate());

// ─── Pricing helpers ───────────────────────────────────────────────────

const productInclude = {
  translations: true,
  images: { orderBy: { sortOrder: "asc" } },
  stones: true,
  category: true,
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

export function pricingInput(p: Pick<ProductRow, "pricingMode" | "purity" | "netWeight" | "makingType" | "makingValue" | "otherCharges" | "fixedPrice"> & { stones: { price: Prisma.Decimal }[] }): PricingInput {
  return {
    pricingMode: p.pricingMode,
    purity: p.purity,
    netWeight: Number(p.netWeight),
    makingType: p.makingType,
    makingValue: p.makingValue == null ? null : Number(p.makingValue),
    otherCharges: Number(p.otherCharges),
    fixedPrice: p.fixedPrice == null ? null : Number(p.fixedPrice),
    stones: p.stones.map((s) => ({ price: Number(s.price) })),
  };
}

/** Prices a product; a missing rate shows the piece as "price on request" rather than breaking the page. */
function safePrice(p: ProductRow, rates: RateTable, gstRate: number): PriceBreakup | null {
  try {
    return calculatePrice(pricingInput(p), rates, { gstRate });
  } catch {
    return null;
  }
}

/** Recomputes Product.cachedPrice (used for price filters and sorting) after a rate change. */
export async function refreshCachedPrices() {
  const [rates, gstRate, products] = await Promise.all([
    db.metalRate.findMany(),
    getGstRate(),
    db.product.findMany({ include: { stones: true } }),
  ]);
  const table = Object.fromEntries(rates.map((r) => [r.purity, Number(r.ratePerGram)])) as RateTable;
  await db.$transaction(
    products.map((p) => {
      let price: number | null = null;
      try {
        price = calculatePrice(pricingInput(p), table, { gstRate })?.total ?? null;
      } catch {
        price = null;
      }
      return db.product.update({ where: { id: p.id }, data: { cachedPrice: price } });
    }),
  );
  return products.length;
}

// ─── View models ───────────────────────────────────────────────────────

function nameOf(p: ProductRow, locale: string) {
  return (
    p.translations.find((t) => t.locale === locale)?.name ?? p.translations.find((t) => t.locale === "en")?.name ?? p.sku
  );
}

function toCard(p: ProductRow, locale: string, rates: RateTable, gstRate: number): ProductCardData {
  const stoneTypes = [...new Set(p.stones.map((s) => s.type))];
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    inStock: p.stock > 0,
    name: nameOf(p, locale),
    category: tx(p.category.name, locale),
    purity: p.purity,
    metalColour: p.metalColour,
    netWeight: Number(p.netWeight),
    price: safePrice(p, rates, gstRate)?.total ?? null,
    image: p.images[0]?.url ?? null,
    hoverImage: p.images[1]?.url,
    images: p.images.slice(0, 6).map((i) => i.url),
    spinFrames: p.spinFrames,
    spinVideoUrl: p.videos[0] ?? p.videoUrl ?? undefined,
    model3dUrl: p.model3dUrl ?? undefined,
    badge: p.isNewArrival ? "new" : p.isBestseller ? "bestseller" : undefined,
    stoneTypes,
    dispatchDays: p.dispatchDays,
  };
}

// ─── Categories & collections ──────────────────────────────────────────

const loadCategories = storeCache(["categories"], async (locale: string) => {
  const rows = await db.category.findMany({
    where: { isActive: true, parentId: null },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { status: "LIVE" } } } } },
  });
  return rows.map((c) => ({
    slug: c.slug,
    name: tx(c.name, locale),
    description: tx(c.description, locale),
    image: c.image,
    banner: c.banner,
    count: c._count.products,
  }));
});

export const getCategories = cache(async (locale: string) => loadCategories(locale));

const loadCollections = storeCache(["collections"], async (locale: string) => {
  const rows = await db.collection.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { status: "LIVE" } } } } },
  });
  return rows.map((c) => ({
    slug: c.slug,
    name: tx(c.name, locale),
    description: tx(c.description, locale),
    image: c.image,
    banner: c.banner,
    isFeatured: c.isFeatured,
    count: c._count.products,
  }));
});

export const getCollections = cache(async (locale: string) => loadCollections(locale));

// ─── Product listing ───────────────────────────────────────────────────

export const SORTS = ["featured", "new", "price-asc", "price-desc"] as const;
export type Sort = (typeof SORTS)[number];
export const PAGE_SIZE = 12;

export const WEIGHT_BUCKETS = [
  { key: "under5", min: null, max: 5 },
  { key: "5to15", min: 5, max: 15 },
  { key: "15to40", min: 15, max: 40 },
  { key: "above40", min: 40, max: null },
] as const;

export type WeightBucketKey = (typeof WEIGHT_BUCKETS)[number]["key"];

export interface ListFilters {
  category?: string;
  collection?: string;
  occasion?: string;
  purity?: Purity[];
  colour?: MetalColour[];
  stone?: StoneType[];
  gender?: Gender[];
  weight?: WeightBucketKey;
  ready?: boolean;
  min?: number;
  max?: number;
  sort?: Sort;
  page?: number;
  q?: string;
}

function whereFor(f: ListFilters): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [{ status: "LIVE" }];
  if (f.category) and.push({ category: { slug: f.category } });
  if (f.collection) and.push({ collections: { some: { slug: f.collection } } });
  if (f.occasion) and.push({ occasions: { has: f.occasion } });
  if (f.purity?.length) and.push({ purity: { in: f.purity } });
  if (f.colour?.length) and.push({ metalColour: { in: f.colour } });
  if (f.stone?.length) and.push({ stones: { some: { type: { in: f.stone } } } });
  if (f.gender?.length) and.push({ gender: { in: f.gender } });
  if (f.ready) and.push({ stock: { gt: 0 } });
  if (f.weight) {
    const wb = WEIGHT_BUCKETS.find((w) => w.key === f.weight);
    if (wb?.min != null) and.push({ netWeight: { gte: wb.min } });
    if (wb?.max != null) and.push({ netWeight: { lte: wb.max } });
  }
  if (f.min != null) and.push({ cachedPrice: { gte: f.min } });
  if (f.max != null) and.push({ cachedPrice: { lte: f.max } });
  const q = f.q?.trim();
  if (q) {
    and.push({
      OR: [
        { translations: { some: { name: { contains: q, mode: "insensitive" } } } },
        { sku: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
        { slug: { contains: q.toLowerCase().replace(/\s+/g, "-") } },
      ],
    });
  }
  return { AND: and };
}

function orderFor(sort: Sort = "featured"): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "new":
      return [{ isNewArrival: "desc" }, { createdAt: "desc" }];
    case "price-asc":
      return [{ cachedPrice: { sort: "asc", nulls: "last" } }];
    case "price-desc":
      return [{ cachedPrice: { sort: "desc", nulls: "last" } }];
    default:
      return [{ isFeatured: "desc" }, { isBestseller: "desc" }, { createdAt: "desc" }];
  }
}

export async function listProducts(f: ListFilters, locale: string) {
  const where = whereFor(f);
  const page = Math.max(1, f.page ?? 1);
  const [rows, total, rates, gstRate] = await Promise.all([
    db.product.findMany({
      where,
      include: productInclude,
      orderBy: orderFor(f.sort),
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    db.product.count({ where }),
    getRates(),
    getGstRate(),
  ]);
  return {
    items: rows.map((p) => toCard(p, locale, rates, gstRate)),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

const loadPurityOptions = storeCache(["purity-options"], async (): Promise<Purity[]> => {
  const rows = await db.product.findMany({ where: { status: "LIVE" }, distinct: ["purity"], select: { purity: true } });
  const order: Purity[] = ["K24", "K22", "K18", "K14", "PT_950", "SILVER_999", "SILVER_925"];
  return order.filter((p) => rows.some((r) => r.purity === p));
});

/** Purities that exist in the catalogue, for the filter sidebar. */
export const getPurityOptions = cache(async (): Promise<Purity[]> => loadPurityOptions());

const loadStoneOptions = storeCache(["stone-options"], async (): Promise<StoneType[]> => {
  const rows = await db.productStone.findMany({
    where: { product: { status: "LIVE" } },
    distinct: ["type"],
    select: { type: true },
  });
  const order: StoneType[] = ["KUNDAN", "POLKI", "DIAMOND", "EMERALD", "RUBY", "SAPPHIRE", "PEARL", "CZ", "OTHER"];
  return order.filter((s) => rows.some((r) => r.type === s));
});

/** Stone crafts that exist in live catalogue, for the filter sidebar. */
export const getStoneOptions = cache(async (): Promise<StoneType[]> => loadStoneOptions());

const loadProductsBy = storeCache(
  ["products-by"],
  async (kind: "new" | "bestseller" | "featured", locale: string, take: number): Promise<ProductCardData[]> => {
    const where: Prisma.ProductWhereInput = {
      status: "LIVE",
      ...(kind === "new" ? { isNewArrival: true } : kind === "bestseller" ? { isBestseller: true } : { isFeatured: true }),
    };
    const [rows, rates, gstRate] = await Promise.all([
      db.product.findMany({ where, include: productInclude, orderBy: { createdAt: "desc" }, take }),
      getRates(),
      getGstRate(),
    ]);
    return rows.map((p) => toCard(p, locale, rates, gstRate));
  },
);

export const getProductsBy = cache(async (kind: "new" | "bestseller" | "featured", locale: string, take = 4): Promise<ProductCardData[]> =>
  loadProductsBy(kind, locale, take),
);

// ─── Product detail ────────────────────────────────────────────────────

const loadProduct = storeCache(["product-detail"], async (slug: string, locale: string) => {
  const p = await db.product.findFirst({
    where: { slug, status: "LIVE" },
    include: { ...productInclude, collections: true, variants: { orderBy: { id: "asc" } } },
  });
  if (!p) return null;
  const [rates, gstRate] = await Promise.all([getRates(), getGstRate()]);
  const tr = p.translations.find((t) => t.locale === locale);
  const en = p.translations.find((t) => t.locale === "en");
  const baseInput = pricingInput(p);
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: nameOf(p, locale),
    tagline: tr?.tagline ?? en?.tagline ?? null,
    description: tr?.description ?? en?.description ?? null,
    karigarNote: tr?.karigarNote ?? en?.karigarNote ?? null,
    seoTitle: tr?.seoTitle ?? en?.seoTitle ?? null,
    seoDesc: tr?.seoDesc ?? en?.seoDesc ?? null,
    category: { slug: p.category.slug, name: tx(p.category.name, locale) },
    collections: p.collections.map((c) => ({ slug: c.slug, name: tx(c.name, locale) })),
    gender: p.gender,
    metal: p.metal,
    purity: p.purity,
    metalColour: p.metalColour,
    grossWeight: Number(p.grossWeight),
    netWeight: Number(p.netWeight),
    huid: p.huid,
    dimensions: p.dimensions,
    dispatchDays: p.dispatchDays,
    pricingMode: p.pricingMode,
    breakup: safePrice(p, rates, gstRate),
    images: p.images.map((i) => ({ url: i.url, alt: i.alt })),
    videoUrl: p.videos[0] ?? p.videoUrl,
    videos: p.videos.length ? p.videos : p.videoUrl ? [p.videoUrl] : [],
    spinFrames: p.spinFrames,
    model3dUrl: p.model3dUrl,
    variants: p.variants.map((v) => {
      const vw = v.netWeight != null ? Number(v.netWeight) : Number(p.netWeight);
      let vBreakup: PriceBreakup | null = null;
      try {
        vBreakup = calculatePrice({ ...baseInput, netWeight: vw }, rates, { gstRate });
      } catch {
        vBreakup = null;
      }
      return {
        id: v.id,
        label: v.label,
        netWeight: vw,
        grossWeight: v.grossWeight != null ? Number(v.grossWeight) : Number(p.grossWeight),
        stock: v.stock,
        total: vBreakup?.total ?? null,
      };
    }),
    stones: p.stones.map((s) => ({
      type: s.type,
      name: s.name,
      count: s.count,
      carat: s.carat == null ? null : Number(s.carat),
      clarity: s.clarity,
      colour: s.colour,
    })),
    occasions: p.occasions,
    stock: p.stock,
    isNew: p.isNewArrival,
    isBestseller: p.isBestseller,
    categoryId: p.categoryId,
  };
});

export const getProduct = cache(async (slug: string, locale: string) => loadProduct(slug, locale));

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

const loadRelated = storeCache(["product-related"], async (productId: string, categoryId: string, locale: string, take: number) => {
  const [rows, rates, gstRate] = await Promise.all([
    db.product.findMany({
      where: { status: "LIVE", categoryId, NOT: { id: productId } },
      include: productInclude,
      take,
    }),
    getRates(),
    getGstRate(),
  ]);
  // Top up from the rest of the catalogue when the category is small.
  if (rows.length < take) {
    const more = await db.product.findMany({
      where: { status: "LIVE", NOT: { id: { in: [productId, ...rows.map((r) => r.id)] } } },
      include: productInclude,
      orderBy: { isBestseller: "desc" },
      take: take - rows.length,
    });
    rows.push(...more);
  }
  return rows.map((p) => toCard(p, locale, rates, gstRate));
});

export async function getRelated(product: ProductDetail, locale: string, take = 4) {
  return loadRelated(product.id, product.categoryId, locale, take);
}

const loadTestimonials = storeCache(["testimonials"], async (locale: string) => {
  const rows = await db.testimonial.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
  return rows.map((r) => ({ name: r.name, city: r.city, quote: tx(r.quote, locale), rating: r.rating }));
});

export const getTestimonials = cache(async (locale: string) => loadTestimonials(locale));

const loadShowcaseSlug = storeCache(["showcase-slug"], async () => {
  const row = await db.product.findFirst({
    where: { status: "LIVE", pricingMode: "GOLD_RATE" },
    orderBy: [{ isBestseller: "desc" }, { createdAt: "asc" }],
    select: { slug: true },
  });
  return row?.slug ?? null;
});

/** A live, gold-rate-priced piece to showcase the price breakup on the home page. */
export async function getShowcaseProduct(locale: string) {
  const slug = await loadShowcaseSlug();
  return slug ? getProduct(slug, locale) : null;
}

const loadBanners = storeCache(["banners"], async (locale: string) => {
  const rows = await db.banner.findMany({ where: { placement: "HOME_HERO", isActive: true }, orderBy: { sortOrder: "asc" } });
  return rows.map((b) => ({
    eyebrow: tx(b.eyebrow, locale),
    title: tx(b.title, locale),
    subtitle: tx(b.subtitle, locale),
    cta: tx(b.ctaLabel, locale),
    href: b.ctaHref ?? "/shop",
    image: b.image,
    imageMob: b.imageMob,
    video: b.video,
  }));
});

export const getBanners = cache(async (locale: string) => loadBanners(locale));

/** Cards for the given product slugs, in the same order (unknown or hidden ones skipped). */
export async function listProductsBySlugs(slugs: string[], locale: string): Promise<ProductCardData[]> {
  if (slugs.length === 0) return [];
  const [rows, rates, gstRate] = await Promise.all([
    db.product.findMany({ where: { slug: { in: slugs }, status: "LIVE" }, include: productInclude }),
    getRates(),
    getGstRate(),
  ]);
  const bySlug = new Map(rows.map((r) => [r.slug, toCard(r, locale, rates, gstRate)]));
  return slugs.map((s) => bySlug.get(s)).filter((c): c is ProductCardData => !!c);
}
