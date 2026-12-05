import "server-only";
import type { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { localeUrl, notifyCustomer, notifyStaff, type CustomerContact } from "@/lib/notify";
import { formatINR } from "@/lib/pricing";
import { getStoreSettings } from "@/lib/settings";
import { cancelOrder, ORDER_FLOW, type AddressSnapshot } from "./orders";
import { paymentMode, refundPayment } from "./razorpay";
import { createShipment, shiprocketEnabled } from "./shiprocket";

export class FulfilmentError extends Error {}

export async function addEvent(orderId: string, status: OrderStatus | null, message: string | null, actor: string) {
  await db.orderEvent.create({ data: { orderId, status, message, actor } });
}

async function loadOrder(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { user: true, shipment: true, items: true, payments: true } });
  if (!order) throw new FulfilmentError("Order not found");
  return order;
}

type LoadedOrder = Awaited<ReturnType<typeof loadOrder>>;

function contact(order: LoadedOrder): CustomerContact {
  const addr = order.shippingAddress as unknown as AddressSnapshot;
  return { name: addr.name?.split(" ")[0], phone: addr.phone, email: order.user?.email, locale: order.user?.locale };
}

const orderUrl = (o: LoadedOrder) => localeUrl(o.user?.locale ?? "en", `/account/orders/${o.number}`);

/** Customer confirmation + staff alert, after a COD order is placed or an online payment succeeds. */
export async function notifyOrderPlaced(number: string) {
  const order = await db.order.findUnique({ where: { number }, include: { user: true, shipment: true, items: true, payments: true } });
  if (!order) return;
  await Promise.all([
    notifyCustomer("orderConfirmed", contact(order), { number: order.number, total: formatINR(Number(order.total)), url: orderUrl(order) }, order.id),
    notifyStaff(
      `New order ${order.number} · ${formatINR(Number(order.total))}`,
      [`${order.items.length} item(s) · ${order.paymentMethod === "COD" ? "Cash on delivery" : "Paid online"}`, ...order.items.map((i) => `${i.name} (${i.sku}) × ${i.quantity}`)],
      `/admin/orders/${order.id}`,
      order.id,
    ),
  ]);
}

/**
 * The single way an order changes status. Validates the step, applies side effects,
 * writes the timeline and messages the customer.
 */
export async function changeStatus(orderId: string, to: OrderStatus, actor: string, note?: string) {
  const order = await loadOrder(orderId);
  if (order.status === to) return order;
  if (!ORDER_FLOW[order.status].includes(to)) throw new FulfilmentError(`Can't move an order from ${order.status} to ${to}.`);
  const fromReturn = order.status === "RETURN_REQUESTED";

  if (to === "CANCELLED") {
    await cancelOrder(orderId);
  } else {
    await db.order.update({ where: { id: orderId }, data: { status: to } });
  }
  if (to === "SHIPPED" && order.shipment && !order.shipment.shippedAt) {
    await db.shipment.update({ where: { orderId }, data: { shippedAt: new Date(), status: "Shipped" } });
  }
  if (to === "DELIVERED" && !fromReturn) {
    await db.shipment.upsert({ where: { orderId }, update: { deliveredAt: new Date(), status: "Delivered" }, create: { orderId, deliveredAt: new Date(), status: "Delivered" } });
    if (order.paymentMethod === "COD") {
      await db.payment.updateMany({ where: { orderId, method: "COD", status: "CREATED" }, data: { status: "CAPTURED" } });
      await db.order.update({ where: { id: orderId }, data: { paidAt: new Date() } });
    }
  }
  if (to === "RETURNED") {
    // The piece is back in the store: put it on the shelf again.
    for (const it of order.items) await db.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } });
  }
  await addEvent(orderId, to, note ?? null, actor);

  const c = contact(order);
  const base = { number: order.number, url: orderUrl(order) };
  if (to === "SHIPPED") {
    const s = await db.shipment.findUnique({ where: { orderId } });
    await notifyCustomer("orderShipped", c, { ...base, courier: s?.courier ?? "-", awb: s?.awb ?? "-", trackingUrl: s?.trackingUrl ?? base.url }, orderId);
  } else if (to === "DELIVERED" && !fromReturn) {
    await notifyCustomer("orderDelivered", c, base, orderId);
  } else if (to === "DELIVERED" && fromReturn) {
    await notifyCustomer("returnRejected", c, { ...base, statusText: note ?? "" }, orderId);
  } else if (to === "CANCELLED") {
    await notifyCustomer("orderCancelled", c, base, orderId);
  } else if (to === "RETURNED") {
    await notifyCustomer("returnApproved", c, { ...base, statusText: "" }, orderId);
  }
  return loadOrder(orderId);
}

/** Records courier + AWB entered by staff and marks the order shipped. */
export async function shipManually(orderId: string, input: { courier: string; awb: string; trackingUrl?: string | null }, actor: string) {
  await db.shipment.upsert({
    where: { orderId },
    update: { courier: input.courier, awb: input.awb, trackingUrl: input.trackingUrl || null, status: "Shipped", shippedAt: new Date() },
    create: { orderId, courier: input.courier, awb: input.awb, trackingUrl: input.trackingUrl || null, status: "Shipped", shippedAt: new Date() },
  });
  const order = await loadOrder(orderId);
  if (order.status === "PAID" || order.status === "CONFIRMED") await changeStatus(orderId, "PACKED", actor);
  return changeStatus(orderId, "SHIPPED", actor, `${input.courier} · AWB ${input.awb}`);
}

/** Books the parcel with Shiprocket (AWB + pickup); the order moves to Packed. */
export async function bookShiprocket(orderId: string, parcel: { weightKg: number; length: number; breadth: number; height: number }, actor: string) {
  if (!shiprocketEnabled()) throw new FulfilmentError("Shiprocket is not connected. Add SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.");
  const order = await loadOrder(orderId);
  if (order.shipment?.awb) throw new FulfilmentError("This order already has a shipment.");
  if (!["PAID", "CONFIRMED", "PACKED"].includes(order.status)) throw new FulfilmentError("Only paid or confirmed orders can be shipped.");
  const res = await createShipment({
    orderNumber: order.number,
    orderDate: order.createdAt,
    address: order.shippingAddress as unknown as AddressSnapshot,
    email: order.user?.email,
    items: order.items.map((i) => ({ name: i.name, sku: i.sku, units: i.quantity, price: Number(i.unitPrice) })),
    cod: order.paymentMethod === "COD",
    total: Number(order.total),
    weightKg: parcel.weightKg,
    dims: { length: parcel.length, breadth: parcel.breadth, height: parcel.height },
  });
  await db.shipment.upsert({ where: { orderId }, update: { ...res, status: "Pickup requested" }, create: { orderId, ...res, status: "Pickup requested" } });
  if (order.status !== "PACKED") await changeStatus(orderId, "PACKED", actor, `Shiprocket ${res.courier} · AWB ${res.awb}`);
  else await addEvent(orderId, null, `Shiprocket ${res.courier} · AWB ${res.awb}`, actor);
  return res;
}

// ─── Returns ───────────────────────────────────────────────────────────

export async function deliveredAt(orderId: string) {
  const [shipment, event] = await Promise.all([
    db.shipment.findUnique({ where: { orderId }, select: { deliveredAt: true } }),
    db.orderEvent.findFirst({ where: { orderId, status: "DELIVERED" }, orderBy: { createdAt: "asc" } }),
  ]);
  return shipment?.deliveredAt ?? event?.createdAt ?? null;
}

/** Last date a return can be requested, or null if returns are off / not delivered yet. */
export async function returnDeadline(orderId: string, status: OrderStatus) {
  if (status !== "DELIVERED") return null;
  const store = await getStoreSettings();
  if (!store.returnDays) return null;
  const at = await deliveredAt(orderId);
  return at ? new Date(at.getTime() + store.returnDays * 24 * 60 * 60 * 1000) : null;
}

export async function requestReturn(orderId: string, reason: string, actor: string) {
  const order = await loadOrder(orderId);
  const deadline = await returnDeadline(orderId, order.status);
  if (!deadline || deadline < new Date()) throw new FulfilmentError("closed");
  await db.order.update({ where: { id: orderId }, data: { status: "RETURN_REQUESTED", returnReason: reason.slice(0, 500), returnRequestedAt: new Date() } });
  await addEvent(orderId, "RETURN_REQUESTED", reason.slice(0, 500), actor);
  await Promise.all([
    notifyCustomer("returnRequested", contact(order), { number: order.number, url: orderUrl(order), statusText: "" }, orderId),
    notifyStaff(`Return requested for ${order.number}`, [`Reason: ${reason.slice(0, 300)}`], `/admin/orders/${orderId}`, orderId),
  ]);
}

/** Refunds a returned (or cancelled) order: via Razorpay when it was paid online, otherwise records a manual refund. */
export async function refundOrder(orderId: string, actor: string, manualNote?: string) {
  const order = await loadOrder(orderId);
  if (!["RETURNED", "CANCELLED"].includes(order.status)) throw new FulfilmentError("Only returned or cancelled orders can be refunded.");
  const paid = order.payments.find((p) => p.status === "CAPTURED");
  if (!paid) throw new FulfilmentError("No captured payment on this order.");

  let refundId = manualNote ? `manual: ${manualNote.slice(0, 80)}` : "manual";
  if (paid.method === "RAZORPAY" && paid.gatewayPaymentId && !manualNote) {
    if (paymentMode() === "razorpay") refundId = await refundPayment(paid.gatewayPaymentId, Number(paid.amount));
    else if (paymentMode() === "test") refundId = `test_refund_${Date.now()}`;
  }
  await db.payment.update({ where: { id: paid.id }, data: { status: "REFUNDED", refundId, refundedAt: new Date() } });
  if (order.status === "RETURNED") await db.order.update({ where: { id: orderId }, data: { status: "REFUNDED" } });
  await addEvent(orderId, order.status === "RETURNED" ? "REFUNDED" : null, `Refund ${formatINR(Number(paid.amount))} · ${refundId}`, actor);
  await notifyCustomer("refunded", contact(order), { number: order.number, url: orderUrl(order), statusText: formatINR(Number(paid.amount)) }, orderId);
  return refundId;
}
