import { BadgeCheck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatINR, PURITY_LABEL, type Purity } from "@/lib/pricing";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";
import { AddToCartButton } from "@/components/shop/AddToCartButton";
import { WishlistButton } from "@/components/shop/WishlistButton";
import { CardSpinMedia } from "./CardSpinMedia";
import { ProductCardQuickActions } from "./ProductCardActions";

import { useTranslations } from "next-intl";

export interface ProductCardData {
  id: string;
  slug: string;
  sku?: string;
  inStock: boolean;
  name: string;
  category: string;
  purity: Purity;
  metalColour?: string;
  netWeight: number;
  /** null = price on request */
  price: number | null;
  /** null = no photo yet (monogram tile) */
  image: string | null;
  hoverImage?: string;
  images?: string[];
  spinFrames?: string[];
  spinVideoUrl?: string;
  model3dUrl?: string;
  badge?: "new" | "bestseller";
  stoneTypes?: string[];
  dispatchDays?: number | null;
}

export function ProductCard({ product, className, priority = false }: { product: ProductCardData; className?: string; priority?: boolean }) {
  const t = useTranslations("Common");
  const href = `/product/${product.slug}`;
  const isGold = product.purity.startsWith("K");

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col border border-line/85 bg-ivory-dark/45 p-2.5 transition-all duration-300 ease-[var(--ease-royal)] hover:-translate-y-0.5 hover:border-gold/90 hover:bg-ivory-dark/85 hover:shadow-[var(--shadow-float)] sm:p-3",
        className,
      )}
    >
        <span aria-hidden className="pointer-events-none absolute top-1 left-1 size-2 border-t border-l border-gold/45 transition-all duration-300 group-hover:size-3 group-hover:border-gold" />
        <span aria-hidden className="pointer-events-none absolute top-1 right-1 size-2 border-t border-r border-gold/45 transition-all duration-300 group-hover:size-3 group-hover:border-gold" />
        <span aria-hidden className="pointer-events-none absolute right-1 bottom-1 size-2 border-r border-b border-gold/45 transition-all duration-300 group-hover:size-3 group-hover:border-gold" />
        <span aria-hidden className="pointer-events-none absolute bottom-1 left-1 size-2 border-b border-l border-gold/45 transition-all duration-300 group-hover:size-3 group-hover:border-gold" />

      <div className="relative">
        <CardSpinMedia
          href={href}
          name={product.name}
          image={product.image}
          hoverImage={product.hoverImage}
          images={product.images}
          spinFrames={product.spinFrames}
          spinVideoUrl={product.spinVideoUrl}
          model3dUrl={product.model3dUrl}
          metalColour={product.metalColour}
          priority={priority}
        />

        {product.badge && (
          <span
            className={cn(
              "pointer-events-none absolute bottom-2.5 left-2.5 border border-gold-300/60 px-2 py-0.5 font-heading text-[10px] tracking-[0.12em] uppercase shadow-sm sm:px-2.5 sm:py-1",
              product.badge === "new" ? "bg-emerald text-gold-100" : "bg-kumkum text-gold-100",
            )}
          >
            {t(product.badge)}
          </span>
        )}

        <ProductCardQuickActions slug={product.slug} name={product.name} />

        <WishlistButton
          slug={product.slug}
          className={cn(
            "absolute top-2 right-2 z-10 size-9 rounded-full border border-gold/45 bg-ivory/95 text-base text-maroon shadow-sm transition hover:border-gold hover:bg-sandal sm:size-10",
            FOCUS_RING,
          )}
        />

        {product.price !== null && product.inStock && (
          <AddToCartButton
            productId={product.id}
            variant="maroon"
            size="sm"
            className="absolute inset-x-3 bottom-3 z-10 translate-y-2 border border-gold/75 opacity-0 shadow-md group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 max-lg:hidden"
          />
        )}
      </div>

      <div aria-hidden className="mt-3 flex items-center justify-center gap-2 px-4">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/55" />
        <span className="size-1 rotate-45 bg-gold/85" />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/55" />
      </div>

      <div className="mt-2 flex flex-1 flex-col px-1 pb-1 text-center sm:mt-2.5">
        <p className="text-xs tracking-[0.14em] text-gold-text uppercase sm:tracking-[0.16em]">{product.category}</p>
        <h3 className="mt-1 flex min-h-[2.75rem] items-center justify-center font-display text-base leading-snug font-semibold text-maroon sm:min-h-[3.5rem] sm:text-xl">
          <Link
            href={href}
            className={cn(
              "relative line-clamp-2 pb-0.5 transition-colors duration-200 hover:text-kumkum",
              FOCUS_RING,
            )}
          >
            {product.name}
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-gold transition-transform duration-300 ease-[var(--ease-royal)] group-hover:scale-x-100"
            />
          </Link>
        </h3>
        <div className="mt-auto pt-1.5">
          <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-xs text-ink-soft">
            {isGold && <BadgeCheck className="size-3.5 shrink-0 text-emerald" strokeWidth={1.8} aria-label={t("hallmarked")} />}
            {PURITY_LABEL[product.purity]} · {t("net")} {product.netWeight.toFixed(2)} g
          </p>
          <p className="mt-2 flex items-center justify-center gap-1.5 font-heading text-sm font-semibold text-kumkum tabular-nums sm:gap-2 sm:text-base">
            <span aria-hidden className="size-1 shrink-0 rotate-45 bg-gold" />
            {product.price === null ? <span className="font-display text-sm italic text-gold-text sm:text-base">{t("priceOnRequest")}</span> : formatINR(product.price)}
            <span aria-hidden className="size-1 shrink-0 rotate-45 bg-gold" />
          </p>
          {product.price !== null && product.inStock && (
            <div className="mt-3 pt-1 lg:hidden">
              <AddToCartButton productId={product.id} variant="maroon" size="sm" className="w-full" />
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
