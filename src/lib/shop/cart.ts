import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { Prisma } from "@prisma/client";
import { getGstRate, getRates, pricingInput } from "@/lib/catalog";
import { db } from "@/lib/db";
import { priceCart, type CartTotals, type CouponRule } from "./cart-pricing";
import { computeGiftCardRedemption } from "./giftcards";
import { getCustomer } from "./customer";

export const CART_COOKIE = "kl_cart";
export const MAX_QTY = 10;

const cartInclude = {
  coupon: true,
  items: {
    orderBy: { id: "asc" },
    include: {
      variant: true,
      product: {
        include: {
          translations: true,
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          stones: true,
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

export type CartRecord = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

/** The current visitor's cart: the customer's when signed in, otherwise the guest cookie's. */
export async function findCart(): Promise<CartRecord | null> {
  const customer = await getCustomer();
  if (customer) return db.cart.findUnique({ where: { userId: customer.id }, include: cartInclude });
  const token = (await cookies()).get(CART_COOKIE)?.value;
  return token ? db.cart.findUnique({ where: { token }, include: cartInclude }) : null;
}

export async function findOrCreateCart(): Promise<CartRecord> {
  const existing = await findCart();
  if (existing) return existing;
  const customer = await getCustomer();
  if (customer) return db.cart.create({ data: { userId: customer.id }, include: cartInclude });
  const token = randomBytes(24).toString("base64url");
  (await cookies()).set(CART_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
  return db.cart.create({ data: { token }, include: cartInclude });
}

/** On login: move the guest cart's items into the customer's cart. */
export async function mergeGuestCart(userId: string) {
  const jar = await cookies();
  const token = jar.get(CART_COOKIE)?.value;
  if (!token) return;
  const guest = await db.cart.findUnique({ where: { token }, include: { items: true } });
  jar.delete(CART_COOKIE);
  if (!guest) return;
  const mine = await db.cart.upsert({ where: { userId }, update: {}, create: { userId }, include: { items: true } });
  for (const item of guest.items) {
    const same = mine.items.find(
      (i) =>
        i.productId === item.productId &&
        i.variantId === item.variantId &&
        (i.specLabel ?? null) === (item.specLabel ?? null) &&
        (i.engraving ?? null) === (item.engraving ?? null),
    );
    if (same) await db.cartItem.update({ where: { id: same.id }, data: { quantity: Math.min(MAX_QTY, Math.max(same.quantity, item.quantity)) } });
    else
      await db.cartItem.create({
        data: {
          cartId: mine.id,
          productId: item.productId,
          variantId: item.variantId,
          specLabel: item.specLabel,
          engraving: item.engraving,
          quantity: item.quantity,
        },
      });
  }
  if (!mine.couponId && guest.couponId) await db.cart.update({ where: { id: mine.id }, data: { couponId: guest.couponId } });
  await db.cart.delete({ where: { id: guest.id } });
}

export function couponRule(c: CartRecord["coupon"]): CouponRule | null {
  if (!c) return null;
  return {
    code: c.code,
    type: c.type,
    value: Number(c.value),
    minOrder: c.minOrder == null ? null : Number(c.minOrder),
    maxDiscount: c.maxDiscount == null ? null : Number(c.maxDiscount),
    startsAt: c.startsAt,
    expiresAt: c.expiresAt,
    usageLimit: c.usageLimit,
    usedCount: c.usedCount,
    isActive: c.isActive,
  };
}

export type LineProblem = "unavailable" | "onRequest" | "outOfStock" | "lowStock" | null;

function availableStock(item: CartRecord["items"][number]) {
  return item.variant && item.variant.stock > 0 ? item.variant.stock : item.product.stock;
}

function lineProblem(item: CartRecord["items"][number]): LineProblem {
  const p = item.product;
  if (p.status !== "LIVE") return "unavailable";
  if (p.pricingMode === "ON_REQUEST") return "onRequest";
  const stock = availableStock(item);
  if (stock <= 0) return "outOfStock";
  if (stock < item.quantity) return "lowStock";
  return null;
}

/** Prices a cart at today's rates. Lines with a problem are shown but not charged. */
export async function priceCartRecord(cart: CartRecord, now = new Date()): Promise<{ totals: CartTotals; problems: Record<string, LineProblem> }> {
  const [rates, gstRate] = await Promise.all([getRates(), getGstRate()]);
  const problems = Object.fromEntries(cart.items.map((i) => [i.id, lineProblem(i)]));
  const chargeable = cart.items.filter((i) => !problems[i.id] || problems[i.id] === "lowStock");
  const totals = priceCart(
    chargeable.map((i) => {
      const base = pricingInput(i.product);
      const netWeight = i.variant?.netWeight != null ? Number(i.variant.netWeight) : base.netWeight;
      return { key: i.id, quantity: Math.min(i.quantity, availableStock(i)), pricing: { ...base, netWeight } };
    }),
    rates,
    gstRate,
    couponRule(cart.coupon),
    now,
  );
  if (cart.giftCardCode && totals.total > 0) {
    const gc = await db.giftCard.findUnique({ where: { code: cart.giftCardCode } });
    if (gc && gc.isActive && (!gc.expiresAt || gc.expiresAt > now) && Number(gc.balance) > 0) {
      const balance = Number(gc.balance);
      const { appliedAmount, remainingPayable } = computeGiftCardRedemption(totals.total, balance);
      totals.giftCard = { code: gc.code, balance, applied: appliedAmount };
      totals.total = remainingPayable;
    }
  }
  return { totals, problems };
}

export interface CartLineView {
  id: string;
  productId: string;
  variantId: string | null;
  variantLabel: string | null;
  specLabel: string | null;
  engraving: string | null;
  slug: string;
  sku: string;
  name: string;
  image: string | null;
  purity: string;
  netWeight: number;
  quantity: number;
  maxQuantity: number;
  problem: LineProblem;
  lineTotal: number | null;
}

export interface CartView {
  id: string | null;
  lines: CartLineView[];
  totals: CartTotals | null;
  count: number;
  giftWrap: boolean;
  giftNote: string;
  canCheckout: boolean;
}

export async function getCartView(locale: string): Promise<CartView> {
  const cart = await findCart();
  if (!cart || cart.items.length === 0) {
    return { id: cart?.id ?? null, lines: [], totals: null, count: 0, giftWrap: false, giftNote: "", canCheckout: false };
  }
  const { totals, problems } = await priceCartRecord(cart);
  const lines = cart.items.map((i) => {
    const t = i.product.translations;
    const priced = totals.lines.find((l) => l.key === i.id);
    return {
      id: i.id,
      productId: i.productId,
      variantId: i.variantId,
      variantLabel: i.variant?.label ?? null,
      specLabel: i.specLabel ?? null,
      engraving: i.engraving ?? null,
      slug: i.product.slug,
      sku: i.product.sku,
      name: t.find((x) => x.locale === locale)?.name ?? t.find((x) => x.locale === "en")?.name ?? i.product.sku,
      image: i.product.images[0]?.url ?? null,
      purity: i.product.purity,
      netWeight: i.variant?.netWeight != null ? Number(i.variant.netWeight) : Number(i.product.netWeight),
      quantity: i.quantity,
      maxQuantity: Math.max(1, Math.min(MAX_QTY, availableStock(i))),
      problem: problems[i.id],
      lineTotal: priced?.unit ? priced.total : null,
    };
  });
  const blocking = lines.some((l) => l.problem && l.problem !== "lowStock");
  return {
    id: cart.id,
    lines,
    totals,
    count: cart.items.reduce((s, i) => s + i.quantity, 0),
    giftWrap: cart.giftWrap,
    giftNote: cart.giftNote ?? "",
    canCheckout: !blocking && (totals.total > 0 || (totals.giftCard?.applied ?? 0) > 0) && lines.every((l) => l.problem !== "lowStock"),
  };
}

