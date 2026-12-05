import { db } from "@/lib/db";
import { jsonNoStore } from "@/lib/api-http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return jsonNoStore({ ok: true, db: "connected", timestamp: new Date().toISOString() });
  } catch {
    return jsonNoStore({ ok: false, db: "error", timestamp: new Date().toISOString() }, 503);
  }
}
