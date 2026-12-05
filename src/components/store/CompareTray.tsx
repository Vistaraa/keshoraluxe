"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Loader2, Scale, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { AddToCartButton } from "@/components/shop/AddToCartButton";
import { COMPARE_EVENT, readCompare, writeCompare } from "@/components/shop/events";
import { formatINR, PURITY_LABEL, type PriceBreakup, type Purity } from "@/lib/pricing";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

interface CompareProduct {
  id: string;
  slug: string;
  sku: string;
  name: string;
  purity: Purity;
  metalColour: string;
  netWeight: number;
  grossWeight: number;
  huid: string | null;
  stock: number;
  images: { url: string }[];
  stones: { type: string; count: number }[];
  breakup: PriceBreakup | null;
}

export function CompareTray() {
  const locale = useLocale();
  const tShop = useTranslations("Shop");
  const tProd = useTranslations("Product");
  const tCom = useTranslations("Common");
  const tStone = useTranslations("Stone");

  const [slugs, setSlugs] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<CompareProduct[]>([]);

  useEffect(() => {
    const sync = () => setSlugs(readCompare());
    sync();
    window.addEventListener(COMPARE_EVENT, sync);
    return () => window.removeEventListener(COMPARE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!open || slugs.length === 0) return;
    let alive = true;
    setLoading(true);
    Promise.all(
      slugs.map((s) =>
        fetch(`/api/products/${encodeURIComponent(s)}?locale=${encodeURIComponent(locale)}`, { cache: "no-store" })
          .then((r) => (r.ok ? (r.json() as Promise<{ product?: CompareProduct }>) : null))
          .then((d) => d?.product ?? null)
          .catch(() => null),
      ),
    ).then((res) => {
      if (!alive) return;
      setItems(res.filter((x): x is CompareProduct => Boolean(x)));
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [open, slugs, locale]);

  if (slugs.length === 0) return null;

  return (
    <>
      <div className="fixed bottom-16 left-4 z-40 flex items-center gap-2 border border-gold/75 bg-maroon-950/95 px-3.5 py-2 text-xs text-gold-100 shadow-lg backdrop-blur-sm lg:bottom-6">
        <Scale className="size-4 text-gold-300" aria-hidden />
        <span className="font-heading tracking-wider uppercase">{tShop("comparing", { count: slugs.length })}</span>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn("border border-gold bg-gold-metal px-2.5 py-1 font-heading text-[10px] font-semibold tracking-wider text-maroon-950 uppercase", FOCUS_RING)}
        >
          {tShop("compareNow")}
        </button>
        <button
          type="button"
          onClick={() => writeCompare([])}
          aria-label={tShop("clearCompare")}
          className={cn("p-1 text-gold-200 hover:text-white", FOCUS_RING)}
        >
          <X className="size-3.5" />
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={tShop("compareNow")}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-maroon-950/80 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-4xl overflow-auto border border-gold/70 bg-ivory p-5 shadow-2xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gold/35 pb-3">
              <h2 className="flex items-center gap-2 font-heading text-base font-semibold tracking-[0.14em] text-maroon uppercase">
                <Scale className="size-4 text-gold-text" /> {tShop("compareNow")}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={tProd("closeModal")}
                className={cn("grid size-9 place-items-center rounded-full border border-gold/50 text-maroon hover:bg-sandal", FOCUS_RING)}
              >
                <X className="size-4" />
              </button>
            </div>

            {loading ? (
              <div className="grid min-h-48 place-items-center">
                <Loader2 className="size-6 animate-spin text-gold-text" />
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gold/35">
                      <th className="w-36 py-3 text-left font-heading text-[11px] tracking-wider text-gold-text uppercase" />
                      {items.map((p) => (
                        <th key={p.id} className="p-3 text-center align-top">
                          <div className="mx-auto w-28">
                            <div className="relative aspect-[4/5] border border-gold/40 bg-sandal/40">
                              {p.images[0] && (
                                <Image
                                  src={sizedImageSrc(p.images[0].url, 240)}
                                  alt={p.name}
                                  fill
                                  sizes="120px"
                                  unoptimized={isDirectImageSrc(p.images[0].url)}
                                  className="object-cover"
                                />
                              )}
                            </div>
                            <Link
                              href={`/product/${p.slug}`}
                              onClick={() => setOpen(false)}
                              className="mt-2 block font-display text-base font-semibold text-maroon hover:text-kumkum"
                            >
                              {p.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => writeCompare(slugs.filter((s) => s !== p.slug))}
                              className="mt-1 text-[11px] text-ink-soft underline hover:text-kumkum"
                            >
                              {tShop("clearCompare")}
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/25">
                    <tr>
                      <td className="py-2.5 font-heading text-xs tracking-wider text-gold-text uppercase">{tProd("purity")}</td>
                      {items.map((p) => (
                        <td key={p.id} className="p-2.5 text-center font-medium text-maroon">{PURITY_LABEL[p.purity]}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 font-heading text-xs tracking-wider text-gold-text uppercase">{tProd("net")}</td>
                      {items.map((p) => (
                        <td key={p.id} className="p-2.5 text-center tabular-nums">{p.netWeight.toFixed(2)} g</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 font-heading text-xs tracking-wider text-gold-text uppercase">{tProd("gross")}</td>
                      {items.map((p) => (
                        <td key={p.id} className="p-2.5 text-center tabular-nums">{p.grossWeight.toFixed(2)} g</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 font-heading text-xs tracking-wider text-gold-text uppercase">{tProd("stones")}</td>
                      {items.map((p) => (
                        <td key={p.id} className="p-2.5 text-center text-xs">
                          {p.stones.length ? [...new Set(p.stones.map((s) => tStone(s.type)))].join(", ") : "—"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 font-heading text-xs tracking-wider text-gold-text uppercase">{tProd("making")}</td>
                      {items.map((p) => (
                        <td key={p.id} className="p-2.5 text-center tabular-nums">
                          {p.breakup ? formatINR(p.breakup.making) : "—"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 font-heading text-xs tracking-wider text-gold-text uppercase">{tProd("huid")}</td>
                      {items.map((p) => (
                        <td key={p.id} className="p-2.5 text-center text-xs">{p.huid ?? tCom("hallmarked")}</td>
                      ))}
                    </tr>
                    <tr className="bg-sandal/40">
                      <td className="py-3 font-heading text-xs font-semibold tracking-wider text-maroon uppercase">{tProd("total")}</td>
                      {items.map((p) => (
                        <td key={p.id} className="p-3 text-center font-heading text-base font-semibold text-kumkum tabular-nums">
                          {p.breakup ? formatINR(p.breakup.total) : tCom("priceOnRequest")}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td />
                      {items.map((p) => (
                        <td key={p.id} className="p-3 text-center">
                          {p.breakup && p.stock > 0 ? (
                            <AddToCartButton productId={p.id} variant="maroon" size="sm" />
                          ) : (
                            <Link href={`/product/${p.slug}`} onClick={() => setOpen(false)} className="text-xs font-semibold text-maroon underline">
                              {tCom("explore")}
                            </Link>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
