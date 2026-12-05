import type { NextRequest } from "next/server";
import { jsonNoStore } from "@/lib/api-http";
import { bookAppointment, getSlots, type AppointmentInput } from "@/lib/shop/lead-actions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const date = sp.get("date") ?? "";
  const mode = sp.get("mode") === "VIDEO" ? "VIDEO" : "STORE";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return jsonNoStore({ error: "Invalid date format (YYYY-MM-DD)" }, 400);
  }
  const slots = await getSlots(date, mode);
  return jsonNoStore({ date, mode, slots });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as AppointmentInput;
  const result = await bookAppointment(body);
  return jsonNoStore(result, result.ok ? 200 : 400);
}
