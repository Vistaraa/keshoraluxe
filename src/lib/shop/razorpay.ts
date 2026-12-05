import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { testModeEnabled } from "@/lib/env";

/**
 * "razorpay" when keys are set; "test" when PAYMENTS_TEST_MODE=1 (a built-in
 * test payment page, development only); otherwise "off" (online payment hidden).
 */
export function paymentMode(): "razorpay" | "test" | "off" {
  if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) return "razorpay";
  if (testModeEnabled("PAYMENTS_TEST_MODE")) return "test";
  return "off";
}

export async function createRazorpayOrder(amountRupees: number, receipt: string, notes: Record<string, string>) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: Math.round(amountRupees * 100), currency: "INR", receipt, notes }),
  });
  const json = (await res.json()) as { id?: string; error?: { description?: string } };
  if (!res.ok || !json.id) throw new Error(`Razorpay: ${json.error?.description ?? res.status}`);
  return json.id;
}

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

/** Signature returned to the browser after a successful Checkout payment. */
export function verifyCheckoutSignature(razorpayOrderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET ?? "").update(`${razorpayOrderId}|${paymentId}`).digest("hex");
  return /^[a-f0-9]+$/i.test(signature) && safeEqualHex(expected, signature);
}

/** X-Razorpay-Signature on webhooks: HMAC of the raw body with the webhook secret. */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return /^[a-f0-9]+$/i.test(signature) && safeEqualHex(expected, signature);
}

/** Full refund of a captured payment. Returns the Razorpay refund id. */
export async function refundPayment(paymentId: string, amountRupees: number) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: Math.round(amountRupees * 100) }),
  });
  const json = (await res.json()) as { id?: string; error?: { description?: string } };
  if (!res.ok || !json.id) throw new Error(`Razorpay refund: ${json.error?.description ?? res.status}`);
  return json.id;
}
