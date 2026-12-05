"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { cn } from "@/lib/cn";
import { hydrateWishlistOnce, readWishlist, toggleWishlistRemote, WISHLIST_EVENT } from "./events";

export function WishlistButton({ slug, className }: { slug: string; className?: string }) {
  const t = useTranslations("Common");
  const [saved, setSaved] = useState(false);
  const [pop, setPop] = useState(0);

  useEffect(() => {
    const sync = () => setSaved(readWishlist().includes(slug));
    sync();
    void hydrateWishlistOnce();
    window.addEventListener(WISHLIST_EVENT, sync);
    return () => window.removeEventListener(WISHLIST_EVENT, sync);
  }, [slug]);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? t("removeFromWishlist") : t("addToWishlist")}
      onClick={() => {
        setPop((p) => p + 1);
        void toggleWishlistRemote(slug, readWishlist());
      }}
      className={cn("grid place-items-center transition active:scale-95", className)}
    >
      <Heart
        key={pop}
        className={cn(
          "size-[1.1em] transition-colors duration-200",
          saved && "fill-kumkum text-kumkum",
          pop > 0 && "animate-[var(--animate-heart-pop)]",
        )}
        strokeWidth={1.6}
        aria-hidden
      />
    </button>
  );
}
