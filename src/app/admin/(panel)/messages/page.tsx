import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, Notice, PageTitle, Td, Th } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { emailMode, whatsappMode } from "@/lib/notify";

export const metadata: Metadata = { title: "Messages" };

const dt = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function MessagesPage() {
  await requireAdmin("orders");
  const rows = await db.notificationLog.findMany({ orderBy: { createdAt: "desc" }, take: 150, include: { order: { select: { id: true, number: true } } } });
  const email = emailMode();
  const wa = whatsappMode();

  return (
    <>
      <PageTitle title="Messages" subtitle="Every email and WhatsApp message the website has sent to customers and staff." />
      {(email === "log" || wa === "log") && (
        <div className="mb-5">
          <Notice kind="error">
            {email === "log" && "Email is not connected (add RESEND_API_KEY and EMAIL_FROM). "}
            {wa === "log" && "WhatsApp is not connected (add WHATSAPP_TOKEN and WHATSAPP_PHONE_ID). "}
            Until then, messages are only recorded here with status “logged”.
          </Notice>
        </div>
      )}
      <Card>
        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-soft">No messages yet.</p>
        ) : (
          <>
            <ul className="divide-y divide-line sm:hidden">
              {rows.map((r) => {
                const p = (r.payload ?? {}) as { subject?: string; preview?: string; text?: string };
                return (
                  <li key={r.id} className="space-y-1.5 py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-maroon">{p.subject ?? r.template}</span>
                      <Badge tone={r.status === "SENT" ? "green" : r.status === "FAILED" ? "red" : "neutral"}>{r.status.toLowerCase()}</Badge>
                    </div>
                    <p className="text-xs text-ink-soft">
                      {r.channel === "EMAIL" ? "Email" : "WhatsApp"} · {r.to} · {dt.format(r.createdAt)}
                    </p>
                    {(p.preview ?? p.text) && <p className="line-clamp-2 text-xs text-ink-soft">{(p.preview ?? p.text)?.slice(0, 200)}</p>}
                    {r.order && (
                      <Link href={`/admin/orders/${r.order.id}`} className="inline-block text-xs font-semibold text-maroon hover:underline">
                        Order {r.order.number}
                      </Link>
                    )}
                    {r.error && <p className="text-xs text-kumkum">{r.error}</p>}
                  </li>
                );
              })}
            </ul>
            <div className="-mx-5 hidden overflow-x-auto sm:-mx-6 sm:block">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-y border-line bg-ivory/60">
                <tr>
                  <Th>When</Th>
                  <Th>Channel</Th>
                  <Th>To</Th>
                  <Th>Message</Th>
                  <Th>Status</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => {
                  const p = (r.payload ?? {}) as { subject?: string; preview?: string; text?: string };
                  return (
                    <tr key={r.id} className="align-top">
                      <Td className="text-xs whitespace-nowrap text-ink-soft">{dt.format(r.createdAt)}</Td>
                      <Td>{r.channel === "EMAIL" ? "Email" : "WhatsApp"}</Td>
                      <Td className="text-xs">{r.to}</Td>
                      <Td>
                        <span className="font-semibold text-maroon">{p.subject ?? r.template}</span>
                        {(p.preview ?? p.text) && <span className="mt-0.5 line-clamp-2 block text-xs text-ink-soft">{(p.preview ?? p.text)?.slice(0, 200)}</span>}
                        {r.order && (
                          <Link href={`/admin/orders/${r.order.id}`} className="text-xs text-maroon hover:underline">
                            {r.order.number}
                          </Link>
                        )}
                        {r.error && <span className="block text-xs text-kumkum">{r.error}</span>}
                      </Td>
                      <Td>
                        <Badge tone={r.status === "SENT" ? "green" : r.status === "FAILED" ? "red" : "neutral"}>{r.status.toLowerCase()}</Badge>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </Card>
    </>
  );
}
