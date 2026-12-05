import "server-only";
import { randomBytes } from "node:crypto";
import { Prisma, type OrderStatus, type PaymentMethod } from "@prisma/client";
import { getGstRate, getRates } from "@/lib/catalog";
import { db } from "@/lib/db";
import { getStoreSettings } from "@/lib/settings";
import { findCart, priceCartRecord } from "./cart";
import { createRazorpayOrder, paymentMode } from "./razorpay";

type Tx = Prisma.TransactionClient;

/** Statuses in which the order's stock has been taken off the shelf. */
const STOCK_TAKEN: OrderStatus[] = ["PAID", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "RETURN_REQUESTED"];

export interface AddressSnapshot {
  name: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `KL${ymd}${randomBytes(3).toString("hex").toUpperCase()}`;
}

/** Indian financial year label for a date, e.g. 7 Oct 2026 → "26-27". */
export function financialYear(d: Date) {
  const ist = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
  const y = ist.getUTCMonth() >= 3 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1;
  return `${String(y).slice(2)}-${String(y + 1).slice(2)}`;
}

/** Sequential, gap-free invoice number per financial year: KL/26-27/00001. */
async function assignInvoice(tx: Tx, orderId: string) {
  const now = new Date();
  const fy = financialYear(now);
  const counter = await tx.counter.upsert({ where: { key: `invoice:${fy}` }, update: { value: { increment: 1 } }, create: { key: `invoice:${fy}`, value: 1 } });
  await tx.order.update({ where: { id: orderId }, data: { invoiceNo: `KL/${fy}/${String(counter.value).padStart(5, "0")}`, invoiceDate: now } });
}

class StockError extends Error {}

async function takeStock(tx: Tx, items: { productId: string; quantity: number }[], strict: boolean) {
  const short: string[] = [];
  for (const it of items) {
    const res = await tx.product.updateMany({ where: { id: it.productId, stock: { gte: it.quantity } }, data: { stock: { decrement: it.quantity } } });
    if (res.count === 0) {
      if (strict) throw new StockError(it.productId);
      short.push(it.productId);
      await tx.product.update({ where: { id: it.productId }, data: { stock: 0 } });
    }
  }
  return short;
}

export type PlaceOrderResult =
  | { ok: true; number: string; next: { kind: "done" } | { kind: "razorpay"; razorpayOrderId: string; amount: number; keyId: string } | { kind: "test" } }
  | { ok: false; error: "emptyCart" | "cartChanged" | "outOfStock" | "codUnavailable" | "paymentUnavailable" | "paymentFailed" };

export async function placeOrder(input: {
  userId: string;
  address: AddressSnapshot;
  gstin?: string | null;
  method: PaymentMethod;
  expectedTotal: number;
}): Promise<PlaceOrderResult> {
  const cart = await findCart();
  if (!cart || cart.items.length === 0) return { ok: false, error: "emptyCart" };
  const { totals, problems } = await priceCartRecord(cart);
  if (Object.values(problems).some(Boolean)) return { ok: false, error: "outOfStock" };
  // Rates may have changed since the customer opened checkout — ask them to review.
  if (totals.total !== input.expectedTotal) return { ok: false, error: "cartChanged" };

  const store = await getStoreSettings();
  if (input.method === "COD" && (!store.codEnabled || totals.total > store.codLimit)) return { ok: false, error: "codUnavailable" };
  const mode = paymentMode();
  if (input.method === "RAZORPAY" && mode === "off") return { ok: false, error: "paymentUnavailable" };

  const [rates, gstRate] = await Promise.all([getRates(), getGstRate()]);
  const number = orderNumber();
  const coupon = totals.coupon?.applied ? cart.coupon : null;
  const lineItems = cart.items.map((i) => {
    const priced = totals.lines.find((l) => l.key === i.id)!;
    const name = i.product.translations.find((t) => t.locale === "en")?.name ?? i.product.sku;
    return { item: i, priced, name };
  });

  try {
    const order = await db.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          number,
          userId: input.userId,
          status: input.method === "COD" ? "CONFIRMED" : "PENDING",
          paymentMethod: input.method,
          shippingAddress: input.address as unknown as Prisma.InputJsonValue,
          placeOfSupply: input.address.state,
          billingGstin: input.gstin || null,
          subtotal: totals.itemsSubtotal,
          discount: Math.round((totals.makingDiscount + totals.couponDiscount) * 100) / 100,
          gst: totals.gst,
          shippingFee: 0,
          total: totals.total,
          couponCode: coupon?.code ?? null,
          giftCardCode: totals.giftCard?.code ?? null,
          giftCardAmount: totals.giftCard?.applied ?? 0,
          giftWrap: cart.giftWrap,
          giftNote: cart.giftNote,
          rateSnapshot: { rates, gstRate, at: new Date().toISOString(), roundOff: totals.roundOff } as Prisma.InputJsonValue,
          items: {
            create: lineItems.map(({ item, priced, name }) => ({
              productId: item.productId,
              variantId: item.variantId,
              specLabel: item.specLabel,
              engraving: item.engraving,
              sku: item.product.sku,
              name: [name, item.specLabel].filter(Boolean).join(" · "),
              quantity: priced.quantity,
              breakup: {
                unit: priced.unit,
                subtotal: priced.subtotal,
                makingDiscount: priced.makingDiscount,
                couponDiscount: priced.couponDiscount,
                taxable: priced.taxable,
                gst: priced.gst,
                purity: item.product.purity,
                netWeight: item.variant?.netWeight != null ? Number(item.variant.netWeight) : Number(item.product.netWeight),
                grossWeight: item.variant?.grossWeight != null ? Number(item.variant.grossWeight) : Number(item.product.grossWeight),
                huid: item.product.huid,
                specLabel: item.specLabel,
                engraving: item.engraving,
              } as unknown as Prisma.InputJsonValue,
              unitPrice: Math.round((priced.total / priced.quantity) * 100) / 100,
              lineTotal: priced.total,
            })),
          },
          payments: { create: { method: input.method, amount: totals.total, status: "CREATED" } },
        },
      });

      await tx.orderEvent.create({ data: { orderId: order.id, status: order.status, message: input.method === "COD" ? "Order placed — cash on delivery" : "Order placed — awaiting payment", actor: "customer" } });
      if (input.method === "COD" || totals.total === 0) {
        await takeStock(tx, lineItems.map(({ item, priced }) => ({ productId: item.productId, quantity: priced.quantity })), true);
        if (coupon) await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
        if (totals.giftCard?.applied) {
          await tx.giftCard.updateMany({
            where: { code: totals.giftCard.code, balance: { gte: totals.giftCard.applied } },
            data: { balance: { decrement: totals.giftCard.applied } },
          });
        }
        if (totals.total === 0) {
          await tx.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: new Date() } });
        }
        await assignInvoice(tx, order.id);
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        await tx.cart.update({ where: { id: cart.id }, data: { couponId: null, giftCardCode: null, giftWrap: false, giftNote: null } });
      }
      return order;
    });

    if (input.method === "COD" || totals.total === 0) return { ok: true, number, next: { kind: "done" } };
    return startOnlinePayment(order.id);
  } catch (e) {
    if (e instanceof StockError) return { ok: false, error: "outOfStock" };
    throw e;
  }
}

/** Creates (or re-creates, for a retry) the gateway order for a pending online order. */
export async function startOnlinePayment(orderId: string): Promise<PlaceOrderResult> {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { payments: { orderBy: { createdAt: "desc" }, take: 1 } } });
  if (order.status !== "PENDING") return { ok: true, number: order.number, next: { kind: "done" } };
  // A retry gets its own payment record, so a late callback for an earlier attempt can still be matched.
  let payment = order.payments[0];
  if (!payment || payment.gatewayOrderId) {
    payment = await db.payment.create({ data: { orderId: order.id, method: "RAZORPAY", amount: order.total, status: "CREATED" } });
  }
  const mode = paymentMode();

  if (mode === "test") {
    await db.payment.update({ where: { id: payment.id }, data: { gatewayOrderId: `test_${order.number}_${Date.now()}` } });
    return { ok: true, number: order.number, next: { kind: "test" } };
  }
  if (mode !== "razorpay") return { ok: false, error: "paymentUnavailable" };
  try {
    const rzpId = await createRazorpayOrder(Number(order.total), order.number, { order: order.number });
    await db.payment.update({ where: { id: payment.id }, data: { gatewayOrderId: rzpId } });
    return { ok: true, number: order.number, next: { kind: "razorpay", razorpayOrderId: rzpId, amount: Math.round(Number(order.total) * 100), keyId: process.env.RAZORPAY_KEY_ID! } };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "paymentFailed" };
  }
}

/**
 * Marks an online order paid. Idempotent: the browser callback and the webhook
 * can both arrive, in any order, and the order is only processed once.
 */
export async function markPaid(gatewayOrderId: string, gatewayPaymentId: string, raw?: unknown) {
  return db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { gatewayOrderId }, include: { order: { include: { items: true } } } });
    if (!payment) return { ok: false as const, error: "notFound" };
    const claimed = await tx.order.updateMany({ where: { id: payment.orderId, status: "PENDING" }, data: { status: "PAID", paidAt: new Date() } });
    if (claimed.count === 0) {
      // Already paid through another attempt: record this money so staff can refund it.
      if (payment.status === "CREATED") {
        await tx.payment.update({ where: { id: payment.id }, data: { status: "CAPTURED", gatewayPaymentId, raw: (raw ?? undefined) as Prisma.InputJsonValue | undefined } });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { notes: [payment.order.notes, `⚠ Second payment ${gatewayPaymentId} received for this order — refund it from the Razorpay dashboard.`].filter(Boolean).join("\n") },
        });
      }
      return { ok: true as const, number: payment.order.number, already: true };
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "CAPTURED", gatewayPaymentId, raw: (raw ?? undefined) as Prisma.InputJsonValue | undefined },
    });
    const short = await takeStock(tx, payment.order.items.map((i) => ({ productId: i.productId, quantity: i.quantity })), false);
    if (short.length) {
      await tx.order.update({ where: { id: payment.orderId }, data: { notes: `⚠ Stock ran out for ${short.length} item(s) while the customer was paying — please check.` } });
    }
    if (payment.order.couponCode) await tx.coupon.updateMany({ where: { code: payment.order.couponCode }, data: { usedCount: { increment: 1 } } });
    if (payment.order.giftCardCode && Number(payment.order.giftCardAmount) > 0) {
      await tx.giftCard.updateMany({
        where: { code: payment.order.giftCardCode, balance: { gte: payment.order.giftCardAmount } },
        data: { balance: { decrement: payment.order.giftCardAmount } },
      });
    }
    await assignInvoice(tx, payment.orderId);
    await tx.orderEvent.create({ data: { orderId: payment.orderId, status: "PAID", message: `Payment received (${gatewayPaymentId})`, actor: "gateway" } });
    if (payment.order.userId) {
      const cart = await tx.cart.findUnique({ where: { userId: payment.order.userId } });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
        await tx.cart.update({ where: { id: cart.id }, data: { couponId: null, giftCardCode: null, giftWrap: false, giftNote: null } });
      }
    }
    return { ok: true as const, number: payment.order.number, already: false };
  });
}

export async function markPaymentFailed(gatewayOrderId: string, raw?: unknown) {
  await db.payment.updateMany({
    where: { gatewayOrderId, status: "CREATED" },
    data: { status: "FAILED", raw: (raw ?? undefined) as Prisma.InputJsonValue | undefined },
  });
}

/** Cancels an order and puts its stock back if it had been taken. */
export async function cancelOrder(orderId: string) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    if (order.status === "CANCELLED") return order;
    if (STOCK_TAKEN.includes(order.status)) {
      for (const it of order.items) await tx.product.update({ where: { id: it.productId }, data: { stock: { increment: it.quantity } } });
    }
    return tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED", cancelledAt: new Date() } });
  });
}

export const ORDER_FLOW: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CANCELLED"],
  PAID: ["PACKED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  CANCELLED: [],
  // Approve (item received back) or reject (back to delivered).
  RETURN_REQUESTED: ["RETURNED", "DELIVERED"],
  RETURNED: ["REFUNDED"],
  REFUNDED: [],
};
