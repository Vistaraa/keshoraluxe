import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/lib/api-http";
import { checkDelivery } from "@/lib/shop/lead-actions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const pincode = (req.nextUrl.searchParams.get("pincode") ?? "").trim();
  const result = await checkDelivery(pincode);
  return jsonNoStore(result, result.ok ? 200 : 400);
}
