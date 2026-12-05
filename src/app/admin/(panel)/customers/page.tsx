import type { Metadata } from "next";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search, ShieldCheck } from "lucide-react";
import { Badge, BtnLink, Card, Input, PageTitle, Td, Th, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { formatINR } from "@/lib/pricing";
import { maskPhone } from "@/lib/shop/phone";
import { RevokePatronButton } from "./CustomerActions";

export const metadata: Metadata = { title: "Patrons & Customers" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const PAGE = 30;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin("orders");
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  const where: Prisma.UserWhereInput = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
          { phone: { contains: q.replace(/\s+/g, "") } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    db.user.findMany({
      where,
      orderBy: [{ lastLoginAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: {
        _count: { select: { orders: true, addresses: true, wishlist: true } },
        orders: {
          where: { status: { notIn: ["PENDING", "CANCELLED"] } },
          select: { total: true },
        },
      },
    }),
    db.user.count({ where }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <PageTitle
        title="Patrons & Customers"
        subtitle={`${total} verified customer account${total === 1 ? "" : "s"}`}
      />
      <Card>
        <form className="mb-5 flex flex-wrap gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <Input name="q" defaultValue={q} placeholder="Search name, email or phone" className="pl-9" aria-label="Search customers" />
          </div>
          <button type="submit" className={btnCls("outline")}>
            Search
          </button>
        </form>

        {users.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">No matching customer accounts found.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-y border-gold/35 bg-ivory-dark/70">
                <tr>
                  <Th>Patron</Th>
                  <Th>Phone / Security</Th>
                  <Th className="text-right">Orders</Th>
                  <Th className="text-right">Lifetime Spend</Th>
                  <Th>Last Sign-In</Th>
                  <Th className="text-right">Session Control</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/25">
                {users.map((u) => {
                  const spend = u.orders.reduce((s, o) => s + Number(o.total), 0);
                  return (
                    <tr key={u.id} className="hover:bg-ivory-dark/45">
                      <Td>
                        <p className="font-semibold text-maroon">{u.name || "Guest Patron"}</p>
                        <p className="text-xs text-ink-soft">{u.email || "No email"} · {u._count.addresses} addr · {u._count.wishlist} wishlist</p>
                      </Td>
                      <Td>
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-ink">
                          <ShieldCheck className="size-3.5 text-emerald" aria-hidden />
                          <span>{u.phone ? maskPhone(u.phone) : "—"}</span>
                          <Badge tone="gold">v{u.tokenVersion + 1}</Badge>
                        </div>
                      </Td>
                      <Td className="text-right font-medium tabular-nums">
                        <Link href={`/admin/orders?q=${encodeURIComponent(u.phone ?? u.name ?? "")}`} className="text-maroon hover:underline">
                          {u._count.orders}
                        </Link>
                      </Td>
                      <Td className="text-right font-semibold text-kumkum tabular-nums">{formatINR(spend)}</Td>
                      <Td className="text-xs text-ink-soft whitespace-nowrap">
                        {u.lastLoginAt ? dt.format(u.lastLoginAt) : dt.format(u.createdAt)}
                      </Td>
                      <Td className="text-right">
                        <RevokePatronButton userId={u.id} />
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="mt-5 flex justify-end gap-2">
            {page > 1 && (
              <BtnLink variant="outline" href={`/admin/customers?${new URLSearchParams({ ...(q && { q }), page: String(page - 1) })}`}>
                Previous
              </BtnLink>
            )}
            {page < pages && (
              <BtnLink variant="outline" href={`/admin/customers?${new URLSearchParams({ ...(q && { q }), page: String(page + 1) })}`}>
                Next
              </BtnLink>
            )}
          </div>
        )}
      </Card>
    </>
  );
}
