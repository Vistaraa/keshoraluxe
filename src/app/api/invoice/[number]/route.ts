import { NextResponse } from "next/server";
import { can, getAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { getStoreSettings } from "@/lib/settings";
import { getCustomer } from "@/lib/shop/customer";
import { renderInvoice } from "@/lib/shop/invoice";

export const runtime = "nodejs";

/** GST invoice PDF — for the customer who placed the order, or staff with order access. */
export async function GET(_req: Request, { params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const order = await db.order.findUnique({ where: { number }, include: { items: { orderBy: { id: "asc" } } } });
  if (!order?.invoiceNo) return new NextResponse("Not found", { status: 404 });

  const [customer, admin] = await Promise.all([getCustomer(), getAdmin()]);
  const allowed = (customer && order.userId === customer.id) || (admin && can(admin.role, "orders"));
  if (!allowed) return new NextResponse("Not found", { status: 404 });

  const pdf = await renderInvoice(order, await getStoreSettings());
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Keshora-invoice-${order.invoiceNo.replace(/\//g, "-")}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
