import { useTranslations } from "next-intl";
import type { CartTotals } from "@/lib/shop/cart-pricing";
import { formatINR } from "@/lib/pricing";

/** Price summary used by the cart, checkout and order pages. */
export function OrderSummary({ totals }: { totals: CartTotals }) {
  const t = useTranslations("Cart");
  const row = (label: string, value: string, tone?: "green") => (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="text-ink-soft">{label}</dt>
      <dd className={tone === "green" ? "text-emerald tabular-nums" : "tabular-nums"}>{value}</dd>
    </div>
  );
  return (
    <dl>
      {row(t("items"), formatINR(totals.itemsSubtotal, true))}
      {totals.makingDiscount > 0 && row(t("makingDiscount"), `− ${formatINR(totals.makingDiscount, true)}`, "green")}
      {totals.couponDiscount > 0 && row(t("couponDiscount", { code: totals.coupon?.code ?? "" }), `− ${formatINR(totals.couponDiscount, true)}`, "green")}
      {row(t("gst", { rate: totals.gstRate * 100 }), formatINR(totals.gst, true))}
      {totals.roundOff !== 0 && row(t("roundOff"), `${totals.roundOff > 0 ? "+" : "−"} ${formatINR(Math.abs(totals.roundOff), true)}`)}
      {row(t("shipping"), t("free"), "green")}
      {totals.giftCard && totals.giftCard.applied > 0 && row(t("giftCardApplied", { code: totals.giftCard.code, amount: formatINR(totals.giftCard.applied) }), `− ${formatINR(totals.giftCard.applied, true)}`, "green")}
      <div className="mt-3 flex items-baseline justify-between border-t border-gold/50 pt-4">
        <dt className="font-heading text-sm font-semibold tracking-[0.15em] text-maroon uppercase">{t("total")}</dt>
        <dd className="font-heading text-2xl font-semibold text-kumkum tabular-nums">{formatINR(totals.total)}</dd>
      </div>
    </dl>
  );
}
