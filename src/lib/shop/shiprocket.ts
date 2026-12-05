import "server-only";
import type { AddressSnapshot } from "./orders";

/**
 * Shiprocket API (https://apidocs.shiprocket.in). Active when SHIPROCKET_EMAIL and
 * SHIPROCKET_PASSWORD are set (an API user from Shiprocket → Settings → API).
 * Without them, staff enter the courier and AWB by hand in the admin.
 */

const BASE = "https://apiv2.shiprocket.in/v1/external";

export const shiprocketEnabled = () => !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);

let token: { value: string; expires: number } | null = null;

async function auth() {
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
  });
  const json = (await res.json()) as { token?: string; message?: string };
  if (!res.ok || !json.token) throw new Error(`Shiprocket login: ${json.message ?? res.status}`);
  // Tokens last 10 days; refresh a day early.
  token = { value: json.token, expires: Date.now() + 9 * 24 * 60 * 60 * 1000 };
  return token.value;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await auth()}`, ...init.headers },
  });
  const json = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new Error(`Shiprocket ${path}: ${json.message ?? res.status}`);
  return json;
}

export function trackingUrlFor(awb: string) {
  return `https://shiprocket.co/tracking/${encodeURIComponent(awb)}`;
}

export interface Serviceability {
  available: boolean;
  days: number | null;
  cod: boolean;
}

export async function checkServiceability(pickup: string, delivery: string, weightKg: number, cod: boolean): Promise<Serviceability> {
  const q = new URLSearchParams({ pickup_postcode: pickup, delivery_postcode: delivery, weight: String(weightKg), cod: cod ? "1" : "0" });
  const json = await call<{ data?: { available_courier_companies?: { estimated_delivery_days?: string; cod?: number }[] } }>(`/courier/serviceability/?${q}`);
  const couriers = json.data?.available_courier_companies ?? [];
  if (couriers.length === 0) return { available: false, days: null, cod: false };
  const days = Math.min(...couriers.map((c) => Number(c.estimated_delivery_days) || 99));
  return { available: true, days: days === 99 ? null : days, cod: couriers.some((c) => c.cod === 1) };
}

export interface ShipmentInput {
  orderNumber: string;
  orderDate: Date;
  address: AddressSnapshot;
  email?: string | null;
  items: { name: string; sku: string; units: number; price: number }[];
  cod: boolean;
  total: number;
  weightKg: number;
  dims: { length: number; breadth: number; height: number };
}

/** Creates the Shiprocket order, assigns a courier/AWB and requests pickup. */
export async function createShipment(input: ShipmentInput) {
  const [first, ...rest] = input.address.name.trim().split(/\s+/);
  const d = input.orderDate;
  const created = await call<{ order_id: number; shipment_id: number }>("/orders/create/adhoc", {
    method: "POST",
    body: JSON.stringify({
      order_id: input.orderNumber,
      order_date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`,
      pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION ?? "Primary",
      billing_customer_name: first,
      billing_last_name: rest.join(" ") || ".",
      billing_address: input.address.line1,
      billing_address_2: input.address.line2 ?? "",
      billing_city: input.address.city,
      billing_pincode: input.address.pincode,
      billing_state: input.address.state,
      billing_country: "India",
      billing_email: input.email ?? "",
      billing_phone: input.address.phone.replace(/^\+91/, ""),
      shipping_is_billing: true,
      order_items: input.items.map((i) => ({ name: i.name, sku: i.sku, units: i.units, selling_price: i.price, hsn: 7113 })),
      payment_method: input.cod ? "COD" : "Prepaid",
      sub_total: input.total,
      length: input.dims.length,
      breadth: input.dims.breadth,
      height: input.dims.height,
      weight: input.weightKg,
    }),
  });
  const awb = await call<{ response?: { data?: { awb_code?: string; courier_name?: string } } }>("/courier/assign/awb", {
    method: "POST",
    body: JSON.stringify({ shipment_id: created.shipment_id }),
  });
  const awbCode = awb.response?.data?.awb_code;
  if (!awbCode) throw new Error("Shiprocket did not assign an AWB — check courier availability for this PIN code.");
  await call("/courier/generate/pickup", { method: "POST", body: JSON.stringify({ shipment_id: [created.shipment_id] }) }).catch(() => null);
  const label = await call<{ label_url?: string }>("/courier/generate/label", { method: "POST", body: JSON.stringify({ shipment_id: [created.shipment_id] }) }).catch(() => ({ label_url: undefined }));
  return {
    srOrderId: String(created.order_id),
    srShipmentId: String(created.shipment_id),
    awb: awbCode,
    courier: awb.response?.data?.courier_name ?? "Courier",
    labelUrl: label.label_url ?? null,
    trackingUrl: trackingUrlFor(awbCode),
  };
}

/** Maps Shiprocket's shipment status text to our order status, when it means one. */
export function mapShiprocketStatus(status: string): "SHIPPED" | "DELIVERED" | null {
  const s = status.toUpperCase();
  if (s === "DELIVERED") return "DELIVERED";
  if (["PICKED UP", "SHIPPED", "IN TRANSIT", "OUT FOR DELIVERY", "REACHED AT DESTINATION HUB", "IN TRANSIT-AT DESTINATION HUB"].includes(s)) return "SHIPPED";
  return null;
}
