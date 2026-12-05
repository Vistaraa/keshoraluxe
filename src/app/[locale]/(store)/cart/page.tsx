import type { Metadata } from "next";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { ShoppingBag } from "lucide-react";
import { OrnamentDivider } from "@/components/royal";
import { LinkButton } from "@/components/ui/Button";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { formatINR } from "@/lib/pricing";
import { getCartView } from "@/lib/shop/cart";
import { CartLines, CouponBox, GiftBox, GiftCardBox } from "./CartClient";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Cart" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CartPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, cart] = await Promise.all([getTranslations("Cart"), getCartView(await getLocale())]);

  return (
    <div className="container-royal py-10 sm:py-14">
      <h1 className="tracking-royal font-heading text-3xl font-semibold text-maroon uppercase sm:text-4xl">{t("title")}</h1>
      <OrnamentDivider className="mt-4 justify-start" />

      {cart.lines.length === 0 ? (
        <div className="py-20 text-center">
          <ShoppingBag className="mx-auto size-12 text-gold" strokeWidth={1} />
          <p className="mt-4 font-display text-3xl text-maroon">{t("empty")}</p>
          <p className="mt-2 text-ink-soft">{t("emptyText")}</p>
          <LinkButton href="/shop" className="mt-8">
            {t("continue")}
          </LinkButton>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 pb-16 lg:grid-cols-[1fr_380px] lg:pb-0">
          <div>
            <CartLines cart={cart} />
            <LinkButton href="/shop" variant="ghost" size="sm" className="mt-4 px-0">
              ← {t("continue")}
            </LinkButton>
          </div>
          <aside className="space-y-6 lg:sticky lg:top-36 lg:self-start">
            <div className="border border-gold/50 bg-ivory-dark p-6">
              <h2 className="tracking-royal mb-4 font-heading text-sm font-semibold text-maroon uppercase">{t("summary")}</h2>
              {cart.totals && <OrderSummary totals={cart.totals} />}
              <LinkButton href="/checkout" size="lg" className={`mt-6 w-full ${cart.canCheckout ? "" : "pointer-events-none opacity-50"}`} aria-disabled={!cart.canCheckout}>
                {t("checkout")}
              </LinkButton>
              <p className="mt-3 text-center text-xs text-ink-soft">{t("rateNote")}</p>
            </div>
            <div className="space-y-5 border border-line p-6">
              <CouponBox cart={cart} />
              <GiftCardBox cart={cart} />
              <GiftBox cart={cart} />
            </div>
          </aside>
        </div>
      )}

      {cart.lines.length > 0 && cart.totals && (
        <div className="fixed inset-x-0 bottom-14 z-30 border-t border-gold/45 bg-ivory/95 px-4 py-2.5 shadow-[var(--shadow-float)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div>
              <p className="text-xs text-ink-soft uppercase">{t("total")}</p>
              <p className="font-heading text-lg font-semibold text-kumkum tabular-nums">{formatINR(cart.totals.total)}</p>
            </div>
            <LinkButton
              href="/checkout"
              size="md"
              className={`shrink-0 px-4 sm:px-6 ${cart.canCheckout ? "" : "pointer-events-none opacity-50"}`}
              aria-disabled={!cart.canCheckout}
            >
              {t("checkout")}
            </LinkButton>
          </div>
        </div>
      )}
    </div>
  );
}
