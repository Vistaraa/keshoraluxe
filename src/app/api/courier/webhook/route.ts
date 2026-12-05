import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { revalidateStore } from "@/lib/admin/util";
import { db } from "@/lib/db";
import { addEvent, changeStatus, FulfilmentError } from "@/lib/shop/fulfilment";
import { mapShiprocketStatus } from "@/lib/shop/shiprocket";

/**
 * Shiprocket tracking webhook (Settings → API → Webhooks).
 *   URL    https://<your-domain>/api/courier/webhook   (Shiprocket rejects URLs containing "shiprocket")
 *   Token  same value as SHIPROCKET_WEBHOOK_TOKEN — sent in the x-api-key header
 */
function tokenOk(given: string | null) {
  const expected = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  if (!tokenOk(req.headers.get("x-api-key"))) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { awb?: string | number; current_status?: string; shipment_status?: string; etd?: string };
  const awb = body.awb ? String(body.awb) : null;
  const statusText = body.current_status ?? body.shipment_status ?? "";
  if (!awb) return NextResponse.json({ ok: true, ignored: true });

  const shipment = await db.shipment.findFirst({ where: { awb }, include: { order: true } });
  if (!shipment) return NextResponse.json({ ok: true, ignored: true });

  await db.shipment.update({ where: { id: shipment.id }, data: { status: statusText || shipment.status, etd: body.etd ?? shipment.etd, raw: body as object } });
  const target = mapShiprocketStatus(statusText);
  try {
    if (target === "SHIPPED" && ["PAID", "CONFIRMED", "PACKED"].includes(shipment.order.status)) {
      if (shipment.order.status !== "PACKED") await changeStatus(shipment.orderId, "PACKED", "courier");
      await changeStatus(shipment.orderId, "SHIPPED", "courier", statusText);
    } else if (target === "DELIVERED" && shipment.order.status === "SHIPPED") {
      await changeStatus(shipment.orderId, "DELIVERED", "courier");
      revalidateStore();
    } else if (statusText) {
      await addEvent(shipment.orderId, null, `Courier: ${statusText}`, "courier");
    }
  } catch (e) {
    if (!(e instanceof FulfilmentError)) throw e;
  }
  return NextResponse.json({ ok: true });
}
