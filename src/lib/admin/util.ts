import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

/** Clears cached store pages in every language after an admin change. */
export function revalidateStore() {
  revalidateTag("store");
  revalidatePath("/[locale]", "layout");
  revalidatePath("/sitemap.xml"); // published pages / products change what's listed
}

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug is too short")
  .max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only");

/** { en, gu, hi } text where English is required and others optional. */
export const i18nRequired = z.object({
  en: z.string().trim().min(1, "English is required").max(300),
  gu: z.string().trim().max(300).optional().default(""),
  hi: z.string().trim().max(300).optional().default(""),
});

export const i18nOptional = z.object({
  en: z.string().trim().max(2000).optional().default(""),
  gu: z.string().trim().max(2000).optional().default(""),
  hi: z.string().trim().max(2000).optional().default(""),
});

/** Reads name_en / name_gu / name_hi style fields from a form. */
export function i18nFrom(form: FormData, field: string) {
  return {
    en: String(form.get(`${field}_en`) ?? ""),
    gu: String(form.get(`${field}_gu`) ?? ""),
    hi: String(form.get(`${field}_hi`) ?? ""),
  };
}

/** Drops empty translations so the store falls back to English. */
export function compactI18n(v: { en: string; gu?: string; hi?: string }) {
  return Object.fromEntries(Object.entries(v).filter(([, s]) => s)) as { en: string; gu?: string; hi?: string };
}

export function firstIssue(error: z.ZodError) {
  const fields: Record<string, string> = {};
  for (const i of error.issues) {
    const key = i.path.join(".");
    if (!fields[key]) fields[key] = i.message;
  }
  return { error: error.issues[0]?.message ?? "Please check the form", fields };
}
