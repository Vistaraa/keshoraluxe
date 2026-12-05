"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import type { EnquiryType } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { localeUrl, notifyCustomer, notifyStaff } from "@/lib/notify";
import { getStoreSettings } from "@/lib/settings";
import { getCustomer } from "./customer";
import { FulfilmentError, requestReturn } from "./fulfilment";
import type { AddressSnapshot } from "./orders";
import { normalisePhone } from "./phone";
import { checkServiceability, shiprocketEnabled } from "./shiprocket";
import { toTrackingView, type TrackingView } from "./tracking";
import { dateToDb, freeSlots, isBookableDate } from "./slots";

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

/** Bots fill hidden fields and submit instantly; people don't. Also caps 5 forms per hour per connection. */
async function spamCheck(honeypot: string, startedAt: number) {
  if (honeypot) return "spam";
  if (!startedAt || Date.now() - startedAt < 2500) return "spam";
  const ip = await clientIp();
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [a, e] = await Promise.all([
    db.appointment.count({ where: { ip, createdAt: { gte: since } } }),
    db.enquiry.count({ where: { ip, createdAt: { gte: since } } }),
  ]);
  return a + e >= 5 ? "tooMany" : null;
}

const fmtDate = (ymd: string, locale: string) =>
  new Intl.DateTimeFormat(`${locale}-IN`, { weekday: "short", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(dateToDb(ymd));

// ─── Appointments ──────────────────────────────────────────────────────

export async function getSlots(date: string, mode: "STORE" | "VIDEO") {
  const store = await getStoreSettings();
  if (!isBookableDate(date, store.closedWeekdays)) return [];
  const booked = await db.appointment.findMany({
    where: { date: dateToDb(date), mode, status: { not: "CLOSED" } },
    select: { slot: true },
  });
  return freeSlots(store.appointmentSlots, booked.map((b) => b.slot));
}

const appointmentSchema = z.object({
  mode: z.enum(["STORE", "VIDEO"]),
  date: z.string(),
  slot: z.string().regex(/^\d{2}:\d{2}$/, "time"),
  name: z.string().trim().min(2, "name").max(80),
  phone: z.string().transform((v, ctx) => normalisePhone(v) ?? (ctx.addIssue({ code: "custom", message: "phone" }), z.NEVER)),
  email: z.union([z.literal(""), z.email("email")]),
  interest: z.string().max(40).default(""),
  notes: z.string().trim().max(500).default(""),
  productSku: z.string().trim().max(40).default(""),
  locale: z.string().default("en"),
  website: z.string().default(""),
  startedAt: z.number().default(0),
});

export type AppointmentInput = z.input<typeof appointmentSchema>;

export async function bookAppointment(input: AppointmentInput) {
  const parsed = appointmentSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0].message };
  const a = parsed.data;
  const spam = await spamCheck(a.website, a.startedAt);
  if (spam) return { ok: false as const, error: spam };

  const store = await getStoreSettings();
  if (!isBookableDate(a.date, store.closedWeekdays)) return { ok: false as const, error: "date" };
  const free = await getSlots(a.date, a.mode);
  if (!free.includes(a.slot)) return { ok: false as const, error: free.length ? "taken" : "date" };

  const customer = await getCustomer();
  const locale = ["en", "gu", "hi"].includes(a.locale) ? a.locale : "en";
  const appt = await db.appointment.create({
    data: {
      name: a.name,
      phone: a.phone,
      email: a.email || null,
      mode: a.mode,
      date: dateToDb(a.date),
      slot: a.slot,
      interest: a.interest || null,
      notes: a.notes || null,
      productSku: a.productSku || null,
      locale,
      ip: await clientIp(),
    },
  });

  const dateText = fmtDate(a.date, locale);
  after(async () => {
    const { createTranslator } = await import("next-intl");
    const messages = (await import(`../../../messages/${locale}.json`)).default;
    const t = createTranslator({ locale, messages, namespace: "Notify" });
    await Promise.all([
      notifyCustomer(
        "appointmentBooked",
        { name: a.name.split(" ")[0], phone: a.phone, email: a.email || customer?.email, locale },
        { date: dateText, time: a.slot, mode: a.mode === "STORE" ? t("modeStore") : t("modeVideo"), url: localeUrl(locale, "/") },
      ),
      notifyStaff(
        `Appointment request · ${a.mode === "STORE" ? "Store visit" : "Video call"} · ${fmtDate(a.date, "en")} ${a.slot}`,
        [`${a.name} · ${a.phone}`, a.interest && `Interest: ${a.interest}`, a.productSku && `Product: ${a.productSku}`, a.notes].filter(Boolean) as string[],
        `/admin/appointments?edit=${appt.id}`,
      ),
    ]);
  });
  return { ok: true as const, dateText, time: a.slot };
}

// ─── Enquiries ─────────────────────────────────────────────────────────

const enquirySchema = z.object({
  type: z.enum(["CONTACT", "BRIDAL", "CUSTOM_DESIGN", "PRODUCT"]),
  name: z.string().trim().min(2, "name").max(80),
  phone: z.string().transform((v, ctx) => normalisePhone(v) ?? (ctx.addIssue({ code: "custom", message: "phone" }), z.NEVER)),
  email: z.union([z.literal(""), z.email("email")]),
  message: z.string().trim().min(10, "message").max(2000),
  productSku: z.string().trim().max(40).default(""),
  locale: z.string().default("en"),
  website: z.string().default(""),
  startedAt: z.number().default(0),
});

export type EnquiryInput = z.input<typeof enquirySchema>;

export async function sendEnquiry(input: EnquiryInput) {
  const parsed = enquirySchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0].message };
  const e = parsed.data;
  const spam = await spamCheck(e.website, e.startedAt);
  if (spam) return { ok: false as const, error: spam };

  const [customer, product] = await Promise.all([
    getCustomer(),
    e.productSku ? db.product.findUnique({ where: { sku: e.productSku.toUpperCase() }, select: { id: true } }) : null,
  ]);
  const locale = ["en", "gu", "hi"].includes(e.locale) ? e.locale : "en";
  const enquiry = await db.enquiry.create({
    data: {
      type: e.type as EnquiryType,
      name: e.name,
      phone: e.phone,
      email: e.email || null,
      message: e.message,
      productId: product?.id ?? null,
      userId: customer?.id ?? null,
      locale,
      ip: await clientIp(),
    },
  });
  after(() =>
    Promise.all([
      notifyCustomer("enquiryReceived", { name: e.name.split(" ")[0], phone: e.phone, email: e.email || customer?.email, locale }, { url: localeUrl(locale, "/") }),
      notifyStaff(
        `New ${e.type.toLowerCase().replace("_", " ")} enquiry from ${e.name}`,
        [e.phone, e.productSku && `Product: ${e.productSku}`, e.message.slice(0, 300)].filter(Boolean) as string[],
        `/admin/enquiries?edit=${enquiry.id}`,
      ),
    ]),
  );
  return { ok: true as const };
}

// ─── Delivery check ────────────────────────────────────────────────────

export async function checkDelivery(pincode: string) {
  if (!/^[1-9]\d{5}$/.test(pincode)) return { ok: false as const, error: "invalid" as const };
  const store = await getStoreSettings();
  if (shiprocketEnabled() && store.pickupPincode) {
    try {
      const s = await checkServiceability(store.pickupPincode, pincode, 0.5, true);
      return { ok: true as const, available: s.available, days: s.days, cod: s.cod && store.codEnabled };
    } catch (e) {
      console.error(e);
    }
  }
  // Without courier data we can't promise a time; all Indian PIN codes are served by insured courier.
  return { ok: true as const, available: true, days: null, cod: store.codEnabled };
}

// ─── Public tracking ───────────────────────────────────────────────────

export async function trackOrder(numberInput: string, phoneInput: string): Promise<TrackingView | null> {
  const ip = await clientIp();
  const windowAgo = new Date(Date.now() - 15 * 60 * 1000);
  const attempts = await db.authAttempt.count({ where: { key: `track:${ip}`, createdAt: { gte: windowAgo } } });
  if (attempts >= 15) return null;

  const number = numberInput.trim().toUpperCase();
  const phone = normalisePhone(phoneInput);
  if (!/^KL[0-9A-F]{6,}$/.test(number) || !phone) {
    await db.authAttempt.create({ data: { key: `track:${ip}` } });
    return null;
  }
  const order = await db.order.findUnique({
    where: { number },
    include: { events: { orderBy: { createdAt: "asc" } }, shipment: true, user: { select: { phone: true } } },
  });
  // Same answer for "no such order" and "wrong phone", so order numbers can't be probed.
  const addr = order?.shippingAddress as unknown as AddressSnapshot | undefined;
  if (!order || (addr?.phone !== phone && order.user?.phone !== phone)) {
    await db.authAttempt.create({ data: { key: `track:${ip}` } });
    return null;
  }
  return toTrackingView(order);
}

// ─── Newsletter ────────────────────────────────────────────────────────

const newsletterSchema = z.object({
  email: z.email("email").max(160),
  locale: z.string().default("en"),
  website: z.string().default(""),
  startedAt: z.number().default(0),
});

export async function subscribeNewsletter(input: { email: string; locale?: string; website?: string; startedAt?: number }) {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "email" as const };
  const n = parsed.data;
  const spam = await spamCheck(n.website, n.startedAt);
  if (spam) return { ok: false as const, error: spam };

  const locale = ["en", "gu", "hi"].includes(n.locale) ? n.locale : "en";
  await db.enquiry.create({
    data: {
      type: "CONTACT",
      name: "Newsletter Subscriber",
      phone: "—",
      email: n.email.trim().toLowerCase(),
      message: "Subscribed to the Royal Circle newsletter.",
      locale,
      ip: await clientIp(),
    },
  });
  return { ok: true as const };
}

// ─── Returns ───────────────────────────────────────────────────────────

const REASONS = ["size", "damaged", "different", "changed", "other"] as const;

export async function requestOrderReturn(number: string, reason: string, details: string) {
  const customer = await getCustomer();
  if (!customer) return { ok: false as const, error: "login" };
  if (!REASONS.includes(reason as (typeof REASONS)[number])) return { ok: false as const, error: "reason" };
  const order = await db.order.findFirst({ where: { number, userId: customer.id } });
  if (!order) return { ok: false as const, error: "notFound" };
  try {
    await requestReturn(order.id, `${reason}${details.trim() ? `: ${details.trim().slice(0, 400)}` : ""}`, "customer");
    return { ok: true as const };
  } catch (e) {
    if (e instanceof FulfilmentError) return { ok: false as const, error: "closed" };
    throw e;
  }
}

// ─── Custom Karigari Studio ────────────────────────────────────────────

const customDesignSchema = z.object({
  category: z.string().trim().min(2).max(60),
  purity: z.string().trim().min(2).max(40),
  colour: z.string().trim().min(2).max(40),
  targetWeight: z.string().trim().max(20).default(""),
  budget: z.string().trim().max(40).default(""),
  weddingDate: z.string().trim().max(30).default(""),
  referenceUrl: z.string().trim().max(300).default(""),
  attachments: z.array(z.string().max(300)).max(4).default([]),
  name: z.string().trim().min(2, "name").max(80),
  phone: z.string().transform((v, ctx) => normalisePhone(v) ?? (ctx.addIssue({ code: "custom", message: "phone" }), z.NEVER)),
  email: z.union([z.literal(""), z.email("email")]),
  brief: z.string().trim().min(10, "message").max(1500),
  locale: z.string().default("en"),
  website: z.string().default(""),
  startedAt: z.number().default(0),
});

export type CustomDesignInput = z.input<typeof customDesignSchema>;

export async function submitCustomDesign(input: CustomDesignInput) {
  const parsed = customDesignSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0].message };
  const c = parsed.data;
  const spam = await spamCheck(c.website, c.startedAt);
  if (spam) return { ok: false as const, error: spam };

  const customer = await getCustomer();
  const locale = ["en", "gu", "hi"].includes(c.locale) ? c.locale : "en";
  const safeAttachments = c.attachments.filter((u) => u.startsWith("/api/uploads/") || u.startsWith("https://"));

  const enquiry = await db.enquiry.create({
    data: {
      type: "CUSTOM_DESIGN",
      name: c.name,
      phone: c.phone,
      email: c.email || null,
      message: c.brief,
      attachments: safeAttachments,
      meta: {
        category: c.category,
        purity: c.purity,
        colour: c.colour,
        targetWeight: c.targetWeight || null,
        budget: c.budget || null,
        weddingDate: c.weddingDate || null,
        referenceUrl: c.referenceUrl || null,
      },
      userId: customer?.id ?? null,
      locale,
      ip: await clientIp(),
    },
  });

  after(() =>
    Promise.all([
      notifyCustomer("enquiryReceived", { name: c.name.split(" ")[0], phone: c.phone, email: c.email || customer?.email, locale }, { url: localeUrl(locale, "/") }),
      notifyStaff(
        `New Custom Karigari commission from ${c.name}`,
        [c.phone, `${c.category} · ${c.purity} (${c.colour})`, c.budget && `Budget: ${c.budget}`, c.brief.slice(0, 280)].filter(Boolean) as string[],
        `/admin/enquiries?edit=${enquiry.id}`,
      ),
    ]),
  );

  return { ok: true as const };
}
