import type { Metadata } from "next";
import { Download } from "lucide-react";
import { Badge, Card, PageTitle, Td, Th, btnCls } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Newsletter" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function NewsletterPage() {
  await requireAdmin("leads");
  const rows = await db.enquiry.findMany({
    where: { name: "Newsletter Subscriber" },
    orderBy: { createdAt: "desc" },
    take: 500,
    select: { id: true, email: true, locale: true, createdAt: true },
  });

  return (
    <>
      <PageTitle
        title="Newsletter Subscribers"
        subtitle={`${rows.length} Royal Circle subscriber${rows.length === 1 ? "" : "s"}`}
        actions={
          <a href="/api/admin/newsletter/export?format=xlsx" download className={btnCls("outline")}>
            <Download className="size-4" aria-hidden /> Export Excel
          </a>
        }
      />
      <Card>
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-soft">No newsletter subscribers yet.</p>
        ) : (
          <div className="-mx-4 overflow-x-auto sm:-mx-6">
            <table className="w-full text-sm">
              <thead className="border-y border-gold/35 bg-ivory-dark/70">
                <tr>
                  <Th>Email</Th>
                  <Th>Language</Th>
                  <Th>Subscribed</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/25">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-ivory-dark/45">
                    <Td className="font-medium text-maroon">{r.email || "—"}</Td>
                    <Td>
                      <Badge tone="gold">{r.locale.toUpperCase()}</Badge>
                    </Td>
                    <Td className="text-xs text-ink-soft">{dt.format(r.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
