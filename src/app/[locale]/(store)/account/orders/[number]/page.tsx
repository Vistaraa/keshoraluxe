import type { Metadata } from "next";
import { IntlScope } from "@/components/IntlScope";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2, Download, Gift, Info } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { OrnamentDivider } from "@/components/royal";
import { buttonClass } from "@/components/ui/Button";
import { db } from "@/lib/db";
import { formatINR, PURITY_LABEL, type Purity } from "@/lib/pricing";
import { requireCustomer } from "@/lib/shop/customer";
import type { AddressSnapshot } from "@/lib/shop/orders";
import { OrderTimeline } from "@/components/shop/OrderTimeline";
import { returnDeadline } from "@/lib/shop/fulfilment";
import { toTrackingView } from "@/lib/shop/tracking";
import { RetryPayment } from "./RetryPayment";
import { ReturnForm } from "./ReturnForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; number: string }>; searchParams: Promise<{ placed?: string; cancelled?: string }> };

export const metadata: Metadata = { robots: { index: false } };

export default async function OrderPage({ params, searchParams }: Props) {
  const { locale, number } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const customer = await requireCustomer(locale, `/account/orders/${number}`);
  const order = await db.order.findFirst({
    where: { number, userId: customer.id },
    include: {
      items: { include: { product: { select: { slug: true, images: { take: 1, orderBy: { sortOrder: "asc" } } } } } },
      events: { orderBy: { createdAt: "asc" } },
      shipment: true,
    },
  });
  if (!order) notFound();
  const [t, tc, tCheckout, tAccount, tl, format, view, deadline] = await Promise.all([
    getTranslations("Order"),
    getTranslations("Cart"),
    getTranslations("Checkout"),
    getTranslations("Account"),
    getTranslations("Timeline"),
    getFormatter(),
    toTrackingView(order),
    returnDeadline(order.id, order.status),
  ]);
  const addr = order.shippingAddress as unknown as AddressSnapshot;
  const snapshot = order.rateSnapshot as { gstRate?: number; roundOff?: number };
  const done = order.status !== "PENDING" && order.status !== "CANCELLED";

  return (
    <IntlScope namespaces={["Order", "Checkout", "Timeline"]}>
    <div className="container-royal py-10 sm:py-14">
      {sp.placed && done && (
        <div className="mb-8 flex gap-4 border border-emerald/40 bg-emerald/5 p-5">
          <CheckCircle2 className="size-8 shrink-0 text-emerald" strokeWidth={1.5} />
          <div>
            <p className="font-display text-2xl font-semibold text-maroon">{t("thanks")}</p>
            <p className="mt-1 text-sm text-ink-soft">{t("thanksText", { number: order.number })}</p>
          </div>
        </div>
      )}
      {order.status === "PENDING" && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-gold bg-gold-50 p-5">
          <p className="flex gap-3 text-sm text-gold-800">
            <Info className="size-5 shrink-0" />
            {sp.cancelled ? tCheckout("paymentCancelled") : t("pendingText")}
          </p>
          <RetryPayment number={order.number} phone={customer.phone ?? ""} />
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/account" className="text-sm text-ink-soft hover:text-kumkum">
            ← {tAccount("title")}
          </Link>
          <h1 className="tracking-royal mt-2 font-heading text-2xl font-semibold text-maroon uppercase sm:text-3xl">{t("title", { number: order.number })}</h1>
          <p className="mt-1 text-sm text-ink-soft">{format.dateTime(order.createdAt, { dateStyle: "long", timeStyle: "short" })}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-ink-soft uppercase">{t("status")}</p>
          <p className="font-heading font-semibold text-maroon">{t(`status_${order.status}`)}</p>
        </div>
      </div>
      <OrnamentDivider className="mt-4 justify-start" />

      {order.status !== "PENDING" && (
        <section className="mt-8 border border-line bg-ivory-dark p-5 sm:p-6">
          <h2 className="tracking-royal mb-5 font-heading text-sm font-semibold text-maroon uppercase">{tl("title")}</h2>
          <OrderTimeline view={view} />
        </section>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="tracking-royal mb-4 font-heading text-sm font-semibold text-maroon uppercase">{t("items")}</h2>
          <ul className="divide-y divide-line border-y border-line">
            {order.items.map((i) => {
              const b = i.breakup as { purity?: Purity; netWeight?: number };
              const img = i.product.images[0]?.url;
              return (
                <li key={i.id} className="flex gap-4 py-4">
                  <span className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden border border-line bg-sandal">
                    {img && <Image src={img} alt="" fill sizes="64px" unoptimized={img.endsWith(".svg")} className="object-cover" />}
                  </span>
                  <div className="flex-1">
                    <Link href={`/product/${i.product.slug}`} className="font-display text-lg font-semibold text-maroon hover:text-kumkum">
                      {i.name}
                    </Link>
                    <p className="text-xs text-ink-soft">
                      {b.purity && PURITY_LABEL[b.purity]} · {b.netWeight?.toFixed(2)} g · {i.sku} · × {i.quantity}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatINR(Number(i.lineTotal), true)}</p>
                </li>
              );
            })}
          </ul>
          {order.giftWrap && (
            <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft">
              <Gift className="size-4 text-gold-text" aria-hidden /> {t("gift")}
              {order.giftNote && <span className="italic">“{order.giftNote}”</span>}
            </p>
          )}
          {deadline && deadline > new Date() && (
            <div className="mt-6">
              <ReturnForm number={order.number} deadline={format.dateTime(deadline, { dateStyle: "long" })} />
            </div>
          )}
          {order.returnReason && <p className="mt-4 text-sm text-ink-soft">{tl("returnReasonGiven", { reason: order.returnReason })}</p>}
          <p className="mt-6 text-sm text-ink-soft">{t("help")}</p>
        </section>

        <aside className="space-y-6">
          <div className="border border-gold/50 bg-ivory-dark p-6">
            <dl className="space-y-1.5 text-sm">
              <Row label={tc("items")} value={formatINR(Number(order.subtotal), true)} />
              {Number(order.discount) > 0 && <Row label={order.couponCode ? tc("couponDiscount", { code: order.couponCode }) : tc("makingDiscount")} value={`− ${formatINR(Number(order.discount), true)}`} />}
              <Row label={tc("gst", { rate: (snapshot.gstRate ?? 0.03) * 100 })} value={formatINR(Number(order.gst), true)} />
              {!!snapshot.roundOff && <Row label={tc("roundOff")} value={formatINR(snapshot.roundOff, true)} />}
              <Row label={tc("shipping")} value={tc("free")} />
              <div className="flex justify-between border-t border-gold/50 pt-3">
                <dt className="font-heading font-semibold tracking-wider text-maroon uppercase">{tc("total")}</dt>
                <dd className="font-heading text-xl font-semibold text-kumkum">{formatINR(Number(order.total))}</dd>
              </div>
            </dl>
            {order.invoiceNo && (
              <a
                href={`/api/invoice/${order.number}`}
                className={buttonClass("outline", "md", "mt-5 w-full")}
              >
                <Download className="size-4" aria-hidden /> {t("invoice")}
              </a>
            )}
          </div>
          <div className="text-sm leading-relaxed">
            <p className="tracking-royal mb-2 font-heading text-xs font-semibold text-maroon uppercase">{t("deliverTo")}</p>
            <p>
              <strong>{addr.name}</strong> · {addr.phone}
              <br />
              {addr.line1}
              {addr.line2 && `, ${addr.line2}`}
              <br />
              {addr.city}, {addr.state} – {addr.pincode}
            </p>
            {order.billingGstin && <p className="mt-1 text-ink-soft">GSTIN {order.billingGstin}</p>}
          </div>
          <div className="text-sm">
            <p className="tracking-royal mb-1 font-heading text-xs font-semibold text-maroon uppercase">{t("paymentMethod")}</p>
            <p>{t(`method_${order.paymentMethod}`)}</p>
          </div>
        </aside>
      </div>
    </div>
    </IntlScope>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
