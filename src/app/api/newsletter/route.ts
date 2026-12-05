import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/lib/api-http";
import { subscribeNewsletter } from "@/lib/shop/lead-actions";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as { email?: string; locale?: string; website?: string; startedAt?: number };
  const result = await subscribeNewsletter({
    email: body.email ?? "",
    locale: body.locale,
    website: body.website,
    startedAt: body.startedAt,
  });
  return jsonNoStore(result, result.ok ? 200 : 400);
}
