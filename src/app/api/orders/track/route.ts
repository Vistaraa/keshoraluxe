import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/lib/api-http";
import { trackOrder } from "@/lib/shop/lead-actions";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { number?: string; phone?: string };
  const view = await trackOrder(body.number ?? "", body.phone ?? "");
  if (!view) return jsonNoStore({ ok: false, error: "notFound" }, 404);
  return jsonNoStore({ ok: true, order: view });
}
