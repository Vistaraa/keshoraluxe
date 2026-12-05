import "server-only";
import { createTranslator } from "next-intl";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { getStoreSettings } from "./settings";
import en from "../../messages/en.json";
import gu from "../../messages/gu.json";
import hi from "../../messages/hi.json";

/**
 * Customer & staff notifications by email (Resend) and WhatsApp (Meta Cloud API).
 * Without keys, messages are only recorded in NotificationLog with status LOGGED
 * (visible in Admin → Messages). Sending never throws — an order must not fail
 * because an SMS or email did.
 */

const MESSAGES = { en, gu, hi } as const;
type Locale = keyof typeof MESSAGES;

export type CustomerEvent =
  | "orderConfirmed"
  | "orderShipped"
  | "orderDelivered"
  | "orderCancelled"
  | "returnRequested"
  | "returnApproved"
  | "returnRejected"
  | "refunded"
  | "appointmentBooked"
  | "enquiryReceived";

/** WhatsApp template names (create these in Meta Business Manager, in en / gu / hi). */
const WA_TEMPLATES: Record<CustomerEvent, string> = {
  orderConfirmed: "kl_order_confirmed",
  orderShipped: "kl_order_shipped",
  orderDelivered: "kl_order_delivered",
  orderCancelled: "kl_order_cancelled",
  returnRequested: "kl_return_update",
  returnApproved: "kl_return_update",
  returnRejected: "kl_return_update",
  refunded: "kl_return_update",
  appointmentBooked: "kl_appointment",
  enquiryReceived: "kl_enquiry",
};

export const emailMode = () => (process.env.RESEND_API_KEY && process.env.EMAIL_FROM ? "live" : "log");
export const whatsappMode = () => (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID ? "live" : "log");

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export function localeUrl(locale: string, path: string) {
  return `${siteUrl()}${locale === "en" ? "" : `/${locale}`}${path}`;
}

// ─── Channels ──────────────────────────────────────────────────────────

async function log(channel: "EMAIL" | "WHATSAPP", to: string, template: string, status: string, payload: unknown, orderId?: string | null, error?: string) {
  try {
    await db.notificationLog.create({
      data: { channel, to, template, status, payload: payload as Prisma.InputJsonValue, orderId: orderId ?? null, error: error?.slice(0, 500) },
    });
  } catch (e) {
    console.error("notification log failed", e);
  }
}

async function sendEmail(to: string, subject: string, html: string, text: string, template: string, orderId?: string | null) {
  if (emailMode() === "log") return log("EMAIL", to, template, "LOGGED", { subject, text }, orderId);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, html, text }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    await log("EMAIL", to, template, "SENT", { subject }, orderId);
  } catch (e) {
    await log("EMAIL", to, template, "FAILED", { subject }, orderId, e instanceof Error ? e.message : String(e));
  }
}

async function sendWhatsApp(to: string, template: string, lang: string, params: string[], preview: string, orderId?: string | null) {
  const number = to.replace(/\D/g, "");
  if (whatsappMode() === "log") return log("WHATSAPP", number, template, "LOGGED", { lang, params, preview }, orderId);
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: number,
        type: "template",
        template: {
          name: template,
          language: { code: lang },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text: text.slice(0, 1000) })) }],
        },
      }),
    });
    if (!res.ok) throw new Error(`WhatsApp ${res.status}: ${await res.text()}`);
    await log("WHATSAPP", number, template, "SENT", { lang, params }, orderId);
  } catch (e) {
    await log("WHATSAPP", number, template, "FAILED", { lang, params }, orderId, e instanceof Error ? e.message : String(e));
  }
}

// ─── Email layout ──────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function emailHtml(opts: { title: string; lines: string[]; cta?: { label: string; url: string }; footer: string }) {
  return `<!doctype html><html><body style="margin:0;background:#f6eedd;font-family:Georgia,'Times New Roman',serif;color:#2a1a12">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6eedd;padding:24px 0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fbf6ec;border:1px solid #e3d2ad">
<tr><td style="background:#5b0e1a;padding:22px;text-align:center;color:#e6c36a;font-size:22px;letter-spacing:6px">KESHORA<div style="font-size:10px;letter-spacing:8px;margin-top:4px">L U X E</div></td></tr>
<tr><td style="padding:28px 32px">
<h1 style="margin:0 0 16px;font-size:20px;color:#5b0e1a;font-weight:normal">${esc(opts.title)}</h1>
${opts.lines.map((l) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;font-family:Arial,Helvetica,sans-serif">${esc(l)}</p>`).join("")}
${opts.cta ? `<p style="margin:24px 0 8px"><a href="${esc(opts.cta.url)}" style="display:inline-block;background:#5b0e1a;color:#f5e6bd;text-decoration:none;padding:12px 24px;font-family:Arial,Helvetica,sans-serif;font-size:13px;letter-spacing:2px;text-transform:uppercase">${esc(opts.cta.label)}</a></p>` : ""}
</td></tr>
<tr><td style="border-top:1px solid #e3d2ad;padding:16px 32px;font-size:12px;color:#5c4636;font-family:Arial,Helvetica,sans-serif">${esc(opts.footer)}</td></tr>
</table></td></tr></table></body></html>`;
}

// ─── Customer messages ─────────────────────────────────────────────────

export interface CustomerContact {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  locale?: string | null;
}

export type NotifyData = Record<string, string | number>;

/** Builds the localised message for an event (exported for tests and the admin preview). */
export function buildCustomerMessage(event: CustomerEvent, data: NotifyData, localeInput?: string | null) {
  const locale: Locale = localeInput === "gu" || localeInput === "hi" ? localeInput : "en";
  const t = createTranslator({ locale, messages: MESSAGES[locale], namespace: "Notify" });
  const values = { ...data, name: data.name || t("customer") };
  const subject = t(`${event}.subject`, values);
  const body = t(`${event}.body`, values);
  const ctaLabel = t(`${event}.cta`, values);
  return { locale, subject, lines: [t("greeting", values), ...body.split("\n")], ctaLabel, footer: t("footer"), whatsappText: `${subject}\n${body}` };
}

const WA_PARAMS: Record<CustomerEvent, (d: NotifyData) => (string | number | undefined)[]> = {
  orderConfirmed: (d) => [d.name, d.number, d.total, d.url],
  orderShipped: (d) => [d.name, d.number, d.courier, d.awb, d.trackingUrl ?? d.url],
  orderDelivered: (d) => [d.name, d.number, d.url],
  orderCancelled: (d) => [d.name, d.number],
  returnRequested: (d) => [d.name, d.number, d.statusText],
  returnApproved: (d) => [d.name, d.number, d.statusText],
  returnRejected: (d) => [d.name, d.number, d.statusText],
  refunded: (d) => [d.name, d.number, d.statusText],
  appointmentBooked: (d) => [d.name, d.date, d.time, d.mode],
  enquiryReceived: (d) => [d.name],
};

export async function notifyCustomer(event: CustomerEvent, to: CustomerContact, data: NotifyData & { url?: string }, orderId?: string | null) {
  try {
    const m = buildCustomerMessage(event, { ...data, name: to.name ?? "" }, to.locale);
    const url = data.url ? String(data.url) : undefined;
    const tasks: Promise<unknown>[] = [];
    if (to.email) {
      const html = emailHtml({ title: m.subject, lines: m.lines, cta: url ? { label: m.ctaLabel, url } : undefined, footer: m.footer });
      tasks.push(sendEmail(to.email, m.subject, html, `${m.lines.join("\n\n")}${url ? `\n\n${url}` : ""}`, event, orderId));
    }
    if (to.phone) {
      const params = WA_PARAMS[event]({ ...data, name: to.name || "" }).map((p) => String(p ?? "-"));
      tasks.push(sendWhatsApp(to.phone, WA_TEMPLATES[event], m.locale, params, m.whatsappText, orderId));
    }
    await Promise.all(tasks);
  } catch (e) {
    console.error("notifyCustomer failed", event, e);
  }
}

// ─── Staff alerts (English) ────────────────────────────────────────────

export async function notifyStaff(subject: string, lines: string[], adminPath: string, orderId?: string | null) {
  try {
    const store = await getStoreSettings();
    const email = store.alertEmail || store.email;
    const whatsapp = store.alertWhatsapp || store.whatsapp;
    const url = `${siteUrl()}${adminPath}`;
    const tasks: Promise<unknown>[] = [];
    if (email) {
      const html = emailHtml({ title: subject, lines, cta: { label: "Open in admin", url }, footer: "Keshora Luxe admin alert" });
      tasks.push(sendEmail(email, `[Keshora] ${subject}`, html, `${lines.join("\n")}\n\n${url}`, "staffAlert", orderId));
    }
    if (whatsapp) tasks.push(sendWhatsApp(whatsapp, "kl_staff_alert", "en", [`${subject} — ${lines.join(" · ")}`.slice(0, 900)], subject, orderId));
    if (tasks.length === 0) await log("EMAIL", "(no staff contact set)", "staffAlert", "LOGGED", { subject, lines }, orderId);
    await Promise.all(tasks);
  } catch (e) {
    console.error("notifyStaff failed", e);
  }
}
