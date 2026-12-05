import { NextResponse } from "next/server";
import { assertAdmin, ForbiddenError } from "@/lib/admin/auth";
import { templateCsv, templateXlsx } from "@/lib/admin/product-import";

export async function GET(req: Request) {
  try {
    await assertAdmin("products");
  } catch (e) {
    if (e instanceof ForbiddenError) return new NextResponse("Not signed in", { status: 401 });
    throw e;
  }

  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

  if (format === "csv") {
    const csv = await templateCsv();
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="keshora-template-${date}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const xlsx = await templateXlsx();
  return new NextResponse(Buffer.from(xlsx), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="keshora-template-${date}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
