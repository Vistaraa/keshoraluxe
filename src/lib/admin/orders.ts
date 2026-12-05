"use server";

import { z } from "zod";
import type { OrderStatus } from "@prisma/client";
import type { ActionResult } from "@/components/admin/ui";
import { assertAdmin, audit } from "@/lib/admin/auth";
import { firstIssue, revalidateStore } from "@/lib/admin/util";
import { db } from "@/lib/db";
import { bookShiprocket, changeStatus, FulfilmentError, refundOrder, shipManually } from "@/lib/shop/fulfilment";

export async function setOrderStatus(orderId: string, status: OrderStatus, note?: string): Promise<ActionResult> {
  const admin = await assertAdmin("orders");
  const before = await db.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!before) return { ok: false, error: "Order not found" };
  try {
    await changeStatus(orderId, status, admin.name, note);
  } catch (e) {
    if (e instanceof FulfilmentError) return { ok: false, error: e.message };
    throw e;
  }
  if (status === "CANCELLED" || status === "RETURNED") revalidateStore(); // stock back on the shelf
  await audit(admin, "order.status", "Order", orderId, { from: before.status, to: status });
  const paid = before.payments.some((p) => p.status === "CAPTURED");
  return {
    ok: true,
    message:
      status === "CANCELLED" && paid
        ? "Order cancelled and stock restored. Use “Refund” below to return the payment."
        : `Order marked ${status.toLowerCase().replace("_", " ")}.`,
  };
}

export async function shipOrder(orderId: string, courier: string, awb: string, trackingUrl: string): Promise<ActionResult> {
  const admin = await assertAdmin("orders");
  const parsed = z
    .object({
      courier: z.string().trim().min(2, "Courier name is required").max(60),
      awb: z.string().trim().min(4, "Tracking (AWB) number is required").max(40),
      trackingUrl: z.union([z.literal(""), z.url("Tracking link must start with https://")]),
    })
    .safeParse({ courier, awb, trackingUrl: trackingUrl.trim() });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  try {
    await shipManually(orderId, parsed.data, admin.name);
  } catch (e) {
    if (e instanceof FulfilmentError) return { ok: false, error: e.message };
    throw e;
  }
  await audit(admin, "order.ship", "Order", orderId, parsed.data);
  return { ok: true, message: "Marked shipped — the customer has been notified." };
}

export async function bookShipment(orderId: string, weightKg: number, length: number, breadth: number, height: number): Promise<ActionResult> {
  const admin = await assertAdmin("orders");
  const ok = [weightKg, length, breadth, height].every((n) => Number.isFinite(n) && n > 0 && n < 1000);
  if (!ok) return { ok: false, error: "Enter the parcel weight and size." };
  try {
    const res = await bookShiprocket(orderId, { weightKg, length, breadth, height }, admin.name);
    await audit(admin, "order.shiprocket", "Order", orderId, { awb: res.awb });
    return { ok: true, message: `Booked with ${res.courier}, AWB ${res.awb}. Pickup requested.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Shiprocket booking failed" };
  }
}

export async function refund(orderId: string, manualNote: string): Promise<ActionResult> {
  const admin = await assertAdmin("orders");
  try {
    const id = await refundOrder(orderId, admin.name, manualNote.trim() || undefined);
    await audit(admin, "order.refund", "Order", orderId, { refundId: id });
    return { ok: true, message: `Refund recorded (${id}).` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Refund failed" };
  }
}

export async function saveOrderNote(orderId: string, notes: string): Promise<ActionResult> {
  const admin = await assertAdmin("orders");
  await db.order.update({ where: { id: orderId }, data: { notes: notes.slice(0, 2000) || null } });
  await audit(admin, "order.note", "Order", orderId);
  return { ok: true, message: "Note saved." };
}

// ─── Coupons ───────────────────────────────────────────────────────────

const couponSchema = z
  .object({
    id: z.string().optional(),
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{3,20}$/, "Code: 3–20 letters or numbers"),
    type: z.enum(["PERCENT", "FLAT", "MAKING_PERCENT"]),
    value: z.coerce.number().positive("Value must be more than 0").max(10_000_000),
    minOrder: z.union([z.literal(""), z.coerce.number().min(0)]),
    maxDiscount: z.union([z.literal(""), z.coerce.number().positive()]),
    startsAt: z.string(),
    expiresAt: z.string(),
    usageLimit: z.union([z.literal(""), z.coerce.number().int().positive()]),
    isActive: z.boolean(),
  })
  .superRefine((c, ctx) => {
    if (c.type !== "FLAT" && c.value > 100) ctx.addIssue({ code: "custom", path: ["value"], message: "Percentage cannot be over 100" });
    if (c.startsAt && c.expiresAt && c.expiresAt < c.startsAt) ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "Ends before it starts" });
  });

// Dates come from <input type="date"> and are treated as whole days in India time.
const dayStart = (d: string) => (d ? new Date(`${d}T00:00:00+05:30`) : null);
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59+05:30`) : null);

export async function saveCoupon(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const admin = await assertAdmin("coupons");
  const parsed = couponSchema.safeParse({
    id: String(form.get("id") ?? "") || undefined,
    code: String(form.get("code") ?? ""),
    type: String(form.get("type") ?? ""),
    value: String(form.get("value") ?? ""),
    minOrder: String(form.get("minOrder") ?? ""),
    maxDiscount: String(form.get("maxDiscount") ?? ""),
    startsAt: String(form.get("startsAt") ?? ""),
    expiresAt: String(form.get("expiresAt") ?? ""),
    usageLimit: String(form.get("usageLimit") ?? ""),
    isActive: form.get("isActive") === "on",
  });
  if (!parsed.success) return { ok: false, ...firstIssue(parsed.error) };
  const c = parsed.data;
  const clash = await db.coupon.findFirst({ where: { code: c.code, NOT: c.id ? { id: c.id } : undefined } });
  if (clash) return { ok: false, error: "This code already exists", fields: { code: "Already exists" } };

  const data = {
    code: c.code,
    type: c.type,
    value: c.value,
    minOrder: c.minOrder === "" ? null : c.minOrder,
    maxDiscount: c.maxDiscount === "" ? null : c.maxDiscount,
    startsAt: dayStart(c.startsAt),
    expiresAt: dayEnd(c.expiresAt),
    usageLimit: c.usageLimit === "" ? null : c.usageLimit,
    isActive: c.isActive,
  };
  const saved = c.id ? await db.coupon.update({ where: { id: c.id }, data }) : await db.coupon.create({ data });
  await audit(admin, c.id ? "coupon.update" : "coupon.create", "Coupon", saved.id, { code: c.code });
  return { ok: true, id: saved.id, message: `Coupon ${c.code} saved.` };
}

export async function deleteCoupon(id: string): Promise<ActionResult> {
  const admin = await assertAdmin("coupons");
  const coupon = await db.coupon.findUnique({ where: { id } });
  if (!coupon) return { ok: false, error: "Not found" };
  if (coupon.usedCount > 0) {
    await db.coupon.update({ where: { id }, data: { isActive: false } });
    return { ok: true, message: "This coupon has been used, so it was switched off instead of deleted." };
  }
  await db.cart.updateMany({ where: { couponId: id }, data: { couponId: null } });
  await db.coupon.delete({ where: { id } });
  await audit(admin, "coupon.delete", "Coupon", id, { code: coupon.code });
  return { ok: true, message: "Coupon deleted." };
}
