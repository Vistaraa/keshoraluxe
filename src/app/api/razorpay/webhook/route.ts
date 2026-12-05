import { NextResponse, type NextRequest } from "next/server";
import { markPaid, markPaymentFailed } from "@/lib/shop/orders";
import { verifyWebhookSignature } from "@/lib/shop/razorpay";
import { after } from "next/server";
import { revalidateStore } from "@/lib/admin/util";
import { notifyOrderPlaced } from "@/lib/shop/fulfilment";

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks):
 *   URL     https://<your-domain>/api/razorpay/webhook
 *   Events  payment.captured, order.paid, payment.failed
 *   Secret  same value as RAZORPAY_WEBHOOK_SECRET
 * Confirms payments even if the customer closes the browser before returning.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature") ?? "")) {
    return NextResponse.json({ error: "bad signature" }, { status: 401 });
  }
  const event = JSON.parse(raw) as {
    event: string;
    payload?: { payment?: { entity?: { id: string; order_id: string } }; order?: { entity?: { id: string } } };
  };
  const payment = event.payload?.payment?.entity;
  const orderId = payment?.order_id ?? event.payload?.order?.entity?.id;
  if (!orderId) return NextResponse.json({ ok: true, ignored: true });

  if (event.event === "payment.captured" || event.event === "order.paid") {
    const res = await markPaid(orderId, payment?.id ?? "", { source: "webhook", event: event.event });
    if (res.ok && !res.already) {
      revalidateStore();
      after(() => notifyOrderPlaced(res.number));
    }
  } else if (event.event === "payment.failed") {
    await markPaymentFailed(orderId, { source: "webhook", paymentId: payment?.id });
  }
  return NextResponse.json({ ok: true });
}
