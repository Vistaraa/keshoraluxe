"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { revalidateStore } from "@/lib/admin/util";
import { db } from "@/lib/db";
import { listProductsBySlugs } from "@/lib/catalog";
import { findCart, findOrCreateCart, MAX_QTY, mergeGuestCart } from "./cart";
import { getCustomer, startCustomerSession, endCustomerSession } from "./customer";
import { notifyOrderPlaced } from "./fulfilment";
import { generateGiftCardCode } from "./giftcards";
import { markPaid, placeOrder, startOnlinePayment, type PlaceOrderResult } from "./orders";
import { requestOtp, verifyOtp, type OtpRequestResult } from "./otp";
import { normalisePhone } from "./phone";
import { paymentMode, verifyCheckoutSignature } from "./razorpay";
import { STATE_NAMES } from "./states";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

// ─── Login ─────────────────────────────────────────────────────────────

export async function requestLoginCode(phoneInput: string): Promise<OtpRequestResult | { ok: false; error: "badPhone" }> {
  const phone = normalisePhone(phoneInput);
  if (!phone) return { ok: false, error: "badPhone" };
  return requestOtp(phone, await clientIp());
}

export async function verifyLoginCode(phoneInput: string, code: string, locale = "en") {
  const phone = normalisePhone(phoneInput);
  if (!phone || !/^\d{6}$/.test(code.trim())) return { ok: false as const, error: "wrong" as const };
  const res = await verifyOtp(phone, code);
  if (!res.ok) return res;
  const lang = ["en", "gu", "hi"].includes(locale) ? locale : "en";
  // Remember the language they use and timestamp of last verified sign-in.
  const now = new Date();
  const user = await db.user.upsert({
    where: { phone },
    update: { locale: lang, lastLoginAt: now },
    create: { phone, locale: lang, lastLoginAt: now },
  });
  await mergeGuestCart(user.id);
  await startCustomerSession(user.id, user.tokenVersion);
  return { ok: true as const, isNew: !user.name };
}

export async function logoutCustomer() {
  await endCustomerSession();
  return { ok: true };
}

/** Revokes every active session token across all browsers/devices for the signed-in patron. */
export async function logoutAllCustomerDevices() {
  const customer = await getCustomer();
  if (!customer) return { ok: false as const };
  await db.user.update({ where: { id: customer.id }, data: { tokenVersion: { increment: 1 } } });
  await endCustomerSession();
  return { ok: true as const };
}

// ─── Cart ──────────────────────────────────────────────────────────────

export type CartActionResult = { ok: true; count: number } | { ok: false; error: "notFound" | "unavailable" | "outOfStock" | "onRequest" };

async function cartCount(cartId: string) {
  const agg = await db.cartItem.aggregate({ where: { cartId }, _sum: { quantity: true } });
  return agg._sum.quantity ?? 0;
}

export interface CartItemOptions {
  variantId?: string | null;
  specLabel?: string | null;
  engraving?: string | null;
}

export async function addToCart(productId: string, quantity = 1, options?: CartItemOptions): Promise<CartActionResult> {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      status: true,
      stock: true,
      pricingMode: true,
      variants: { select: { id: true, label: true, stock: true } },
    },
  });
  if (!product || product.status !== "LIVE") return { ok: false, error: "unavailable" };
  if (product.pricingMode === "ON_REQUEST") return { ok: false, error: "onRequest" };

  const variantId = options?.variantId ? (product.variants.find((v) => v.id === options.variantId)?.id ?? null) : null;
  const matchedVariant = variantId ? product.variants.find((v) => v.id === variantId) : null;
  const stockCap = matchedVariant && matchedVariant.stock > 0 ? matchedVariant.stock : product.stock;
  if (stockCap <= 0) return { ok: false, error: "outOfStock" };

  const specLabel = (options?.specLabel?.trim() || matchedVariant?.label || "").slice(0, 60) || null;
  const engraving = (options?.engraving?.trim() || "").slice(0, 30) || null;

  const cart = await findOrCreateCart();
  const existing = cart.items.find(
    (i) =>
      i.productId === productId &&
      (i.variantId ?? null) === variantId &&
      (i.specLabel ?? null) === specLabel &&
      (i.engraving ?? null) === engraving,
  );
  const qty = Math.max(1, Math.min(MAX_QTY, stockCap, (existing?.quantity ?? 0) + Math.floor(quantity)));
  if (existing) await db.cartItem.update({ where: { id: existing.id }, data: { quantity: qty } });
  else await db.cartItem.create({ data: { cartId: cart.id, productId, variantId, specLabel, engraving, quantity: qty } });
  return { ok: true, count: await cartCount(cart.id) };
}

export async function updateCartItem(itemId: string, quantity: number): Promise<CartActionResult> {
  const cart = await findCart();
  const item = cart?.items.find((i) => i.id === itemId);
  if (!cart || !item) return { ok: false, error: "notFound" };
  if (quantity <= 0) await db.cartItem.delete({ where: { id: itemId } });
  else await db.cartItem.update({ where: { id: itemId }, data: { quantity: Math.min(MAX_QTY, Math.max(1, item.product.stock), Math.floor(quantity)) } });
  return { ok: true, count: await cartCount(cart.id) };
}

export async function applyCoupon(code: string) {
  const cart = await findCart();
  if (!cart) return { ok: false as const, error: "invalid" as const };
  const coupon = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon || !coupon.isActive) return { ok: false as const, error: "invalid" as const };
  await db.cart.update({ where: { id: cart.id }, data: { couponId: coupon.id } });
  return { ok: true as const };
}

export async function removeCoupon() {
  const cart = await findCart();
  if (cart) await db.cart.update({ where: { id: cart.id }, data: { couponId: null } });
  return { ok: true };
}

export async function setGift(giftWrap: boolean, giftNote: string) {
  const cart = await findCart();
  if (cart) await db.cart.update({ where: { id: cart.id }, data: { giftWrap, giftNote: giftWrap ? giftNote.slice(0, 200) : null } });
  return { ok: true };
}

export async function applyGiftCard(codeInput: string) {
  const cart = await findCart();
  if (!cart) return { ok: false as const, error: "invalid" as const };
  const code = codeInput.trim().toUpperCase();
  const card = await db.giftCard.findUnique({ where: { code } });
  if (!card || !card.isActive || Number(card.balance) <= 0 || (card.expiresAt && card.expiresAt < new Date())) {
    return { ok: false as const, error: "invalid" as const };
  }
  await db.cart.update({ where: { id: cart.id }, data: { giftCardCode: card.code } });
  return { ok: true as const, balance: Number(card.balance), code: card.code };
}

export async function removeGiftCard() {
  const cart = await findCart();
  if (cart) await db.cart.update({ where: { id: cart.id }, data: { giftCardCode: null } });
  return { ok: true as const };
}

const giftCardCreateSchema = z.object({
  amount: z.coerce.number().int().min(1000).max(500000),
  occasion: z.string().trim().max(60).default("Wedding Shagun"),
  recipientName: z.string().trim().min(2).max(80),
  recipientPhone: z.string().trim().max(20).default(""),
  recipientEmail: z.union([z.literal(""), z.email()]),
  senderName: z.string().trim().min(2).max(80),
  message: z.string().trim().max(250).default(""),
});

export async function issueGiftCard(input: z.input<typeof giftCardCreateSchema>) {
  const parsed = giftCardCreateSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Please fill recipient & sender names with a valid amount." };
  const g = parsed.data;
  const code = generateGiftCardCode();
  const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  const card = await db.giftCard.create({
    data: {
      code,
      initialValue: g.amount,
      balance: g.amount,
      recipientName: g.recipientName,
      recipientPhone: g.recipientPhone || null,
      recipientEmail: g.recipientEmail || null,
      senderName: g.senderName,
      occasion: g.occasion || null,
      message: g.message || null,
      expiresAt,
    },
  });
  return { ok: true as const, code: card.code, value: Number(card.initialValue) };
}

// ─── Checkout ──────────────────────────────────────────────────────────

const addressSchema = z.object({
  name: z.string().trim().min(2, "name").max(80),
  phone: z.string().transform((v, ctx) => normalisePhone(v) ?? (ctx.addIssue({ code: "custom", message: "phone" }), z.NEVER)),
  line1: z.string().trim().min(5, "line1").max(160),
  line2: z.string().trim().max(160).optional().default(""),
  city: z.string().trim().min(2, "city").max(60),
  state: z.string().refine((s) => STATE_NAMES.includes(s), "state"),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "pincode"),
});

const checkoutSchema = z.object({
  addressId: z.string().optional(),
  address: addressSchema.optional(),
  saveAddress: z.boolean().default(true),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/, "gstin")
    .default(""),
  method: z.enum(["RAZORPAY", "COD"]),
  expectedTotal: z.number(),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutResult = PlaceOrderResult | { ok: false; error: "login" | "invalid"; field?: string };

export async function checkout(input: CheckoutInput): Promise<CheckoutResult> {
  const customer = await getCustomer();
  if (!customer) return { ok: false, error: "login" };
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: "invalid", field: issue.path.at(-1) === "gstin" ? "gstin" : issue.message };
  }
  const c = parsed.data;

  let address;
  if (c.addressId) {
    const saved = await db.address.findFirst({ where: { id: c.addressId, userId: customer.id } });
    if (!saved) return { ok: false, error: "invalid", field: "address" };
    address = { name: saved.name, phone: saved.phone, line1: saved.line1, line2: saved.line2, city: saved.city, state: saved.state, pincode: saved.pincode, country: "IN" };
  } else if (c.address) {
    address = { ...c.address, country: "IN" };
    if (c.saveAddress) {
      const count = await db.address.count({ where: { userId: customer.id } });
      if (count < 15) {
        await db.address.create({ data: { userId: customer.id, ...c.address, gstin: c.gstin || null, isDefault: count === 0 } });
      }
    }
    if (!customer.name) await db.user.update({ where: { id: customer.id }, data: { name: c.address.name } });
  } else {
    return { ok: false, error: "invalid", field: "address" };
  }

  const result = await placeOrder({ userId: customer.id, address, gstin: c.gstin, method: c.method, expectedTotal: c.expectedTotal });
  if (result.ok && result.next.kind === "done") {
    revalidateStore(); // stock changed
    const number = result.number;
    after(() => notifyOrderPlaced(number));
  }
  return result;
}

async function ownOrder(number: string) {
  const customer = await getCustomer();
  if (!customer) return null;
  return db.order.findFirst({ where: { number, userId: customer.id } });
}

export async function verifyRazorpayPayment(number: string, razorpayOrderId: string, paymentId: string, signature: string) {
  const order = await ownOrder(number);
  if (!order) return { ok: false as const };
  const payment = await db.payment.findUnique({ where: { gatewayOrderId: razorpayOrderId } });
  if (!payment || payment.orderId !== order.id) return { ok: false as const };
  if (!verifyCheckoutSignature(razorpayOrderId, paymentId, signature)) return { ok: false as const };
  const res = await markPaid(razorpayOrderId, paymentId, { source: "checkout", paymentId });
  if (res.ok && !res.already) {
    revalidateStore();
    after(() => notifyOrderPlaced(number));
  }
  return { ok: res.ok };
}

export async function retryPayment(number: string): Promise<PlaceOrderResult | { ok: false; error: "notFound" }> {
  const order = await ownOrder(number);
  if (!order) return { ok: false, error: "notFound" };
  return startOnlinePayment(order.id);
}

/** Test mode only: simulate the gateway's success/failure. */
export async function completeTestPayment(number: string, outcome: "success" | "failure") {
  if (paymentMode() !== "test") return { ok: false as const };
  const order = await ownOrder(number);
  if (!order) return { ok: false as const };
  const payment = await db.payment.findFirst({ where: { orderId: order.id, gatewayOrderId: { startsWith: "test_" } }, orderBy: { createdAt: "desc" } });
  if (!payment?.gatewayOrderId) return { ok: false as const };
  if (outcome === "failure") {
    await db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    return { ok: true as const };
  }
  const res = await markPaid(payment.gatewayOrderId, `test_pay_${Date.now()}`, { source: "test-mode" });
  if (res.ok && !res.already) {
    revalidateStore();
    after(() => notifyOrderPlaced(number));
  }
  return { ok: res.ok };
}

// ─── Account ───────────────────────────────────────────────────────────

const GSTIN_RE = /^$|^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;

export interface UpdateProfileInput {
  name: string;
  email: string;
  gstin?: string;
  celebrationDate?: string;
  alertsOptIn?: boolean;
}

export async function updateProfile(input: UpdateProfileInput) {
  const customer = await getCustomer();
  if (!customer) return { ok: false as const, error: "login" as const };
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(80),
      email: z.union([z.literal(""), z.email()]),
      gstin: z.string().trim().toUpperCase().regex(GSTIN_RE, "gstin").default(""),
      celebrationDate: z.string().trim().regex(/^$|^\d{4}-\d{2}-\d{2}$/).default(""),
      alertsOptIn: z.boolean().default(true),
    })
    .safeParse({
      name: input.name,
      email: input.email.trim().toLowerCase(),
      gstin: input.gstin ?? "",
      celebrationDate: input.celebrationDate ?? "",
      alertsOptIn: input.alertsOptIn ?? true,
    });
  if (!parsed.success) {
    const fieldErr = parsed.error.issues[0]?.message;
    return { ok: false as const, error: fieldErr === "gstin" ? ("badGstin" as const) : ("invalid" as const) };
  }
  if (parsed.data.email) {
    const taken = await db.user.findFirst({ where: { email: parsed.data.email, NOT: { id: customer.id } } });
    if (taken) return { ok: false as const, error: "emailTaken" as const };
  }
  const dateVal = parsed.data.celebrationDate ? new Date(`${parsed.data.celebrationDate}T00:00:00Z`) : null;
  if (dateVal && Number.isNaN(dateVal.getTime())) return { ok: false as const, error: "invalid" as const };

  await db.user.update({
    where: { id: customer.id },
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      gstin: parsed.data.gstin || null,
      celebrationDate: dateVal,
      alertsOptIn: parsed.data.alertsOptIn,
    },
  });
  return { ok: true as const };
}

const savedAddressSchema = addressSchema.extend({
  id: z.string().trim().optional(),
  gstin: z.string().trim().toUpperCase().regex(GSTIN_RE, "gstin").default(""),
  isDefault: z.boolean().default(false),
});

export type SaveAddressInput = z.input<typeof savedAddressSchema>;

export async function saveCustomerAddress(input: SaveAddressInput) {
  const customer = await getCustomer();
  if (!customer) return { ok: false as const, error: "login" as const };

  const parsed = savedAddressSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "invalid" as const, field: parsed.error.issues[0]?.message };
  }
  const { id, gstin, isDefault, ...addr } = parsed.data;

  if (id) {
    const owned = await db.address.findFirst({ where: { id, userId: customer.id }, select: { id: true, isDefault: true } });
    if (!owned) return { ok: false as const, error: "notFound" as const };
    await db.$transaction([
      ...(isDefault ? [db.address.updateMany({ where: { userId: customer.id }, data: { isDefault: false } })] : []),
      db.address.updateMany({
        where: { id, userId: customer.id },
        data: { ...addr, gstin: gstin || null, isDefault: isDefault || owned.isDefault },
      }),
    ]);
    return { ok: true as const };
  }

  const count = await db.address.count({ where: { userId: customer.id } });
  if (count >= 15) return { ok: false as const, error: "limit" as const };
  const makeDefault = isDefault || count === 0;
  await db.$transaction([
    ...(makeDefault ? [db.address.updateMany({ where: { userId: customer.id }, data: { isDefault: false } })] : []),
    db.address.create({
      data: { userId: customer.id, ...addr, gstin: gstin || null, isDefault: makeDefault },
    }),
  ]);
  return { ok: true as const };
}

export async function setDefaultAddress(id: string) {
  const customer = await getCustomer();
  if (!customer) return { ok: false };
  const owned = await db.address.findFirst({ where: { id, userId: customer.id }, select: { id: true } });
  if (!owned) return { ok: false };
  await db.$transaction([
    db.address.updateMany({ where: { userId: customer.id }, data: { isDefault: false } }),
    db.address.updateMany({ where: { id, userId: customer.id }, data: { isDefault: true } }),
  ]);
  return { ok: true };
}

export async function deleteAddress(id: string) {
  const customer = await getCustomer();
  if (!customer) return { ok: false };
  await db.address.deleteMany({ where: { id, userId: customer.id } });
  return { ok: true };
}

// ─── Wishlist ──────────────────────────────────────────────────────────

export async function wishlistCards(slugs: string[], locale: string) {
  return listProductsBySlugs(slugs.slice(0, 60), locale);
}
