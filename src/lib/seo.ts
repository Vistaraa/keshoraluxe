import type { Metadata } from "next";
import { routing } from "@/i18n/routing";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** "/shop" in Gujarati → "/gu/shop"; English has no prefix. */
export function localizedPath(locale: string, path: string) {
  const p = path === "/" ? "" : path;
  return locale === routing.defaultLocale ? path : `/${locale}${p}`;
}

/** Canonical URL + hreflang links for a page that exists in every language. */
export function alternates(locale: string, path: string): Metadata["alternates"] {
  return {
    canonical: localizedPath(locale, path),
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l === "en" ? "en-IN" : `${l}-IN`, localizedPath(l, path)])),
      "x-default": localizedPath(routing.defaultLocale, path),
    },
  };
}

/** Standard metadata for a store page. */
export function pageMeta(opts: { locale: string; path: string; title?: string; description?: string; image?: string | null; noindex?: boolean; type?: "website" | "article" }): Metadata {
  const url = localizedPath(opts.locale, opts.path);
  // Page-level openGraph replaces the file-based image, so always name one: the page's own, or the brand card.
  // SVG placeholders aren't accepted by social networks, so they fall back to the brand card too.
  const image = opts.image && !opts.image.endsWith(".svg") ? opts.image : localizedPath(opts.locale, "/opengraph-image");
  return {
    ...(opts.title && { title: opts.title }),
    ...(opts.description && { description: opts.description }),
    alternates: alternates(opts.locale, opts.path),
    openGraph: {
      type: opts.type ?? "website",
      url,
      siteName: "Keshora Luxe",
      locale: `${opts.locale}_IN`,
      ...(opts.title && { title: opts.title }),
      ...(opts.description && { description: opts.description }),
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image] },
    ...(opts.noindex && { robots: { index: false, follow: true } }),
  };
}

/** Serialises JSON-LD safely for a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
