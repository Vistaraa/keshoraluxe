import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, Phone, Store, Video } from "lucide-react";
import { LeadEditor } from "@/components/admin/LeadEditor";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/db";
import { formatPhone } from "@/lib/shop/phone";
import { dateToDb, istToday } from "@/lib/shop/slots";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Appointments" };

const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ edit?: string; past?: string }> }) {
  await requireAdmin("leads");
  const sp = await searchParams;
  const today = dateToDb(istToday());
  const rows = await db.appointment.findMany({
    where: sp.past ? { date: { lt: today } } : { date: { gte: today } },
    orderBy: sp.past ? [{ date: "desc" }, { slot: "desc" }] : [{ date: "asc" }, { slot: "asc" }],
    take: 200,
  });
  const editing = rows.find((r) => r.id === sp.edit) ?? (sp.edit ? await db.appointment.findUnique({ where: { id: sp.edit } }) : null);

  return (
    <>
      <PageTitle title="Appointments" subtitle="Store visits and video calls booked from the website." />
      <div className="mb-4 flex gap-2 text-sm">
        <Link
          href="/admin/appointments"
          className={cn(
            "inline-flex min-h-9 items-center border px-3.5 py-1 font-heading text-[11px] font-semibold tracking-[0.12em] uppercase transition focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2",
            !sp.past ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory/80 text-maroon/80 hover:border-maroon",
          )}
        >
          Upcoming
        </Link>
        <Link
          href="/admin/appointments?past=1"
          className={cn(
            "inline-flex min-h-9 items-center border px-3.5 py-1 font-heading text-[11px] font-semibold tracking-[0.12em] uppercase transition focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2",
            sp.past ? "border-gold bg-maroon text-gold-100" : "border-gold/40 bg-ivory/80 text-maroon/80 hover:border-maroon",
          )}
        >
          Past
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="grid content-start gap-2">
          {rows.length === 0 && <p className="text-sm text-ink-soft">No appointments.</p>}
          {rows.map((r) => {
            const Icon = r.mode === "VIDEO" ? Video : Store;
            return (
              <Link
                key={r.id}
                href={`/admin/appointments?edit=${r.id}${sp.past ? "&past=1" : ""}`}
                className={cn(
                  "flex items-center gap-4 border bg-[#fffdf8] p-3.5 transition hover:border-maroon focus-visible:outline-2 focus-visible:outline-gold-600 focus-visible:outline-offset-2",
                  r.id === editing?.id ? "border-maroon ring-2 ring-gold/40" : "border-gold/45",
                  r.status === "CLOSED" && "opacity-60",
                )}
              >
                <span className="w-24 shrink-0 text-center">
                  <span className="block text-xs text-ink-soft">{day.format(r.date)}</span>
                  <span className="font-heading text-lg font-semibold text-maroon tabular-nums">{r.slot}</span>
                </span>
                <Icon className="size-5 shrink-0 text-gold-text" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-maroon">{r.name}</span>
                  <span className="block truncate text-xs text-ink-soft">{[r.interest, r.productSku, r.notes].filter(Boolean).join(" · ")}</span>
                </span>
                <Badge tone={r.status === "NEW" ? "gold" : r.status === "CONVERTED" ? "green" : "neutral"}>{r.status.toLowerCase()}</Badge>
              </Link>
            );
          })}
        </div>
        {editing && (
          <Card
            title={`${editing.name} · ${day.format(editing.date)} ${editing.slot}`}
            className="order-first lg:order-last lg:sticky lg:top-16 lg:self-start"
            actions={
              <Link href={`/admin/appointments${sp.past ? "?past=1" : ""}`} className="text-xs font-semibold text-ink-soft hover:text-maroon lg:hidden">
                Close
              </Link>
            }
          >
            <div className="mb-4 space-y-2 text-sm">
              <p>{editing.mode === "VIDEO" ? "Video call" : "Store visit"}</p>
              <p className="flex flex-wrap gap-4">
                <a href={`tel:${editing.phone}`} className="inline-flex items-center gap-1 text-maroon hover:underline">
                  <Phone className="size-4" /> {formatPhone(editing.phone)}
                </a>
                <a href={`https://wa.me/${editing.phone.replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#188647] hover:underline">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </p>
              {editing.email && <p>{editing.email}</p>}
              {editing.interest && <p>Interest: {editing.interest}</p>}
              {editing.productSku && <p>Product: {editing.productSku}</p>}
              {editing.notes && <p className="rounded-md bg-ivory p-3 whitespace-pre-line">{editing.notes}</p>}
            </div>
            <LeadEditor key={editing.id} kind="appointment" id={editing.id} status={editing.status} note={editing.adminNote ?? ""} />
          </Card>
        )}
      </div>
    </>
  );
}
