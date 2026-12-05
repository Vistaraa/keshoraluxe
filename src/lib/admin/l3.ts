import type { Prisma } from "@prisma/client";

/** Reads a { en, gu, hi } JSON field into three plain strings for a form. */
export function l3(v: Prisma.JsonValue | null | undefined) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  const s = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : "");
  return { en: s("en"), gu: s("gu"), hi: s("hi") };
}
