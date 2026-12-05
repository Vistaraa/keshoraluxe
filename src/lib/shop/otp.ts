import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { testModeEnabled } from "@/lib/env";

const TTL_MS = 5 * 60 * 1000;
const RESEND_GAP_MS = 30 * 1000;
const MAX_SENDS_PER_HOUR = 5;
const MAX_SENDS_PER_IP_HOUR = 20;
const MAX_ATTEMPTS = 5;

/**
 * "msg91" when MSG91 keys are set; "test" when OTP_TEST_MODE=1 (the code is shown
 * on screen — development only); otherwise "off".
 */
export function smsMode(): "msg91" | "test" | "off" {
  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_OTP_TEMPLATE_ID) return "msg91";
  if (testModeEnabled("OTP_TEST_MODE")) return "test";
  return "off";
}

function hash(phone: string, code: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be set (at least 32 characters)");
  return createHmac("sha256", secret).update(`otp:${phone}:${code}`).digest("hex");
}

async function sendSms(phone: string, code: string) {
  // MSG91 OTP API v5 — the template (approved on DLT) must contain the ##OTP## variable.
  const url = new URL("https://control.msg91.com/api/v5/otp");
  url.searchParams.set("template_id", process.env.MSG91_OTP_TEMPLATE_ID!);
  url.searchParams.set("mobile", phone.replace("+", ""));
  url.searchParams.set("otp", code);
  url.searchParams.set("otp_expiry", "5");
  const res = await fetch(url, { method: "POST", headers: { authkey: process.env.MSG91_AUTH_KEY!, "Content-Type": "application/json" } });
  const json = (await res.json().catch(() => ({}))) as { type?: string; message?: string };
  if (!res.ok || json.type === "error") throw new Error(`MSG91: ${json.message ?? res.status}`);
}

export type OtpRequestResult = { ok: true; testCode?: string } | { ok: false; error: "notConfigured" | "tooSoon" | "tooMany" | "sendFailed"; wait?: number };

export async function requestOtp(phone: string, ip: string): Promise<OtpRequestResult> {
  const mode = smsMode();
  if (mode === "off") return { ok: false, error: "notConfigured" };

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const [last, perPhone, perIp] = await Promise.all([
    db.otpCode.findFirst({ where: { phone }, orderBy: { createdAt: "desc" } }),
    db.otpCode.count({ where: { phone, createdAt: { gte: hourAgo } } }),
    db.otpCode.count({ where: { ip, createdAt: { gte: hourAgo } } }),
  ]);
  if (last && Date.now() - last.createdAt.getTime() < RESEND_GAP_MS) {
    return { ok: false, error: "tooSoon", wait: Math.ceil((RESEND_GAP_MS - (Date.now() - last.createdAt.getTime())) / 1000) };
  }
  if (perPhone >= MAX_SENDS_PER_HOUR || perIp >= MAX_SENDS_PER_IP_HOUR) return { ok: false, error: "tooMany" };

  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  await db.otpCode.create({ data: { phone, codeHash: hash(phone, code), expiresAt: new Date(Date.now() + TTL_MS), ip } });
  await db.otpCode.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });

  if (mode === "test") {
    console.info(`[OTP test mode] ${phone}: ${code}`);
    return { ok: true, testCode: code };
  }
  try {
    await sendSms(phone, code);
    return { ok: true };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "sendFailed" };
  }
}

export type OtpVerifyResult = { ok: true } | { ok: false; error: "expired" | "wrong" | "tooManyAttempts" };

export async function verifyOtp(phone: string, code: string): Promise<OtpVerifyResult> {
  const row = await db.otpCode.findFirst({ where: { phone, consumedAt: null }, orderBy: { createdAt: "desc" } });
  if (!row || row.expiresAt < new Date()) return { ok: false, error: "expired" };
  if (row.attempts >= MAX_ATTEMPTS) return { ok: false, error: "tooManyAttempts" };

  const expected = Buffer.from(row.codeHash, "hex");
  const given = Buffer.from(hash(phone, code.trim()), "hex");
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    await db.otpCode.update({ where: { id: row.id }, data: { attempts: { increment: 1 } } });
    return { ok: false, error: row.attempts + 1 >= MAX_ATTEMPTS ? "tooManyAttempts" : "wrong" };
  }
  // Single use: consume atomically and invalidate any older unconsumed codes for this phone.
  const now = new Date();
  const consumed = await db.otpCode.updateMany({ where: { id: row.id, consumedAt: null }, data: { consumedAt: now } });
  if (consumed.count !== 1) return { ok: false, error: "expired" };
  await db.otpCode.updateMany({ where: { phone, consumedAt: null, id: { not: row.id } }, data: { consumedAt: now } });
  return { ok: true };
}
