import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCustomer } from "@/lib/shop/customer";

export const dynamic = "force-dynamic";

/** DPDP / Patron self-service data export (JSON) — strictly scoped to the authenticated customer. */
export async function GET() {
  const customer = await getCustomer();
  if (!customer) return new NextResponse("Unauthorized", { status: 401 });

  const [addresses, orders, wishlist, appointments] = await Promise.all([
    db.address.findMany({
      where: { userId: customer.id },
      select: { name: true, phone: true, line1: true, line2: true, city: true, state: true, pincode: true, gstin: true, isDefault: true },
    }),
    db.order.findMany({
      where: { userId: customer.id },
      orderBy: { createdAt: "desc" },
      select: { number: true, status: true, total: true, paymentMethod: true, invoiceNo: true, createdAt: true },
    }),
    db.wishlistItem.findMany({
      where: { userId: customer.id },
      include: { product: { select: { slug: true, sku: true } } },
    }),
    customer.phone
      ? db.appointment.findMany({
          where: { phone: customer.phone },
          orderBy: { date: "desc" },
          select: { mode: true, date: true, slot: true, interest: true, status: true },
        })
      : Promise.resolve([]),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      name: customer.name,
      phone: customer.phone,
      email: customer.email,
      gstin: customer.gstin,
      celebrationDate: customer.celebrationDate?.toISOString().slice(0, 10) ?? null,
      alertsOptIn: customer.alertsOptIn,
      locale: customer.locale,
      lastLoginAt: customer.lastLoginAt?.toISOString() ?? null,
    },
    addresses,
    orders: orders.map((o) => ({ ...o, total: Number(o.total) })),
    wishlist: wishlist.map((w) => w.product),
    appointments,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="keshora-patron-account-data.json"',
      "Cache-Control": "private, no-store, max-age=0, must-revalidate",
    },
  });
}
