"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { AnimatePresence, m } from "framer-motion";
import { useTranslations } from "next-intl";
import { Gift, Loader2, Minus, Plus, Tag, Trash2, X } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { buttonClass } from "@/components/ui/Button";
import { emitCart, toast } from "@/components/shop/events";
import { addToCart, applyCoupon, applyGiftCard, removeCoupon, removeGiftCard, setGift, updateCartItem } from "@/lib/shop/actions";
import type { CartLineView, CartView } from "@/lib/shop/cart";
import { formatINR, PURITY_LABEL, type Purity } from "@/lib/pricing";
import { isDirectImageSrc, sizedImageSrc } from "@/lib/images";
import { FOCUS_RING, STORE_FIELD } from "@/lib/design-tokens";
import { cn } from "@/lib/cn";

export function CartLines({ cart }: { cart: CartView }) {
  const t = useTranslations("Cart");
  const tc = useTranslations("Common");
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();

  const change = (line: CartLineView, qty: number) => {
    setBusy(line.id);
    start(async () => {
      const res = await updateCartItem(line.id, qty);
      if (res.ok) {
        emitCart(res.count);
        if (qty === 0) {
          toast({
            message: `${tc("removed")} · ${line.name}`,
            action: {
              label: tc("undo"),
              onClick: () => {
                start(async () => {
                  const restored = await addToCart(line.productId, line.quantity, {
                    variantId: line.variantId,
                    specLabel: line.specLabel,
                    engraving: line.engraving,
                  });
                  if (restored.ok) emitCart(restored.count);
                  router.refresh();
                });
              },
            },
          });
        }
      }
      router.refresh();
      setBusy(null);
    });
  };

  return (
    <ul className="divide-y divide-line border-y border-line">
      <AnimatePresence initial={false}>
        {cart.lines.map((l) => (
          <m.li
            key={l.id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -24, height: 0, paddingTop: 0, paddingBottom: 0, overflow: "hidden" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn("flex gap-4 py-5 sm:gap-6", busy === l.id && "opacity-60")}
          >
          <Link
            href={`/product/${l.slug}`}
            className={cn("relative aspect-[4/5] w-24 shrink-0 overflow-hidden border border-line bg-sandal sm:w-28", FOCUS_RING)}
          >
            {l.image && <Image src={sizedImageSrc(l.image, 240)} alt="" fill sizes="112px" unoptimized={isDirectImageSrc(l.image)} className="object-cover" />}
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex justify-between gap-3">
              <div>
                <Link href={`/product/${l.slug}`} className={cn("font-display text-xl leading-snug font-semibold text-maroon hover:text-kumkum", FOCUS_RING)}>
                  {l.name}
                </Link>
                <p className="mt-0.5 text-xs text-ink-soft">
                  {PURITY_LABEL[l.purity as Purity]} · {l.netWeight.toFixed(2)} g · {l.sku}
                </p>
                {(l.specLabel || l.engraving) && (
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-maroon">
                    {l.specLabel && <span>{l.specLabel}</span>}
                    {l.engraving && <span className="italic">Engraving: “{l.engraving}”</span>}
                  </p>
                )}
              </div>
              <p className="font-heading font-semibold whitespace-nowrap text-kumkum tabular-nums">{l.lineTotal !== null ? formatINR(l.lineTotal, true) : "—"}</p>
            </div>
            {l.problem && (
              <p role="alert" className="mt-2 text-sm text-kumkum">
                {t(`problem_${l.problem}`, { count: l.maxQuantity })}
              </p>
            )}
            <div className="mt-auto flex items-center justify-between pt-3">
              <div className="flex items-center border border-line bg-ivory" role="group" aria-label={t("qty")}>
                <button
                  type="button"
                  onClick={() => change(l, l.quantity - 1)}
                  disabled={l.quantity <= 1 || !!busy}
                  className={cn("grid size-11 place-items-center text-maroon transition hover:bg-sandal/50 disabled:opacity-30", FOCUS_RING)}
                  aria-label="−"
                >
                  <Minus className="size-3.5" aria-hidden />
                </button>
                <span className="w-9 text-center text-sm font-semibold text-maroon tabular-nums">{l.quantity}</span>
                <button
                  type="button"
                  onClick={() => change(l, l.quantity + 1)}
                  disabled={l.quantity >= l.maxQuantity || !!busy}
                  className={cn("grid size-11 place-items-center text-maroon transition hover:bg-sandal/50 disabled:opacity-30", FOCUS_RING)}
                  aria-label="+"
                >
                  <Plus className="size-3.5" aria-hidden />
                </button>
              </div>
              <button
                type="button"
                onClick={() => change(l, 0)}
                disabled={!!busy}
                className={cn("flex min-h-11 items-center gap-1.5 px-2 text-sm text-ink-soft transition hover:text-kumkum", FOCUS_RING)}
              >
                {busy === l.id ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />} {t("remove")}
              </button>
            </div>
          </div>
          </m.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

export function CouponBox({ cart }: { cart: CartView }) {
  const t = useTranslations("Cart");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const coupon = cart.totals?.coupon;

  if (coupon) {
    return (
      <div className={cn("flex items-start justify-between gap-3 border px-4 py-3 text-sm", coupon.applied ? "border-emerald/40 bg-emerald/5" : "border-kumkum/30 bg-kumkum/5")}>
        <div>
          <p className="flex items-center gap-2 font-semibold text-maroon">
            <Tag className="size-4" aria-hidden /> {coupon.applied ? t("couponApplied", { code: coupon.code }) : coupon.code}
          </p>
          {coupon.problem && (
            <p role="alert" className="mt-1 text-kumkum">{t(`coupon_${coupon.problem}`, { amount: formatINR(coupon.minOrder ?? 0) })}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => start(async () => { await removeCoupon(); router.refresh(); })}
          className={cn("flex min-h-9 items-center gap-1 px-1.5 text-ink-soft hover:text-kumkum", FOCUS_RING)}
        >
          <X className="size-4" aria-hidden /> {t("removeCoupon")}
        </button>
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!code.trim()) return;
        start(async () => {
          const res = await applyCoupon(code);
          setError(res.ok ? null : t("couponInvalid"));
          if (res.ok) setCode("");
          router.refresh();
        });
      }}
    >
      <label className="text-sm font-semibold text-maroon" htmlFor="coupon">
        {t("coupon")}
      </label>
      <div className="mt-2 flex border border-line bg-ivory focus-within:border-gold-600 focus-within:ring-2 focus-within:ring-gold/30">
        <input
          id="coupon"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? "coupon-error" : undefined}
          className="h-11 min-w-0 flex-1 bg-transparent px-3 text-base uppercase outline-none sm:text-sm"
        />
        <button
          type="submit"
          disabled={pending}
          className={buttonClass("maroon", "sm", "min-h-11 shrink-0")}
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("apply")}
        </button>
      </div>
      {error && (
        <p id="coupon-error" role="alert" className="mt-2 text-sm text-kumkum">
          {error}
        </p>
      )}
    </form>
  );
}

export function GiftBox({ cart }: { cart: CartView }) {
  const t = useTranslations("Cart");
  const [wrap, setWrap] = useState(cart.giftWrap);
  const [note, setNote] = useState(cart.giftNote);
  const save = (w: boolean, n: string) => void setGift(w, n);
  return (
    <div className="space-y-3">
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-ink">
        <input
          type="checkbox"
          checked={wrap}
          onChange={(e) => {
            setWrap(e.target.checked);
            save(e.target.checked, note);
          }}
          className="size-4 accent-maroon"
        />
        <Gift className="size-4 text-gold-text" aria-hidden /> {t("gift")}
      </label>
      {wrap && (
        <textarea
          value={note}
          maxLength={200}
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => save(true, note)}
          placeholder={t("giftNote")}
          aria-label={t("giftNote")}
          rows={2}
          className={cn(STORE_FIELD, "h-auto py-2")}
        />
      )}
    </div>
  );
}

export function GiftCardBox({ cart }: { cart: CartView }) {
  const t = useTranslations("Cart");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const applied = cart.totals?.giftCard;

  if (applied) {
    return (
      <div className="flex items-start justify-between gap-3 border border-emerald/40 bg-emerald/5 px-4 py-3 text-sm">
        <p className="flex items-center gap-2 font-semibold text-maroon">
          <Gift className="size-4 text-emerald" aria-hidden />
          {t("giftCardApplied", { code: applied.code, amount: formatINR(applied.balance) })}
        </p>
        <button
          type="button"
          onClick={() => start(async () => { await removeGiftCard(); router.refresh(); })}
          className={cn("flex min-h-9 items-center gap-1 px-1.5 text-ink-soft hover:text-kumkum", FOCUS_RING)}
        >
          <X className="size-4" aria-hidden /> {t("removeCoupon")}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!code.trim()) return;
        start(async () => {
          const res = await applyGiftCard(code);
          setError(res.ok ? null : t("giftCardInvalid"));
          if (res.ok) setCode("");
          router.refresh();
        });
      }}
    >
      <label className="text-sm font-semibold text-maroon" htmlFor="gift-card">
        {t("giftCardLabel")}
      </label>
      <div className="mt-2 flex border border-line bg-ivory focus-within:border-gold-600 focus-within:ring-2 focus-within:ring-gold/30">
        <input
          id="gift-card"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="KSH-GIFT-XXXX"
          className="h-11 min-w-0 flex-1 bg-transparent px-3 text-base uppercase outline-none sm:text-sm"
        />
        <button type="submit" disabled={pending} className={buttonClass("outline", "sm", "min-h-11 shrink-0")}>
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("apply")}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-kumkum">{error}</p>}
    </form>
  );
}
