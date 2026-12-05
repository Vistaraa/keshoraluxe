"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { ProductCard, type ProductCardData } from "@/components/store/ProductCard";
import { readWishlist, WISHLIST_EVENT, writeWishlist } from "@/components/shop/events";

export function WishlistGrid() {
  const t = useTranslations("Wishlist");
  const tc = useTranslations("Cart");
  const locale = useLocale();
  const [cards, setCards] = useState<ProductCardData[] | null>(null);

  const load = useCallback(async () => {
    const localSlugs = readWishlist();
    const qs = new URLSearchParams({ locale });
    if (localSlugs.length) qs.set("slugs", localSlugs.join(","));
    try {
      const res = await fetch(`/api/wishlist?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) return setCards([]);
      const data = (await res.json()) as { authenticated: boolean; slugs: string[]; items: ProductCardData[] };
      if (data.authenticated) {
        const merged = [...new Set([...data.slugs, ...localSlugs])].slice(0, 60);
        if (merged.length > data.slugs.length) {
          const syncRes = await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "sync", syncSlugs: merged }),
          });
          if (syncRes.ok) {
            const refreshed = await fetch(`/api/wishlist?locale=${encodeURIComponent(locale)}`, { cache: "no-store" });
            if (refreshed.ok) {
              const rData = (await refreshed.json()) as { slugs: string[]; items: ProductCardData[] };
              writeWishlist(rData.slugs);
              return setCards(rData.items);
            }
          }
        }
        writeWishlist(data.slugs);
      }
      setCards(data.items);
    } catch {
      setCards([]);
    }
  }, [locale]);

  useEffect(() => {
    void load();
    window.addEventListener(WISHLIST_EVENT, load);
    return () => window.removeEventListener(WISHLIST_EVENT, load);
  }, [load]);

  if (cards === null) return <div className="h-64" aria-busy="true" />;
  if (cards.length === 0)
    return (
      <div className="py-16 text-center">
        <Heart className="mx-auto size-12 text-gold" strokeWidth={1} aria-hidden />
        <p className="mt-4 font-display text-3xl text-maroon">{t("empty")}</p>
        <p className="mt-2 text-ink-soft">{t("emptyText")}</p>
        <LinkButton href="/shop" className="mt-8">
          {tc("continue")}
        </LinkButton>
      </div>
    );
  return (
    <>
      <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.slug}>
            <ProductCard product={c} />
          </li>
        ))}
      </ul>
      <p className="mt-10 text-center text-xs text-ink-soft">{t("note")}</p>
    </>
  );
}
