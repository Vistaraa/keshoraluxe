import type { Lang } from "@/components/admin/LangTabs";
import type { PURITY_LABEL } from "@/lib/pricing";
import type { OCCASIONS, STONE_TYPES } from "./schema";

/** Form state for the product editor (plain strings while typing; validated by productSchema on save). */
export type Translation = { name: string; tagline: string; description: string; karigarNote: string; seoTitle: string; seoDesc: string };
export type Stone = { type: (typeof STONE_TYPES)[number]; name: string; count: string; carat: string; price: string; clarity: string; colour: string; certNo: string };

export interface ProductFormValues {
  id?: string;
  sku: string;
  slug: string;
  status: "DRAFT" | "LIVE" | "ARCHIVED";
  categoryId: string;
  collectionIds: string[];
  gender: "WOMEN" | "MEN" | "KIDS" | "UNISEX";
  occasions: (typeof OCCASIONS)[number][];
  tags: string;
  purity: keyof typeof PURITY_LABEL;
  metalColour: "YELLOW" | "ROSE" | "WHITE" | "TWO_TONE";
  grossWeight: string;
  netWeight: string;
  huid: string;
  dimensions: string;
  pricingMode: "GOLD_RATE" | "FIXED" | "ON_REQUEST";
  fixedPrice: string;
  makingType: "" | "PER_GRAM" | "PERCENT" | "FIXED";
  makingValue: string;
  otherCharges: string;
  stock: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestseller: boolean;
  videoUrl: string;
  videos: string[];
  spinFrames: string[];
  model3dUrl: string;
  translations: Record<Lang, Translation>;
  stones: Stone[];
  images: { url: string; alt: string }[];
}

export const emptyTranslation = (): Translation => ({ name: "", tagline: "", description: "", karigarNote: "", seoTitle: "", seoDesc: "" });
