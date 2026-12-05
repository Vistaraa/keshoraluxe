import "server-only";
import type { Prisma } from "@prisma/client";
import { productSchema, PURITY_METAL, type ProductInput } from "@/app/admin/(panel)/products/schema";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { tx } from "@/lib/catalog";
import { MEDIA_LIBRARY } from "@/lib/media-library";
import { slugify } from "./util";
import {
  buildProductsWorkbookBuffer,
  COLUMNS,
  normalizeCsvText,
  type ParsedSheet,
} from "./spreadsheet";

export { COLUMNS };

const PURITY: Record<string, string> = {
  "24K": "K24", "22K": "K22", "18K": "K18", "14K": "K14",
  "SILVER999": "SILVER_999", "SILVER 999": "SILVER_999", "999": "SILVER_999",
  "SILVER925": "SILVER_925", "SILVER 925": "SILVER_925", "925": "SILVER_925",
  "PT950": "PT_950", "PLATINUM": "PT_950", "PLATINUM 950": "PT_950",
};
const yes = (v: string) => ["yes", "y", "true", "1"].includes(v.trim().toLowerCase());
const list = (v: string) => v.split(/[|;]/).map((s) => s.trim()).filter(Boolean);
const upper = (v: string) => v.trim().toUpperCase().replace(/[\s-]+/g, "_");

const PURITY_LABEL: Record<string, string> = {
  K24: "24K", K22: "22K", K18: "18K", K14: "14K",
  SILVER_999: "SILVER999", SILVER_925: "SILVER925", PT_950: "PT950",
};

const productInclude = {
  translations: true,
  category: true,
  collections: true,
  images: { orderBy: { sortOrder: "asc" } },
} satisfies Prisma.ProductInclude;
type FullProduct = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** One jewellery piece formatted as a flat spreadsheet record (roundtrips with Excel & CSV). */
function toRecord(p: FullProduct): Record<(typeof COLUMNS)[number], string> {
  const tr = (l: string, k: "name" | "description" | "tagline" | "karigarNote") =>
    p.translations.find((t) => t.locale === l)?.[k] ?? "";
  const str = (v: unknown) => (v == null ? "" : String(v));
  return {
    sku: p.sku,
    name_en: tr("en", "name"),
    name_gu: tr("gu", "name"),
    name_hi: tr("hi", "name"),
    category: p.category.slug,
    collections: p.collections.map((c) => c.slug).join("|"),
    status: p.status,
    purity: PURITY_LABEL[p.purity],
    metal_colour: p.metalColour,
    gross_weight: str(p.grossWeight),
    net_weight: str(p.netWeight),
    huid: str(p.huid),
    pricing: p.pricingMode,
    making_type: str(p.makingType),
    making_value: str(p.makingValue),
    other_charges: str(p.otherCharges),
    fixed_price: str(p.fixedPrice),
    stock: str(p.stock),
    occasions: p.occasions.join("|"),
    tags: p.tags.join("|"),
    new_arrival: p.isNewArrival ? "yes" : "",
    bestseller: p.isBestseller ? "yes" : "",
    featured: p.isFeatured ? "yes" : "",
    description_en: tr("en", "description"),
    description_gu: tr("gu", "description"),
    description_hi: tr("hi", "description"),
    images: p.images.map((i) => i.url).join("|"),
    slug: p.slug,
    gender: p.gender,
    dimensions: str(p.dimensions),
    tagline_en: tr("en", "tagline"),
    tagline_gu: tr("gu", "tagline"),
    tagline_hi: tr("hi", "tagline"),
    karigar_note_en: tr("en", "karigarNote"),
    karigar_note_gu: tr("gu", "karigarNote"),
    karigar_note_hi: tr("hi", "karigarNote"),
    video_url: p.videos.length ? p.videos.join("|") : str(p.videoUrl),
  };
}

/** Error paths from the product form schema renamed to spreadsheet column names. */
const FIELD_COLUMN: Record<string, string> = {
  grossWeight: "gross_weight",
  netWeight: "net_weight",
  fixedPrice: "fixed_price",
  makingType: "making_type",
  makingValue: "making_value",
  otherCharges: "other_charges",
  categoryId: "category",
  metalColour: "metal_colour",
  pricingMode: "pricing",
  videoUrl: "video_url",
  "translations.en.name": "name_en",
  "translations.gu.name": "name_gu",
  "translations.hi.name": "name_hi",
};

export interface ImportRow {
  line: number;
  sku: string;
  name: string;
  category: string;
  purity: string;
  netWeight: string;
  status: "DRAFT" | "LIVE" | "ARCHIVED";
  pricingMode: string;
  imageCount: number;
  action: "create" | "update";
  errors: string[];
}

export interface PrepareOptions {
  autoPublishWithImages?: boolean;
}

interface Prepared extends ImportRow {
  input?: ProductInput & { categoryId: string; collectionIds: string[] };
  keepImages: boolean;
  providedLocales: ("en" | "gu" | "hi")[];
}

/** Validates an Excel or CSV sheet without touching the database. */
export async function prepareImport(
  inputSource: string | ParsedSheet,
  options?: PrepareOptions,
): Promise<{ rows: Prepared[]; fatal?: string }> {
  const sheet = typeof inputSource === "string" ? normalizeCsvText(inputSource) : inputSource;
  if (!sheet.headers.includes("sku")) {
    return { rows: [], fatal: "Missing column “sku”. Download the Excel/CSV template to see expected columns." };
  }
  if (sheet.records.length === 0) return { rows: [], fatal: "The spreadsheet has no product rows." };
  if (sheet.records.length > 2000) return { rows: [], fatal: "Up to 2,000 rows per file, please." };

  const skusInSheet = sheet.records.map((r) => (r.data.sku ?? "").trim().toUpperCase()).filter(Boolean);
  const [categories, collections, existing, allSlugs] = await Promise.all([
    db.category.findMany({ select: { id: true, slug: true } }),
    db.collection.findMany({ select: { id: true, slug: true } }),
    db.product.findMany({ where: { sku: { in: skusInSheet } }, include: productInclude }),
    db.product.findMany({ select: { sku: true, slug: true } }),
  ]);

  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const colBySlug = new Map(collections.map((c) => [c.slug, c.id]));
  const existingBySku = new Map(existing.map((p) => [p.sku, p]));
  const slugOwner = new Map(allSlugs.map((p) => [p.slug, p.sku]));
  const seenSkus = new Set<string>();
  const batchSlugs = new Map<string, string>();

  const rows = sheet.records.map(({ line, data: row }): Prepared => {
    const sku = (row.sku ?? "").trim().toUpperCase();
    const errors: string[] = [];
    const prev = existingBySku.get(sku);
    const r: Record<string, string> = prev ? { ...toRecord(prev), ...row } : row;
    if (!sku) errors.push("sku: SKU is required");
    if (sku && seenSkus.has(sku)) errors.push("SKU appears more than once in this file");
    if (sku) seenSkus.add(sku);

    const catSlug = (r.category ?? "").trim().toLowerCase();
    const categoryId = catBySlug.get(catSlug);
    if (!categoryId) errors.push(`Unknown category “${r.category ?? ""}” (e.g. ${categories[0]?.slug ?? "necklaces"})`);

    const collectionIds = list(r.collections ?? "").map((slug) => {
      const id = colBySlug.get(slug.toLowerCase());
      if (!id) errors.push(`Unknown collection “${slug}”`);
      return id ?? "";
    });

    const purityRaw = (r.purity || "22K").trim().toUpperCase();
    const purity = PURITY[purityRaw] ?? purityRaw.replace(/\s+/g, "_");

    const rowImageUrls = list(row.images ?? "");
    const images = rowImageUrls.map((url) => ({
      url,
      alt: prev?.images.find((im) => im.url === url)?.alt ?? "",
    }));
    const keepImages =
      !!prev &&
      (images.length === 0 || images.map((im) => im.url).join("|") === prev.images.map((im) => im.url).join("|"));
    const finalImages = keepImages
      ? prev.images.map((im) => ({ url: im.url, alt: im.alt ?? "" }))
      : images;

    let statusRaw = row.status ? upper(row.status) : prev?.status ?? "DRAFT";
    if (options?.autoPublishWithImages && finalImages.length > 0 && statusRaw !== "ARCHIVED") {
      statusRaw = "LIVE";
    }
    const status = (["DRAFT", "LIVE", "ARCHIVED"].includes(statusRaw) ? statusRaw : "DRAFT") as
      | "DRAFT"
      | "LIVE"
      | "ARCHIVED";

    // Prevent slug collision across different SKUs.
    const explicitSlug = (row.slug ?? "").trim().toLowerCase();
    let candidateSlug = prev?.slug ?? (explicitSlug || slugify(r.name_en ?? ""));
    if (candidateSlug) {
      const dbOwner = slugOwner.get(candidateSlug);
      const batchOwner = batchSlugs.get(candidateSlug);
      const clashesDb = dbOwner && dbOwner !== sku;
      const clashesBatch = batchOwner && batchOwner !== sku;
      if (clashesDb || clashesBatch) {
        if (explicitSlug) {
          errors.push(`slug: “${candidateSlug}” is already used by SKU ${dbOwner ?? batchOwner}`);
        } else {
          const fallback = `${candidateSlug}-${slugify(sku)}`.slice(0, 80);
          candidateSlug = fallback;
        }
      }
      if (candidateSlug && !batchSlugs.has(candidateSlug)) batchSlugs.set(candidateSlug, sku);
    }

    const providedLocales = (["en", "gu", "hi"] as const).filter(
      (l) => row[`name_${l}`] || row[`description_${l}`] || row[`tagline_${l}`] || row[`karigar_note_${l}`],
    );
    const trObj = (l: "en" | "gu" | "hi") => ({
      name: r[`name_${l}`] ?? "",
      tagline: r[`tagline_${l}`] ?? "",
      description: r[`description_${l}`] ?? "",
      karigarNote: r[`karigar_note_${l}`] ?? "",
      seoTitle: "",
      seoDesc: "",
    });

    const input = {
      sku,
      slug: candidateSlug,
      status: statusRaw,
      categoryId: categoryId ?? "",
      collectionIds: collectionIds.filter(Boolean),
      gender: r.gender ? upper(r.gender) : prev?.gender ?? "WOMEN",
      occasions: list(r.occasions ?? "").map((o) => o.toLowerCase()),
      tags: list(r.tags ?? "").join(", "),
      purity,
      metalColour: r.metal_colour ? upper(r.metal_colour) : "YELLOW",
      grossWeight: r.gross_weight,
      netWeight: r.net_weight,
      huid: r.huid ?? "",
      dimensions: r.dimensions ?? prev?.dimensions ?? "",
      pricingMode: r.pricing ? upper(r.pricing) : "GOLD_RATE",
      fixedPrice: r.fixed_price ?? "",
      makingType: r.making_type ? upper(r.making_type) : "",
      makingValue: r.making_value ?? "",
      otherCharges: r.other_charges || "0",
      stock: r.stock || "0",
      isFeatured: yes(r.featured ?? ""),
      isNewArrival: yes(r.new_arrival ?? ""),
      isBestseller: yes(r.bestseller ?? ""),
      videoUrl: (row.video_url !== undefined ? list(row.video_url)[0] : prev?.videos[0] ?? prev?.videoUrl) ?? "",
      videos: row.video_url !== undefined ? list(row.video_url) : (prev?.videos.length ? prev.videos : prev?.videoUrl ? [prev.videoUrl] : []),
      translations: { en: trObj("en"), gu: trObj("gu"), hi: trObj("hi") },
      stones: [],
      images: finalImages,
    } as unknown as ProductInput & { categoryId: string; collectionIds: string[] };

    const parsed = productSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".");
        if (path === "categoryId" && !categoryId && r.category) continue;
        if (path === "slug" && !r.name_en) continue;
        const field = FIELD_COLUMN[path] ?? path.replace(/^images.*/, "images");
        errors.push(`${field}: ${issue.message}`);
      }
    }

    return {
      line,
      sku,
      name: r.name_en ?? "",
      category: catSlug || "—",
      purity: PURITY_LABEL[purity] ?? purityRaw,
      netWeight: r.net_weight || "—",
      status,
      pricingMode: r.pricing ? upper(r.pricing) : "GOLD_RATE",
      imageCount: finalImages.length,
      action: prev ? "update" : "create",
      errors,
      input,
      keepImages,
      providedLocales,
    };
  });

  return { rows };
}

/** Writes validated rows in transactions; stones & unset columns on updates are preserved. */
export async function applyImport(rows: Prepared[]) {
  let created = 0;
  let updated = 0;
  let liveCount = 0;

  for (const row of rows) {
    if (row.errors.length || !row.input) continue;
    const p = productSchema.parse(row.input);
    const num = (v: number | "") => (v === "" ? null : v);
    const data = {
      slug: p.slug,
      status: p.status,
      categoryId: p.categoryId,
      gender: p.gender,
      occasions: p.occasions,
      tags: p.tags.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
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
      stock: p.stock,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      isBestseller: p.isBestseller,
      videoUrl: (p.videos.length ? p.videos[0] : p.videoUrl) || null,
      videos: p.videos.length ? p.videos : p.videoUrl ? [p.videoUrl] : [],
    } satisfies Prisma.ProductUncheckedUpdateInput;

    await db.$transaction(async (t) => {
      const product = await t.product.upsert({
        where: { sku: p.sku },
        update: { ...data, collections: { set: p.collectionIds.map((id) => ({ id })) } },
        create: { sku: p.sku, ...data, collections: { connect: p.collectionIds.map((id) => ({ id })) } },
      });

      for (const locale of row.providedLocales) {
        const tr = p.translations[locale];
        if (!tr.name && row.action === "create") continue;
        await t.productTranslation.upsert({
          where: { productId_locale: { productId: product.id, locale } },
          update: {
            ...(tr.name && { name: tr.name }),
            ...(tr.tagline && { tagline: tr.tagline }),
            ...(tr.description && { description: tr.description }),
            ...(tr.karigarNote && { karigarNote: tr.karigarNote }),
          },
          create: {
            productId: product.id,
            locale,
            name: tr.name || p.translations.en.name,
            tagline: tr.tagline || null,
            description: tr.description || null,
            karigarNote: tr.karigarNote || null,
          },
        });
      }

      if (!row.keepImages && p.images.length) {
        await t.productImage.deleteMany({ where: { productId: product.id } });
        await t.productImage.createMany({
          data: p.images.map((im, i) => ({ productId: product.id, url: im.url, alt: im.alt || null, sortOrder: i })),
        });
      }
    });

    if (p.status === "LIVE") liveCount++;
    if (row.action === "create") created++;
    else updated++;
  }
  return { created, updated, liveCount };
}

async function templateSeedRows(): Promise<Record<string, string>[]> {
  const [cats, cols] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, take: 2 }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" }, take: 2 }),
  ]);
  const c1 = cats[0]?.slug ?? "necklaces";
  const c2 = cats[1]?.slug ?? c1;
  const col1 = cols[0]?.slug ?? "";
  const sampleImg1 = MEDIA_LIBRARY[0]?.src ?? "/media/library/temple-gold/temple-jewellery-silk.webp";
  const sampleImg2 = MEDIA_LIBRARY.find((m) => m.group === "earrings")?.src ?? sampleImg1;

  const blank = (): Record<string, string> => Object.fromEntries(COLUMNS.map((c) => [c, ""]));

  return [
    {
      ...blank(),
      sku: "KL-NK-101",
      name_en: "Rani Kundan Necklace",
      category: c1,
      collections: col1,
      status: "LIVE",
      purity: "22K",
      metal_colour: "YELLOW",
      gross_weight: "42.5",
      net_weight: "38.2",
      pricing: "GOLD_RATE",
      making_type: "PERCENT",
      making_value: "14",
      other_charges: "450",
      stock: "1",
      occasions: "wedding|festive",
      tags: "kundan|necklace",
      new_arrival: "yes",
      description_en: "Hand-set royal kundan haar crafted in 22K hallmarked gold.",
      images: sampleImg1,
      gender: "WOMEN",
    },
    {
      ...blank(),
      sku: "KL-ER-102",
      name_en: "Rajwadi Temple Jhumka",
      category: c2,
      status: "DRAFT",
      purity: "22K",
      metal_colour: "YELLOW",
      gross_weight: "18.4",
      net_weight: "16.8",
      pricing: "GOLD_RATE",
      making_type: "PER_GRAM",
      making_value: "650",
      other_charges: "0",
      stock: "2",
      occasions: "festive|gifting",
      tags: "jhumka|temple",
      images: sampleImg2,
      gender: "WOMEN",
    },
  ];
}

async function loadWorkbookGuide() {
  const [categories, collections] = await Promise.all([
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.collection.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
  ]);
  return {
    categories: categories.map((c) => ({ slug: c.slug, name: tx(c.name, "en") })),
    collections: collections.map((c) => ({ slug: c.slug, name: tx(c.name, "en") })),
    mediaExamples: MEDIA_LIBRARY.slice(0, 6).map((m) => m.src),
  };
}

/** Export full product catalog as CSV. */
export async function exportProductsCsv() {
  const products = await db.product.findMany({ orderBy: { sku: "asc" }, include: productInclude });
  return toCsv([[...COLUMNS], ...products.map((p) => COLUMNS.map((c) => toRecord(p)[c]))]);
}

/** Export full product catalog as a styled `.xlsx` Excel workbook. */
export async function exportProductsXlsx() {
  const [products, guide] = await Promise.all([
    db.product.findMany({ orderBy: { sku: "asc" }, include: productInclude }),
    loadWorkbookGuide(),
  ]);
  return buildProductsWorkbookBuffer(products.map(toRecord), guide);
}

/** Sample template CSV. */
export async function templateCsv() {
  const rows = await templateSeedRows();
  return toCsv([[...COLUMNS], ...rows.map((r) => COLUMNS.map((c) => r[c] ?? ""))]);
}

/** Styled sample Excel `.xlsx` workbook with Products + Reference Guide tabs. */
export async function templateXlsx() {
  const [rows, guide] = await Promise.all([templateSeedRows(), loadWorkbookGuide()]);
  return buildProductsWorkbookBuffer(rows, guide);
}
