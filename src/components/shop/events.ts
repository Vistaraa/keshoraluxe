"use client";

/** Tiny browser event bus so the header badge, toasts, wishlist DB sync, and buttons stay in sync. */
export const CART_EVENT = "kl:cart";
export const CART_DRAWER_EVENT = "kl:cart-drawer";
export const COMPARE_EVENT = "kl:compare";
export const TOAST_EVENT = "kl:toast";
export const WISHLIST_EVENT = "kl:wishlist";
export const METAL_TONE_EVENT = "kl:metal-tone";

export function emitMetalTone(tone: string) {
  window.dispatchEvent(new CustomEvent(METAL_TONE_EVENT, { detail: { tone } }));
}

export function emitCart(count: number) {
  window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: { count } }));
}

export function openCartDrawer() {
  window.dispatchEvent(new CustomEvent(CART_DRAWER_EVENT, { detail: { open: true } }));
}

const COMPARE_KEY = "kl_compare";

export function readCompare(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(COMPARE_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s) => typeof s === "string").slice(0, 3) : [];
  } catch {
    return [];
  }
}

export function writeCompare(slugs: string[]) {
  const next = [...new Set(slugs.filter((s) => typeof s === "string"))].slice(0, 3);
  try {
    localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new CustomEvent(COMPARE_EVENT, { detail: { slugs: next } }));
}

export interface ToastDetail {
  message: string;
  action?: { label: string; href?: string; onClick?: () => void };
  kind?: "ok" | "error";
}

export function toast(detail: ToastDetail) {
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail }));
}

// ─── Wishlist (device storage + PostgreSQL sync when signed in) ─────────

const KEY = "kl_wishlist";
let serverBootstrapped: Promise<string[] | null> | null = null;

export function readWishlist(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s) => typeof s === "string") : [];
  } catch {
    return [];
  }
}

export function writeWishlist(slugs: string[]) {
  const unique = [...new Set(slugs.filter((s) => typeof s === "string"))].slice(0, 60);
  const prev = readWishlist();
  if (prev.length === unique.length && prev.every((v, i) => v === unique[i])) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(unique));
  } catch {
    /* storage blocked — wishlist just won't persist locally */
  }
  window.dispatchEvent(new CustomEvent(WISHLIST_EVENT, { detail: { slugs: unique } }));
}

/** Hydrates wishlist once from PostgreSQL for signed-in shoppers without spamming per button mount. */
export function hydrateWishlistOnce(): Promise<string[] | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!serverBootstrapped) {
    serverBootstrapped = fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ authenticated: boolean; slugs: string[] }>) : null))
      .then((d) => {
        if (!d?.authenticated) return null;
        const merged = [...new Set([...d.slugs, ...readWishlist()])].slice(0, 60);
        writeWishlist(merged);
        if (merged.length > d.slugs.length) {
          void fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "sync", syncSlugs: merged }),
          });
        }
        return merged;
      })
      .catch(() => null);
  }
  return serverBootstrapped;
}

export async function toggleWishlistRemote(slug: string, current: string[]): Promise<string[]> {
  const exists = current.includes(slug);
  const optimistic = exists ? current.filter((s) => s !== slug) : [slug, ...current.filter((s) => s !== slug)];
  writeWishlist(optimistic);
  try {
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", slug }),
    });
    if (res.ok) {
      const data = (await res.json()) as { authenticated: boolean; slugs?: string[] };
      if (data.authenticated && Array.isArray(data.slugs)) {
        writeWishlist(data.slugs);
        return data.slugs;
      }
    }
  } catch {
    /* keep optimistic local wishlist */
  }
  return optimistic;
}
