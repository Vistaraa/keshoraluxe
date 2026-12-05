import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AlertTriangle, Download } from "lucide-react";
import { Badge, Card, PageTitle, Td, Th, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { formatINR, PURITY_LABEL, type PriceBreakup, type Purity } from "@/lib/pricing";
import { ORDER_FLOW, type AddressSnapshot } from "@/lib/shop/orders";
import { formatPhone } from "@/lib/shop/phone";
import { statusTone } from "../status";
import { NoteEditor, StatusButtons } from "./OrderActions";
import { FulfilmentPanel } from "./FulfilmentPanel";
import { shiprocketEnabled } from "@/lib/shop/shiprocket";

export const metadata: Metadata = { title: "Order" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders");
  const { id } = await params;
  const order = await db.order.findUnique({
    where: { id },
    include: {
      user: true,
      items: { orderBy: { id: "asc" } },
      payments: { orderBy: { createdAt: "asc" } },
      shipment: true,
      events: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!order) notFound();
  const addr = order.shippingAddress as unknown as AddressSnapshot;
  const captured = order.payments.find((p) => p.status === "CAPTURED");
  const refundable = ["RETURNED", "CANCELLED"].includes(order.status) && captured ? { amount: formatINR(Number(captured.amount)), online: captured.method === "RAZORPAY" } : null;
  // Steps handled by the fulfilment panel (they need extra details) are hidden from the plain status buttons.
  const nextSteps = ORDER_FLOW[order.status].filter((s) => {
    if (s === "SHIPPED") return false;
    if (order.status === "RETURN_REQUESTED") return false;
    if (s === "REFUNDED") return false;
    return true;
  });
  const snap = order.rateSnapshot as { rates?: Record<string, number>; gstRate?: number; roundOff?: number; at?: string };

  return (
    <>
      <PageTitle
        title={`Order ${order.number}`}
        subtitle={`Placed ${dt.format(order.createdAt)}${order.invoiceNo ? ` · Invoice ${order.invoiceNo}` : ""}`}
        actions={
          order.invoiceNo && (
            <a href={`/api/invoice/${order.number}`} target="_blank" className={btnCls("outline")}>
              <Download className="size-4" aria-hidden /> GST invoice
            </a>
          )
        }
      />
      {order.notes?.includes("⚠") && (
        <p role="alert" className="mb-6 flex items-start gap-2 rounded-md border border-kumkum/30 bg-kumkum/5 p-4 text-sm whitespace-pre-line text-kumkum">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{order.notes.replace(/⚠\s*/g, "")}</span>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <Card title="Items">
            <ul className="divide-y divide-line sm:hidden">
              {order.items.map((i) => {
                const b = i.breakup as { unit: PriceBreakup | null; purity?: Purity; netWeight?: number; huid?: string | null };
                return (
                  <li key={i.id} className="space-y-1 py-3 text-sm first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-maroon">{i.name}</span>
                      <span className="font-semibold text-kumkum tabular-nums">{formatINR(Number(i.lineTotal), true)}</span>
                    </div>
                    <p className="text-xs text-ink-soft">
                      {i.sku} · {b.purity && PURITY_LABEL[b.purity]} · {b.netWeight} g × {i.quantity}
                      {b.huid && ` · HUID ${b.huid}`}
                    </p>
                  </li>
                );
              })}
            </ul>
            <div className="-mx-5 hidden overflow-x-auto sm:-mx-6 sm:block">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-y border-line bg-ivory/60">
                  <tr>
                    <Th>Item</Th>
                    <Th className="text-right">Metal</Th>
                    <Th className="text-right">Making</Th>
                    <Th className="text-right">Stones</Th>
                    <Th className="text-right">Line total</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.items.map((i) => {
                    const b = i.breakup as { unit: PriceBreakup | null; purity?: Purity; netWeight?: number; huid?: string | null; couponDiscount?: number; makingDiscount?: number };
                    return (
                      <tr key={i.id}>
                        <Td>
                          <span className="font-semibold text-maroon">{i.name}</span>
                          <span className="block text-xs text-ink-soft">
                            {i.sku} · {b.purity && PURITY_LABEL[b.purity]} · {b.netWeight} g × {i.quantity}
                            {b.huid && ` · HUID ${b.huid}`}
                          </span>
                        </Td>
                        <Td className="text-right tabular-nums">{b.unit?.mode === "GOLD_RATE" ? formatINR(b.unit.metal) : "—"}</Td>
                        <Td className="text-right tabular-nums">{b.unit?.mode === "GOLD_RATE" ? formatINR(b.unit.making) : "—"}</Td>
                        <Td className="text-right tabular-nums">{b.unit?.stones ? formatINR(b.unit.stones) : "—"}</Td>
                        <Td className="text-right font-semibold tabular-nums">{formatINR(Number(i.lineTotal), true)}</Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <dl className="mt-4 ml-auto max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Items (pre-tax)</dt><dd>{formatINR(Number(order.subtotal), true)}</dd></div>
              {Number(order.discount) > 0 && <div className="flex justify-between"><dt className="text-ink-soft">Discount {order.couponCode && `(${order.couponCode})`}</dt><dd>− {formatINR(Number(order.discount), true)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-soft">GST</dt><dd>{formatINR(Number(order.gst), true)}</dd></div>
              {!!snap.roundOff && <div className="flex justify-between"><dt className="text-ink-soft">Round off</dt><dd>{formatINR(snap.roundOff, true)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-2 font-semibold text-maroon"><dt>Total</dt><dd>{formatINR(Number(order.total))}</dd></div>
            </dl>
            {snap.rates && (
              <p className="mt-4 text-xs text-ink-soft">
                Priced at: {Object.entries(snap.rates).map(([p, r]) => `${PURITY_LABEL[p as Purity]} ${formatINR(r)}/g`).join(" · ")}
              </p>
            )}
          </Card>

          <Card title="Payments">
            <ul className="divide-y divide-line text-sm">
              {order.payments.map((p) => (
                <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                  <span>
                    {p.method === "COD" ? "Cash on delivery" : "Online"} · {formatINR(Number(p.amount))}
                    {p.gatewayPaymentId && <span className="block text-xs text-ink-soft">{p.gatewayPaymentId}</span>}
                  </span>
                  <Badge tone={p.status === "CAPTURED" ? "green" : p.status === "FAILED" ? "red" : "neutral"}>{p.status.toLowerCase()}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Status">
            <p className="mb-4">
              <Badge tone={statusTone(order.status)}>{order.status.toLowerCase().replace("_", " ")}</Badge>
            </p>
            <StatusButtons orderId={order.id} next={nextSteps} />
          </Card>
          <Card title="Shipping, returns & refunds">
            <FulfilmentPanel
              orderId={order.id}
              status={order.status}
              shipment={order.shipment && { courier: order.shipment.courier, awb: order.shipment.awb, trackingUrl: order.shipment.trackingUrl, labelUrl: order.shipment.labelUrl, status: order.shipment.status }}
              shiprocket={shiprocketEnabled()}
              returnReason={order.returnReason}
              refundable={refundable}
            />
          </Card>
          <Card title="Customer">
            <p className="text-sm leading-relaxed">
              <strong className="text-maroon">{addr.name}</strong>
              <br />
              {formatPhone(addr.phone)}
              <br />
              {addr.line1}
              {addr.line2 && `, ${addr.line2}`}
              <br />
              {addr.city}, {addr.state} – {addr.pincode}
            </p>
            {order.billingGstin && <p className="mt-2 text-sm">GSTIN {order.billingGstin}</p>}
            {order.user && <p className="mt-2 text-xs text-ink-soft">Account: {order.user.phone} {order.user.email && `· ${order.user.email}`}</p>}
            {order.giftWrap && <p className="mt-3 text-sm">🎁 Gift wrap{order.giftNote && `: “${order.giftNote}”`}</p>}
          </Card>
          <Card title="Notes">
            <NoteEditor orderId={order.id} initial={order.notes ?? ""} />
          </Card>
          <Card title="Timeline">
            <ul className="space-y-3 text-sm">
              {order.events.map((e) => (
                <li key={e.id} className="border-l-2 border-gold/50 pl-3">
                  <span className="font-semibold text-maroon">{e.status ? e.status.toLowerCase().replace("_", " ") : "note"}</span>
                  <span className="ml-2 text-xs text-ink-soft">
                    {dt.format(e.createdAt)} · {e.actor}
                  </span>
                  {e.message && <span className="block text-ink-soft">{e.message}</span>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
