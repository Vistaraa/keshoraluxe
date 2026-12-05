import { NextResponse } from "next/server";
import type { OrderStatus, Prisma } from "@prisma/client";
import ExcelJS from "exceljs";
import { assertAdmin, ForbiddenError } from "@/lib/admin/auth";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import type { AddressSnapshot } from "@/lib/shop/orders";

const STATUSES: OrderStatus[] = [
  "PENDING",
  "PAID",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURN_REQUESTED",
  "RETURNED",
  "REFUNDED",
];

const HEADERS = [
  "Order Number",
  "Date (IST)",
  "Status",
  "Invoice No",
  "Customer",
  "Phone",
  "Shipping City",
  "Shipping State",
  "Buyer GSTIN",
  "Payment Method",
  "Subtotal",
  "Discount",
  "GST",
  "Shipping",
  "Total (INR)",
];

const fmtIst = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export async function GET(req: Request) {
  try {
    await assertAdmin("orders");
  } catch (e) {
    if (e instanceof ForbiddenError) return new NextResponse("Not signed in", { status: 401 });
    throw e;
  }

  const sp = new URL(req.url).searchParams;
  const format = sp.get("format") === "csv" ? "csv" : "xlsx";
  const statusParam = sp.get("status") ?? "";
  const fromParam = sp.get("from") ?? "";
  const toParam = sp.get("to") ?? "";
  const q = sp.get("q")?.trim() ?? "";

  const createdAtFilter: Prisma.DateTimeFilter = {};
  if (/^\d{4}-\d{2}-\d{2}$/.test(fromParam)) {
    createdAtFilter.gte = new Date(`${fromParam}T00:00:00+05:30`);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(toParam)) {
    createdAtFilter.lte = new Date(`${toParam}T23:59:59+05:30`);
  }

  const where: Prisma.OrderWhereInput = {
    ...(STATUSES.includes(statusParam as OrderStatus) ? { status: statusParam as OrderStatus } : {}),
    ...(Object.keys(createdAtFilter).length > 0 ? { createdAt: createdAtFilter } : {}),
    ...(q
      ? {
          OR: [
            { number: { contains: q, mode: "insensitive" } },
            { user: { phone: { contains: q.replace(/\s/g, "") } } },
            { user: { name: { contains: q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const orders = await db.order.findMany({
    where,
    include: { user: { select: { name: true, phone: true } } },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });

  const rows = orders.map((o) => {
    const addr = (o.shippingAddress ?? {}) as unknown as Partial<AddressSnapshot>;
    return [
      o.number,
      fmtIst.format(o.createdAt),
      o.status,
      o.invoiceNo ?? "",
      o.user?.name ?? addr.name ?? "",
      o.user?.phone ?? addr.phone ?? "",
      addr.city ?? "",
      addr.state ?? "",
      o.billingGstin ?? "",
      o.paymentMethod,
      String(o.subtotal),
      String(o.discount),
      String(o.gst),
      String(o.shippingFee),
      String(o.total),
    ];
  });

  const dateTag = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  if (format === "csv") {
    const csv = toCsv([HEADERS, ...rows]);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="keshora-orders-${dateTag}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet("Orders", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = HEADERS.map((h, i) => ({
    header: h,
    key: `c${i}`,
    width: i === 1 || i === 4 ? 22 : i === 0 || i === 3 ? 18 : 14,
  }));
  const hdr = sheet.getRow(1);
  hdr.height = 24;
  hdr.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B0E1A" } };
    cell.font = { bold: true, color: { argb: "FFF5E6BD" }, size: 10 };
    cell.border = { bottom: { style: "medium", color: { argb: "FFC9A24A" } } };
  });
  rows.forEach((r) => sheet.addRow(r));

  const buf = await wb.xlsx.writeBuffer();
  return new NextResponse(Buffer.from(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="keshora-orders-${dateTag}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
