import type { Metadata } from "next";
import { Search } from "lucide-react";
import { Badge, BtnLink, Card, Input, PageTitle, Td, Th, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Audit Log" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const PAGE = 40;

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireAdmin("settings");
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);

  const where = q
    ? {
        OR: [
          { action: { contains: q, mode: "insensitive" as const } },
          { entity: { contains: q, mode: "insensitive" as const } },
          { admin: { name: { contains: q, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const [logs, total] = await Promise.all([
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE,
      take: PAGE,
      include: { admin: { select: { name: true, role: true } } },
    }),
    db.auditLog.count({ where }),
  ]);

  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <PageTitle title="Audit Trail" subtitle="Every staff action recorded across rates, inventory, orders, and security." />
      <Card>
        <form className="mb-5 flex flex-wrap gap-3">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <Input name="q" defaultValue={q} placeholder="Filter by action, entity or staff name" className="pl-9" aria-label="Search audit log" />
          </div>
          <button type="submit" className={btnCls("outline")}>
            Filter
          </button>
        </form>

        {logs.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">No matching audit entries.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-y border-gold/35 bg-ivory-dark/70">
                <tr>
                  <Th>Time (IST)</Th>
                  <Th>Staff</Th>
                  <Th>Action</Th>
                  <Th>Entity</Th>
                  <Th>Details</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/25">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-ivory-dark/45">
                    <Td className="text-xs whitespace-nowrap text-ink-soft">{dt.format(l.createdAt)}</Td>
                    <Td className="font-medium text-maroon">
                      {l.admin.name}{" "}
                      <span className="text-[11px] font-normal text-ink-soft capitalize">({l.admin.role.toLowerCase()})</span>
                    </Td>
                    <Td>
                      <Badge tone="gold">{l.action}</Badge>
                    </Td>
                    <Td className="font-mono text-xs text-ink-soft">
                      {l.entity}
                      {l.entityId ? ` · ${l.entityId.slice(0, 10)}` : ""}
                    </Td>
                    <Td className="max-w-xs truncate font-mono text-xs text-ink-soft">
                      {l.diff ? JSON.stringify(l.diff) : "—"}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="mt-5 flex justify-end gap-2">
            {page > 1 && (
              <BtnLink variant="outline" href={`/admin/audit?${new URLSearchParams({ ...(q && { q }), page: String(page - 1) })}`}>
                Previous
              </BtnLink>
            )}
            {page < pages && (
              <BtnLink variant="outline" href={`/admin/audit?${new URLSearchParams({ ...(q && { q }), page: String(page + 1) })}`}>
                Next
              </BtnLink>
            )}
          </div>
        )}
      </Card>
    </>
  );
}
