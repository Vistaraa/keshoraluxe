"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Loader2, Minus, Plus, ShieldCheck, ShoppingBag, Trash2, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { CART_DRAWER_EVENT, CART_EVENT, emitCart } from "@/components/shop/events";
import { updateCartItem } from "@/lib/shop/actions";
import type { CartView } from "@/lib/shop/cart";
import { formatINR, PURITY_LABEL, type Purity } from "@/lib/pricing";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

export function CartDrawer() {
  const locale = useLocale();
  const t = useTranslations("Cart");
  const tc = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cart, setCart] = useState<CartView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, start] = useTransition();

  const load = useCallback(() => {
    setLoading(true);
    fetch(`/api/cart/summary?full=1&locale=${encodeURIComponent(locale)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<CartView>) : null))
      .then((d) => {
        if (d) setCart(d);
      })
      .finally(() => setLoading(false));
  }, [locale]);

  useEffect(() => {
    const onOpen = () => {
      setOpen(true);
      load();
    };
    const onCartChange = () => {
      if (open) load();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener(CART_DRAWER_EVENT, onOpen);
    window.addEventListener(CART_EVENT, onCartChange);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(CART_DRAWER_EVENT, onOpen);
      window.removeEventListener(CART_EVENT, onCartChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, load]);

  const changeQty = (itemId: string, qty: number) => {
    setBusyId(itemId);
    start(async () => {
      const res = await updateCartItem(itemId, qty);
      if (res.ok) emitCart(res.count);
      load();
      setBusyId(null);
    });
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("drawerTitle")}
      className="fixed inset-0 z-[110] flex justify-end bg-maroon-950/65 backdrop-blur-xs"
      onClick={() => setOpen(false)}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-gold/60 bg-ivory shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gold/40 bg-maroon px-5 py-4 text-ivory">
          <h2 className="flex items-center gap-2 font-heading text-sm font-semibold tracking-[0.16em] text-gold-200 uppercase">
            <ShoppingBag className="size-4 text-gold-300" aria-hidden />
            {t("drawerTitle")} {cart?.count ? `(${cart.count})` : ""}
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("remove")}
            className={cn("grid size-9 place-items-center rounded-full border border-gold/40 text-gold-100 hover:bg-white/10", FOCUS_RING)}
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-gold/25 bg-sandal/55 px-5 py-2.5 text-xs text-maroon">
          <ShieldCheck className="size-4 shrink-0 text-emerald" aria-hidden />
          <span>{t("insuredFree")}</span>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading && !cart ? (
            <div className="grid h-48 place-items-center">
              <Loader2 className="size-6 animate-spin text-gold-text" />
            </div>
          ) : !cart || cart.lines.length === 0 ? (
            <div className="py-14 text-center">
              <p className="font-display text-2xl text-maroon italic">{t("empty")}</p>
              <p className="mt-2 text-sm text-ink-soft">{t("emptyText")}</p>
              <Link
                href="/shop"
                onClick={() => setOpen(false)}
                className={cn(buttonClass("outline", "md"), "mt-6")}
              >
                {t("continue")}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {cart.lines.map((l) => (
                <li key={l.id} className={cn("flex gap-3.5 py-4", busyId === l.id && "opacity-60")}>
                  <Link
                    href={`/product/${l.slug}`}
                    onClick={() => setOpen(false)}
                    className="relative aspect-[4/5] w-18 shrink-0 overflow-hidden border border-gold/40 bg-sandal/40"
                  >
                    {l.image && (
                      <Image
                        src={sizedImageSrc(l.image, 240)}
                        alt={l.name}
                        fill
                        sizes="72px"
                        unoptimized={isDirectImageSrc(l.image)}
                        className="object-cover"
                      />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${l.slug}`}
                        onClick={() => setOpen(false)}
                        className="line-clamp-2 font-display text-base leading-snug font-semibold text-maroon hover:text-kumkum"
                      >
                        {l.name}
                      </Link>
                      <span className="shrink-0 font-heading text-sm font-semibold text-kumkum tabular-nums">
                        {l.lineTotal != null ? formatINR(l.lineTotal) : "—"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-ink-soft">
                      {PURITY_LABEL[l.purity as Purity]} · {l.netWeight.toFixed(2)} g
                      {l.specLabel ? ` · ${l.specLabel}` : ""}
                    </p>
                    {l.engraving && (
                      <p className="mt-0.5 text-[11px] text-maroon italic">Engraving: “{l.engraving}”</p>
                    )}
                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center border border-gold/45 bg-ivory-dark">
                        <button
                          type="button"
                          onClick={() => changeQty(l.id, l.quantity - 1)}
                          disabled={l.quantity <= 1 || Boolean(busyId)}
                          aria-label="−"
                          className="grid size-7 place-items-center text-maroon disabled:opacity-35"
                        >
                          <Minus className="size-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">{l.quantity}</span>
                        <button
                          type="button"
                          onClick={() => changeQty(l.id, l.quantity + 1)}
                          disabled={l.quantity >= l.maxQuantity || Boolean(busyId)}
                          aria-label="+"
                          className="grid size-7 place-items-center text-maroon disabled:opacity-35"
                        >
                          <Plus className="size-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => changeQty(l.id, 0)}
                        disabled={Boolean(busyId)}
                        aria-label={t("remove")}
                        className="text-ink-soft hover:text-kumkum"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart && cart.lines.length > 0 && cart.totals && (
          <div className="border-t border-gold/45 bg-ivory-dark p-5">
            <div className="flex items-baseline justify-between">
              <span className="font-heading text-xs font-semibold tracking-[0.14em] text-maroon uppercase">
                {t("total")} ({tc("inclGst")})
              </span>
              <span className="font-heading text-xl font-semibold text-kumkum tabular-nums">
                {formatINR(cart.totals.total)}
              </span>
            </div>
            <div className="mt-4 flex flex-col gap-2.5">
              {cart.canCheckout && (
                <Link
                  href="/checkout"
                  onClick={() => setOpen(false)}
                  className={buttonClass("maroon", "lg", "w-full justify-center px-5")}
                >
                  <span>{t("checkout")}</span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden />
                </Link>
              )}
              <Link
                href="/cart"
                onClick={() => setOpen(false)}
                className={buttonClass("outline", "md", "w-full justify-center px-5")}
              >
                {tc("viewCart")}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
