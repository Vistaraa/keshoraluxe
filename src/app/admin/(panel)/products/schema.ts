import { z } from "zod";
import { IMAGE_URL_RE, MODEL3D_URL_RE, VIDEO_URL_RE } from "@/lib/images";

export const PURITY_METAL = {
  K24: "GOLD",
  K22: "GOLD",
  K18: "GOLD",
  K14: "GOLD",
  SILVER_999: "SILVER",
  SILVER_925: "SILVER",
  PT_950: "PLATINUM",
} as const;

export const STONE_TYPES = ["DIAMOND", "POLKI", "KUNDAN", "EMERALD", "RUBY", "SAPPHIRE", "PEARL", "CZ", "OTHER"] as const;
export const OCCASIONS = ["wedding", "engagement", "festive", "daily", "gifting"] as const;

const cleanNumInput = (v: unknown) => {
  if (typeof v !== "string") return v;
  const trimmed = v.replace(/[,\s₹]/g, "");
  return trimmed;
};

const reqNum = (label: string, opts: { min?: number; max?: number; positive?: boolean; int?: boolean; defaultVal?: number } = {}) => {
  const { min = 0, max = 100_000_000, positive = false, int = false, defaultVal } = opts;
  return z.preprocess(
    (raw) => {
      const cleaned = cleanNumInput(raw);
      if (cleaned === "" || cleaned === undefined || cleaned === null) return defaultVal !== undefined ? defaultVal : Number.NaN;
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : "__INVALID_NUMBER__";
    },
    z
      .union([z.number(), z.literal("__INVALID_NUMBER__")])
      .transform((val, ctx) => {
        if (val === "__INVALID_NUMBER__" || (typeof val === "number" && Number.isNaN(val))) {
          ctx.addIssue({
            code: "custom",
            message: positive ? `${label} is required (enter a valid number)` : `Enter a valid number for ${label}`,
          });
          return z.NEVER;
        }
        if (int && !Number.isInteger(val)) {
          ctx.addIssue({ code: "custom", message: `${label} must be a whole number` });
          return z.NEVER;
        }
        if (positive && val <= 0) {
          ctx.addIssue({ code: "custom", message: `${label} must be greater than 0` });
          return z.NEVER;
        }
        if (!positive && val < min) {
          ctx.addIssue({ code: "custom", message: `${label} cannot be negative` });
          return z.NEVER;
        }
        if (val > max) {
          ctx.addIssue({ code: "custom", message: `${label} cannot exceed ${max.toLocaleString("en-IN")}` });
          return z.NEVER;
        }
        return val;
      }),
  );
};

const optNum = (label: string, max = 100_000_000) =>
  z.preprocess(
    (raw) => {
      const cleaned = cleanNumInput(raw);
      if (cleaned === "" || cleaned === undefined || cleaned === null) return "";
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : "__INVALID_NUMBER__";
    },
    z
      .union([z.literal(""), z.number(), z.literal("__INVALID_NUMBER__")])
      .transform((val, ctx) => {
        if (val === "") return "" as const;
        if (val === "__INVALID_NUMBER__" || Number.isNaN(val)) {
          ctx.addIssue({ code: "custom", message: `Enter a valid number for ${label}` });
          return z.NEVER;
        }
        if (val < 0) {
          ctx.addIssue({ code: "custom", message: `${label} cannot be negative` });
          return z.NEVER;
        }
        if (val > max) {
          ctx.addIssue({ code: "custom", message: `${label} cannot exceed ${max.toLocaleString("en-IN")}` });
          return z.NEVER;
        }
        return val;
      }),
  );

const optionalText = (max: number) => z.string().trim().max(max).optional().default("");

const translation = z.object({
  name: optionalText(120),
  tagline: optionalText(160),
  description: optionalText(3000),
  karigarNote: optionalText(600),
  seoTitle: optionalText(70),
  seoDesc: optionalText(170),
});

/** Image URLs must come from our uploader, Cloudinary, or the built-in media library. */
const imageUrl = z
  .string()
  .regex(IMAGE_URL_RE, "Invalid image");

const videoUrlEntry = z.string().regex(VIDEO_URL_RE, "Only MP4 uploads, library videos, or Cloudinary video URLs are allowed");

export const productSchema = z
  .object({
    id: z.string().optional(),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(2, "SKU is required")
      .max(40)
      .regex(/^[A-Z0-9-]+$/, "SKU: letters, numbers and hyphens only"),
    slug: z
      .string()
      .trim()
      .min(2, "Slug is required")
      .max(80)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and hyphens"),
    status: z.enum(["DRAFT", "LIVE", "ARCHIVED"]),
    categoryId: z.string().min(1, "Choose a category"),
    collectionIds: z.array(z.string()).default([]),
    gender: z.enum(["WOMEN", "MEN", "KIDS", "UNISEX"]),
    occasions: z.array(z.enum(OCCASIONS)).default([]),
    tags: z.string().max(300).default(""),

    purity: z.enum(["K24", "K22", "K18", "K14", "SILVER_999", "SILVER_925", "PT_950"]),
    metalColour: z.enum(["YELLOW", "ROSE", "WHITE", "TWO_TONE"]),
    grossWeight: reqNum("Gross weight (g)", { positive: true, max: 10_000 }),
    netWeight: reqNum("Net weight (g)", { positive: true, max: 10_000 }),
    huid: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^$|^[A-Z0-9]{6}$/, "HUID must be 6 letters/numbers (or leave blank)")
      .default(""),
    dimensions: optionalText(120),

    pricingMode: z.enum(["GOLD_RATE", "FIXED", "ON_REQUEST"], { message: "Choose a valid pricing mode" }),
    fixedPrice: optNum("Fixed price", 100_000_000).default(""),
    makingType: z
      .string()
      .refine((v) => v === "" || v === "PER_GRAM" || v === "PERCENT" || v === "FIXED", "Choose a valid making type")
      .transform((v) => v as "" | "PER_GRAM" | "PERCENT" | "FIXED")
      .default(""),
    makingValue: optNum("Making value", 100_000_000).default(""),
    otherCharges: reqNum("Hallmark & other charges", { min: 0, max: 100_000_000, defaultVal: 0 }).default(0),

    stock: reqNum("Stock", { min: 0, max: 100_000, int: true, defaultVal: 0 }),
    isFeatured: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
    isBestseller: z.boolean().default(false),
    videoUrl: z
      .string()
      .trim()
      .refine(
        (v) => v === "" || VIDEO_URL_RE.test(v) || z.url().safeParse(v).success,
        "Only MP4 uploads, library videos, or valid video URLs are allowed",
      )
      .default(""),
    videos: z.array(videoUrlEntry).max(2, "Maximum 2 videos per product").default([]),
    spinFrames: z.array(imageUrl).max(48, "Maximum 48 spin frames").default([]),
    model3dUrl: z
      .string()
      .trim()
      .refine((v) => v === "" || MODEL3D_URL_RE.test(v), "Only uploaded .glb or Cloudinary .glb 3D URLs are allowed")
      .default(""),

    translations: z.object({ en: translation, gu: translation, hi: translation }),
    stones: z
      .array(
        z.object({
          type: z.enum(STONE_TYPES, { message: "Choose a valid stone type" }),
          name: optionalText(60),
          count: reqNum("Stone pcs", { min: 1, max: 10_000, int: true }),
          carat: optNum("Stone carat", 10_000).default(""),
          price: reqNum("Stone price", { min: 0, max: 100_000_000, defaultVal: 0 }),
          clarity: optionalText(20),
          colour: optionalText(20),
          certNo: optionalText(40),
        }),
      )
      .max(40)
      .default([]),
    images: z.array(z.object({ url: imageUrl, alt: z.string().trim().max(150).optional().default("") })).max(20).default([]),
  })
  .superRefine((p, ctx) => {
    if (!p.translations.en.name) ctx.addIssue({ code: "custom", path: ["translations", "en", "name"], message: "English name is required" });
    if (p.netWeight > p.grossWeight) ctx.addIssue({ code: "custom", path: ["netWeight"], message: "Net weight cannot be more than gross weight" });
    if (p.pricingMode === "FIXED" && p.fixedPrice === "") ctx.addIssue({ code: "custom", path: ["fixedPrice"], message: "Enter the fixed price" });
    if (p.pricingMode === "GOLD_RATE" && (p.makingType === "") !== (p.makingValue === ""))
      ctx.addIssue({ code: "custom", path: ["makingValue"], message: "Choose a making type and enter its value" });
    if (p.makingType === "PERCENT" && p.makingValue !== "" && p.makingValue > 100)
      ctx.addIssue({ code: "custom", path: ["makingValue"], message: "Percentage cannot be over 100" });
    if (p.status === "LIVE" && p.images.length === 0)
      ctx.addIssue({ code: "custom", path: ["images"], message: "Add at least one image before publishing" });
  });

export type ProductInput = z.input<typeof productSchema>;
