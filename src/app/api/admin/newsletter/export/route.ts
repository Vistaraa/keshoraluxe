import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { assertAdmin, ForbiddenError } from "@/lib/admin/auth";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";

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
    await assertAdmin("leads");
  } catch (e) {
    if (e instanceof ForbiddenError) return new NextResponse("Not signed in", { status: 401 });
    throw e;
  }

  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const subscribers = await db.enquiry.findMany({
    where: { name: "Newsletter Subscriber" },
    orderBy: { createdAt: "desc" },
    take: 5000,
    select: { email: true, locale: true, createdAt: true },
  });

  const rows = subscribers.map((s) => [s.email ?? "", s.locale.toUpperCase(), fmtIst.format(s.createdAt)]);
  const headers = ["Email", "Locale", "Subscribed (IST)"];
  const dateTag = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  if (format === "csv") {
    return new NextResponse(toCsv([headers, ...rows]), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="keshora-newsletter-${dateTag}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet("Subscribers", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = [
    { header: headers[0], key: "email", width: 34 },
    { header: headers[1], key: "locale", width: 12 },
    { header: headers[2], key: "date", width: 22 },
  ];
  const hdr = sheet.getRow(1);
  hdr.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B0E1A" } };
    cell.font = { bold: true, color: { argb: "FFF5E6BD" }, size: 10 };
  });
  rows.forEach((r) => sheet.addRow(r));
  const buf = await wb.xlsx.writeBuffer();

  return new NextResponse(Buffer.from(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="keshora-newsletter-${dateTag}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
