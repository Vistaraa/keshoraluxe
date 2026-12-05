"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { CalendarHeart, Check, Crown, Loader2, ShoppingBag } from "lucide-react";
import { CornerFlourish } from "@/components/royal";
import { Link } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import type { ProductCardData } from "@/components/store/ProductCard";
import { emitCart, openCartDrawer, toast } from "@/components/shop/events";
import { addToCart } from "@/lib/shop/actions";
import { formatINR, PURITY_LABEL } from "@/lib/pricing";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export function BridalSuiteBuilder({ pieces }: { pieces: ProductCardData[] }) {
  const [selected, setSelected] = useState<string[]>(() => pieces.slice(0, 3).map((p) => p.id));
  const [pending, start] = useTransition();

  if (pieces.length === 0) return null;

  const chosen = pieces.filter((p) => selected.includes(p.id));
  const totalWeight = chosen.reduce((s, p) => s + p.netWeight, 0);
  const totalPrice = chosen.reduce((s, p) => s + (p.price ?? 0), 0);
  const buyable = chosen.filter((p) => p.price !== null && p.inStock);
  const skusQuery = chosen.map((p) => p.sku || p.slug).filter(Boolean).slice(0, 5).join(",");

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addSuiteToBag = () => {
    if (buyable.length === 0) {
      toast({ kind: "error", message: "Selected pieces are crafted to order — book a bridal trial below." });
      return;
    }
    start(async () => {
      let lastCount = 0;
      for (const item of buyable) {
        const res = await addToCart(item.id, 1);
        if (res.ok) lastCount = res.count;
      }
      if (lastCount > 0) {
        emitCart(lastCount);
        openCartDrawer();
      }
    });
  };

  return (
    <section className="container-royal py-14 sm:py-16">
      <div className="bg-jaali relative border border-gold/60 bg-ivory-dark/85 p-5 shadow-[var(--shadow-float)] sm:p-8">
        <div aria-hidden className="pointer-events-none absolute inset-[6px] border border-gold/25" />
        <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-9 text-gold/80" />
        <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-9 rotate-90 text-gold/80" />

        <div className="relative flex flex-wrap items-end justify-between gap-4 border-b border-gold/35 pb-5">
          <div>
            <p className="flex items-center gap-2 font-heading text-xs font-semibold tracking-[0.18em] text-gold-text uppercase">
              <Crown className="size-3.5 text-gold" aria-hidden /> Bridal Trousseau & Suite Builder
            </p>
            <h2 className="mt-1 font-heading text-2xl font-semibold tracking-[0.1em] text-maroon uppercase sm:text-3xl">
              Curate Your Complete Suite
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Combine heirloom pieces to preview total net gold weight & live suite pricing, then add together or reserve for your darbar trial.
            </p>
          </div>
          <div className="border border-gold/55 bg-maroon px-5 py-3 text-right text-ivory">
            <p className="font-heading text-[10px] tracking-[0.16em] text-gold-200 uppercase">
              {chosen.length} Pieces · {totalWeight.toFixed(2)} g Net
            </p>
            <p className="text-gold-metal font-heading text-2xl font-semibold tabular-nums">
              {totalPrice > 0 ? formatINR(totalPrice) : "—"}
            </p>
          </div>
        </div>

        <ul className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {pieces.slice(0, 8).map((p) => {
            const active = selected.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex h-full w-full items-center gap-3 border p-2.5 text-left transition",
                    active
                      ? "border-gold bg-sandal/70 ring-1 ring-gold/60"
                      : "border-gold/35 bg-ivory hover:border-gold/75",
                    FOCUS_RING,
                  )}
                >
                  <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden border border-gold/30 bg-sandal/40">
                    {p.image && (
                      <Image
                        src={sizedImageSrc(p.image, 240)}
                        alt={p.name}
                        fill
                        sizes="64px"
                        unoptimized={isDirectImageSrc(p.image)}
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-display text-sm font-semibold text-maroon">{p.name}</p>
                    <p className="mt-0.5 text-[11px] text-ink-soft">
                      {PURITY_LABEL[p.purity]} · {p.netWeight.toFixed(2)} g
                    </p>
                    <p className="mt-1 font-heading text-xs font-semibold text-kumkum tabular-nums">
                      {p.price != null ? formatINR(p.price) : "On Request"}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center border",
                      active ? "border-maroon bg-maroon text-gold-100" : "border-gold/60 bg-ivory",
                    )}
                  >
                    {active && <Check className="size-3.5" aria-hidden />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="relative mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-gold/35 pt-5">
          <Link
            href={`/appointment?type=bridal${skusQuery ? `&product=${encodeURIComponent(skusQuery)}` : ""}`}
            className={buttonClass("outline", "md")}
          >
            <CalendarHeart className="size-4" /> Book Trial for Selected ({chosen.length})
          </Link>
          <button
            type="button"
            onClick={addSuiteToBag}
            disabled={pending || buyable.length === 0}
            className={buttonClass("maroon", "md")}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <ShoppingBag className="size-4" />}
            Add Suite to Bag ({buyable.length})
          </button>
        </div>
      </div>
    </section>
  );
}
