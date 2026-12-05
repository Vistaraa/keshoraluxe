import { unstable_cache } from "next/cache";

/**
 * Cross-request Next.js Data Cache for shared storefront reads (rates, categories,
 * collections, settings, banners, products), invalidated immediately by `revalidateStore()`.
 * Falls back cleanly outside a Next request context (e.g. Vitest or CLI scripts).
 */
export function storeCache<Args extends unknown[], Result>(
  keyParts: string[],
  fn: (...args: Args) => Promise<Result>,
  revalidate = 300,
): (...args: Args) => Promise<Result> {
  const cached = unstable_cache(fn, keyParts, { tags: ["store"], revalidate });
  return async (...args: Args) => {
    try {
      return await cached(...args);
    } catch (err) {
      if (err instanceof Error && err.message.includes("incrementalCache")) {
        return fn(...args);
      }
      throw err;
    }
  };
}
