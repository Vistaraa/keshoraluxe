import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const PRIVATE = ["/cart", "/checkout", "/account", "/login", "/track", "/search", "/wishlist"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", ...PRIVATE, ...PRIVATE.flatMap((p) => [`/gu${p}`, `/hi${p}`]), "/*?*sort=", "/*?*page="],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
