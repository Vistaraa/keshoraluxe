"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Check, Eye, Loader2, Scale, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ArchFrame, CornerFlourish } from "@/components/royal";
import { AddToCartButton } from "@/components/shop/AddToCartButton";
import { COMPARE_EVENT, readCompare, toast, writeCompare } from "@/components/shop/events";
import { PriceBreakupTable } from "@/components/store/PriceBreakupTable";
import { formatINR, PURITY_LABEL, type PriceBreakup, type Purity } from "@/lib/pricing";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

interface QuickDetail {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: { name: string };
  purity: Purity;
  netWeight: number;
  grossWeight: number;
  huid: string | null;
  stock: number;
  dispatchDays: number | null;
  images: { url: string; alt: string | null }[];
  breakup: PriceBreakup | null;
}

export function ProductCardQuickActions({ slug, name }: { slug: string; name: string }) {
  const locale = useLocale();
  const tShop = useTranslations("Shop");
  const tProd = useTranslations("Product");
  const tCom = useTranslations("Common");

  const [inCompare, setInCompare] = useState(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<QuickDetail | null>(null);

  useEffect(() => {
    const sync = () => setInCompare(readCompare().includes(slug));
    sync();
    window.addEventListener(COMPARE_EVENT, sync);
    return () => window.removeEventListener(COMPARE_EVENT, sync);
  }, [slug]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggleCompare = () => {
    const cur = readCompare();
    if (cur.includes(slug)) {
      writeCompare(cur.filter((s) => s !== slug));
    } else if (cur.length >= 3) {
      toast({ kind: "error", message: tShop("comparing", { count: 3 }) });
    } else {
      writeCompare([...cur, slug]);
    }
  };

  const openQuick = () => {
    setOpen(true);
    if (detail) return;
    setLoading(true);
    fetch(`/api/products/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ product?: QuickDetail }>) : null))
      .then((d) => {
        if (d?.product) setDetail(d.product);
      })
      .finally(() => setLoading(false));
  };

  return (
    <>
      <div className="absolute top-2 left-2 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={openQuick}
          aria-label={`${tShop("quickView")} — ${name}`}
          title={tShop("quickView")}
          className={cn(
            "grid size-9 place-items-center rounded-full border border-gold/45 bg-ivory/95 text-maroon shadow-sm transition hover:border-gold hover:bg-sandal sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100",
            FOCUS_RING,
          )}
        >
          <Eye className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={toggleCompare}
          aria-pressed={inCompare}
          aria-label={`${tShop("compare")} — ${name}`}
          title={tShop("compare")}
          className={cn(
            "grid size-9 place-items-center rounded-full border shadow-sm transition",
            inCompare
              ? "border-gold bg-maroon text-gold-100"
              : "border-gold/45 bg-ivory/95 text-maroon hover:border-gold hover:bg-sandal sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100",
            FOCUS_RING,
          )}
        >
          {inCompare ? <Check className="size-4" aria-hidden /> : <Scale className="size-3.5" aria-hidden />}
        </button>
      </div>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={name}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-maroon-950/75 p-4 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          >
            <div
              className="bg-jaali relative max-h-[90vh] w-full max-w-2xl overflow-y-auto border border-gold/70 bg-ivory p-5 shadow-2xl sm:p-7"
              onClick={(e) => e.stopPropagation()}
            >
              <CornerFlourish className="pointer-events-none absolute -top-px -left-px size-8 text-gold/80" />
              <CornerFlourish className="pointer-events-none absolute -top-px -right-px size-8 rotate-90 text-gold/80" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={tProd("closeModal")}
                className={cn("absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full border border-gold/50 bg-ivory text-maroon hover:bg-sandal", FOCUS_RING)}
              >
                <X className="size-4" />
              </button>

              {loading || !detail ? (
                <div className="grid min-h-56 place-items-center">
                  <Loader2 className="size-6 animate-spin text-gold-text" />
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-[240px_1fr]">
                  <ArchFrame className="aspect-[4/5] w-full">
                    {detail.images[0] && (
                      <Image
                        src={sizedImageSrc(detail.images[0].url, 640)}
                        alt={detail.name}
                        fill
                        sizes="240px"
                        unoptimized={isDirectImageSrc(detail.images[0].url)}
                        className="object-cover"
                      />
                    )}
                  </ArchFrame>

                  <div className="flex flex-col">
                    <p className="font-heading text-[10px] tracking-[0.18em] text-gold-text uppercase">
                      {detail.category.name} · {detail.sku}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-maroon">{detail.name}</h3>
                    <p className="mt-1 text-xs text-ink-soft">
                      {PURITY_LABEL[detail.purity]} · Net {detail.netWeight.toFixed(2)} g
                      {detail.huid ? ` · HUID ${detail.huid}` : ""}
                    </p>

                    {detail.breakup ? (
                      <>
                        <p className="mt-3 font-heading text-2xl font-semibold text-kumkum tabular-nums">
                          {formatINR(detail.breakup.total)}
                        </p>
                        <div className="mt-3 border border-gold/35 bg-ivory-dark/70 px-3 py-2">
                          <PriceBreakupTable breakup={detail.breakup} />
                        </div>
                      </>
                    ) : (
                      <p className="mt-3 font-display text-lg text-gold-text italic">{tCom("priceOnRequest")}</p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-3">
                      {detail.breakup && detail.stock > 0 && (
                        <AddToCartButton productId={detail.id} variant="maroon" size="md" className="flex-1" />
                      )}
                      <Link
                        href={`/product/${detail.slug}`}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "inline-flex min-h-11 items-center justify-center border border-gold/65 px-5 font-heading text-xs tracking-[0.14em] text-maroon uppercase transition hover:bg-sandal",
                          FOCUS_RING,
                        )}
                      >
                        {tCom("explore")}
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
