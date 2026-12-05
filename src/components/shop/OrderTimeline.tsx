import { useFormatter, useTranslations } from "next-intl";
import { Check, ExternalLink, Package, Truck } from "lucide-react";
import type { TrackingView } from "@/lib/shop/tracking";
import { cn } from "@/lib/cn";
import { FOCUS_RING } from "@/lib/design-tokens";

const HAPPY_PATH = ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"] as const;

/** Progress steps + dated history for an order. Works in server and client components. */
export function OrderTimeline({ view }: { view: TrackingView }) {
  const t = useTranslations("Order");
  const tl = useTranslations("Timeline");
  const format = useFormatter();

  const reached = (step: (typeof HAPPY_PATH)[number]) => {
    if (step === "PLACED") return true;
    const order = ["PENDING", "PAID", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"];
    const at = order.indexOf(view.status);
    const need = { CONFIRMED: order.indexOf("PAID"), PACKED: order.indexOf("PACKED"), SHIPPED: order.indexOf("SHIPPED"), DELIVERED: order.indexOf("DELIVERED") }[step];
    return at >= need;
  };
  const off = view.status === "CANCELLED" || view.status === "PENDING";
  const label = (s: (typeof HAPPY_PATH)[number]) =>
    s === "PLACED" ? format.dateTime(new Date(view.createdAt), { dateStyle: "medium" }) : t(`status_${s === "CONFIRMED" ? "CONFIRMED" : s}`).split(" — ")[0];

  return (
    <div>
      {!off && (
        <ol className="flex flex-col gap-4 sm:grid sm:grid-cols-5 sm:gap-1">
          {HAPPY_PATH.map((s, i) => {
            const done = reached(s);
            return (
              <li key={s} className="relative flex items-center gap-3 text-left sm:flex-col sm:gap-0 sm:text-center">
                {i > 0 && (
                  <>
                    <span className={cn("absolute bottom-full left-4 h-4 w-0.5 -translate-x-1/2 sm:hidden", done ? "bg-gold" : "bg-line")} aria-hidden />
                    <span className={cn("absolute top-4 right-1/2 hidden h-0.5 w-full -translate-y-1/2 sm:block", done ? "bg-gold" : "bg-line")} aria-hidden />
                  </>
                )}
                <span className={cn("relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2", done ? "border-gold bg-maroon text-gold-200" : "border-line bg-ivory text-ink-soft")}>
                  {s === "SHIPPED" ? <Truck className="size-4" aria-hidden /> : s === "PACKED" ? <Package className="size-4" aria-hidden /> : done ? <Check className="size-4" aria-hidden /> : <span className="size-1.5 rounded-full bg-current" />}
                </span>
                <span className={cn("text-xs leading-tight sm:mt-2", done ? "font-semibold text-maroon" : "text-ink-soft")}>{label(s)}</span>
              </li>
            );
          })}
        </ol>
      )}

      {view.shipment?.awb && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border border-gold/50 bg-sandal/40 px-4 py-3 text-sm">
          <span>{tl("shippedVia", { courier: view.shipment.courier ?? "—", awb: view.shipment.awb })}</span>
          {view.shipment.trackingUrl && (
            <a href={view.shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className={cn("inline-flex min-h-10 items-center gap-1.5 font-semibold text-maroon hover:text-kumkum", FOCUS_RING)}>
              {tl("track")} <ExternalLink className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
      )}

      {view.events.length > 0 && (
        <ul className="mt-6 space-y-3 border-l-2 border-gold/40 pl-5 text-sm">
          {[...view.events].reverse().map((e, i) => (
            <li key={i} className="relative">
              <span className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-gold bg-ivory" aria-hidden />
              <span className="font-semibold text-maroon">{e.status ? t(`status_${e.status}`) : ""}</span>
              <span className="ml-2 text-xs text-ink-soft">{format.dateTime(new Date(e.at), { dateStyle: "medium", timeStyle: "short" })}</span>
              {e.message && <span className="block text-ink-soft">{e.message}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
