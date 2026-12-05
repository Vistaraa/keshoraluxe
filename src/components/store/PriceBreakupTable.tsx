import { useTranslations } from "next-intl";
import { formatINR, PURITY_LABEL, type PriceBreakup } from "@/lib/pricing";
import { cn } from "@/lib/cn";

/** Line-by-line price breakup: metal, making, stones, other, GST, total. */
export function PriceBreakupTable({ breakup, className }: { breakup: PriceBreakup; className?: string }) {
  const t = useTranslations("Product");

  const rows: [string, number][] =
    breakup.mode === "FIXED"
      ? [
          [t("subtotal"), breakup.subtotal],
          [t("gst", { rate: breakup.gstRate * 100 }), breakup.gst],
        ]
      : ([
          [`${t("metalValue")} · ${breakup.netWeight} g × ${formatINR(breakup.ratePerGram)}`, breakup.metal],
          [t("making"), breakup.making],
          [t("makingDiscount"), -breakup.makingDiscount],
          [t("stones"), breakup.stones],
          [t("other"), breakup.other],
          [t("discount"), -breakup.discount],
          [t("subtotal"), breakup.subtotal],
          [t("gst", { rate: breakup.gstRate * 100 }), breakup.gst],
        ] as [string, number][]).filter(([, v], i) => v !== 0 || i === 0);

  return (
    <div className={className}>
      <table className="w-full text-sm">
        <tbody className="divide-y divide-gold/20">
          {rows.map(([label, value]) => (
            <tr key={label}>
              <td className="py-2.5 pr-4 text-ink-soft">{label}</td>
              <td className={cn("py-2.5 text-right font-medium text-maroon tabular-nums", value < 0 && "text-emerald")}>
                {value < 0 ? `− ${formatINR(-value, true)}` : formatINR(value, true)}
              </td>
            </tr>
          ))}
          <tr className="border-t-2 border-gold/55">
            <td className="pt-3.5 pb-1 font-heading text-xs font-semibold tracking-[0.14em] text-maroon uppercase">{t("total")}</td>
            <td className="pt-3.5 pb-1 text-right font-heading text-xl font-semibold text-kumkum tabular-nums">
              {formatINR(breakup.total)}
            </td>
          </tr>
        </tbody>
      </table>
      {breakup.mode === "GOLD_RATE" && (
        <p className="mt-3 border-l-2 border-gold/65 bg-sandal/40 px-3 py-2 text-xs leading-relaxed text-ink-soft">
          {t("rateNote", { purity: PURITY_LABEL[breakup.purity], rate: formatINR(breakup.ratePerGram) })}
        </p>
      )}
    </div>
  );
}
