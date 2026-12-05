import type { Metadata } from "next";
import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { AlertTriangle, Download, Search } from "lucide-react";
import { Badge, BtnLink, Card, Input, PageTitle, Select, Td, Th, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/pricing";
import { statusTone } from "./status";

export const metadata: Metadata = { title: "Orders" };

const STATUSES: OrderStatus[] = ["PENDING", "PAID", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED", "RETURN_REQUESTED", "RETURNED", "REFUNDED"];
const QUICK_TABS: OrderStatus[] = ["PAID", "CONFIRMED", "PACKED", "SHIPPED", "RETURN_REQUESTED"];
const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const PAGE = 30;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; from?: string; to?: string; page?: string }> }) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const from = sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : "";
  const to = sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const createdAtFilter: Prisma.DateTimeFilter = {
    ...(from ? { gte: new Date(`${from}T00:00:00+05:30`) } : {}),
    ...(to ? { lte: new Date(`${to}T23:59:59+05:30`) } : {}),
  };
  const where: Prisma.OrderWhereInput = {
    ...(sp.status && STATUSES.includes(sp.status as OrderStatus) ? { status: sp.status as OrderStatus } : {}),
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
  const [orders, total, counts] = await Promise.all([
    db.order.findMany({ where, include: { user: true, _count: { select: { items: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE }),
    db.order.count({ where }),
    db.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const allCount = counts.reduce((s, c) => s + c._count, 0);
  const countOf = (s: OrderStatus) => counts.find((c) => c.status === s)?._count ?? 0;
  const toShip = countOf("PAID") + countOf("CONFIRMED");
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const buildQs = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams(
      Object.entries({
        ...(q && { q }),
        ...(from && { from }),
        ...(to && { to }),
        ...(sp.status && { status: sp.status }),
        ...extra,
      }).filter(([, v]) => Boolean(v)) as [string, string][],
    );
    return p.toString() ? `?${p.toString()}` : "";
  };
  const statusHref = (status?: string) => buildQs({ status: status ?? "" });
  const exportQs = buildQs({});

  return (
    <>
      <PageTitle
        title="Orders"
        subtitle={`${toShip} order${toShip === 1 ? "" : "s"} waiting to be packed`}
        actions={
          <a href={`/api/admin/orders/export${exportQs}`} download className={btnCls("outline")}>
            <Download className="size-4" aria-hidden /> Export GST Excel
          </a>
        }
      />
      <Card>
        <div className="mb-4 flex flex-wrap gap-2" role="navigation" aria-label="Quick status filters">
          <Link
            href={statusHref()}
            className={cn(
              "inline-flex min-h-9 items-center gap-1.5 border px-3 py-1 font-heading text-[11px] font-semibold tracking-[0.12em] uppercase transition",
              !sp.status ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory/80 text-maroon/80 hover:border-maroon",
            )}
          >
            All <span className="tabular-nums">({allCount})</span>
          </Link>
          {QUICK_TABS.map((s) => {
            const active = sp.status === s;
            return (
              <Link
                key={s}
                href={statusHref(s)}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 border px-3 py-1 font-heading text-[11px] font-semibold tracking-[0.1em] uppercase transition",
                  active ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory/80 text-maroon/80 hover:border-maroon",
                )}
              >
                {s.toLowerCase().replace("_", " ")} <span className="tabular-nums">({countOf(s)})</span>
              </Link>
            );
          })}
        </div>

        <form className="mb-5 flex flex-wrap gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <Input name="q" defaultValue={q} placeholder="Order number, phone or name" className="pl-9" aria-label="Search orders" />
          </div>
          <Select name="status" defaultValue={sp.status ?? ""} className="w-full sm:w-44" aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.toLowerCase().replace("_", " ")} ({countOf(s)})
              </option>
            ))}
          </Select>
          <Input type="date" name="from" defaultValue={from} className="w-full sm:w-40" aria-label="From date" />
          <Input type="date" name="to" defaultValue={to} className="w-full sm:w-40" aria-label="To date" />
          <button type="submit" className={btnCls("outline")}>
            Filter
          </button>
        </form>

        {orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">No orders yet.</p>
        ) : (
          <>
            {/* mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {orders.map((o) => (
                <li key={o.id} className="py-4">
                  <Link href={`/admin/orders/${o.id}`} className="block space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-maroon">{o.number}</span>
                      <Badge tone={statusTone(o.status)}>{o.status.toLowerCase().replace("_", " ")}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-ink">{o.user?.name ?? "—"}</span>
                      <span className="font-semibold tabular-nums">{formatINR(Number(o.total))}</span>
                    </div>
                    <p className="text-xs text-ink-soft">
                      {dt.format(o.createdAt)} · {o._count.items} item{o._count.items === 1 ? "" : "s"} · {o.paymentMethod === "COD" ? "COD" : "Online"}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>

            {/* desktop table */}
            <div className="-mx-5 hidden overflow-x-auto md:block sm:-mx-6">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-y border-line bg-ivory/60">
                  <tr>
                    <Th>Order</Th>
                    <Th>Customer</Th>
                    <Th>Payment</Th>
                    <Th className="text-right">Total</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-ivory/50">
                      <Td>
                        <Link href={`/admin/orders/${o.id}`} className="font-semibold text-maroon hover:underline">
                          {o.number}
                        </Link>
                        <span className="block text-xs text-ink-soft">
                          {dt.format(o.createdAt)} · {o._count.items} item{o._count.items === 1 ? "" : "s"}
                        </span>
                      </Td>
                      <Td>
                        {o.user?.name ?? "—"}
                        <span className="block text-xs text-ink-soft">{o.user?.phone}</span>
                      </Td>
                      <Td className="text-ink-soft">{o.paymentMethod === "COD" ? "Cash on delivery" : "Online"}</Td>
                      <Td className="text-right font-semibold tabular-nums">{formatINR(Number(o.total))}</Td>
                      <Td>
                        <div className="flex items-center gap-1.5">
                          <Badge tone={statusTone(o.status)}>{o.status.toLowerCase().replace("_", " ")}</Badge>
                          {o.notes?.includes("⚠") && (
                            <span className="text-kumkum" title={o.notes} aria-label={o.notes}>
                              <AlertTriangle className="size-4" aria-hidden />
                            </span>
                          )}
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {pages > 1 && (
          <div className="mt-5 flex justify-end gap-2">
            {page > 1 && <BtnLink variant="outline" href={`/admin/orders${buildQs({ page: String(page - 1) })}`}>Previous</BtnLink>}
            {page < pages && <BtnLink variant="outline" href={`/admin/orders${buildQs({ page: String(page + 1) })}`}>Next</BtnLink>}
          </div>
        )}
      </Card>
    </>
  );
}
